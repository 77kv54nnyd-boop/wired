"use strict";
const test=require("node:test"), assert=require("node:assert/strict");
const {webcrypto}=require("node:crypto");
const Store=require("../src/lainMediaStore.js"), Media=require("../src/lainMedia.js");
let key;
function fixture(overrides={}) {
 const records=new Map(), revoked=[]; let serial=0;
 const db={async put(k,v){if(overrides.putError)throw overrides.putError;records.set(k,v);},async del(k){if(overrides.delError)throw overrides.delError;records.delete(k);}};
 const store=Store.create({db,getKey:async()=>overrides.key||key,decryptFirst:(algorithm,data)=>webcrypto.subtle.decrypt(algorithm,overrides.key||key,data),crypto:webcrypto,Blob,
  dataUrlToBlob:url=>{const [head,payload]=url.split(",");return new Blob([Buffer.from(payload,"base64")],{type:/^data:([^;]+)/.exec(head)?.[1]||""});},
  mediaHelpers:Media,createObjectURL:()=>"blob:test-"+(++serial),revokeObjectURL:url=>revoked.push(url),makeKey:()=>"media-"+(++serial),onError:overrides.onError||(()=>{})});
 return {store,records,revoked,db};
}
test("sealed media uses authenticated AES-GCM and reopens with original MIME and bytes",async()=>{
 key=await webcrypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 const {store}=fixture(),record=await store.sealedMedia(new Blob(["payload"],{type:"image/png"}));
 assert.equal(record.mime,"image/png");assert.equal(record.enc,1);assert.ok(record.data instanceof ArrayBuffer);
 const blob=await store.openMediaRecord(record);assert.equal(blob.type,"image/png");assert.equal(await blob.text(),"payload");
});
test("encrypted media rejects ciphertext tampering",async()=>{
 key=await webcrypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 const {store}=fixture(),record=await store.sealedMedia(new Blob(["secret"])),bytes=new Uint8Array(record.data.slice(0));bytes[bytes.length-1]^=1;
 await assert.rejects(store.openMediaRecord({...record,data:bytes.buffer}));
});
test("opens legacy Blob, Blob-backed, ArrayBuffer and offset typed-array records",async()=>{
 const {store}=fixture(),direct=new Blob(["direct"],{type:"image/jpeg"});assert.equal(await store.openMediaRecord(direct),direct);
 assert.equal(await (await store.openMediaRecord({mime:"video/mp4",data:new Blob(["legacy"])})).text(),"legacy");
 assert.equal(await (await store.openMediaRecord({mime:"text/plain",data:new TextEncoder().encode("array").buffer})).text(),"array");
 const backing=new Uint8Array([0,65,66,67,0]),view=new Uint8Array(backing.buffer,1,3);
 assert.equal(await (await store.openMediaRecord({mime:"text/plain",data:view})).text(),"ABC");
});
test("returns null for malformed media records",async()=>{const {store}=fixture();assert.equal(await store.openMediaRecord(null),null);assert.equal(await store.openMediaRecord({}),null);assert.equal(await store.openMediaRecord({data:"bad"}),null);});
test("keyForMedia stores one encrypted record and reuses known Blob URLs",async()=>{
 key=await webcrypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 const {store,records}=fixture(),src="data:image/png;base64,"+Buffer.from("picture").toString("base64");
 const k=store.keyForMedia(src);assert.equal(k,"media-1");assert.equal(store.keyForMedia("blob:test-2"),k);assert.equal(store.mediaUrls.get(k),"blob:test-2");
 assert.equal(store.mediaInfo.get("blob:test-2").mime,"image/png");assert.equal(await store.flushMedia(),true);assert.equal(records.size,1);
 assert.equal(await (await store.openMediaRecord(records.get(k))).text(),"picture");
});
test("flushMedia reports encryption and IndexedDB errors",async()=>{
 const errors=[],brokenCrypto={subtle:{encrypt:async()=>{throw new Error("crypto unavailable");}},getRandomValues:webcrypto.getRandomValues.bind(webcrypto)};
 const enc=Store.create({db:{put:async()=>{},del:async()=>{}},getKey:async()=>({}),decryptFirst:async()=>new ArrayBuffer(0),crypto:brokenCrypto,Blob,
  dataUrlToBlob:()=>new Blob(["x"],{type:"image/png"}),mediaHelpers:Media,createObjectURL:()=>"blob:enc",revokeObjectURL:()=>{},makeKey:()=>"enc",onError:(...a)=>errors.push(a)});
 enc.keyForMedia("data:image/png;base64,eA==");assert.equal(await enc.flushMedia(),false);assert.match(enc.mediaWriteError,/^encryption: Error — crypto unavailable$/);assert.equal(errors.length,1);
 key=await webcrypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
 const {store}=fixture({putError:new Error("quota")});store.keyForMedia("data:image/png;base64,eA==");assert.equal(await store.flushMedia(),false);assert.match(store.mediaWriteError,/^IndexedDB: Error — quota$/);
});
test("removeUnusedMedia revokes and deletes only unreferenced media",async()=>{
 const {store,records,revoked}=fixture(),keep=store.addMedia("keep",new Blob(["keep"])),drop=store.addMedia("drop",new Blob(["drop"]));
 records.set("keep",{});records.set("drop",{});store.removeUnusedMedia([{photo:"lainDB:keep"}]);await new Promise(r=>setImmediate(r));
 assert.equal(store.mediaUrls.has("keep"),true);assert.equal(store.mediaUrls.has("drop"),false);assert.equal(store.mediaInfo.has(keep),true);assert.equal(store.mediaInfo.has(drop),false);
 assert.deepEqual(revoked,[drop]);assert.deepEqual([...records.keys()],["keep"]);
});
