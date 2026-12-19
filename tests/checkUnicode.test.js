/* Lain License 1.0; see LICENSE. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const zlib = require("node:zlib");
const { scanBinaryUnicode, binaryTextRanges, loadEmojiVariationBases, loadIccCodeSet } = require("../tools/checkUnicode.js");
const { scanText, scanFilename, scanRepository } = require("../tools/checkUnicode.js");


function testCrc32(bytes) {
  let crc=0xffffffff;
  for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
function pngChunk(type,data) {
  const name=Buffer.from(type), out=Buffer.alloc(12+data.length);
  out.writeUInt32BE(data.length,0); name.copy(out,4); data.copy(out,8);
  out.writeUInt32BE(testCrc32(Buffer.concat([name,data])),8+data.length);
  return out;
}
function makePng(chunks) {
  return Buffer.concat([Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]),...chunks.map(([type,data])=>pngChunk(type,data))]);
}
function makeZip(name,data,{flags=0x0800,method=0,descriptor=false,extra=Buffer.alloc(0)}={}) {
  const compressed=method===8?zlib.deflateRawSync(data):data;
  const crc=testCrc32(data), local=Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50,0); local.writeUInt16LE(20,4);
  local.writeUInt16LE(descriptor?flags|8:flags,6); local.writeUInt16LE(method,8);
  if(!descriptor){local.writeUInt32LE(crc,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(data.length,22);}
  local.writeUInt16LE(name.length,26); local.writeUInt16LE(0,28);
  const localPart=Buffer.concat([local,name,compressed, ...(descriptor?[(()=>{const d=Buffer.alloc(16);d.writeUInt32LE(0x08074b50,0);d.writeUInt32LE(crc,4);d.writeUInt32LE(compressed.length,8);d.writeUInt32LE(data.length,12);return d;})()]:[])]);
  const central=Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);
  central.writeUInt16LE(descriptor?flags|8:flags,8);central.writeUInt16LE(method,10);
  central.writeUInt32LE(crc,16);central.writeUInt32LE(compressed.length,20);central.writeUInt32LE(data.length,24);
  central.writeUInt16LE(name.length,28);central.writeUInt16LE(extra.length,30);
  const centralPart=Buffer.concat([central,name,extra]);
  const eocd=Buffer.alloc(22);eocd.writeUInt32LE(0x06054b50,0);
  eocd.writeUInt16LE(1,8);eocd.writeUInt16LE(1,10);
  eocd.writeUInt32LE(centralPart.length,12);eocd.writeUInt32LE(localPart.length,16);
  return Buffer.concat([localPart,centralPart,eocd]);
}

function addLocalZipExtra(zip, extra) {
  const eocd=zip.length-22, cdOffset=zip.readUInt32LE(eocd+16), localNameLength=zip.readUInt16LE(26);
  const insertAt=30+localNameLength;
  const localExtraLength=Buffer.alloc(2);localExtraLength.writeUInt16LE(extra.length);
  const out=Buffer.concat([zip.subarray(0,insertAt),extra,zip.subarray(insertAt)]);
  out.writeUInt16LE(extra.length,28);
  const newEocd=eocd+extra.length;
  out.writeUInt32LE(cdOffset+extra.length,newEocd+16);
  return out;
}

function makeZipEntries(entries) {
  const localParts=[],centralParts=[];let offset=0;
  for(const entry of entries) {
    const name=entry.name, data=entry.data, flags=entry.flags??0x0800, method=entry.method??0;
    const descriptor=entry.descriptor??false, compressed=method===8?zlib.deflateRawSync(data):data;
    const crc=testCrc32(data), local=Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(20,4);
    local.writeUInt16LE(descriptor?flags|8:flags,6);local.writeUInt16LE(method,8);
    if(!descriptor){local.writeUInt32LE(crc,14);local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(data.length,22);}
    local.writeUInt16LE(name.length,26);
    const localPart=Buffer.concat([local,name,compressed,...(descriptor?[(()=>{const d=Buffer.alloc(16);d.writeUInt32LE(0x08074b50,0);d.writeUInt32LE(crc,4);d.writeUInt32LE(compressed.length,8);d.writeUInt32LE(data.length,12);return d;})()]:[])]);
    const central=Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);
    central.writeUInt16LE(descriptor?flags|8:flags,8);central.writeUInt16LE(method,10);
    central.writeUInt32LE(crc,16);central.writeUInt32LE(compressed.length,20);central.writeUInt32LE(data.length,24);
    central.writeUInt16LE(name.length,28);central.writeUInt32LE(offset,42);
    centralParts.push(Buffer.concat([central,name]));localParts.push(localPart);offset+=localPart.length;
  }
  const central=Buffer.concat(centralParts),eocd=Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50,0);eocd.writeUInt16LE(entries.length,8);eocd.writeUInt16LE(entries.length,10);
  eocd.writeUInt32LE(central.length,12);eocd.writeUInt32LE(offset,16);
  return Buffer.concat([...localParts,central,eocd]);
}

function makeTiffWithGpsUserComment(hidden) {
  return makeTiffGpsText(0x001b,"UNICODE\0",utf16be(hidden.toString("utf8")));
}

function makeTiffGpsText(tag,designator,payload,byteOrder="II",fieldType=7) {
 const little=byteOrder==="II",field=Buffer.concat([Buffer.from(designator,"binary"),payload]);
 const dataOffset=44,b=Buffer.alloc(dataOffset+field.length);
 const w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p);
 const w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
 // Root IFD: one GPSInfoIFDPointer (LONG, count 1) to child IFD at 26.
 b.write(byteOrder,0,"ascii");w16(2,42);w32(4,8);w16(8,1);
 w16(10,0x8825);w16(12,4);w32(14,1);w32(18,26);w32(22,0);
 // GPS IFD: GPSProcessingMethod or GPSAreaInformation.
 w16(26,1);w16(28,tag);w16(30,fieldType);w32(32,field.length);
 if(field.length<=4)field.copy(b,36);else w32(36,dataOffset);
 w32(40,0);field.copy(b,dataOffset);
 return b;
}

function makeTiffGpsSharedReference(tag,byteOrder="II") {
 const little=byteOrder==="II",field=Buffer.concat([
  Buffer.from("UNICODE\0","binary"),Buffer.from([0x20,0x0b,0x00])
 ]);
 // Root reaches an Exif IFD and a GPS IFD. The Exif IFD's SubIFD
 // pointer reaches the GPS target first under the ordinary metadata role.
 const gpsOffset=56,dataOffset=74,b=Buffer.alloc(dataOffset+field.length);
 const w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p);
 const w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
 b.write(byteOrder,0,"ascii");w16(2,42);w32(4,8);
 w16(8,2);
 w16(10,0x8769);w16(12,4);w32(14,1);w32(18,38);
 w16(22,0x8825);w16(24,4);w32(26,1);w32(30,gpsOffset);w32(34,0);
 w16(38,1);w16(40,0x014a);w16(42,4);w32(44,1);w32(48,gpsOffset);w32(52,0);
 w16(gpsOffset,1);w16(gpsOffset+2,tag);w16(gpsOffset+4,2);
 w32(gpsOffset+6,field.length);w32(gpsOffset+10,dataOffset);
 w32(gpsOffset+14,0);field.copy(b,dataOffset);
 return b;
}

function makeTiffGpsCoordinates(byteOrder="II") {
 const little=byteOrder==="II",gpsOffset=26,latitudeOffset=80,longitudeOffset=104;
 const b=Buffer.alloc(128);
 const w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p);
 const w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
 b.write(byteOrder,0,"ascii");w16(2,42);w32(4,8);
 // Root IFD points to the dedicated GPS IFD.
 w16(8,1);w16(10,0x8825);w16(12,4);w32(14,1);w32(18,gpsOffset);w32(22,0);
 // GPSLatitudeRef, GPSLatitude, GPSLongitudeRef, GPSLongitude.
 w16(gpsOffset,4);
 const entries=[
  [0x0001,2,2,Buffer.from("N\0","ascii")],
  [0x0002,5,3,latitudeOffset],
  [0x0003,2,2,Buffer.from("W\0","ascii")],
  [0x0004,5,3,longitudeOffset]
 ];
 entries.forEach(([tag,type,count,value],i)=>{
  const p=gpsOffset+2+i*12;
  w16(p,tag);w16(p+2,type);w32(p+4,count);
  if(Buffer.isBuffer(value))value.copy(b,p+8);
  else w32(p+8,value);
 });
 w32(gpsOffset+2+4*12,0);
 const rationals=[[19,1],[25,1],[0,1],[99,1],[8,1],[0,1]];
 rationals.forEach(([numerator,denominator],i)=>{
  w32(latitudeOffset+i*8,numerator);w32(latitudeOffset+i*8+4,denominator);
 });
 return b;
}

function makeTiffGpsFirstSharedReference(byteOrder="II") {
 const little=byteOrder==="II",gpsOffset=26,dataOffset=44;
 const field=Buffer.concat([Buffer.from("ASCII\0\0\0","binary"),Buffer.from("OK","ascii")]);
 const b=Buffer.alloc(dataOffset+field.length);
 const w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p);
 const w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
 b.write(byteOrder,0,"ascii");w16(2,42);w32(4,8);
 // GPS is visited first; the root's next-IFD link reaches the same offset
 // later with the ordinary metadata role.
 w16(8,1);w16(10,0x8825);w16(12,4);w32(14,1);w32(18,gpsOffset);w32(22,gpsOffset);
 w16(gpsOffset,1);w16(gpsOffset+2,0x001b);w16(gpsOffset+4,7);
 w32(gpsOffset+6,field.length);w32(gpsOffset+10,dataOffset);w32(gpsOffset+14,0);
 field.copy(b,dataOffset);
 return b;
}

function makeTiffFields(fields) {
 const tableEnd=8+2+fields.length*12+4,parts=[],entries=[];
 let offset=tableEnd;
 for(const field of fields){
  const data=Buffer.from(field.data),entry={...field,data};
  if(data.length>4){entry.offset=offset;parts.push(data);offset+=data.length;}
  entries.push(entry);
 }
 const tiff=Buffer.alloc(offset);tiff.write("II",0,"ascii");tiff.writeUInt16LE(42,2);tiff.writeUInt32LE(8,4);
 tiff.writeUInt16LE(entries.length,8);
 entries.forEach((entry,i)=>{
  const p=10+i*12;tiff.writeUInt16LE(entry.tag,p);tiff.writeUInt16LE(entry.type,p+2);
  tiff.writeUInt32LE(entry.data.length,p+4);
  if(entry.offset===undefined)entry.data.copy(tiff,p+8);
  else tiff.writeUInt32LE(entry.offset,p+8);
 });
 let p=tableEnd;for(const part of parts){part.copy(tiff,p);p+=part.length;}
 return tiff;
}

function makeTiffSubIfdFixture({byteOrder="II",pointerType=4,hidden=false,cycle=false,subIfdCount=1}={}) {
 const little=byteOrder==="II",b=Buffer.alloc(256);
 const w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p);
 const w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
 b.write(byteOrder,0,"ascii");w16(2,42);w32(4,8);
 const root=8,rootEntry=10,rootEnd=26,child=cycle?26:34;
 w16(root,1);w16(rootEntry,0x014a);w16(rootEntry+2,pointerType);w32(rootEntry+4,subIfdCount);
 if(subIfdCount===1)w32(rootEntry+8,child);
 else {w32(rootEntry+8,rootEnd);for(let i=0;i<subIfdCount;i++)w32(rootEnd+i*4,child+i*18);}
 w32(22,0);
 if(cycle){
  w16(child,1);w16(child+2,0x014a);w16(child+4,4);w32(child+6,1);w32(child+10,root);w32(child+14,0);
 }else{
  for(let i=0;i<subIfdCount;i++){
   const at=child+i*18;
   w16(at,1);w16(at+2,0x9c9c);w16(at+4,1);
   const text=Buffer.from(hidden?"Visible "+String.fromCodePoint(0x200b):"Visible","utf16le");
   w32(at+6,text.length);w32(at+10,child+subIfdCount*18+i*text.length);w32(at+14,0);
   text.copy(b,child+subIfdCount*18+i*text.length);
  }
 }
 return b.subarray(0,cycle?child+18:child+subIfdCount*18+subIfdCount*Buffer.from(hidden?"Visible "+String.fromCodePoint(0x200b):"Visible","utf16le").length);
}
function makeTiffSharedSubIfdFixture({byteOrder="II",hidden=true}={}) {
 const little=byteOrder==="II",b=Buffer.alloc(128);
 const w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p);
 const w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
 b.write(byteOrder,0,"ascii");w16(2,42);w32(4,8);
 // Root points to two child IFDs through an external offset array.
 w16(8,1);w16(10,0x014a);w16(12,4);w32(14,2);w32(18,26);w32(22,0);
 w32(26,34);w32(30,52);
 // Both child IFDs point to the same grandchild IFD.
 for(const at of [34,52]){
  w16(at,1);w16(at+2,0x014a);w16(at+4,4);w32(at+6,1);w32(at+10,70);w32(at+14,0);
 }
 const value=Buffer.from(hidden?"Visible "+String.fromCodePoint(0x200b):"Visible","utf16le");
 w16(70,1);w16(72,0x9c9c);w16(74,1);w32(76,value.length);w32(80,88);w32(84,0);value.copy(b,88);
 return b.subarray(0,88+value.length);
}
function makeTiffSubIfdChain(depth,{byteOrder="II"}={}) {
 const little=byteOrder==="II",w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p),w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
 const b=Buffer.alloc(8+depth*18+64);b.write(byteOrder,0,"ascii");w16(2,42);w32(4,8);
 for(let i=0;i<depth;i++){
  const at=8+i*18;w16(at,1);
  if(i===depth-1){const txt=Buffer.from("Visible","utf16le");w16(at+2,0x9c9c);w16(at+4,1);w32(at+6,txt.length);w32(at+10,8+depth*18);w32(at+14,0);txt.copy(b,8+depth*18);}
  else {w16(at+2,0x014a);w16(at+4,4);w32(at+6,1);w32(at+10,at+18);w32(at+14,0);}
 }
 return b.subarray(0,8+depth*18+Buffer.from("Visible","utf16le").length);
}

function makeTiffTextField(tag,type,fieldBytes) {
  const inline=fieldBytes.length<=4, dataOffset=26;
  const b=Buffer.alloc(inline?26:26+fieldBytes.length);
  b.write("II",0,"ascii");b.writeUInt16LE(42,2);b.writeUInt32LE(8,4);
  b.writeUInt16LE(1,8);b.writeUInt16LE(tag,10);b.writeUInt16LE(type,12);
  b.writeUInt32LE(fieldBytes.length,14);b.writeUInt32LE(inline?0:dataOffset,18);b.writeUInt32LE(0,22);
  fieldBytes.copy(b,inline?18:dataOffset);return b;
}

function makeIccMlucRecords(records, options={}) {
  const recordEnd=16+records.length*12,stored=new Map(),parts=[],entries=[];
  let offset=recordEnd;
  for(const record of records){
    const key=record.storageKey??Symbol();
    let storedText=stored.get(key);
    if(!storedText){
      const le=Buffer.from(record.text??"","utf16le"),be=Buffer.alloc(le.length);
      for(let i=0;i<le.length;i+=2){be[i]=le[i+1];be[i+1]=le[i];}
      storedText={offset,bytes:be};stored.set(key,storedText);parts.push(be);offset+=be.length;
    }
    entries.push({record,storedText});
  }
  const tag=Buffer.alloc(offset);
  tag.write("mluc",0,"ascii");
  if(options.reservedBytes)options.reservedBytes.copy(tag,4,0,4);
  else tag.writeUInt32BE(options.reserved??0,4);
  tag.writeUInt32BE(records.length,8);tag.writeUInt32BE(12,12);
  entries.forEach(({record,storedText},i)=>{
    const at=16+i*12;
    (record.languageBytes??Buffer.from(record.language??"en","ascii")).copy(tag,at,0,2);
    (record.countryBytes??Buffer.from(record.country??"US","ascii")).copy(tag,at+2,0,2);
    tag.writeUInt32BE(storedText.bytes.length,at+4);tag.writeUInt32BE(storedText.offset,at+8);
  });
  let p=recordEnd;
  for(const bytes of parts){bytes.copy(tag,p);p+=bytes.length;}
  const profile=Buffer.alloc(144+((tag.length+3)&~3));profile.writeUInt32BE(profile.length,0);profile.write("acsp",36,"ascii");
  profile.writeUInt32BE(1,128);profile.write("cprt",132,"ascii");profile.writeUInt32BE(144,136);profile.writeUInt32BE(tag.length,140);tag.copy(profile,144);
  return profile;
}
function makeIccMluc(hidden) {
  return makeIccMlucRecords([{language:"en",country:"US",text:hidden.toString("utf8")}]);
}

function makeIccMlucTag(records) {
  const recordEnd=16+records.length*12,parts=[],entries=[];
  let offset=recordEnd;
  for(const record of records){
    const le=Buffer.from(record.text??"","utf16le"),be=Buffer.alloc(le.length);
    for(let i=0;i<le.length;i+=2){be[i]=le[i+1];be[i+1]=le[i];}
    entries.push({record,offset,size:be.length});parts.push(be);offset+=be.length;
  }
  const tag=Buffer.alloc(offset);tag.write("mluc",0,"ascii");tag.writeUInt32BE(0,4);
  tag.writeUInt32BE(records.length,8);tag.writeUInt32BE(12,12);
  entries.forEach(({record,offset,size},i)=>{
    const p=16+i*12;Buffer.from(record.language??"en","ascii").copy(tag,p,0,2);
    Buffer.from(record.country??"US","ascii").copy(tag,p+2,0,2);
    tag.writeUInt32BE(size,p+4);tag.writeUInt32BE(offset,p+8);
  });
  let p=recordEnd;for(const part of parts){part.copy(tag,p);p+=part.length;}return tag;
}
function makeIccDescTag({ascii="Legacy",unicode="",script=Buffer.alloc(0),scriptCode=0}={}) {
  const asciiBytes=Buffer.concat([Buffer.from(ascii,"utf8"),Buffer.from([0])]);
  const unicodeBytes=utf16be(unicode);
  const tag=Buffer.alloc(12+asciiBytes.length+8+unicodeBytes.length+70);
  tag.write("desc",0,"ascii");tag.writeUInt32BE(0,4);tag.writeUInt32BE(asciiBytes.length,8);
  asciiBytes.copy(tag,12);
  const h=12+asciiBytes.length;tag.writeUInt32BE(0,h);tag.writeUInt32BE(unicode.length,h+4);
  unicodeBytes.copy(tag,h+8);
  const tail=h+8+unicodeBytes.length;tag.writeUInt16BE(scriptCode,tail);
  const scriptBytes=Buffer.isBuffer(script)?script:Buffer.from(script,"utf8");
  tag[tail+2]=Math.min(scriptBytes.length,67);scriptBytes.copy(tag,tail+3,0,67);
  return tag;
}
function makeIccProfileWithTags(entries) {
 const tableEnd=132+entries.length*12;
 let offset=tableEnd;
 const shared=new Map();
 const locations=entries.map(entry=>{
  const key=entry.sharedKey??Symbol();
  if(shared.has(key)){
   const prior=shared.get(key);
   return {...entry,offset:prior.offset};
  }
  offset=(offset+3)&~3;
  const result={...entry,offset};
  offset+=entry.tag.length;
  offset=(offset+3)&~3;
  shared.set(key,result);
  return result;
 });
 const profile=Buffer.alloc(offset);profile.writeUInt32BE(profile.length,0);
 profile.write("acsp",36,"ascii");profile.writeUInt32BE(entries.length,128);
 locations.forEach((entry,i)=>{
  const p=132+i*12;profile.write(entry.signature,p,"ascii");
  profile.writeUInt32BE(entry.offset,p+4);profile.writeUInt32BE(entry.tag.length,p+8);
  entry.tag.copy(profile,entry.offset);
 });
 return profile;
}
function makeIccProfile(signature,tag) {
  const paddedLength=(tag.length+3)&~3;
  const profile=Buffer.alloc(144+paddedLength);profile.writeUInt32BE(profile.length,0);
  profile.write("acsp",36,"ascii");profile.writeUInt32BE(1,128);
  profile.write(signature,132,"ascii");profile.writeUInt32BE(144,136);
  profile.writeUInt32BE(tag.length,140);tag.copy(profile,144);return profile;
}
function utf16be(text) {
  const le=Buffer.from(text,"utf16le"),be=Buffer.alloc(le.length);
  for(let i=0;i<le.length;i+=2){be[i]=le[i+1];be[i+1]=le[i];}return be;
}
function padIccElement(bytes) {
  const size=(bytes.length+3)&~3;
  return size===bytes.length?bytes:Buffer.concat([bytes,Buffer.alloc(size-bytes.length)]);
}
function makeIccPseqTag(entries) {
  const parts=[Buffer.alloc(12)];
  parts[0].write("pseq",0,"ascii");parts[0].writeUInt32BE(entries.length,8);
  for(const entry of entries){
    const fixed=Buffer.alloc(20);fixed.write(entry.manufacturer??"TEST",0,"ascii");fixed.write(entry.model??"MODL",4,"ascii");fixed.write(entry.technology??"",16,"ascii");
    const manufacturer=entry.manufacturerDescription??makeIccMlucTag([]),model=entry.modelDescription??makeIccMlucTag([]);
    parts.push(fixed,manufacturer.subarray(0,4).toString("ascii")==="desc"?manufacturer:padIccElement(manufacturer),model.subarray(0,4).toString("ascii")==="desc"?model:padIccElement(model));
  }
  return Buffer.concat(parts);
}
function makeIccPsidTag(entries) {
  const tableEnd=12+entries.length*8,parts=[],offsets=[],shared=new Map();
  let offset=tableEnd;
  for(const entry of entries){
    const key=entry.sharedKey??Symbol();
    if(shared.has(key)){offsets.push(shared.get(key));continue;}
    const mluc=padIccElement(entry.description??makeIccMlucTag([]));
    const id=entry.profileId??Buffer.alloc(16);
    const record=Buffer.concat([id,mluc]);
    offsets.push(offset);shared.set(key,offset);parts.push(record);offset+=record.length;
  }
  const header=Buffer.alloc(tableEnd);header.write("psid",0,"ascii");header.writeUInt32BE(entries.length,8);
  offsets.forEach((at,i)=>header.writeUInt32BE(at,12+i*8));
  return Buffer.concat([header,...parts]);
}
function makeIccDictTag(records) {
  const recordSize=records.some(r=>r.displayName||r.displayValue)?32:16;
  const storageStart=16+records.length*recordSize,parts=[],entries=[];
  let offset=storageStart;
  const append=bytes=>{
    const pad=(4-(offset%4))%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad;}
    const at=offset;parts.push(bytes);offset+=bytes.length;return [at,bytes.length];
  };
  for(const record of records){
    const fields=[append(utf16be(record.name)),append(utf16be(record.value??""))];
    if(recordSize===32){
      fields.push(record.displayName?append(record.displayName):[0,0]);
      fields.push(record.displayValue?append(record.displayValue):[0,0]);
    }
    entries.push(fields);
  }
  const tag=Buffer.alloc(offset);tag.write("dict",0,"ascii");tag.writeUInt32BE(0,4);
  tag.writeUInt32BE(records.length,8);tag.writeUInt32BE(recordSize,12);
  entries.forEach((fields,i)=>fields.forEach(([at,size],j)=>{
    tag.writeUInt32BE(at,16+i*recordSize+j*8);tag.writeUInt32BE(size,20+i*recordSize+j*8);
  }));
  let p=storageStart;for(const part of parts){part.copy(tag,p);p+=part.length;}return tag;
}
function makeIccNcl2Tag({prefix="Brand",suffix="",name="Color",names=[],count=1,deviceCoordinates=0,coordinateBytes=null}={}) {
  // ICC.1:2022 Table 66: 84-byte fixed header, then 32-byte root
  // name + 6 PCS-coordinate bytes + optional 16-bit device coordinates.
  const tag=Buffer.alloc(84+count*(38+2*deviceCoordinates));
  tag.write("ncl2",0,"ascii");tag.writeUInt32BE(0,4);tag.writeUInt32BE(0,8);
  tag.writeUInt32BE(count,12);tag.writeUInt32BE(deviceCoordinates,16);
  const writeName=(text,at)=>Buffer.from(text,"ascii").copy(tag,at,0,Math.min(31,text.length));
  writeName(prefix,20);writeName(suffix,52);
  let p=84;
  for(let i=0;i<count;i++){
    writeName(names[i]??name,p);
    for(let j=0;j<3;j++)tag.writeUInt16BE(0x1234+j,p+32+j*2);
    for(let j=0;j<deviceCoordinates;j++)tag.writeUInt16BE(0x4000+j,p+38+j*2);
    if(coordinateBytes)Buffer.from(coordinateBytes).copy(tag,p+32,0,Math.min(coordinateBytes.length,6+2*deviceCoordinates));
    p+=38+2*deviceCoordinates;
  }
  return tag;
}
function wrapIccInPng(profile) {
  return makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(profile)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
}
function makeIccDesc(ascii,unicode,scriptBytes=Buffer.alloc(67)) {
  const asciiBytes=Buffer.from(ascii+"\0","ascii");
  const unicodeLe=Buffer.from(unicode,"utf16le"),unicodeBe=Buffer.alloc(unicodeLe.length);
  for(let i=0;i<unicodeLe.length;i+=2){unicodeBe[i]=unicodeLe[i+1];unicodeBe[i+1]=unicodeLe[i];}
  const tag=Buffer.alloc(20+asciiBytes.length+unicodeBe.length+70);
  tag.write("desc",0,"ascii");tag.writeUInt32BE(asciiBytes.length,8);asciiBytes.copy(tag,12);
  const u=12+asciiBytes.length;tag.writeUInt32BE(0x656e5553,u);tag.writeUInt32BE(unicode.length,u+4);unicodeBe.copy(tag,u+8);scriptBytes.copy(tag,u+8+unicodeBe.length+3,0,67);
  const profile=Buffer.alloc(144+((tag.length+3)&~3));profile.writeUInt32BE(profile.length,0);profile.write("acsp",36,"ascii");
  profile.writeUInt32BE(1,128);profile.write("desc",132,"ascii");profile.writeUInt32BE(144,136);profile.writeUInt32BE(tag.length,140);tag.copy(profile,144);
  return profile;
}
function makeGifApplication(app,data) {
  const h=Buffer.from(app,"ascii"),parts=[];for(let p=0;p<data.length;p+=255){const b=data.subarray(p,p+255);parts.push(Buffer.from([b.length]),b);}parts.push(Buffer.from([0]));
  return Buffer.concat([Buffer.from("GIF89a"),Buffer.from([1,0,1,0,0,0,0,0x21,0xff,h.length]),h,...parts,Buffer.from([0x3b])]);
}

function jpegSegment(marker,payload) {
  const head=Buffer.alloc(4);head[0]=0xff;head[1]=marker;head.writeUInt16BE(payload.length+2,2);
  return Buffer.concat([head,payload]);
}

test("accepts ordinary ASCII, international text, tabs, CRLF, and valid emoji/text presentation sequences", () => {
  assert.deepEqual(scanText("Hello — Ελληνικά — 日本語 — ⚙️ ⚙︎\tvalue\r\nnext", "sample.txt"), []);
});

test("rejects zero-width spaces, joiners, and bidi formatting controls", () => {
  for (const cp of [0x200b, 0x200c, 0x200d, 0x202e, 0x2066, 0x2069]) {
    const findings = scanText("safe" + String.fromCodePoint(cp) + "text", "sample.js");
    assert.equal(findings.length, 1);
    assert.equal(findings[0].codePoint, "U+" + cp.toString(16).toUpperCase().padStart(4, "0"));
    assert.equal(findings[0].line, 1);
    assert.equal(findings[0].column, 5);
  }
});

test("rejects Unicode Tag characters used by ASCII smuggling", () => {
  const tag = String.fromCodePoint(0xe0061);
  assert.deepEqual(scanText("visible" + tag + "hidden", "prompt.md").map((x) => x.codePoint), ["U+E0061"]);
});

test("rejects Default_Ignorable_Code_Point characters beyond General_Category Cf", () => {
  for (const cp of [0x034f, 0x115f, 0x1160, 0x17b4, 0x17b5, 0x180b, 0x180e, 0x2800, 0x3164, 0xfe00, 0xe0100]) {
    assert.equal(scanText(String.fromCodePoint(cp), "sample.txt").length, 1, cp.toString(16));
  }
  for (const cp of [0xfe0e, 0xfe0f]) assert.equal(scanText(String.fromCodePoint(cp), "emoji.txt").length, 1);
});

test("pins the complete Unicode Emoji 18.0.0 variation-base projection by SHA-256", () => {
  const dataPath = path.join(__dirname, "../tools/data/emoji-variation-bases-18.0.0.txt");
  const rawData = fs.readFileSync(dataPath, "utf8");
  assert.equal(
    crypto.createHash("sha256").update(rawData, "utf8").digest("hex"),
    "9da2efb70e43e9fa3705e98a9624827564fc2f0f92922a18ba25a61750ca0c52"
  );
  assert.equal(loadEmojiVariationBases(rawData).size, 371);

  // A same-size substitution must fail too; count and sentinel checks alone
  // would not detect a changed allowlist with the same number of bases.
  const tampered = rawData.replace("0023\n", "0024\n");
  assert.notEqual(tampered, rawData);
  assert.throws(() => loadEmojiVariationBases(tampered), /SHA-256 mismatch/);
  assert.throws(() => loadEmojiVariationBases(rawData + "# changed\n"), /SHA-256 mismatch/);
});

test("rejects variation selectors outside recognized emoji presentation sequences", () => {
  const textSelector = String.fromCodePoint(0xfe0e);
  const emojiSelector = String.fromCodePoint(0xfe0f);
  for (const [label, value] of [
    ["identifier", "const secret" + textSelector + "Name = 1;"],
    ["comment", "// trusted" + emojiSelector + " hidden"],
    ["unknown base", "A" + emojiSelector],
    ["repeated selector", "⚙️" + emojiSelector]
  ]) {
    assert.ok(scanText(value, label + ".js").some(x => x.codePoint === (value.includes(textSelector) ? "U+FE0E" : "U+FE0F")), label);
  }
  assert.deepEqual(scanText("⚙️ and ⚙︎", "valid-emoji.txt"), []);
  // Build selectors from code points so the source guard does not mistake its own
  // adversarial test vectors for unreviewed invisible characters.
  const sequence = (...codePoints) => String.fromCodePoint(...codePoints);
  for (const value of [
    sequence(0x0031, 0xfe0f, 0x20e3), sequence(0x0023, 0xfe0f, 0x20e3),
    sequence(0x00a9, 0xfe0f), sequence(0x2122, 0xfe0e),
    sequence(0x1f004, 0xfe0f), sequence(0x1f004, 0xfe0e),
    sequence(0x1f004, 0xfe0f) + " " + sequence(0x0031, 0xfe0f, 0x20e3)
  ]) {
    assert.deepEqual(scanText(value, "unicode-16-valid-emoji.txt"), [], value);
  }
  for (const value of [
    sequence(0x1f680, 0xfe0f), sequence(0x0041, 0xfe0f),
    sequence(0x1f004, 0xfe0f, 0xfe0f), sequence(0x0031, 0xfe0f, 0x20e3, 0xfe0f), sequence(0x2756, 0xfe0f)
  ]) {
    assert.ok(scanText(value, "unicode-16-invalid-emoji.txt").some(x => x.codePoint === "U+FE0F"), value);
  }
  assert.equal(scanFilename("folder/emoji" + emojiSelector + ".js").length, 1);
  assert.equal(scanFilename("folder/emoji" + textSelector + ".js").length, 1);
});

test("allows only the exact documented database marker on its allowlisted line", () => {
  const marker = String.fromCodePoint(0x2063);
  assert.deepEqual(scanText('  const DB_MARK = "' + marker + 'db1:";', "src/lainRecovery.js"), []);
  assert.equal(scanText('  const DB_MARK = "' + marker + 'db1:"; extra', "src/lainRecovery.js").length, 1);
  assert.equal(scanText('  const DB_MARK = "' + marker + 'db1:";', "unapproved.js").length, 1);
  assert.equal(scanText('  const DB_MARK = "' + marker + 'other:";', "src/lainRecovery.js").length, 1);
});

test("reports line and Unicode code-point column for multiline input", () => {
  const findings = scanText("first\n🙂" + String.fromCodePoint(0x200b) + "last", "sample.txt");
  assert.deepEqual(findings, [{ file: "sample.txt", line: 2, column: 2, codePoint: "U+200B" }]);
});

test("rejects embedded C0/C1 controls but preserves tabs and CRLF line endings", () => {
  for (const cp of [0x0001, 0x0008, 0x000d, 0x001b, 0x007f, 0x0085, 0x009f]) {
    const findings = scanText("left" + String.fromCodePoint(cp) + "right", "controls.txt");
    assert.equal(findings.length, 1, cp.toString(16));
    assert.equal(findings[0].codePoint, "U+" + cp.toString(16).toUpperCase().padStart(4, "0"));
  }
  assert.deepEqual(scanText("first\r\nsecond\tvalue", "crlf.txt"), []);
  assert.deepEqual(scanText("safe\r", "lone-cr.txt").map((item) => item.codePoint), ["U+000D"]);
  assert.deepEqual(scanText("safe\r\n", "crlf-final.txt"), []);
});

test("scans generated PDF.js worker for invisible Unicode while tolerating embedded font control bytes", () => {
  const payload = String.fromCodePoint(0x001b) + String.fromCodePoint(0x0004) + String.fromCodePoint(0x200b);
  assert.deepEqual(scanText(payload, "lainpdf.worker.mjs").map((item) => item.codePoint), ["U+200B"]);
  assert.deepEqual(scanText(String.fromCodePoint(0x001b), "other-worker.mjs").map((item) => item.codePoint), ["U+001B"]);
});

test("scans filenames for invisible, formatting, and control characters", () => {
  const hidden = scanFilename("folder/name" + String.fromCodePoint(0x202e) + ".js");
  assert.equal(hidden.length, 1);
  assert.equal(hidden[0].codePoint, "U+202E");
  assert.equal(hidden[0].line, 0);
  const control = scanFilename("folder/" + String.fromCodePoint(0x001b) + "name.js");
  assert.equal(control.length, 1);
  assert.equal(control[0].codePoint, "U+001B");
});

test("repository scan checks symlink targets without following them, including dangling links", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "unicode-symlink-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q"], { cwd: root });
  const hiddenTarget = "missing-" + String.fromCodePoint(0x200b) + ".txt";
  fs.symlinkSync(hiddenTarget, path.join(root, "hidden-link.png"));
  fs.symlinkSync("does-not-exist.txt", path.join(root, "dangling-link"));
  execFileSync("git", ["add", "--all"], { cwd: root });
  const result = scanRepository(root);
  assert.ok(result.findings.some((item) =>
    item.file === "hidden-link.png (symlink target)" && item.codePoint === "U+200B"
  ));
  assert.equal(result.findings.some((item) => item.file === "dangling-link"), false);
  assert.equal(result.scanned, 2);
});

test("repository scan catches NUL bytes, BOMs, invalid UTF-8, deceptive filenames, and text disguised as binary", (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "unicode-guard-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q"], { cwd: root });
  fs.writeFileSync(path.join(root, "nul.txt"), Buffer.from([0x61, 0x00, 0xe2, 0x80, 0x8b, 0x62]));
  fs.writeFileSync(path.join(root, "bom.txt"), Buffer.from([0xef, 0xbb, 0xbf, 0x61]));
  fs.writeFileSync(path.join(root, "invalid.txt"), Buffer.from([0xff, 0xfe]));
  fs.writeFileSync(path.join(root, "image.png"), Buffer.from([0x00, 0xff, 0x00]));
  fs.writeFileSync(path.join(root, "payload.png"), "plain text " + String.fromCodePoint(0x200b));
  const realPng = makePng([["IHDR", Buffer.alloc(13)], ["IDAT", Buffer.from([0])], ["IEND", Buffer.alloc(0)]]);
  fs.writeFileSync(path.join(root, "real-image.png"), realPng);
  const hiddenUtf8 = Buffer.concat([
    Buffer.from([0xff, 0x00]),
    Buffer.from(String.fromCodePoint(0x200b), "utf8"),
    Buffer.from([0xfe, 0x80])
  ]);
  // Place the UTF-8 sequence directly beside non-text binary bytes: no
  // printable-ASCII context is present before or after the hidden character.
  // Plausible signatures with hidden Unicode embedded in the binary payload.
  const jpegComment = Buffer.alloc(4 + hiddenUtf8.length);
  jpegComment.set([0xff, 0xfe, 0x00, hiddenUtf8.length + 2], 0);
  hiddenUtf8.copy(jpegComment, 4);
  fs.writeFileSync(path.join(root, "payload.jpg"), Buffer.concat([Buffer.from([0xff, 0xd8]), jpegComment, Buffer.from([0xff, 0xda, 0x00, 0x02, 0xff, 0x00, 0xff, 0xd9])]));
  // Incidental UTF-8-shaped bytes in JPEG image data are not text metadata.
  fs.writeFileSync(path.join(root, "photo-data.jpg"), Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02]), hiddenUtf8, Buffer.from([0xff, 0xd9])]));
  fs.writeFileSync(path.join(root, "payload.gif"), Buffer.concat([
    Buffer.from("GIF89a"), Buffer.from([0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x21, 0xfe, hiddenUtf8.length]), hiddenUtf8, Buffer.from([0x00, 0x3b])
  ]));
  // Image-data sub-blocks are binary and must not trigger on incidental byte patterns.
  fs.writeFileSync(path.join(root, "photo-data.gif"), Buffer.concat([
    Buffer.from("GIF89a"), Buffer.from([0x01, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x2c]),
    Buffer.from([0, 0, 0, 0, 1, 0, 1, 0, 0, 2, hiddenUtf8.length]), hiddenUtf8, Buffer.from([0, 0x3b])
  ]));
  fs.writeFileSync(path.join(root, "payload.pdf"), Buffer.concat([
    Buffer.from("%PDF-1.7\n1 0 obj << /Title ("), hiddenUtf8, Buffer.from(") >> endobj\n%%EOF\n")
  ]));
  fs.writeFileSync(path.join(root, "stream-data.pdf"), Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length " + hiddenUtf8.length + " >>\nstream\n"), hiddenUtf8, Buffer.from("\nendstream\n%%EOF\n")
  ]));
  fs.writeFileSync(path.join(root, "payload.zip"), makeZip(
    Buffer.from(String.fromCodePoint(0x200b), "utf8"), Buffer.from("compressed entry"),
    { flags: 0x0800, method: 8, descriptor: true }
  ));
  fs.writeFileSync(path.join(root, "archive-data.zip"), makeZip(
    Buffer.from("x"), hiddenUtf8, { flags: 0x0800, method: 0 }
  ));
  // A magic prefix plus appended UTF-8 payload is not a structurally valid PNG.
  fs.writeFileSync(path.join(root, "spoofed-image.png"), Buffer.concat([realPng, Buffer.from("metadata " + String.fromCodePoint(0x200b))]));
  const deceptiveName = "hidden" + String.fromCodePoint(0x200b) + ".txt";
  fs.writeFileSync(path.join(root, deceptiveName), "ordinary text");
  execFileSync("git", ["add", "--all"], { cwd: root });
  const result = scanRepository(root);
  const codes = result.findings.map((item) => item.codePoint);
  assert.ok(codes.includes("NUL_BYTE"));
  assert.ok(codes.includes("U+200B"));
  assert.ok(codes.includes("U+FEFF"));
  assert.ok(codes.includes("INVALID_UTF8"));
  assert.ok(result.findings.some((item) => item.file === deceptiveName && item.codePoint === "U+200B"));
  assert.ok(result.findings.some((item) => item.file === "payload.png" && item.codePoint === "U+200B"));
  assert.ok(result.findings.some((item) => item.file === "spoofed-image.png" && item.codePoint === "U+200B"));
  for (const file of ["payload.jpg", "payload.gif", "payload.pdf", "payload.zip"]) {
    assert.ok(result.findings.some((item) => item.file === file && item.codePoint === "U+200B"), file);
  }
  assert.equal(result.findings.some((item) => item.file === "real-image.png" && item.codePoint === "INVALID_UTF8"), false);
  for (const file of ["photo-data.jpg", "photo-data.gif", "stream-data.pdf", "archive-data.zip"]) {
    assert.equal(result.findings.some((item) => item.file === file && item.codePoint === "U+200B"), false, file);
  }
  assert.equal(result.skippedBinary, 9);
});


test("PNG scans compressed zTXt and iTXt text and rejects corrupt chunk CRCs", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const ztxt=Buffer.concat([Buffer.from("Comment\0\0","binary"),zlib.deflateSync(hidden)]);
  const itxt=Buffer.concat([Buffer.from("Comment\0\x01\x00\0\0","binary"),zlib.deflateSync(hidden)]);
  for(const [name,data] of [["zTXt",ztxt],["iTXt",itxt]]) {
    const png=makePng([["IHDR",Buffer.alloc(13)],["IDAT",Buffer.from([0])],[name,data],["IEND",Buffer.alloc(0)]]);
    assert.ok(scanBinaryUnicode(png,name+".png",".png").some(x=>x.codePoint==="U+200B"),name);
  }
  const bad=makePng([["IHDR",Buffer.alloc(13)],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
  bad[bad.length-1]^=1;
  assert.ok(scanBinaryUnicode(bad,"bad.png",".png").some(x=>x.codePoint==="PNG_CRC_MISMATCH"));
});

test("PNG never joins UTF-8 bytes across text and image-data chunk boundaries", () => {
  const png=makePng([
    ["IHDR",Buffer.alloc(13)],
    ["tEXt",Buffer.concat([Buffer.from("K\0"),Buffer.from([0xe2,0x80])])],
    ["IDAT",Buffer.from([0x8b])],
    ["IEND",Buffer.alloc(0)]
  ]);
  assert.equal(scanBinaryUnicode(png,"split.png",".png").some(x=>x.codePoint==="U+200B"),false);
});

test("GIF scans plain-text extension data and reconstructs UTF-8 split across sub-blocks", () => {
  const utf8=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const gif=Buffer.concat([
    Buffer.from("GIF89a"),Buffer.from([1,0,1,0,0,0,0]),
    Buffer.from([0x21,0x01,0x0c]),Buffer.alloc(12),
    Buffer.from([1,utf8[0],2,utf8[1],utf8[2],0,0x3b])
  ]);
  assert.ok(scanBinaryUnicode(gif,"plain-text.gif",".gif").some(x=>x.codePoint==="U+200B"));
  const afterText=Buffer.concat([
    Buffer.from("GIF89a"),Buffer.from([1,0,1,0,0,0,0]),
    Buffer.from([0x21,0x01,0x0c]),Buffer.alloc(12),Buffer.from([1,0x41,0]),
    Buffer.from([0x21,0xfe,utf8.length]),utf8,Buffer.from([0,0x3b])
  ]);
  assert.ok(scanBinaryUnicode(afterText,"comment-after-plain-text.gif",".gif").some(x=>x.codePoint==="U+200B"));
});

test("JPEG scans EXIF UserComment and XMP while ignoring image entropy bytes", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const tiff=Buffer.alloc(44+8+hidden.length);
  tiff.write("II",0,"ascii");tiff.writeUInt16LE(42,2);tiff.writeUInt32LE(8,4);
  tiff.writeUInt16LE(1,8);tiff.writeUInt16LE(0x8769,10);tiff.writeUInt16LE(4,12);
  tiff.writeUInt32LE(1,14);tiff.writeUInt32LE(26,18);
  tiff.writeUInt16LE(1,26);tiff.writeUInt16LE(0x9286,28);tiff.writeUInt16LE(7,30);
  tiff.writeUInt32LE(8+hidden.length,32);tiff.writeUInt32LE(44,36);
  Buffer.concat([Buffer.from("ASCII\0\0\0"),hidden]).copy(tiff,44);
  const exif=Buffer.concat([Buffer.from("Exif\0\0"),tiff]);
  const jpeg=Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe1,exif),Buffer.from([0xff,0xda,0,2]),Buffer.from([0xff,0x00]),Buffer.from([0xff,0xd9])]);
  assert.ok(scanBinaryUnicode(jpeg,"exif.jpg",".jpg").some(x=>x.codePoint==="U+200B"));
});

test("PDF skips length-delimited streams, scans Flate-compressed XMP, and does not mistake literal 'stream' for a stream", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const compressed=zlib.deflateSync(hidden);
  const pdf=Buffer.concat([
    Buffer.from("%PDF-1.7\n/Title (the word stream is literal)\n"),
    Buffer.from("<< /Type /Metadata /Subtype /XML /Filter /FlateDecode /Length "+compressed.length+" >>\nstream\n"),
    compressed,Buffer.from("\nendstream\n%%EOF\n")
  ]);
  assert.ok(scanBinaryUnicode(pdf,"metadata.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
  const image=Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length "+hidden.length+" >>\nstream\n"),
    hidden,Buffer.from("\nendstream\n/Title (visible)\n%%EOF\n")
  ]);
  assert.equal(scanBinaryUnicode(image,"image-stream.pdf",".pdf").some(x=>x.codePoint==="U+200B"),false);
});

test("ZIP inspects UTF-8 central/local names across Deflate and data descriptors", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const zip=makeZip(hidden,Buffer.from("payload"),{flags:0x0800,method:8,descriptor:true});
  assert.ok(scanBinaryUnicode(zip,"compressed.zip",".zip").some(x=>x.codePoint==="U+200B"));
  const multi=makeZipEntries([
    {name:Buffer.from("first.txt"),data:Buffer.from("ordinary"),method:8},
    {name:hidden,data:Buffer.from("second"),method:0}
  ]);
  assert.ok(scanBinaryUnicode(multi,"later-entry.zip",".zip").some(x=>x.codePoint==="U+200B"));
  const malformed=zip.subarray(0,zip.length-10);
  assert.ok(scanBinaryUnicode(malformed,"truncated.zip",".zip").some(x=>x.codePoint==="MALFORMED_ZIP_EOCD"));
});

test("ZIP scans stored and Deflate entry contents and rejects corrupt or unsupported payloads", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  for(const method of [0,8]) {
    const zip=makeZip(Buffer.from("entry.txt"),Buffer.concat([Buffer.from("ordinary text "),hidden]),{flags:0x0800,method});
    assert.ok(scanBinaryUnicode(zip,"hidden-entry-"+method+".zip",".zip").some(x=>x.codePoint==="U+200B"),
      "entry contents must be scanned for compression method "+method);
  }
  const corrupt=makeZip(Buffer.from("entry.txt"),Buffer.from("clean text"),{flags:0,method:8});
  const eocd=corrupt.length-22,central=corrupt.readUInt32LE(eocd+16);
  const wrongCrc=corrupt.readUInt32LE(central+16)^1;
  corrupt.writeUInt32LE(wrongCrc,central+16);
  const local=corrupt.readUInt32LE(central+42);
  corrupt.writeUInt32LE(wrongCrc,local+14);
  assert.ok(scanBinaryUnicode(corrupt,"bad-entry-crc.zip",".zip").some(x=>x.codePoint==="ZIP_ENTRY_SIZE_OR_CRC_MISMATCH"));

  const unsupported=makeZip(Buffer.from("entry.txt"),Buffer.from("opaque"),{flags:0,method:12});
  assert.ok(scanBinaryUnicode(unsupported,"unsupported-method.zip",".zip").some(x=>x.codePoint==="UNSUPPORTED_ZIP_COMPRESSION_METHOD"));
});

test("ZIP bounds decompressed entry output per entry and across the archive", () => {
  const perEntry=makeZip(Buffer.from("large.txt"),Buffer.alloc(4*1024*1024+1,0x41),{flags:0,method:8});
  assert.ok(scanBinaryUnicode(perEntry,"oversized-entry.zip",".zip").some(x=>x.codePoint==="ZIP_DECOMPRESSED_TEXT_BUDGET_EXCEEDED"));

  const multi=makeZipEntries([
    {name:Buffer.from("one.txt"),data:Buffer.alloc(3*1024*1024,0x41),method:8},
    {name:Buffer.from("two.txt"),data:Buffer.alloc(3*1024*1024,0x42),method:8},
    {name:Buffer.from("three.txt"),data:Buffer.alloc(3*1024*1024,0x43),method:8},
    {name:Buffer.from("four.txt"),data:Buffer.alloc(3*1024*1024,0x44),method:8},
    {name:Buffer.from("five.txt"),data:Buffer.alloc(3*1024*1024,0x45),method:8},
    {name:Buffer.from("six.txt"),data:Buffer.concat([Buffer.alloc(1024*1024,0x46),Buffer.from(String.fromCodePoint(0x200b),"utf8")]),method:8}
  ]);
  assert.ok(scanBinaryUnicode(multi,"aggregate-oversized.zip",".zip").some(x=>x.codePoint==="ZIP_DECOMPRESSED_TEXT_BUDGET_EXCEEDED"));
});

test("binary formats without a metadata parser fail closed instead of being silently skipped", () => {
  const webp=Buffer.from("RIFFxxxxWEBPdata");
  assert.ok(scanBinaryUnicode(webp,"unparsed.webp",".webp").some(x=>x.codePoint==="UNSCANNED_BINARY_FORMAT"));
});


test("ZIP rejects duplicate Unicode Path and Unicode Comment extra fields instead of allowing overwrite", () => {
  const rawName=Buffer.from("entry.txt");
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const benign=Buffer.from("ordinary");
  const unicodeExtra=(id,raw,value)=>{
    const field=Buffer.alloc(9+value.length);
    field.writeUInt16LE(id,0);field.writeUInt16LE(5+value.length,2);
    field[4]=1;field.writeUInt32LE(testCrc32(raw),5);value.copy(field,9);
    return field;
  };
  const duplicatePath=Buffer.concat([
    unicodeExtra(0x7075,rawName,hidden),
    unicodeExtra(0x7075,rawName,benign)
  ]);
  const pathZip=makeZip(rawName,Buffer.from("data"),{flags:0,extra:duplicatePath});
  assert.ok(scanBinaryUnicode(pathZip,"duplicate-unicode-path.zip",".zip")
    .some(x=>x.codePoint==="MALFORMED_ZIP_EXTRA_FIELD"));

  const rawComment=Buffer.from("");
  const duplicateComment=Buffer.concat([
    unicodeExtra(0x6375,rawComment,hidden),
    unicodeExtra(0x6375,rawComment,benign)
  ]);
  const commentZip=makeZip(rawName,Buffer.from("data"),{flags:0,extra:duplicateComment});
  assert.ok(scanBinaryUnicode(commentZip,"duplicate-unicode-comment.zip",".zip")
    .some(x=>x.codePoint==="MALFORMED_ZIP_EXTRA_FIELD"));
});

test("ZIP scans CRC-validated Unicode Path extra fields even without the UTF-8 flag", () => {
  const rawName=Buffer.from("entry.txt");
  const unicode=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const extra=Buffer.alloc(4+5+unicode.length);
  extra.writeUInt16LE(0x7075,0);extra.writeUInt16LE(5+unicode.length,2);
  extra[4]=1;extra.writeUInt32LE(testCrc32(rawName),5);unicode.copy(extra,9);
  const zip=makeZip(rawName,Buffer.from("data"),{flags:0,method:8,extra});
  assert.ok(scanBinaryUnicode(zip,"unicode-path.zip",".zip").some(x=>x.codePoint==="U+200B"));
});

test("PDF scans embedded files by declared MIME type, including nested PDFs and Flate streams", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const embedded=(payload,subtype,filter="")=>Buffer.concat([
    Buffer.from("%PDF-1.7\n1 0 obj << /Type /EmbeddedFile /Subtype /"+subtype+" /Length "+payload.length+filter+" >>\nstream\n"),
    payload,Buffer.from("\nendstream\n%%EOF\n")
  ]);
  const plain=embedded(Buffer.from("ordinary attachment text"),"text#2Fplain");
  assert.deepEqual(scanBinaryUnicode(plain,"plain-attachment.pdf",".pdf"),[]);
  const textHidden=embedded(Buffer.concat([Buffer.from("before"),hidden,Buffer.from("after")]),"text#2Fplain");
  assert.ok(scanBinaryUnicode(textHidden,"hidden-text-attachment.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
  const compressed=zlib.deflateSync(Buffer.concat([Buffer.from("before"),hidden]));
  const compressedText=embedded(compressed,"text#2Fplain"," /Filter /FlateDecode");
  assert.ok(scanBinaryUnicode(compressedText,"compressed-text-attachment.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
  const nestedPdf=Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Type /Metadata /Subtype /XML /Length "+hidden.length+" >>\nstream\n"),
    hidden,Buffer.from("\nendstream\n%%EOF\n")
  ]);
  const nested=embedded(nestedPdf,"application#2Fpdf");
  assert.ok(scanBinaryUnicode(nested,"nested-pdf-attachment.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
});

test("PDF fails closed on embedded files with unknown, missing, malformed, or unsupported encodings", () => {
  const payload=Buffer.from("ordinary payload");
  const embedded=(dict,body=payload,length=body.length)=>Buffer.concat([
    Buffer.from("%PDF-1.7\n1 0 obj << /Type /EmbeddedFile "+dict+" /Length "+length+" >>\nstream\n"),
    body,Buffer.from("\nendstream\n%%EOF\n")
  ]);
  assert.ok(scanBinaryUnicode(embedded("/Subtype /application#2Foctet-stream"),"unknown-attachment.pdf",".pdf")
    .some(x=>x.codePoint==="UNSUPPORTED_PDF_EMBEDDED_FILE_TYPE"));
  assert.ok(scanBinaryUnicode(embedded(""),"missing-attachment-type.pdf",".pdf")
    .some(x=>x.codePoint==="UNSCANNED_PDF_EMBEDDED_FILE_SUBTYPE"));
  assert.ok(scanBinaryUnicode(embedded("/Subtype /text#2Fplain",Buffer.from("oops"),3),"bad-attachment-length.pdf",".pdf")
    .some(x=>x.codePoint==="INVALID_PDF_ENDSTREAM"));
  const ascii85=embedded("/Subtype /text#2Fplain /Filter /ASCII85Decode");
  assert.ok(scanBinaryUnicode(ascii85,"unsupported-attachment-filter.pdf",".pdf")
    .some(x=>x.codePoint==="UNSCANNED_PDF_EMBEDDED_FILE_FILTER"));
});

test("PDF reports unsupported indirect stream lengths instead of silently abandoning later objects", () => {
  const pdf=Buffer.from("%PDF-1.7\n<< /Length 4 0 R >>\nstream\nabc\nendstream\n%%EOF\n");
  assert.ok(scanBinaryUnicode(pdf,"indirect-length.pdf",".pdf").some(x=>x.codePoint==="UNSCANNED_PDF_STREAM_LENGTH"));
});


test("JPEG scans IPTC datasets and metadata markers between progressive scans", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const dataset=Buffer.concat([Buffer.from([0x1c,0x02,0x78,0,hidden.length]),hidden]);
  const resource=Buffer.alloc(12+dataset.length);
  resource.write("8BIM",0,"ascii");resource.writeUInt16BE(0x0404,4);
  resource[6]=0;resource[7]=0;resource.writeUInt32BE(dataset.length,8);dataset.copy(resource,12);
  const app13=Buffer.concat([Buffer.from("Photoshop 3.0\0"),resource]);
  const progressive=Buffer.concat([
    Buffer.from([0xff,0xd8,0xff,0xda,0,2,0xff,0x00]),
    jpegSegment(0xed,app13),
    Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])
  ]);
  assert.ok(scanBinaryUnicode(progressive,"iptc-progressive.jpg",".jpg").some(x=>x.codePoint==="U+200B"));
});

test("PDF scans UTF-8 bytes encoded in hex strings and fails closed on inline images", () => {
  const pdf=Buffer.from("%PDF-1.7\n/stream /Title <E2808B>\n");
  assert.ok(scanBinaryUnicode(pdf,"hex-title.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
  assert.equal(scanBinaryUnicode(pdf,"hex-title.pdf",".pdf").some(x=>x.codePoint==="UNSCANNED_PDF_STREAM_LENGTH"),false);
  const inline=Buffer.from("%PDF-1.7\nBI /W 1 /H 1 ID abc EI\n");
  assert.ok(scanBinaryUnicode(inline,"inline-image.pdf",".pdf").some(x=>x.codePoint==="UNSCANNED_PDF_INLINE_IMAGE"));
});



test("ICO enforces one aggregate PNG text decompression budget across embedded images", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const makeTextPng=(text)=>makePng([
    ["IHDR",Buffer.alloc(13)],
    ["zTXt",Buffer.concat([Buffer.from("Comment\0\0"),zlib.deflateSync(text)])],
    ["IDAT",Buffer.from([0])],
    ["IEND",Buffer.alloc(0)]
  ]);
  const firstText=Buffer.alloc(2*1024*1024+200*1024,0x41);
  const secondText=Buffer.concat([Buffer.alloc(2*1024*1024+200*1024,0x42),hidden]);
  const first=makeTextPng(firstText), second=makeTextPng(secondText);
  // Each image is individually below the 4 MiB allowance and independently
  // exposes its metadata; together they exceed the per-file ICO allowance.
  assert.equal(scanBinaryUnicode(first,"first.png",".png").some(x=>x.codePoint==="INVALID_PNG_COMPRESSED_TEXT_OR_BUDGET"),false);
  assert.ok(scanBinaryUnicode(second,"second.png",".png").some(x=>x.codePoint==="U+200B"));
  const directoryEnd=6+2*16, ico=Buffer.alloc(directoryEnd);
  ico.writeUInt16LE(0,0);ico.writeUInt16LE(1,2);ico.writeUInt16LE(2,4);
  let offset=directoryEnd;
  for(const [index,image] of [[0,first],[1,second]]) {
    const entry=6+index*16;
    ico[entry]=1;ico[entry+1]=1;ico.writeUInt16LE(1,entry+4);
    ico.writeUInt16LE(32,entry+6);ico.writeUInt32LE(image.length,entry+8);
    ico.writeUInt32LE(offset,entry+12);offset+=image.length;
  }
  const combined=Buffer.concat([ico,first,second]);
  const findings=scanBinaryUnicode(combined,"aggregate-budget.ico",".ico");
  assert.ok(findings.some(x=>x.codePoint==="INVALID_PNG_COMPRESSED_TEXT_OR_BUDGET"),
    "ICO must fail closed when embedded PNG metadata exceeds the shared budget");
});

test("ICO validates DIB extents and rejects appended hidden payloads",()=>{
 const dib=Buffer.alloc(48);dib.writeUInt32LE(40,0);dib.writeInt32LE(1,4);dib.writeInt32LE(2,8);dib.writeUInt16LE(1,12);dib.writeUInt16LE(32,14);
 const valid=Buffer.alloc(70);valid.writeUInt16LE(1,2);valid.writeUInt16LE(1,4);valid.writeUInt32LE(dib.length,14);valid.writeUInt32LE(22,18);dib.copy(valid,22);
 assert.deepEqual(scanBinaryUnicode(valid,"icon.ico",".ico"),[]);
 const full=Buffer.concat([valid,Buffer.from(String.fromCodePoint(0x200b),"utf8")]);full.writeUInt32LE(dib.length+3,14);
 assert.ok(scanBinaryUnicode(full,"spoofed-icon.ico",".ico").some(x=>x.codePoint==="UNPARSED_ICO_DIB_DATA"));
});

test("ICO rejects hidden Unicode in gaps before the first image and between images", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const dib=()=>{const image=Buffer.alloc(48);image.writeUInt32LE(40,0);image.writeInt32LE(1,4);image.writeInt32LE(2,8);image.writeUInt16LE(1,12);image.writeUInt16LE(32,14);return image;};
  const makeIcon=(images,gaps)=>{
    const directoryEnd=6+images.length*16;
    const directory=Buffer.alloc(directoryEnd);
    directory.writeUInt16LE(1,2);directory.writeUInt16LE(images.length,4);
    let offset=directoryEnd;
    const parts=[directory];
    for(let i=0;i<images.length;i++){
      const entry=6+i*16,image=images[i],gap=gaps[i]||Buffer.alloc(0);
      offset+=gap.length;
      directory[entry]=1;directory[entry+1]=1;
      directory.writeUInt16LE(1,entry+4);directory.writeUInt16LE(32,entry+6);
      directory.writeUInt32LE(image.length,entry+8);directory.writeUInt32LE(offset,entry+12);
      parts.push(gap,image);offset+=image.length;
    }
    return Buffer.concat(parts);
  };
  const beforeFirst=makeIcon([dib()],[hidden]);
  assert.ok(scanBinaryUnicode(beforeFirst,"ico-leading-gap.ico",".ico")
    .some(x=>x.codePoint==="UNREFERENCED_ICO_DATA"));
  const betweenImages=makeIcon([dib(),dib()],[Buffer.alloc(0),hidden]);
  assert.ok(scanBinaryUnicode(betweenImages,"ico-middle-gap.ico",".ico")
    .some(x=>x.codePoint==="UNREFERENCED_ICO_DATA"));
  const zeroPadding=makeIcon([dib(),dib()],[Buffer.alloc(0),Buffer.alloc(2)]);
  assert.deepEqual(scanBinaryUnicode(zeroPadding,"ico-zero-padding.ico",".ico"),[]);
});




test("PDF rejects malformed UTF-16BE and UTF-16LE lengths and surrogate sequences",()=>{
 const makePdf=(bytes,kind="Title",hex=false)=>{
  const value=hex?"<"+bytes.toString("hex")+">":"("+Array.from(bytes,b=>String.fromCharCode(b)).join("")+")";
  return Buffer.from("%PDF-1.7\n/"+kind+" "+value+"\n%%EOF\n","latin1");
 };
 // Keep real line breaks around the dictionary entry: the PDF comment header must end
 // before /Title so scanPdf actually parses and validates the UTF-16 string.
 const cases=[
  ["be-odd-length",Buffer.from([0xfe,0xff,0x00,0x41,0x00])],
  ["le-odd-length",Buffer.from([0xff,0xfe,0x41,0x00,0x42])],
  ["be-lone-high-surrogate",Buffer.from([0xfe,0xff,0xd8,0x00])],
  ["be-lone-low-surrogate",Buffer.from([0xfe,0xff,0xdc,0x00])],
  ["le-lone-high-surrogate",Buffer.from([0xff,0xfe,0x00,0xd8])],
  ["le-lone-low-surrogate",Buffer.from([0xff,0xfe,0x00,0xdc])]
 ];
 for(const [name,bytes] of cases){
  for(const hex of [false,true]){
   const pdf=makePdf(bytes,"Title",hex);
   assert.ok(pdf.includes(Buffer.from("%PDF-1.7\n/Title ","latin1")),
    "fixture must terminate the PDF header comment before the text field");
   assert.ok(scanBinaryUnicode(pdf,name+(hex?"-hex":"-literal")+".pdf",".pdf")
    .some(x=>x.codePoint==="INVALID_PDF_UTF16_TEXT"),name+" "+(hex?"hex":"literal"));
  }
 }
 const validBytesBE=Buffer.from([0xfe,0xff,0x00,0x41,0xd8,0x3d,0xde,0x42]);
 const validBytesLE=Buffer.from([0xff,0xfe,0x41,0x00,0x3d,0xd8,0x42,0xde]);
 for(const [label,bytes] of [["be",validBytesBE],["le",validBytesLE]]){
  assert.deepEqual(scanBinaryUnicode(makePdf(bytes,"Title",false),"valid-utf16-"+label+"-literal.pdf",".pdf").map(x=>x.codePoint),["U+FEFF"]);
  assert.deepEqual(scanBinaryUnicode(makePdf(bytes,"Title",true),"valid-utf16-"+label+"-hex.pdf",".pdf").map(x=>x.codePoint),["U+FEFF"]);
 }
});
test("PDF stream classification ignores comments and literal strings in dictionaries", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const content=Buffer.concat([Buffer.from("BT ("),hidden,Buffer.from(") Tj ET")]);
  const makeStream=(decoy)=>Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length "+content.length+" "+decoy+" >>\nstream\n"),
    content,Buffer.from("\nendstream\n")
  ]);
  const cases=[
    ["comment-image","% /Subtype /Image\n"],
    ["comment-font","% /Type /Font\n"],
    ["literal-image","/Note (/Subtype /Image)"],
    ["literal-font","/Note (/Type /Font)"],
    ["hex-image","/Note <2F53756274797065202F496D616765>"],
    ["hex-font","/Note <2F54797065202F466F6E74>"],
    ["nested-literal-image","/Note (outer (inner /Subtype /Image) tail)"],
    ["escaped-literal-font","/Note (escaped \\( /Type /Font \\) text)"]
  ];
  for(const [label,decoy] of cases) {
    const findings=scanBinaryUnicode(makeStream(decoy),label+".pdf",".pdf");
    assert.ok(findings.some(x=>x.codePoint==="U+200B"),label+" must not hide page text");
  }
});

test("PDF stream classification ignores nested dictionary decoys and rejects duplicate critical keys", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const content=Buffer.concat([Buffer.from("BT ("),hidden,Buffer.from(") Tj ET")]);
  const makeStream=(dictionary)=>Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length "+content.length+" "+dictionary+" >>\nstream\n"),
    content,Buffer.from("\nendstream\n")
  ]);
  for(const [label,decoy] of [
    ["nested-subtype","/DecodeParms << /Subtype /Image >>"],
    ["nested-type","/Resources << /Type /Font >>"],
    ["nested-fontfile","/DecodeParms << /FontFile2 17 0 R >>"],
    ["nested-length","/DecodeParms << /Length1 123 >>"],
    ["nested-filter","/DecodeParms << /Filter /DCTDecode >>"]
  ]) {
    const findings=scanBinaryUnicode(makeStream(decoy),label+".pdf",".pdf");
    assert.ok(findings.some(x=>x.codePoint==="U+200B"),label+" must not classify a text stream from nested keys");
  }
  // Each case repeats the same critical key already present in the
  // dictionary (Length is supplied by makeStream's common prefix).
  for(const [label,duplicate] of [
    ["length","/Length 0"],
    ["subtype","/Subtype /text#2Fplain /Subtype /Image"],
    ["filter","/Filter /FlateDecode /Filter /ASCII85Decode"],
    ["type","/Type /Page /Type /Font"],
    ["fontfile","/FontFile2 16 /FontFile2 17"]
  ]) {
    const findings=scanBinaryUnicode(makeStream(duplicate),label+"-duplicate.pdf",".pdf");
    assert.ok(findings.some(x=>x.codePoint==="AMBIGUOUS_PDF_STREAM_DICTIONARY_KEY"),
      label+" duplicate critical key must fail closed");
  }
  const nestedValid=makeStream("/DecodeParms << /Predictor 1 /Columns 1 >>");
  // A nested dictionary is harmless when it does not shadow a top-level key;
  // the top-level Flate filter remains supported.
  const compressed=zlib.deflateSync(content);
  const flate=Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length "+compressed.length+" /DecodeParms << /Predictor 1 /Columns 1 >> /Filter /FlateDecode >>\nstream\n"),
    compressed,Buffer.from("\nendstream\n")
  ]);
  assert.ok(scanBinaryUnicode(flate,"nested-decodeparms-flate.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
  assert.ok(scanBinaryUnicode(nestedValid,"nested-valid-plain.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
});

test("PDF scans text-showing operators in plain and Flate content streams but skips image streams", () => {
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const plain=Buffer.from("BT ("+hidden.toString("utf8")+") Tj ET");
  const plainPdf=Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length "+plain.length+" >>\nstream\n"),plain,Buffer.from("\nendstream\n")
  ]);
  assert.ok(scanBinaryUnicode(plainPdf,"page-text.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
  const compressed=zlib.deflateSync(plain);
  const compressedPdf=Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length "+compressed.length+" /Filter /FlateDecode >>\nstream\n"),
    compressed,Buffer.from("\nendstream\n")
  ]);
  assert.ok(scanBinaryUnicode(compressedPdf,"compressed-page-text.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
  const image=Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Subtype /Image /Length "+plain.length+" >>\nstream\n"),
    plain,Buffer.from("\nendstream\n")
  ]);
  assert.equal(scanBinaryUnicode(image,"image-object.pdf",".pdf").some(x=>x.codePoint==="U+200B"),false);
});


test("ZIP malformed extra fields and PDF unsupported stream filters fail closed", () => {
  const zip=makeZip(Buffer.from("a"),Buffer.from("x"),{flags:0,method:0,extra:Buffer.from([0x75])});
  assert.ok(scanBinaryUnicode(zip,"bad-extra.zip",".zip").some(x=>x.codePoint==="MALFORMED_ZIP_EXTRA_FIELD"));
  const body=Buffer.from("opaque");
  const pdf=Buffer.concat([
    Buffer.from("%PDF-1.7\n<< /Length "+body.length+" /Filter /ASCII85Decode >>\nstream\n"),
    body,Buffer.from("\nendstream\n")
  ]);
  assert.ok(scanBinaryUnicode(pdf,"unsupported-filter.pdf",".pdf").some(x=>x.codePoint==="UNSCANNED_PDF_STREAM_FILTER"));
});


test("PDF scans apostrophe and double-quote text operators adjacent to string operands",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const cases=[
  ["apostrophe","BT ("+hidden+")' ET"],
  ["double-quote-compact","BT 2 3 ("+hidden+")\" ET"],
  ["double-quote-spaced","BT 2 3 ("+hidden+") \" ET"]
 ];
 for(const [label,content] of cases){
  for(const [encoding,body] of [["plain",Buffer.from(content)],["flate",zlib.deflateSync(Buffer.from(content))]]){
   const filter=encoding==="flate"?" /Filter /FlateDecode":"";
   const pdf=Buffer.concat([Buffer.from("%PDF-1.7\n<< /Length "+body.length+filter+" >>\nstream\n"),body,Buffer.from("\nendstream\n")]);
   assert.ok(scanBinaryUnicode(pdf,label+"-"+encoding+".pdf",".pdf").some(x=>x.codePoint==="U+200B"),label+" "+encoding);
  }
 }
 const malformed=Buffer.from("BT 2 3 \"(unterminated");
 const badPdf=Buffer.concat([Buffer.from("%PDF-1.7\n<< /Length "+malformed.length+" >>\nstream\n"),malformed,Buffer.from("\nendstream\n")]);
 assert.ok(scanBinaryUnicode(badPdf,"malformed-quote.pdf",".pdf").some(x=>x.codePoint==="UNTERMINATED_PDF_CONTENT_STRING"));
});

test("ZIP scans EOCD comments and Unicode Comment extra fields",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const base=makeZip(Buffer.from("entry.txt"),Buffer.from("data"),{flags:0x0800}),end=base.length-22,comment=Buffer.concat([Buffer.from("note"),hidden]);
 const archive=Buffer.concat([base.subarray(0,end),base.subarray(end),comment]);archive.writeUInt16LE(comment.length,end+20);
 assert.ok(scanBinaryUnicode(archive,"archive-comment.zip",".zip").some(x=>x.codePoint==="U+200B"));
 const raw=Buffer.from(""),extra=Buffer.alloc(9+hidden.length);extra.writeUInt16LE(0x6375,0);extra.writeUInt16LE(5+hidden.length,2);extra[4]=1;extra.writeUInt32LE(testCrc32(raw),5);hidden.copy(extra,9);
 const zip=makeZip(Buffer.from("entry.txt"),Buffer.from("data"),{flags:0x0800,extra});
 assert.ok(scanBinaryUnicode(zip,"unicode-comment-extra.zip",".zip").some(x=>x.codePoint==="U+200B"));
});

test("PNG scans primary keywords in tEXt, zTXt, and iTXt metadata",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const cases=[
  ["tEXt",Buffer.concat([Buffer.from("key"),hidden,Buffer.from([0]),Buffer.from("visible")])],
  ["zTXt",Buffer.concat([Buffer.from("key"),hidden,Buffer.from([0,0]),zlib.deflateSync(Buffer.from("visible"))])],
  ["iTXt",Buffer.concat([Buffer.from("key"),hidden,Buffer.from([0,0,0]),Buffer.from("en\0translated\0visible")])]
 ];
 for(const [type,data] of cases){
  const png=makePng([["IHDR",Buffer.alloc(13)],[type,data],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
  assert.ok(scanBinaryUnicode(png,type+"-keyword.png",".png").some(x=>x.codePoint==="U+200B"),type+" keyword");
 }
});
test("PNG scans iTXt translated keywords for compressed and uncompressed records",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 for(const compressed of [false,true]){const text=Buffer.from("ok"),payload=compressed?zlib.deflateSync(text):text;
 const data=Buffer.concat([Buffer.from("keyword\0"),Buffer.from([compressed?1:0,0]),Buffer.from("en\0"),Buffer.concat([Buffer.from("translated"),hidden]),Buffer.from([0]),payload]);
 const png=makePng([["IHDR",Buffer.alloc(13)],["iTXt",data],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(png,"itxt.png",".png").some(x=>x.codePoint==="U+200B"));}
});

test("JPEG malformed EXIF and IPTC metadata fail closed and EXIF UTF-16 follows TIFF byte order",()=>{
 const makeJ=(payload,marker=0xe1)=>Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(marker,payload),Buffer.from([0xff,0xda,0,2,0xff,0,0xff,0xd9])]);
 const exif=Buffer.from("Exif\0\0"),bad=Buffer.alloc(8);bad.write("II");bad.writeUInt16LE(42,2);bad.writeUInt32LE(0xfffffff0,4);
 assert.ok(scanBinaryUnicode(makeJ(Buffer.concat([exif,bad])),"bad-exif.jpg",".jpg").some(x=>x.codePoint==="INVALID_JPEG_EXIF_IFD_OFFSET"));
 const badResource=Buffer.concat([Buffer.from("Photoshop 3.0\0"),Buffer.from("8BIM"),Buffer.from([4,4,0,0,0,0,0,20])]);
 assert.ok(scanBinaryUnicode(makeJ(badResource,0xed),"bad-iptc.jpg",".jpg").some(x=>x.codePoint==="INVALID_JPEG_PHOTOSHOP_RESOURCE_LENGTH"));
});


test("JPEG rejects malformed ExifIFDPointer type, count, duplicate pointers, and out-of-range targets",()=>{
 const makeJ=(payload)=>Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe1,Buffer.concat([Buffer.from("Exif\0\0"),payload])),Buffer.from([0xff,0xda,0,2,0xff,0,0xff,0xd9])]);
 const makeTiff=({little=true,type=4,count=1,target=26,duplicate=false}={})=>{
  const b=Buffer.alloc(96),child=duplicate?40:26;
  const w16=(p,v)=>little?b.writeUInt16LE(v,p):b.writeUInt16BE(v,p),w32=(p,v)=>little?b.writeUInt32LE(v,p):b.writeUInt32BE(v,p);
  b.write(little?"II":"MM",0,"ascii");w16(2,42);w32(4,8);w16(8,duplicate?2:1);
  w16(10,0x8769);w16(12,type);w32(14,count);w32(18,target);
  if(duplicate){w16(22,0x8769);w16(24,4);w32(26,1);w32(30,target);}
  w32(duplicate?34:22,0);
  // A valid target IFD containing a Unicode UserComment, used by the valid
  // control case and to prove malformed pointers cannot be silently ignored.
  w16(child,1);w16(child+2,0x9286);w16(child+4,7);w32(child+6,11);w32(child+10,child+18);w32(child+14,0);
  Buffer.from("ASCII\0\0\0").copy(b,child+18);Buffer.from(String.fromCodePoint(0x200b),"utf8").copy(b,child+26);
  return b.subarray(0,child+29);
 };
 const hidden="U+200B";
 const valid=scanBinaryUnicode(makeJ(makeTiff()),"valid-exif-pointer.jpg",".jpg");
 assert.ok(valid.some(x=>x.codePoint===hidden),"valid ExifIFDPointer must expose UserComment");
 for(const [label,opts] of [
  ["wrong type",{type:3}],["wrong count",{count:2}],["duplicate pointer",{duplicate:true,target:40}],
  ["out-of-range target",{target:0xfffffff0}]
 ]){
  const findings=scanBinaryUnicode(makeJ(makeTiff(opts)),label+".jpg",".jpg");
  assert.ok(findings.some(x=>x.codePoint==="INVALID_JPEG_EXIF_IFD_POINTER"||x.codePoint==="INVALID_JPEG_EXIF_IFD_OFFSET"),label);
 }
});


test("ZIP safely accepts common binary timestamp and Unix ownership extra fields in both headers",()=>{
  const raw=Buffer.from("entry.txt"),data=Buffer.from("ordinary");
  // APPNOTE permits only mtime in the central record; local records may carry all three.
  const centralTimestamp=Buffer.from([0x55,0x54,5,0,0x01,1,2,3,4]);
  const localTimestamp=Buffer.from([0x55,0x54,13,0,0x07,1,2,3,4,5,6,7,8,9,10,11,12]);
  const ntfs=Buffer.alloc(4+4+4+24);ntfs.writeUInt16LE(0x0a,0);ntfs.writeUInt16LE(32,2);
  ntfs.writeUInt16LE(1,8);ntfs.writeUInt16LE(24,10); // tag 1: three FILETIMEs
  const unix=Buffer.from([0x75,0x78,5,0,1,1,0x2a,1,0x2b]); // UID=42, GID=43
  const centralExtra=Buffer.concat([centralTimestamp,ntfs,unix]);
  const localExtra=Buffer.concat([localTimestamp,ntfs,unix]);
  const central=makeZip(raw,data,{flags:0,extra:centralExtra});
  const local=addLocalZipExtra(makeZip(raw,data,{flags:0,extra:centralExtra}),localExtra);
  for(const [label,zip] of [["central",central],["local",local]]) {
    assert.deepEqual(scanBinaryUnicode(zip,label+"-standard-extra.zip",".zip"),[],label);
  }
});

test("ZIP rejects malformed supported binary metadata extra fields in either header",()=>{
  const raw=Buffer.from("entry.txt"),data=Buffer.from("ordinary");
  const malformed=[
    Buffer.from([0x55,0x54,2,0,0x08,1]), // reserved timestamp flag
    Buffer.from([0x55,0x54,1,0,0x01]), // missing mtime
    Buffer.from([0x0a,0,5,0,0,0,0,0,1]), // truncated NTFS attribute header/value
    Buffer.from([0x75,0x78,3,0,1,2,0x2a]), // truncated UID/GID
    Buffer.from([0x75,0x78,3,0,2,1,0x2a]) // unsupported Unix extra version
  ];
  for(const [index,field] of malformed.entries()) {
    const central=makeZip(raw,data,{flags:0,extra:field});
    const local=addLocalZipExtra(makeZip(raw,data,{flags:0}),field);
    for(const [where,zip] of [["central",central],["local",local]]) {
      assert.ok(scanBinaryUnicode(zip,"bad-"+index+"-"+where+".zip",".zip")
        .some(x=>x.codePoint==="UNSUPPORTED_ZIP_EXTRA_FIELD"),where+" "+index);
    }
  }
});

test("ZIP rejects unknown NTFS subtags containing hidden Unicode in local and central headers",()=>{
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  // NTFS extra data: four reserved bytes, then an unknown tag and its payload.
  const ntfs=Buffer.alloc(4+4+hidden.length);
  ntfs.writeUInt32LE(0,0);
  ntfs.writeUInt16LE(0x7777,4);
  ntfs.writeUInt16LE(hidden.length,6);
  hidden.copy(ntfs,8);
  const field=Buffer.alloc(4+ntfs.length);
  field.writeUInt16LE(0x000a,0);
  field.writeUInt16LE(ntfs.length,2);
  ntfs.copy(field,4);
  const raw=Buffer.from("entry.txt"),data=Buffer.from("data");
  const central=makeZip(raw,data,{flags:0,extra:field});
  const local=addLocalZipExtra(makeZip(raw,data,{flags:0}),field);
  for(const [where,zip] of [["central",central],["local",local]]) {
    assert.ok(scanBinaryUnicode(zip,where+"-unknown-ntfs-subtag.zip",".zip")
      .some(x=>x.codePoint==="UNSUPPORTED_ZIP_EXTRA_FIELD"),where);
  }
});

test("ZIP rejects unknown extra fields containing hidden Unicode in local and central headers",()=>{
  const raw=Buffer.from("entry.txt"),hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const unknown=Buffer.alloc(4+hidden.length);
  unknown.writeUInt16LE(0xcafe,0);unknown.writeUInt16LE(hidden.length,2);hidden.copy(unknown,4);
  const central=makeZip(raw,Buffer.from("data"),{flags:0,extra:unknown});
  const local=addLocalZipExtra(makeZip(raw,Buffer.from("data"),{flags:0}),unknown);
  for(const [name,zip] of [["central",central],["local",local]]) {
    assert.ok(scanBinaryUnicode(zip,name+"-unknown-extra.zip",".zip")
      .some(x=>x.codePoint==="UNSUPPORTED_ZIP_EXTRA_FIELD"),name);
  }
});

test("ZIP fails closed on CRC-mismatched Unicode metadata in either header", () => {
  const raw=Buffer.from("entry.txt"),hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const field=Buffer.alloc(9+hidden.length);
  field.writeUInt16LE(0x7075,0);field.writeUInt16LE(5+hidden.length,2);
  field[4]=1;field.writeUInt32LE(testCrc32(raw)^1,5);hidden.copy(field,9);
  const central=makeZip(raw,Buffer.from("data"),{flags:0,extra:field});
  const local=addLocalZipExtra(makeZip(raw,Buffer.from("data"),{flags:0}),field);
  for(const [name,zip] of [["central",central],["local",local]]) {
    assert.ok(scanBinaryUnicode(zip,name+"-bad-crc.zip",".zip")
      .some(x=>x.codePoint==="MALFORMED_ZIP_EXTRA_FIELD"),name);
  }
});

test("ZIP rejects conflicting local and central Unicode Path values and duplicate local fields", () => {
  const raw=Buffer.from("entry.txt"),hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const unicode=(value)=>{
    const field=Buffer.alloc(9+value.length);field.writeUInt16LE(0x7075,0);
    field.writeUInt16LE(5+value.length,2);field[4]=1;
    field.writeUInt32LE(testCrc32(raw),5);value.copy(field,9);return field;
  };
  const centralValue=Buffer.from("central-name"),localValue=Buffer.from("local-name");
  const base=makeZip(raw,Buffer.from("data"),{flags:0,extra:unicode(centralValue)});
  const mismatch=addLocalZipExtra(base,unicode(localValue));
  assert.ok(scanBinaryUnicode(mismatch,"conflicting-path.zip",".zip")
    .some(x=>x.codePoint==="ZIP_LOCAL_CENTRAL_UNICODE_PATH_MISMATCH"));
  const duplicate=addLocalZipExtra(makeZip(raw,Buffer.from("data"),{flags:0}),
    Buffer.concat([unicode(hidden),unicode(Buffer.from("benign"))]));
  assert.ok(scanBinaryUnicode(duplicate,"duplicate-local-path.zip",".zip")
    .some(x=>x.codePoint==="MALFORMED_ZIP_EXTRA_FIELD"));
});

test("ZIP rejects unexpected local Unicode Comment metadata and duplicate local record offsets", () => {
  const raw=Buffer.from("entry.txt"),hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const comment=Buffer.alloc(9+hidden.length);comment.writeUInt16LE(0x6375,0);
  comment.writeUInt16LE(5+hidden.length,2);comment[4]=1;
  comment.writeUInt32LE(testCrc32(Buffer.alloc(0)),5);hidden.copy(comment,9);
  const localComment=addLocalZipExtra(makeZip(raw,Buffer.from("data"),{flags:0}),comment);
  assert.ok(scanBinaryUnicode(localComment,"local-unicode-comment.zip",".zip")
    .some(x=>x.codePoint==="UNEXPECTED_LOCAL_ZIP_UNICODE_COMMENT"));

  const multi=makeZipEntries([
    {name:Buffer.from("first.txt"),data:Buffer.from("one")},
    {name:Buffer.from("second.txt"),data:Buffer.from("two")}
  ]);
  const eocd=multi.length-22,cdOffset=multi.readUInt32LE(eocd+16);
  const firstCentral=cdOffset,firstName=multi.readUInt16LE(firstCentral+28);
  const secondCentral=firstCentral+46+firstName;
  multi.writeUInt32LE(0,secondCentral+42);
  assert.ok(scanBinaryUnicode(multi,"duplicate-local-offset.zip",".zip")
    .some(x=>x.codePoint==="INVALID_ZIP_ENTRY_BOUNDS"));
});

test("ZIP rejects descriptor fields that disagree with central-directory sizes", () => {
  const zip=makeZip(Buffer.from("entry.txt"),Buffer.from("payload"),{flags:0,descriptor:true});
  const descriptor=zip.readUInt32LE(zip.length-22+16)-16;
  // Descriptor is signed: signature, CRC, compressed size, uncompressed size.
  zip.writeUInt32LE(123,descriptor+8);
  assert.ok(scanBinaryUnicode(zip,"bad-descriptor.zip",".zip")
    .some(x=>x.codePoint==="INVALID_ZIP_DATA_DESCRIPTOR"));
});


test("ZIP scans UTF-16LE and UTF-16BE entry text, including embedded NUL bytes",()=>{
  const hidden=String.fromCodePoint(0x200b);
  const cases=[
    ["utf16le-bom",Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from("safe "+hidden,"utf16le")])],
    ["utf16be-bom",Buffer.concat([Buffer.from([0xfe,0xff]),Buffer.from("safe "+hidden,"utf16le").swap16()])],
    ["utf16le-no-bom",Buffer.from("safe "+hidden,"utf16le")],
    ["utf16be-no-bom",Buffer.from("safe "+hidden,"utf16le").swap16()]
  ];
  for(const [label,data] of cases){
    const zip=makeZip(Buffer.from("payload.txt"),data,{flags:0,method:8});
    assert.ok(scanBinaryUnicode(zip,label+".zip",".zip").some(x=>x.codePoint==="U+200B"),label);
  }
});

test("ZIP preserves UTF-16LE and UTF-16BE BOMs for the Unicode guard",()=>{
  const values=[
    ["utf16le-bom",Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from("ordinary text","utf16le")])],
    ["utf16be-bom",Buffer.concat([Buffer.from([0xfe,0xff]),Buffer.from("ordinary text","utf16le").swap16()])]
  ];
  for(const [label,payload] of values){
    const zip=makeZip(Buffer.from("payload.txt"),payload,{flags:0,method:8});
    assert.ok(scanBinaryUnicode(zip,label+".zip",".zip").some(x=>x.codePoint==="U+FEFF"),label);
  }
});

test("UTF-16 BOMs remain visible in JPEG, PDF, and ICC metadata fields",()=>{
  const marker=String.fromCodePoint(0xfeff);
  const xmp="<x>ordinary metadata</x>";
  const makeJpeg=payload=>Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe1,Buffer.concat([Buffer.from("http://ns.adobe.com/xap/1.0/\0"),payload])),Buffer.from([0xff,0xda,0,2,0xff,0,0xff,0xd9])]);
  const utf16le=Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from(xmp,"utf16le")]);
  const utf16be=Buffer.concat([Buffer.from([0xfe,0xff]),Buffer.from(xmp,"utf16le").swap16()]);
  for(const [label,payload] of [["jpeg-le",utf16le],["jpeg-be",utf16be]]){
    assert.ok(scanBinaryUnicode(makeJpeg(payload),label+".jpg",".jpg").some(x=>x.codePoint==="U+FEFF"),label);
  }

  for(const [label,payload] of [["pdf-le",utf16le],["pdf-be",utf16be]]){
    const compressed=zlib.deflateSync(payload);
    const pdf=Buffer.concat([Buffer.from("%PDF-1.7\n<< /Type /Metadata /Subtype /XML /Length "+compressed.length+" /Filter /FlateDecode >>\nstream\n"),compressed,Buffer.from("\nendstream\n%%EOF")]);
    assert.ok(scanBinaryUnicode(pdf,label+".pdf",".pdf").some(x=>x.codePoint==="U+FEFF"),label);
  }

  const mluc=makeIccMluc(Buffer.from(marker+"ICC text","utf8"));
  const pngMluc=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(mluc)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
  assert.ok(scanBinaryUnicode(pngMluc,"icc-mluc-bom.png",".png").some(x=>x.codePoint==="U+FEFF"),"ICC mluc");

  const desc=makeIccDesc("Visible ASCII",marker+"ICC fallback");
  const pngDesc=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(desc)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
  assert.ok(scanBinaryUnicode(pngDesc,"icc-desc-bom.png",".png").some(x=>x.codePoint==="U+FEFF"),"ICC desc");
});


test("PDF literal and hexadecimal metadata strings preserve UTF-16 BOMs in both byte orders",()=>{
 const hidden="Visible "+String.fromCodePoint(0x200b);
 const le=Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from(hidden,"utf16le")]);
 const be=Buffer.concat([Buffer.from([0xfe,0xff]),utf16be(hidden)]);
 for(const [order,payload] of [["le",le],["be",be]]){
  const hex=Buffer.from(payload).toString("hex");
  const literal=Buffer.concat([Buffer.from("%PDF-1.7\n<< /Title ("),payload,Buffer.from(") >>\n%%EOF")]);
  const hexadecimal=Buffer.from("%PDF-1.7\n<< /Title <"+hex+"> >>\n%%EOF");
  for(const [form,pdf] of [["literal",literal],["hex",hexadecimal]]){
   const findings=scanBinaryUnicode(pdf,"pdf-"+order+"-"+form+"-bom.pdf",".pdf");
   assert.ok(findings.some(x=>x.codePoint==="U+FEFF"),order+" "+form+" BOM");
   assert.ok(findings.some(x=>x.codePoint==="U+200B"),order+" "+form+" hidden Unicode");
  }
 }
});

test("unknown TIFF UNDEFINED fields scan recognizable UTF-8 and UTF-16 but retain opaque binary compatibility",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const utf8=makeTiffFields([{tag:0xc001,type:7,data:Buffer.from("Visible "+hidden,"utf8")}]);
 assert.ok(scanBinaryUnicode(utf8,"unknown-undefined-utf8.tif",".tif").some(x=>x.codePoint==="U+200B"));
 for(const [order,payload] of [
  ["le",Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from("Visible "+hidden,"utf16le")])],
  ["be",Buffer.concat([Buffer.from([0xfe,0xff]),utf16be("Visible "+hidden)])]
 ]){
  const tiff=makeTiffFields([{tag:0xc002,type:7,data:payload}]);
  const findings=scanBinaryUnicode(tiff,"unknown-undefined-"+order+".tif",".tif");
  assert.ok(findings.some(x=>x.codePoint==="U+FEFF"),order+" BOM");
  assert.ok(findings.some(x=>x.codePoint==="U+200B"),order+" hidden Unicode");
 }
 const opaque=makeTiffFields([{tag:0xc003,type:7,data:Buffer.from([0x00,0xff,0x01,0x80,0x7f])}]);
 assert.deepEqual(scanBinaryUnicode(opaque,"unknown-undefined-opaque.tif",".tif"),[]);
});

test("nested ZIP TIFF recursively scans UTF-16 metadata in both byte orders",()=>{
 const hidden="Visible "+String.fromCodePoint(0x200b);
 for(const [order,payload] of [
  ["le",Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from(hidden,"utf16le")])],
  ["be",Buffer.concat([Buffer.from([0xfe,0xff]),utf16be(hidden)])]
 ]){
  const tiff=makeTiffFields([{tag:0xc010,type:7,data:payload}]);
  const zip=makeZipEntries([{name:Buffer.from("photo.tif"),data:tiff}]);
  const findings=scanBinaryUnicode(zip,"nested-tiff-"+order+".zip",".zip");
  assert.ok(findings.some(x=>x.codePoint==="U+FEFF"),order+" BOM");
  assert.ok(findings.some(x=>x.codePoint==="U+200B"),order+" hidden Unicode");
 }
});

test("ICC header signature fields reject hidden Unicode while preserving zero and printable signatures",()=>{
 const fields=[4,48,52,80];
 const safe=makeIccProfile("cprt",Buffer.from("text\0\0\0\0Visible\0","binary"));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(safe),"icc-zero-header-signatures.png",".png"),[]);
 const printable=Buffer.from(safe);
 for(const offset of fields)Buffer.from("TEST","ascii").copy(printable,offset);
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(printable),"icc-printable-header-signatures.png",".png"),[]);
 for(const offset of fields){
  const hidden=Buffer.from(safe);
  Buffer.from([0xe2,0x80,0x8b,0x20]).copy(hidden,offset);
  assert.ok(scanBinaryUnicode(wrapIccInPng(hidden),"icc-hidden-header-"+offset+".png",".png")
   .some(x=>x.codePoint==="INVALID_PNG_ICC_HEADER_SIGNATURE"),"header offset "+offset);
 }
});

test("ZIP fails closed on NUL-obfuscated UTF-8 text entries that are not valid UTF-16",()=>{
  const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
  const payload=Buffer.concat([Buffer.from("ordinary\0text"),hidden]);
  const zip=makeZip(Buffer.from("payload.txt"),payload,{flags:0,method:8});
  assert.ok(scanBinaryUnicode(zip,"nul-obfuscated.txt.zip",".zip")
    .some(x=>x.codePoint==="UNSCANNABLE_NUL_TEXT_ZIP_ENTRY"));
});

test("ZIP rejects orphan local records containing hidden Unicode",()=>{
  const base=makeZip(Buffer.from("visible.txt"),Buffer.from("visible"));
  const orphan=makeZip(Buffer.from("orphan.txt"),Buffer.from("orphan "+String.fromCodePoint(0x200b)));
  const baseEocd=base.length-22,orphanEocd=orphan.length-22;
  const baseCd=base.readUInt32LE(baseEocd+16),orphanCd=orphan.readUInt32LE(orphanEocd+16);
  const orphanRecord=orphan.subarray(0,orphanCd);
  const mutated=Buffer.concat([base.subarray(0,baseCd),orphanRecord,base.subarray(baseCd)]);
  const eocd=mutated.length-22;
  mutated.writeUInt32LE(baseCd+orphanRecord.length,eocd+16);
  assert.ok(scanBinaryUnicode(mutated,"orphan-hidden-local-record.zip",".zip")
    .some(x=>x.codePoint==="UNREFERENCED_ZIP_LOCAL_DATA"));
});

test("ZIP rejects unreferenced gaps between referenced local records",()=>{
  const archive=makeZipEntries([
    {name:Buffer.from("first.txt"),data:Buffer.from("first")},
    {name:Buffer.from("second.txt"),data:Buffer.from("second")}
  ]);
  const eocd=archive.length-22,cdOffset=archive.readUInt32LE(eocd+16);
  const firstCentral=cdOffset,firstName=archive.readUInt16LE(firstCentral+28);
  const firstExtra=archive.readUInt16LE(firstCentral+30),firstComment=archive.readUInt16LE(firstCentral+32);
  const secondCentral=firstCentral+46+firstName+firstExtra+firstComment;
  const secondLocal=archive.readUInt32LE(secondCentral+42);
  const gap=Buffer.from("unparsed gap "+String.fromCodePoint(0x200b));
  const mutated=Buffer.concat([archive.subarray(0,secondLocal),gap,archive.subarray(secondLocal)]);
  const newEocd=mutated.length-22,newCd=cdOffset+gap.length;
  mutated.writeUInt32LE(newCd,newEocd+16);
  const newSecondCentral=newCd+46+firstName+firstExtra+firstComment;
  mutated.writeUInt32LE(secondLocal+gap.length,newSecondCentral+42);
  assert.ok(scanBinaryUnicode(mutated,"hidden-gap.zip",".zip")
    .some(x=>x.codePoint==="UNREFERENCED_ZIP_LOCAL_DATA"));
});

test("ZIP explicitly rejects prepended self-extracting prefixes not covered by local records",()=>{
  const base=makeZip(Buffer.from("entry.txt"),Buffer.from("visible"));
  const prefix=Buffer.from("MZ stub "+String.fromCodePoint(0x200b));
  const mutated=Buffer.concat([prefix,base]);
  const eocd=mutated.length-22,cdOffset=mutated.readUInt32LE(eocd+16);
  mutated.writeUInt32LE(cdOffset+prefix.length,eocd+16);
  const central=cdOffset+prefix.length;
  mutated.writeUInt32LE(prefix.length,central+42);
  assert.ok(scanBinaryUnicode(mutated,"self-extracting-prefix.zip",".zip")
    .some(x=>x.codePoint==="UNREFERENCED_ZIP_LOCAL_DATA"));
});

test("ZIP validates every local record before inflating any entry",()=>{
  const archive=makeZipEntries([
    {name:Buffer.from("first.txt"),data:Buffer.from("ordinary"),method:8},
    {name:Buffer.from("second.txt"),data:Buffer.from("hidden"),method:8}
  ]);
  const eocd=archive.length-22,cdOffset=archive.readUInt32LE(eocd+16);
  const firstName=archive.readUInt16LE(cdOffset+28),firstExtra=archive.readUInt16LE(cdOffset+30);
  const second=cdOffset+46+firstName+firstExtra+archive.readUInt16LE(cdOffset+32);
  // Corrupt the second local filename after central metadata was generated.
  const secondLocal=archive.readUInt32LE(second+42);
  archive[secondLocal+30]^=0x01;
  assert.ok(scanBinaryUnicode(archive,"late-structure-error.zip",".zip")
    .some(x=>x.codePoint==="ZIP_LOCAL_CENTRAL_NAME_MISMATCH"));
});

test("ZIP rejects trailing bytes and concatenated streams after a valid Deflate stream",()=>{
  const rawName=Buffer.from("payload.txt"),data=Buffer.from("ordinary text");
  const zip=makeZip(rawName,data,{flags:0,method:8});
  const eocd=zip.length-22,central=zip.readUInt32LE(eocd+16);
  const local=zip.readUInt32LE(central+42);
  const nameLen=zip.readUInt16LE(local+26),extraLen=zip.readUInt16LE(local+28);
  const dataStart=local+30+nameLen+extraLen;
  const compressed=zip.readUInt32LE(central+20);
  const insertAt=dataStart+compressed;
  const mutated=Buffer.concat([zip.subarray(0,insertAt),Buffer.from([0x41,0x42]),zip.subarray(insertAt)]);
  const newEocd=mutated.length-22;
  mutated.writeUInt32LE(mutated.readUInt32LE(newEocd+16)+2,newEocd+16);
  const newCentral=mutated.readUInt32LE(newEocd+16);
  mutated.writeUInt32LE(compressed+2,newCentral+20);
  const newLocal=mutated.readUInt32LE(newCentral+42);
  mutated.writeUInt32LE(compressed+2,newLocal+18);
  assert.ok(scanBinaryUnicode(mutated,"deflate-trailing.zip",".zip")
    .some(x=>x.codePoint==="ZIP_DEFLATE_TRAILING_DATA"||x.codePoint==="INVALID_OR_OVERSIZED_DEFLATED_ZIP_ENTRY"));
});

test("ICC desc scans UTF-16BE Unicode fallback as well as ASCII description",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const safe=makeIccDesc("Visible ASCII","Unicode fallback");
 const safePng=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(safe)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.deepEqual(scanBinaryUnicode(safePng,"safe-desc.png",".png"),[]);
 const malicious=makeIccDesc("Visible ASCII","Fallback "+hidden+" text");
 const badPng=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(malicious)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(badPng,"hidden-desc-fallback.png",".png").some(x=>x.codePoint==="U+200B"),
   "hidden Unicode in the UTF-16BE fallback must be detected");
 const malformed=Buffer.from(malicious);
 const descOffset=144;malformed.writeUInt32BE(0xffffffff,descOffset+12+Buffer.byteLength("Visible ASCII\0","ascii")+4);
 const malformedPng=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(malformed)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(malformedPng,"bad-desc-fallback.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_DESC_UNICODE_BOUNDS"));
});

test("ICC desc enforces strict NUL-terminated 7-bit ASCII and preserves valid legacy descriptions",()=>{
 const wrap=tag=>makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(makeIccProfile("desc",tag))])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 const valid=makeIccDescTag({ascii:"Legacy description",unicode:"Fallback"});
 assert.deepEqual(scanBinaryUnicode(wrap(valid),"valid-icc-desc.png",".png"),[]);
 const highBit=makeIccDescTag({ascii:"Legacy",unicode:"Fallback"});highBit[12]=0xc1;
 assert.ok(scanBinaryUnicode(wrap(highBit),"high-bit-icc-desc.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_DESC_ASCII_TEXT"));
 const invisible=makeIccDescTag({ascii:"Legacy "+String.fromCodePoint(0x200b),unicode:"Fallback"});
 assert.ok(scanBinaryUnicode(wrap(invisible),"utf8-invisible-icc-desc.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_DESC_ASCII_TEXT"));
 const unterminated=makeIccDescTag({ascii:"Legacy",unicode:"Fallback"});unterminated[12+Buffer.byteLength("Legacy")]=0x41;
 assert.ok(scanBinaryUnicode(wrap(unterminated),"unterminated-icc-desc.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_DESC_ASCII_TEXT"));
});

test("ICC text type enforces strict NUL-terminated 7-bit ASCII and accepts valid text",()=>{
 const makeText=data=>{const tag=Buffer.alloc(8+data.length);tag.write("text",0,"ascii");tag.writeUInt32BE(0,4);data.copy(tag,8);return tag;};
 const wrap=data=>makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(makeIccProfile("tst0",makeText(data)))])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.deepEqual(scanBinaryUnicode(wrap(Buffer.from("Visible ICC text\0","ascii")),"valid-icc-text.png",".png"),[]);
 assert.ok(scanBinaryUnicode(wrap(Buffer.from([0x41,0xc1,0x00])),"high-bit-icc-text.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_TEXT_ASCII"));
 assert.ok(scanBinaryUnicode(wrap(Buffer.from("A"+String.fromCodePoint(0x200b)+"\0","utf8")),"utf8-invisible-icc-text.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_TEXT_ASCII"));
 assert.ok(scanBinaryUnicode(wrap(Buffer.from("unterminated","ascii")),"unterminated-icc-text.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_TEXT_ASCII"));
});

test("TIFF ASCII fields reject high-bit and UTF-8 invisible bytes but accept NUL-separated ASCII strings",()=>{
 const scan=field=>scanBinaryUnicode(makeTiffTextField(0x010e,2,field),"ascii-field.tif",".tif");
 assert.deepEqual(scan(Buffer.from("Visible description\0Second string\0","ascii")),[]);
 assert.ok(scan(Buffer.from([0x41,0xc1,0x00])).some(x=>x.codePoint==="INVALID_TIFF_ASCII_TEXT"));
 assert.ok(scan(Buffer.from("Visible "+String.fromCodePoint(0x200b)+"\0","utf8")).some(x=>x.codePoint==="INVALID_TIFF_ASCII_TEXT"));
 assert.ok(scan(Buffer.from("Missing terminator","ascii")).some(x=>x.codePoint==="INVALID_TIFF_ASCII_TEXT"));
});

test("PNG scans sPLT palette names and validates its sample entries",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const badName=Buffer.concat([Buffer.from("Palette "),hidden,Buffer.from([0,8,1,2,3,4,0,1])]);
 const png=makePng([["IHDR",Buffer.alloc(13)],["sPLT",badName],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(png,"hidden-splt.png",".png").some(x=>x.codePoint==="U+200B"));
 const malformed=Buffer.from("Palette\0");
 const bad=makePng([["IHDR",Buffer.alloc(13)],["sPLT",Buffer.concat([malformed,Buffer.from([8,1,2,3])])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(bad,"bad-splt.png",".png").some(x=>x.codePoint==="INVALID_PNG_sPLT_ENTRIES"));
});

test("ICC mluc rejects hidden Unicode in unreferenced trailing bytes and accepts exact coverage",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const profile=makeIccMluc(Buffer.from("visible"));
 const good=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(profile)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.deepEqual(scanBinaryUnicode(good,"exact-mluc.png",".png"),[]);
 const tagOffset=144,tagLength=profile.readUInt32BE(140),tag=profile.subarray(tagOffset,tagOffset+tagLength);
 const extendedTag=Buffer.concat([tag,hidden]);
 const padding=Buffer.alloc((4-extendedTag.length%4)%4);
 const malicious=Buffer.concat([profile.subarray(0,tagOffset),extendedTag,padding]);
 malicious.writeUInt32BE(malicious.length,0);malicious.writeUInt32BE(extendedTag.length,140);extendedTag.copy(malicious,tagOffset);
 const bad=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(malicious)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(bad,"icc-mluc-unaccounted.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_MLUC_UNACCOUNTED_DATA"));
});

test("TIFF GPS text honors EXIF character-code designators in both byte orders",()=>{
 const hidden=String.fromCodePoint(0x200b);
 for(const tag of [0x001b,0x001c])for(const order of ["II","MM"]){
  // A single UTF-16BE U+200B after the designator is deliberately too
  // short for the generic zero-byte-ratio heuristic used by other metadata.
  const short=makeTiffGpsText(tag,"UNICODE\0",utf16be(hidden),order);
  assert.ok(scanBinaryUnicode(short,"gps-short-"+tag+"-"+order+".tif",".tif")
   .some(x=>x.codePoint==="U+200B"),"short UTF-16BE hidden character, GPS tag "+tag+" "+order);
  const unicode=makeTiffGpsText(tag,"UNICODE\0",utf16be("Visible "+hidden),order);
  assert.ok(scanBinaryUnicode(unicode,"gps-unicode-"+tag+"-"+order+".tif",".tif")
   .some(x=>x.codePoint==="U+200B"),"UTF-16BE hidden character, GPS tag "+tag+" "+order);
  const visibleUnicode=makeTiffGpsText(tag,"UNICODE\0",utf16be("Café"),order);
  assert.deepEqual(scanBinaryUnicode(visibleUnicode,"gps-visible-"+tag+"-"+order+".tif",".tif"),[]);
  const badSurrogate=makeTiffGpsText(tag,"UNICODE\0",Buffer.from([0xd8,0x00]),order);
  assert.ok(scanBinaryUnicode(badSurrogate,"gps-surrogate-"+tag+"-"+order+".tif",".tif")
   .some(x=>x.codePoint==="INVALID_TIFF_GPS_UNICODE_TEXT"));
  const bom=makeTiffGpsText(tag,"UNICODE\0",Buffer.concat([Buffer.from([0xfe,0xff]),utf16be("Visible")]),order);
  assert.ok(scanBinaryUnicode(bom,"gps-bom-"+tag+"-"+order+".tif",".tif")
   .some(x=>x.codePoint==="U+FEFF"),"content BOM remains visible");
  const ascii=makeTiffGpsText(tag,"ASCII\0\0\0",Buffer.from("Visible ASCII\0","ascii"),order);
  assert.deepEqual(scanBinaryUnicode(ascii,"gps-ascii-"+tag+"-"+order+".tif",".tif"),[]);
  const odd=makeTiffGpsText(tag,"UNICODE\0",Buffer.from([0x20,0x0b,0x41]),order);
  assert.ok(scanBinaryUnicode(odd,"gps-odd-"+tag+"-"+order+".tif",".tif")
   .some(x=>x.codePoint==="INVALID_TIFF_GPS_UNICODE_LENGTH"));
  const badAscii=makeTiffGpsText(tag,"ASCII\0\0\0",Buffer.from([0x41,0x80]),order);
  assert.ok(scanBinaryUnicode(badAscii,"gps-bad-ascii-"+tag+"-"+order+".tif",".tif")
   .some(x=>x.codePoint==="INVALID_TIFF_GPS_ASCII_TEXT"));
  const unknown=makeTiffGpsText(tag,"JIS\0\0\0\0",Buffer.from("text"),order);
  assert.ok(scanBinaryUnicode(unknown,"gps-jis-"+tag+"-"+order+".tif",".tif")
   .some(x=>x.codePoint==="UNSUPPORTED_TIFF_GPS_TEXT_ENCODING"));
 }
});

test("TIFF rejects ASCII-typed GPS text fields in valid GPS IFDs before generic decoding",()=>{
 const hidden=Buffer.from([0x20,0x0b]); // UTF-16BE U+200B, too short for encoding heuristics.
 for(const tag of [0x001b,0x001c])for(const order of ["II","MM"]){
  const malformed=makeTiffGpsText(tag,"UNICODE\0",Buffer.concat([hidden,Buffer.from([0x00,0x00])]),order,2);
  const findings=scanBinaryUnicode(malformed,"gps-type2-"+tag+"-"+order+".tif",".tif");
  assert.ok(findings.some(x=>x.codePoint==="INVALID_TIFF_GPS_TEXT_TYPE"),
   "GPS tag "+tag+" in GPSInfoIFD must reject TIFF ASCII type in "+order+" byte order");
 }
});
test("TIFF preserves valid GPSLatitude and GPSLongitude RATIONAL fields in both byte orders",()=>{
 for(const order of ["II","MM"]){
  const coordinates=makeTiffGpsCoordinates(order);
  assert.deepEqual(scanBinaryUnicode(coordinates,"gps-rational-coordinates-"+order+".tif",".tif"),[],
   "valid GPS coordinate RATIONAL fields must not be treated as text in "+order+" byte order");
 }
});

test("TIFF rejects IFD offsets shared between ordinary and GPS traversal in both byte orders",()=>{
 for(const tag of [0x001b,0x001c])for(const order of ["II","MM"]){
  const shared=makeTiffGpsSharedReference(tag,order);
  const findings=scanBinaryUnicode(shared,"gps-shared-"+tag+"-"+order+".tif",".tif");
  assert.ok(findings.some(x=>x.codePoint==="TIFF_IFD_ROLE_CONFLICT"),
   "shared ordinary/GPS IFD must not be silently skipped for tag "+tag+" in "+order+" byte order");
 }
});

test("TIFF detects GPS-first shared IFD references reached later as ordinary metadata",()=>{
 for(const order of ["II","MM"]){
  const shared=makeTiffGpsFirstSharedReference(order);
  const findings=scanBinaryUnicode(shared,"gps-first-shared-"+order+".tif",".tif");
  assert.ok(findings.some(x=>x.codePoint==="TIFF_IFD_ROLE_CONFLICT"),
   "GPS-first shared IFD must not be silently reused as an ordinary IFD in "+order+" byte order");
 }
});

test("TIFF applies GPS text typing only inside the GPSInfoIFD",()=>{
 for(const tag of [0x001b,0x001c]){
  const ordinary=makeTiffFields([{tag,type:2,data:Buffer.from("Ordinary ASCII\0","binary")}]);
  assert.deepEqual(scanBinaryUnicode(ordinary,"non-gps-tag-"+tag+".tif",".tif"),[],
   "same numeric tag outside GPSInfoIFD retains generic TIFF ASCII compatibility");
 }
});

test("PNG scans EXIF GPS text and ICC mluc strings, and rejects trailing compressed profile bytes",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const exif=makePng([["IHDR",Buffer.alloc(13)],["eXIf",makeTiffWithGpsUserComment(hidden)],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(exif,"gps-exif.png",".png").some(x=>x.codePoint==="U+200B"));
 const profile=makeIccMluc(hidden),compressed=zlib.deflateSync(profile),iccp=Buffer.concat([Buffer.from("profile\0\0"),compressed]);
 const png=makePng([["IHDR",Buffer.alloc(13)],["iCCP",iccp],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(png,"icc-mluc.png",".png").some(x=>x.codePoint==="U+200B"));
 const bad=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),compressed,Buffer.from([0x41])])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(bad,"icc-trailing.png",".png").some(x=>x.codePoint==="INVALID_PNG_iCCP_COMPRESSION_OR_BUDGET"));
});

test("JPEG scans GPS IFD text and UTF-16 XMP",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8"),makeJ=payload=>Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe1,payload),Buffer.from([0xff,0xda,0,2,0xff,0,0xff,0xd9])]);
 const exif=makeJ(Buffer.concat([Buffer.from("Exif\0\0"),makeTiffWithGpsUserComment(hidden)]));
 assert.ok(scanBinaryUnicode(exif,"gps-exif.jpg",".jpg").some(x=>x.codePoint==="U+200B"));
 const le=Buffer.from("<x>"+String.fromCodePoint(0x200b)+"</x>","utf16le"),be=Buffer.alloc(le.length);for(let i=0;i<le.length;i+=2){be[i]=le[i+1];be[i+1]=le[i];}
 const xmp=makeJ(Buffer.concat([Buffer.from("http://ns.adobe.com/xap/1.0/\0"),Buffer.from([0xfe,0xff]),be]));
 assert.ok(scanBinaryUnicode(xmp,"utf16-xmp.jpg",".jpg").some(x=>x.codePoint==="U+200B"));
});

test("PNG preserves official Unicode 18 emoji variation pairs in metadata and rejects unlisted pairs",()=>{
 const validText="Comment\0Keycaps "+String.fromCodePoint(0x0031,0xfe0f,0x20e3)+" and mahjong "+String.fromCodePoint(0x1f004,0xfe0f)+" "+String.fromCodePoint(0x00a9,0xfe0f);
 const valid=makePng([["IHDR",Buffer.alloc(13)],["tEXt",Buffer.from(validText)],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.deepEqual(scanBinaryUnicode(valid,"unicode-18-emoji.png",".png"),[]);
 const invalidText="Comment\0unlisted rocket "+String.fromCodePoint(0x1f680,0xfe0f);
 const invalid=makePng([["IHDR",Buffer.alloc(13)],["tEXt",Buffer.from(invalidText)],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(invalid,"unlisted-emoji-variation.png",".png").some(x=>x.codePoint==="U+FE0F"));
});

test("JPEG reassembles ICC_PROFILE APP2 chunks and scans ICC text tags",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const safeProfile=makeIccMluc(Buffer.from("ordinary ICC text"));
 const hiddenProfile=makeIccMluc(hidden);
 const makeJpeg=chunks=>Buffer.concat([
  Buffer.from([0xff,0xd8]),
  ...chunks.map(([sequence,count,data])=>jpegSegment(0xe2,Buffer.concat([
   Buffer.from("ICC_PROFILE\0","ascii"),Buffer.from([sequence,count]),data
  ]))),
  Buffer.from([0xff,0xda,0,2,0x11,0x22,0xff,0xd9])
 ]);
 const safe=makeJpeg([[1,1,safeProfile]]);
 assert.deepEqual(scanBinaryUnicode(safe,"safe-icc-app2.jpg",".jpg"),[]);
 const split=Math.floor(hiddenProfile.length/2);
 const malicious=makeJpeg([[1,2,hiddenProfile.subarray(0,split)],[2,2,hiddenProfile.subarray(split)]]);
 assert.ok(scanBinaryUnicode(malicious,"hidden-icc-app2.jpg",".jpg").some(x=>x.codePoint==="U+200B"));
 const incomplete=makeJpeg([[1,2,hiddenProfile.subarray(0,split)]]);
 assert.ok(scanBinaryUnicode(incomplete,"incomplete-icc-app2.jpg",".jpg").some(x=>x.codePoint==="INCOMPLETE_JPEG_ICC_PROFILE"));
 const duplicate=makeJpeg([[1,2,hiddenProfile.subarray(0,split)],[1,2,hiddenProfile.subarray(split)]]);
 assert.ok(scanBinaryUnicode(duplicate,"duplicate-icc-app2.jpg",".jpg").some(x=>x.codePoint==="INVALID_JPEG_ICC_CHUNK_SEQUENCE"));
 const inconsistent=makeJpeg([[1,2,hiddenProfile.subarray(0,split)],[2,3,hiddenProfile.subarray(split)]]);
 assert.ok(scanBinaryUnicode(inconsistent,"inconsistent-icc-app2.jpg",".jpg").some(x=>x.codePoint==="INVALID_JPEG_ICC_CHUNK_SEQUENCE"));
});

test("ICC dict metadata scans UTF-16 names, values, and localized mluc display strings",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const safeTag=makeIccDictTag([{name:"ProfilePurpose",value:"Photo"}]);
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(makeIccProfile("meta",safeTag)),"safe-icc-meta.png",".png"),[]);
 for(const record of [
  {name:"Name"+hidden,value:"Photo"},
  {name:"ProfilePurpose",value:"Photo"+hidden},
  {name:"ProfilePurpose",value:"Photo",displayName:makeIccMlucTag([{language:"en",country:"US",text:"Display"+hidden}])}
 ]){
  const profile=makeIccProfile("meta",makeIccDictTag([record]));
  assert.ok(scanBinaryUnicode(wrapIccInPng(profile),"hidden-icc-dict.png",".png").some(x=>x.codePoint==="U+200B"));
 }
});
test("ICC dict metadata rejects malformed offsets, record layouts, and non-dict meta types",()=>{
 const valid=makeIccDictTag([{name:"ProfilePurpose",value:"Photo"}]);
 const badOffset=Buffer.from(valid);badOffset.writeUInt32BE(valid.length+4,16);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("meta",badOffset)),"bad-icc-dict-offset.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_DICT_STRING_BOUNDS"));
 const badRecord=Buffer.from(valid);badRecord.writeUInt32BE(20,12);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("meta",badRecord)),"bad-icc-dict-record.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_DICT_RECORDS"));
 const wrongType=Buffer.alloc(12);wrongType.write("text",0,"ascii");wrongType.writeUInt32BE(0,4);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("meta",wrongType)),"wrong-icc-meta-type.png",".png").some(x=>x.codePoint==="UNSUPPORTED_PNG_ICC_META_TAG_TYPE"));
});
test("ICC namedColor2 follows Table 66 offsets, scans every root name, and preserves coordinate compatibility",()=>{
 const hidden=Buffer.from([0xe2,0x80,0x8b]);
 const safe=makeIccProfile("ncl2",makeIccNcl2Tag({
  prefix:"Brand",suffix:"Matte",names:["Ocean Blue","Warm Gray"],count:2,deviceCoordinates:3,
  // These are numeric PCS/device coordinate bytes, not ASCII name fields.
  // Include the byte sequence for UTF-8 U+200B to prove coordinates are not
  // misclassified as text.
  coordinateBytes:Buffer.from([0xe2,0x80,0x8b,0x12,0x34,0x56,0xe2,0x80,0x8b,0x00,0x00,0x01])
 }));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(safe),"safe-icc-ncl2-coordinates.png",".png"),[]);
 const zeroDevice=makeIccProfile("ncl2",makeIccNcl2Tag({name:"No Device Coordinates"}));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(zeroDevice),"safe-icc-ncl2-no-device.png",".png"),[]);
 const empty=makeIccProfile("ncl2",makeIccNcl2Tag({count:0}));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(empty),"safe-icc-ncl2-empty.png",".png"),[]);
 for(const at of [20,52,84,84+(38+2*3)]){
  const tag=makeIccNcl2Tag({prefix:"Brand",suffix:"Matte",names:["Ocean Blue","Warm Gray"],count:2,deviceCoordinates:3});
  hidden.copy(tag,at);
  const profile=makeIccProfile("ncl2",tag);
  assert.ok(scanBinaryUnicode(wrapIccInPng(profile),"hidden-icc-ncl2-"+at+".png",".png")
   .some(x=>x.codePoint==="INVALID_PNG_ICC_NCL2_ASCII"),"hidden Unicode in name field at byte "+at+" must be rejected");
 }
 const malformed=makeIccNcl2Tag();malformed.writeUInt32BE(0xffffffff,12);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("ncl2",malformed)),"bad-icc-ncl2-count.png",".png")
  .some(x=>x.codePoint==="INVALID_PNG_ICC_NCL2_BOUNDS"));
 const truncated=Buffer.alloc(83);truncated.write("ncl2",0,"ascii");
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("ncl2",truncated)),"short-icc-ncl2-header.png",".png")
  .some(x=>x.codePoint==="INVALID_PNG_ICC_NCL2_HEADER"));
});
test("ICC pseq scans nested manufacturer and model mluc descriptions",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const safe=makeIccProfile("pseq",makeIccPseqTag([{manufacturerDescription:makeIccMlucTag([{text:"Maker"}]),modelDescription:makeIccMlucTag([{text:"Model"}])}]));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(safe),"safe-icc-pseq.png",".png"),[]);
 for(const [field,entry] of [
  ["manufacturer",{manufacturerDescription:makeIccMlucTag([{text:"Maker"+hidden}]),modelDescription:makeIccMlucTag([])}],
  ["model",{manufacturerDescription:makeIccMlucTag([]),modelDescription:makeIccMlucTag([{text:"Model"+hidden}])}]
 ]){
  const profile=makeIccProfile("pseq",makeIccPseqTag([entry]));
  assert.ok(scanBinaryUnicode(wrapIccInPng(profile),"hidden-icc-pseq-"+field+".png",".png").some(x=>x.codePoint==="U+200B"),field);
 }
 // ICC placeholder descriptions with zero localized records are valid.
 const placeholder=makeIccProfile("pseq",makeIccPseqTag([{}]));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(placeholder),"placeholder-icc-pseq.png",".png"),[]);
});
test("ICC v2 pseq accepts embedded legacy desc descriptions and placeholder tags",()=>{
  const manufacturer=makeIccDescTag({ascii:"Legacy Maker",unicode:"Fabricant"});
  const model=makeIccDescTag({ascii:"Legacy Model",unicode:"Modele"});
  const profile=makeIccProfile("pseq",makeIccPseqTag([{manufacturerDescription:manufacturer,modelDescription:model}]));
  assert.deepEqual(scanBinaryUnicode(wrapIccInPng(profile),"legacy-v2-pseq.png",".png"),[]);
  const placeholder=makeIccDescTag({ascii:"",unicode:""});
  assert.deepEqual(scanBinaryUnicode(wrapIccInPng(makeIccProfile("pseq",makeIccPseqTag([{manufacturerDescription:placeholder,modelDescription:placeholder}]))),"legacy-v2-pseq-placeholder.png",".png"),[]);
});
test("ICC v2 pseq scans hidden Unicode in all legacy desc text fields",()=>{
  const hidden=String.fromCodePoint(0x200b);
  for(const [field,description] of [
    ["manufacturer ASCII",makeIccDescTag({ascii:"Maker"+hidden})],
    ["manufacturer Unicode",makeIccDescTag({unicode:"Maker"+hidden})],
    ["manufacturer ScriptCode",makeIccDescTag({script:Buffer.from("Maker"+hidden,"utf8")})],
    ["model ASCII",makeIccDescTag({ascii:"Model"+hidden})],
    ["model Unicode",makeIccDescTag({unicode:"Model"+hidden})],
    ["model ScriptCode",makeIccDescTag({script:Buffer.from("Model"+hidden,"utf8")})]
  ]){
    const profile=makeIccProfile("pseq",makeIccPseqTag([{manufacturerDescription:field.startsWith("manufacturer")?description:makeIccDescTag(),modelDescription:field.startsWith("model")?description:makeIccDescTag()}]));
    const findings=scanBinaryUnicode(wrapIccInPng(profile),"hidden-legacy-pseq.png",".png");
    if(field.endsWith(" ASCII")) assert.ok(findings.some(x=>x.codePoint==="INVALID_PNG_ICC_DESC_ASCII_TEXT"),field);
    else assert.ok(findings.some(x=>x.codePoint==="U+200B"),field);
  }
});
test("ICC v2 pseq rejects malformed nested desc headers and lengths",()=>{
  const good=makeIccDescTag();
  const reserved=Buffer.from(good);reserved.writeUInt32BE(1,4);
  const badScript=Buffer.from(good);badScript[badScript.length-68]=68;
  const truncated=good.subarray(0,good.length-1);
  for(const [name,desc] of [["reserved",reserved],["script-count",badScript],["truncated",truncated]]){
    const tag=makeIccPseqTag([{manufacturerDescription:desc,modelDescription:makeIccDescTag()}]);
    const expected=name==="script-count"?"INVALID_PNG_ICC_DESC_SCRIPT_CODE_COUNT":name==="truncated"?"INVALID_PNG_ICC_PSEQ_DESCRIPTION_TYPE":"INVALID_PNG_ICC_PSEQ_DESC_BOUNDS";
    assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("pseq",tag)),"malformed-legacy-pseq-"+name+".png",".png").some(x=>x.codePoint===expected),name);
  }
});
test("ICC tag-table and embedded type signatures reject high-bit and UTF-8 invisible bytes",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const attacks=[
  ["high-bit",Buffer.from([0xc1,0x42,0x43,0x44])],
  ["utf8-invisible",Buffer.concat([hidden,Buffer.from([0x41])])]
 ];
 for(const [label,bytes] of attacks){
  const badTable=makeIccProfile("desc",makeIccMlucTag([{text:"visible"}]));
  bytes.copy(badTable,132);
  assert.ok(scanBinaryUnicode(wrapIccInPng(badTable),"bad-icc-table-signature-"+label+".png",".png")
   .some(x=>x.codePoint==="INVALID_PNG_ICC_TAG_SIGNATURE"),label+" tag-table");

  const badType=makeIccProfile("desc",makeIccMlucTag([{text:"visible"}]));
  bytes.copy(badType,144);
  assert.ok(scanBinaryUnicode(wrapIccInPng(badType),"bad-icc-type-signature-"+label+".png",".png")
   .some(x=>x.codePoint==="INVALID_PNG_ICC_TYPE_SIGNATURE"),label+" embedded type");

  const nested=makeIccPseqTag([{manufacturerDescription:makeIccMlucTag([]),modelDescription:makeIccMlucTag([])}]);
  bytes.copy(nested,32);
  const nestedProfile=makeIccProfile("pseq",nested);
  assert.ok(scanBinaryUnicode(wrapIccInPng(nestedProfile),"bad-nested-icc-type-"+label+".png",".png")
   .some(x=>x.codePoint==="INVALID_PNG_ICC_PSEQ_DESCRIPTION_TYPE"),label+" nested mluc");
 }
 const valid=makeIccProfile("desc",makeIccMlucTag([{text:"ordinary"}]));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(valid),"valid-icc-signatures.png",".png"),[]);
});

test("ICC pseq validates manufacturer, model and technology signatures as raw ASCII",()=>{
 const safe=makeIccProfile("pseq",makeIccPseqTag([{
  manufacturer:"ACME",model:"MODL",technology:"CRT ",manufacturerDescription:makeIccMlucTag([]),modelDescription:makeIccMlucTag([])
 }]));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(safe),"ascii-icc-pseq.png",".png"),[]);
 // An all-zero technology signature remains a valid unspecified value.
 const unspecified=makeIccProfile("pseq",makeIccPseqTag([{}]));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(unspecified),"zero-tech-icc-pseq.png",".png"),[]);
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 for(const [field,at] of [["manufacturer",12],["model",16],["technology",28]]){
  const tag=makeIccPseqTag([{}]);
  hidden.copy(tag,at);
  const findings=scanBinaryUnicode(wrapIccInPng(makeIccProfile("pseq",tag)),"hidden-pseq-"+field+".png",".png");
  assert.ok(findings.some(x=>x.codePoint==="INVALID_PNG_ICC_PSEQ_SIGNATURE_ASCII"),field);
 }
});
test("ICC pseq rejects malformed headers, nested mluc bounds and trailing payload",()=>{
 const valid=makeIccPseqTag([{}]);
 const reserved=Buffer.from(valid);reserved.writeUInt32BE(1,4);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("pseq",reserved)),"reserved-pseq.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_PSEQ_HEADER"));
 const malformed=Buffer.from(valid);malformed.writeUInt32BE(0xffffffff,12+20+8+4);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("pseq",malformed)),"bounds-pseq.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_PSEQ_MLUC_BOUNDS"));
 const trailing=Buffer.concat([valid,Buffer.from([0x41])]);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("pseq",trailing)),"trailing-pseq.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_PSEQ_TRAILING_DATA"));
});
test("ICC psid accepts multiple independent profile identifiers",()=>{
 const tag=makeIccPsidTag([
  {profileId:Buffer.alloc(16,1),description:makeIccMlucTag([{text:"First profile"}])},
  {profileId:Buffer.alloc(16,2),description:makeIccMlucTag([{text:"Second profile"}])}
 ]);
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(makeIccProfile("psid",tag)),"multiple-icc-psid.png",".png"),[]);
});
test("ICC psid scans profile descriptions and accepts shared identifiers",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const safe=makeIccProfile("psid",makeIccPsidTag([
  {profileId:Buffer.alloc(16,1),description:makeIccMlucTag([{text:"Profile one"}]),sharedKey:"same"},
  {profileId:Buffer.alloc(16,1),description:makeIccMlucTag([{text:"Profile one"}]),sharedKey:"same"}
 ]));
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(safe),"shared-icc-psid.png",".png"),[]);
 const malicious=makeIccProfile("psid",makeIccPsidTag([{description:makeIccMlucTag([{text:"Profile "+hidden}])}]));
 assert.ok(scanBinaryUnicode(wrapIccInPng(malicious),"hidden-icc-psid.png",".png").some(x=>x.codePoint==="U+200B"));
});
test("ICC psid rejects invalid offsets, overlaps and nonzero padding",()=>{
 const valid=makeIccPsidTag([{description:makeIccMlucTag([{text:"A"}])},{description:makeIccMlucTag([{text:"B"}])}]);
 const badOffset=Buffer.from(valid);badOffset.writeUInt32BE(0xffffffff,12);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("psid",badOffset)),"bad-psid-offset.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_PSID_OFFSET"));
 const overlap=Buffer.from(valid);overlap.writeUInt32BE(overlap.readUInt32BE(12)+16,20);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("psid",overlap)),"overlap-psid.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_PSID_STRUCTURE_BOUNDS"));
 const padding=Buffer.from(valid),firstOffset=padding.readUInt32BE(12),mluc=makeIccMlucTag([{text:"A"}]);
 padding[firstOffset+16+mluc.length]=0x41;
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("psid",padding)),"padding-psid.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_PSID_MLUC_BOUNDS"));
});
test("private ICC tag signatures cannot hide pseq or psid text-bearing types",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const cases=[
  ["pseq",makeIccPseqTag([{manufacturerDescription:makeIccMlucTag([{text:"Maker"+hidden}])}])],
  ["psid",makeIccPsidTag([{description:makeIccMlucTag([{text:"Profile"+hidden}])}])]
 ];
 for(const [kind,tag] of cases){
  assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("zzzz",tag)),"private-icc-"+kind+".png",".png").some(x=>x.codePoint==="U+200B"),kind);
 }
});
test("ICC pseq and psid tag signatures reject mismatched embedded types",()=>{
 for(const [signature,type,code] of [
  ["pseq","text","UNSUPPORTED_PNG_ICC_PSEQ_TAG_TYPE"],
  ["psid","text","UNSUPPORTED_PNG_ICC_PSID_TAG_TYPE"]
 ]){
  const wrong=Buffer.alloc(12);wrong.write(type,0,"ascii");
  assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile(signature,wrong)),"wrong-icc-"+signature+".png",".png").some(x=>x.codePoint===code));
 }
});
test("ICC text-bearing tag types are parsed independently of their tag signatures",()=>{
 const hidden=makeIccMlucTag([{language:"en",country:"US",text:"Private tag "+String.fromCodePoint(0x200b)}]);
 const profile=makeIccProfile("zzzz",hidden);
 assert.ok(scanBinaryUnicode(wrapIccInPng(profile),"private-icc-mluc.png",".png").some(x=>x.codePoint==="U+200B"));
});

test("JPEG rejects hidden payload bytes after the first EOI marker",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const makeJpeg=()=>Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe1,Buffer.concat([Buffer.from("http://ns.adobe.com/xap/1.0/\0"),Buffer.from("ordinary metadata")])),Buffer.from([0xff,0xda,0,2,0x11,0x22,0xff,0xd9])]);
 const valid=makeJpeg();
 assert.deepEqual(scanBinaryUnicode(valid,"valid.jpg",".jpg"),[]);
 const payloadAfterEoi=Buffer.concat([valid,hidden,Buffer.from([0xff,0xd9])]);
 const findings=scanBinaryUnicode(payloadAfterEoi,"hidden-after-eoi.jpg",".jpg");
 assert.ok(findings.some(x=>x.codePoint==="JPEG_TRAILING_DATA_AFTER_EOI"),"trailing payload must fail closed");
 assert.ok(!findings.some(x=>x.codePoint==="U+200B"),"unparsed trailing bytes must not be treated as scanned text");
});

test("JPEG rejects a second EOI marker and arbitrary trailing bytes",()=>{
 const makeJpeg=()=>Buffer.concat([Buffer.from([0xff,0xd8]),Buffer.from([0xff,0xda,0,2,0x11,0x22,0xff,0xd9])]);
 for(const [label,trailer] of [
   ["second-eoi",Buffer.from([0xff,0xd9])],
   ["arbitrary",Buffer.from([0x41,0x42,0x43])]
 ]) {
   const findings=scanBinaryUnicode(Buffer.concat([makeJpeg(),trailer]),label+".jpg",".jpg");
   assert.ok(findings.some(x=>x.codePoint==="JPEG_TRAILING_DATA_AFTER_EOI"),label);
 }
});

test("GIF scans XMP application extensions, skips known animation controls, and rejects unknown applications",()=>{
 const xmp=makeGifApplication("XMP DataXMP",Buffer.concat([Buffer.from("<x>"+String.fromCodePoint(0x200b)+"</x>"),Buffer.from([1])]));
 assert.ok(scanBinaryUnicode(xmp,"xmp.gif",".gif").some(x=>x.codePoint==="U+200B"));
 const net=makeGifApplication("NETSCAPE2.0",Buffer.from([1,0,0]));assert.deepEqual(scanBinaryUnicode(net,"netscape.gif",".gif"),[]);
 const unknown=makeGifApplication("UNKNOWN0000",Buffer.from("opaque"));
 assert.ok(scanBinaryUnicode(unknown,"unknown-app.gif",".gif").some(x=>x.codePoint==="UNSCANNED_GIF_APPLICATION_EXTENSION"));
});

test("GIF rejects unknown extension labels with hidden Unicode while scanning known comments",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const knownComment=Buffer.concat([Buffer.from("GIF89a"),Buffer.from([1,0,1,0,0,0,0,0x21,0xfe,hidden.length]),hidden,Buffer.from([0,0x3b])]);
 assert.ok(scanBinaryUnicode(knownComment,"known-comment.gif",".gif").some(x=>x.codePoint==="U+200B"));
 const unknown=Buffer.concat([Buffer.from("GIF89a"),Buffer.from([1,0,1,0,0,0,0,0x21,0xce,hidden.length]),hidden,Buffer.from([0,0x3b])]);
 assert.ok(scanBinaryUnicode(unknown,"unknown-extension.gif",".gif").some(x=>x.codePoint==="UNSCANNED_GIF_EXTENSION"));
});

test("GIF validates exact NETSCAPE2.0 and ANIMEXTS1.0 loop-extension payloads",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 for(const app of ["NETSCAPE2.0","ANIMEXTS1.0"]) {
  const valid=makeGifApplication(app,Buffer.from([1,0,0]));
  assert.deepEqual(scanBinaryUnicode(valid,app+".gif",".gif"),[],app+" valid loop block");
  const malformedPayload=makeGifApplication(app,Buffer.concat([Buffer.from([1,0,0]),hidden]));
  assert.ok(scanBinaryUnicode(malformedPayload,app+"-hidden-in-loop.gif",".gif")
    .some(x=>x.codePoint==="INVALID_GIF_LOOP_EXTENSION"),app+" hidden bytes in oversized loop block");
  const wrongFunction=makeGifApplication(app,Buffer.from([2,0,0]));
  assert.ok(scanBinaryUnicode(wrongFunction,app+"-wrong-function.gif",".gif")
    .some(x=>x.codePoint==="INVALID_GIF_LOOP_EXTENSION"),app+" unsupported loop function");
  const extraBlock=Buffer.concat([
   Buffer.from("GIF89a"),Buffer.from([1,0,1,0,0,0,0,0x21,0xff,11]),Buffer.from(app,"ascii"),
   Buffer.from([3,1,0,0,hidden.length]),hidden,Buffer.from([0,0x3b])
  ]);
  assert.ok(scanBinaryUnicode(extraBlock,app+"-extra-block.gif",".gif")
    .some(x=>x.codePoint==="INVALID_GIF_LOOP_EXTENSION"),app+" unexpected additional data sub-block");
 }
});

test("GIF rejects malformed Graphic Control and Application Extension block sizes",()=>{
 const makeGif=extension=>Buffer.concat([Buffer.from("GIF89a"),Buffer.from([1,0,1,0,0,0,0]),extension,Buffer.from([0x3b])]);
 const gceBadSize=makeGif(Buffer.from([0x21,0xf9,3,0,0,0,0,0x21,0xfe,1,0x41,0]));
 const gceBadTerm=makeGif(Buffer.from([0x21,0xf9,4,0,0,0,0,1,0x21,0xfe,1,0x41,0]));
 const appBadSize=makeGif(Buffer.concat([Buffer.from([0x21,0xff,10]),Buffer.from("XMP DataXMP"),Buffer.from([0,0x3b])]));
 assert.ok(scanBinaryUnicode(gceBadSize,"gce-size.gif",".gif").some(x=>x.codePoint==="INVALID_GIF_GRAPHIC_CONTROL_SIZE"));
 assert.ok(scanBinaryUnicode(gceBadTerm,"gce-terminator.gif",".gif").some(x=>x.codePoint==="INVALID_GIF_GRAPHIC_CONTROL_TERMINATOR"));
 assert.ok(scanBinaryUnicode(appBadSize,"app-size.gif",".gif").some(x=>x.codePoint==="INVALID_GIF_APPLICATION_HEADER_SIZE"));
});
test("ICO validates DIB biSizeImage against the calculated XOR bitmap extent",()=>{
  const makeIcon=sizeImage=>{
    const dib=Buffer.alloc(48);
    dib.writeUInt32LE(40,0);dib.writeInt32LE(1,4);dib.writeInt32LE(2,8);
    dib.writeUInt16LE(1,12);dib.writeUInt16LE(32,14);dib.writeUInt32LE(sizeImage,20);
    const ico=Buffer.alloc(22+dib.length);
    ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico[6]=1;ico[7]=1;
    ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);ico.writeUInt32LE(dib.length,14);ico.writeUInt32LE(22,18);
    dib.copy(ico,22);return ico;
  };
  // A zero biSizeImage is explicitly permitted; a non-zero value must equal
  // the 4-byte XOR bitmap (the AND mask is not included in biSizeImage).
  assert.deepEqual(scanBinaryUnicode(makeIcon(0),"ico-zero-sizeimage.ico",".ico"),[]);
  assert.deepEqual(scanBinaryUnicode(makeIcon(4),"ico-exact-sizeimage.ico",".ico"),[]);
  for(const [label,size] of [["undersized",1],["oversized",5],["overflow-value",0xffffffff]]) {
    assert.ok(scanBinaryUnicode(makeIcon(size),label+"-sizeimage.ico",".ico")
      .some(x=>x.codePoint==="INVALID_ICO_DIB_IMAGE_SIZE"),label);
  }
});

test("ICO rejects hidden Unicode in unparsed DIB bytes after pixel and mask data",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8"),dib=Buffer.alloc(48+hidden.length);
 dib.writeUInt32LE(40,0);dib.writeInt32LE(1,4);dib.writeInt32LE(2,8);dib.writeUInt16LE(1,12);dib.writeUInt16LE(32,14);hidden.copy(dib,48);
 const ico=Buffer.alloc(22+dib.length);ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico[6]=1;ico[7]=1;
 ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);ico.writeUInt32LE(dib.length,14);ico.writeUInt32LE(22,18);dib.copy(ico,22);
 assert.ok(scanBinaryUnicode(ico,"hidden-unparsed-dib.ico",".ico").some(x=>x.codePoint==="UNPARSED_ICO_DIB_DATA"));
});

test("ICO scans BITMAPV5 embedded ICC profiles and rejects malformed profile offsets",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8"),profile=makeIccMluc(hidden),dib=Buffer.alloc(132+profile.length);
 dib.writeUInt32LE(124,0);dib.writeInt32LE(1,4);dib.writeInt32LE(2,8);dib.writeUInt16LE(1,12);dib.writeUInt16LE(32,14);
 dib.writeUInt32LE(0x4d424544,56);dib.writeUInt32LE(132,112);dib.writeUInt32LE(profile.length,116);profile.copy(dib,132);
 const ico=Buffer.alloc(22+dib.length);ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico[6]=1;ico[7]=1;ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);ico.writeUInt32LE(dib.length,14);ico.writeUInt32LE(22,18);dib.copy(ico,22);
 assert.ok(scanBinaryUnicode(ico,"v5-icc.ico",".ico").some(x=>x.codePoint==="U+200B"));
 const bad=Buffer.from(ico);bad.writeUInt32LE(0xfffffff0,22+112);
 assert.ok(scanBinaryUnicode(bad,"bad-v5-icc.ico",".ico").some(x=>x.codePoint==="INVALID_ICO_DIB_PROFILE_BOUNDS"));
});

test("PDF decodes UTF-16 XMP metadata streams and rejects trailing Flate bytes",()=>{
 const le=Buffer.concat([Buffer.from([0xff,0xfe]),Buffer.from("<x>"+String.fromCodePoint(0x200b)+"</x>","utf16le")]),compressed=zlib.deflateSync(le);
 const pdf=Buffer.concat([Buffer.from("%PDF-1.7\n<< /Type /Metadata /Subtype /XML /Length "+compressed.length+" /Filter /FlateDecode >>\nstream\n"),compressed,Buffer.from("\nendstream\n%%EOF")]);
 assert.ok(scanBinaryUnicode(pdf,"utf16-xmp.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
 const trailing=Buffer.concat([compressed,Buffer.from([0x41])]),bad=Buffer.concat([Buffer.from("%PDF-1.7\n<< /Type /Metadata /Subtype /XML /Length "+trailing.length+" /Filter /FlateDecode >>\nstream\n"),trailing,Buffer.from("\nendstream\n%%EOF")]);
 assert.ok(scanBinaryUnicode(bad,"trailing-xmp.pdf",".pdf").some(x=>x.codePoint==="INVALID_PDF_METADATA_COMPRESSION_OR_BUDGET"));
});


test("TIFF rejects high-bit byte-order marker spoofing in PNG EXIF",()=>{
 const valid=makeTiffTextField(0x010d,2,Buffer.from("Name\0"));
 for(const [label,first,second] of [["II-first",0xc9,0x49],["II-second",0x49,0xc9],["MM-first",0xcd,0x4d],["MM-second",0x4d,0xcd]]){
  const forged=Buffer.from(valid);forged[0]=first;forged[1]=second;
  const png=makePng([["IHDR",Buffer.alloc(13)],["eXIf",forged],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
  assert.ok(scanBinaryUnicode(png,label+".png",".png").some(x=>x.codePoint==="INVALID_PNG_EXIF_BYTE_ORDER"),label);
 }
});

test("TIFF scans arbitrary ASCII metadata tags and Windows XP UTF-16 fields",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const ascii=makeTiffTextField(0x010d,2,Buffer.concat([Buffer.from("Document "),hidden,Buffer.from([0])]));
 const xpText=Buffer.from("XP comment "+String.fromCodePoint(0x200b),"utf16le");
 const xp=makeTiffTextField(0x9c9c,1,xpText);
 for(const [label,tiff] of [["document-name",ascii],["xp-comment",xp]]){
  const png=makePng([["IHDR",Buffer.alloc(13)],["eXIf",tiff],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
  const findings=scanBinaryUnicode(png,label+".png",".png");
  if(label==="document-name") assert.ok(findings.some(x=>x.codePoint==="INVALID_PNG_EXIF_ASCII_TEXT"),label);
  else assert.ok(findings.some(x=>x.codePoint==="U+200B"),label);
 }
});

test("PDF decodes escaped metadata names before matching text keys",()=>{
 const hidden=String.fromCodePoint(0x200b);
 const pdf=Buffer.from("%PDF-1.7\n/Tit#6ce (title "+hidden+") /Actu#61lText <"+Buffer.from(hidden).toString("hex")+">\n%%EOF");
 assert.ok(scanBinaryUnicode(pdf,"escaped-metadata.pdf",".pdf").some(x=>x.codePoint==="U+200B"));
 const malformed=Buffer.from("%PDF-1.7\n/Tit#6xle (hidden)\n");
 assert.ok(scanBinaryUnicode(malformed,"bad-name-escape.pdf",".pdf").some(x=>x.codePoint==="INVALID_PDF_NAME_ESCAPE"));
});

test("PNG fails closed on unknown ancillary chunks carrying hidden Unicode",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const png=makePng([["IHDR",Buffer.alloc(13)],["vpAg",hidden],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(png,"unknown-private-chunk.png",".png").some(x=>x.codePoint==="UNSCANNED_PNG_CHUNK"));
});

test("ZIP recursively scans nested PNG metadata entries",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const inner=makePng([["IHDR",Buffer.alloc(13)],["tEXt",Buffer.concat([Buffer.from("Comment\0"),hidden])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 const outer=makeZip(Buffer.from("assets/inner.png"),inner,{flags:0x0800,method:8});
 assert.ok(scanBinaryUnicode(outer,"nested-image.zip",".zip").some(x=>x.codePoint==="U+200B"));
});


test("JPEG fails closed on unrecognized APP markers and APP2 payloads",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const makeJpeg=(marker,payload)=>Buffer.concat([
  Buffer.from([0xff,0xd8]),jpegSegment(marker,payload),
  Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])
 ]);
 for(const marker of [0xe3,0xe4,0xe5,0xe6,0xe7,0xe8,0xe9,0xea,0xeb,0xec,0xef]){
  const findings=scanBinaryUnicode(makeJpeg(marker,Buffer.concat([Buffer.from("opaque "),hidden])),
   "unknown-app-"+marker.toString(16)+".jpg",".jpg");
  assert.ok(findings.some(x=>x.codePoint==="UNSCANNED_JPEG_APP_MARKER_"+marker.toString(16).toUpperCase()),"APP marker "+marker.toString(16));
 }
 assert.ok(scanBinaryUnicode(makeJpeg(0xe2,Buffer.concat([Buffer.from("MPF\0"),hidden])),
  "unknown-app2.jpg",".jpg").some(x=>x.codePoint==="UNSCANNED_JPEG_APP2"));
 assert.ok(scanBinaryUnicode(makeJpeg(0xe0,Buffer.concat([Buffer.from("unknown"),hidden])),
  "unknown-app0.jpg",".jpg").some(x=>x.codePoint==="UNSCANNED_JPEG_APP0"));
 assert.ok(scanBinaryUnicode(makeJpeg(0xee,Buffer.concat([Buffer.from("Adobe"),hidden])),
  "malformed-app14.jpg",".jpg").some(x=>x.codePoint==="UNSCANNED_JPEG_APP14"));
 const forgedAdobe=Buffer.alloc(12);forgedAdobe.write("Adobe",0,"ascii");forgedAdobe.writeUInt16BE(100,5);
 forgedAdobe[7]=0xe2;forgedAdobe[8]=0x80;
 assert.ok(scanBinaryUnicode(makeJpeg(0xee,forgedAdobe),"forged-app14-flags.jpg",".jpg")
  .some(x=>x.codePoint==="UNSCANNED_JPEG_APP14"));
});

test("JPEG accepts structurally valid JFIF, JFXX and Adobe APP14 compatibility payloads",()=>{
 const makeJpeg=(...segments)=>Buffer.concat([
  Buffer.from([0xff,0xd8]),...segments,Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])
 ]);
 const jfif=Buffer.alloc(14);jfif.write("JFIF\0",0,"ascii");jfif[5]=1;jfif[6]=2;jfif.writeUInt16BE(72,8);jfif.writeUInt16BE(72,10);
 const jfifThumb=Buffer.from(jfif);jfifThumb[12]=1;jfifThumb[13]=1;
 const jfifWithThumb=Buffer.concat([jfifThumb,Buffer.from([0x11,0x22,0x33])]);
 const palette=Buffer.concat([Buffer.from("JFXX\0","ascii"),Buffer.from([0x11,1,1]),Buffer.alloc(768),Buffer.from([7])]);
 const rgb=Buffer.concat([Buffer.from("JFXX\0","ascii"),Buffer.from([0x13,1,1,1,2,3])]);
 const adobe=Buffer.alloc(12);adobe.write("Adobe",0,"ascii");adobe.writeUInt16BE(100,5);
 for(const [label,segments] of [
  ["jfif",[jpegSegment(0xe0,jfif)]],
  ["jfif-thumbnail",[jpegSegment(0xe0,jfifWithThumb)]],
  ["jfxx-palette",[jpegSegment(0xe0,palette)]],
  ["jfxx-rgb",[jpegSegment(0xe0,rgb)]],
  ["adobe-app14",[jpegSegment(0xee,adobe)]]
 ]){
  assert.deepEqual(scanBinaryUnicode(makeJpeg(...segments),label+".jpg",".jpg"),[],label);
 }
});

test("JPEG recursively scans JFXX JPEG thumbnails and rejects malformed thumbnail layouts",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const inner=Buffer.concat([
  Buffer.from([0xff,0xd8]),
  jpegSegment(0xe1,Buffer.concat([Buffer.from("http://ns.adobe.com/xap/1.0/\0"),hidden])),
  Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])
 ]);
 const jfxx=Buffer.concat([Buffer.from("JFXX\0","ascii"),Buffer.from([0x10]),inner]);
 const outer=Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe0,jfxx),Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])]);
 const nestedFindings=scanBinaryUnicode(outer,"jfxx-nested-hidden.jpg",".jpg");
 assert.ok(nestedFindings.some(x=>x.codePoint==="U+200B"),JSON.stringify(nestedFindings));
 const badJfif=Buffer.from("JFIF\0","ascii");
 assert.ok(scanBinaryUnicode(Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe0,badJfif),Buffer.from([0xff,0xda,0,2,0xff,0xd9])]),
  "truncated-jfif.jpg",".jpg").some(x=>x.codePoint==="INVALID_JPEG_JFIF_HEADER"));
 const badPalette=Buffer.concat([Buffer.from("JFXX\0","ascii"),Buffer.from([0x11,1,1]),Buffer.alloc(767)]);
 assert.ok(scanBinaryUnicode(Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xe0,badPalette),Buffer.from([0xff,0xda,0,2,0xff,0xd9])]),
  "truncated-jfxx.jpg",".jpg").some(x=>x.codePoint==="INVALID_JPEG_JFXX_PALETTE_BOUNDS"));
});

test("JPEG rejects unrecognized APP1 and APP13 metadata payloads",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const makeJpeg=segment=>Buffer.concat([Buffer.from([0xff,0xd8]),segment,Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])]);
 const unknownApp1=makeJpeg(jpegSegment(0xe1,Buffer.concat([Buffer.from("Unknown APP1\0"),hidden])));
 assert.ok(scanBinaryUnicode(unknownApp1,"unknown-app1.jpg",".jpg").some(x=>x.codePoint==="UNSCANNED_JPEG_APP1"));
 const unknownApp13=makeJpeg(jpegSegment(0xed,Buffer.concat([Buffer.from("Unknown APP13\0"),hidden])));
 assert.ok(scanBinaryUnicode(unknownApp13,"unknown-app13.jpg",".jpg").some(x=>x.codePoint==="UNSCANNED_JPEG_APP13"));
});

test("JPEG rejects unsupported Photoshop APP13 resource IDs instead of skipping payloads",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const makeResource=(id,data)=>{
  const resource=Buffer.alloc(12+data.length+(data.length&1));
  resource.write("8BIM",0,"ascii");resource.writeUInt16BE(id,4);
  resource[6]=0;resource[7]=0;resource.writeUInt32BE(data.length,8);data.copy(resource,12);
  return Buffer.concat([Buffer.from("Photoshop 3.0\0"),resource]);
 };
 const makeJpeg=payload=>Buffer.concat([
  Buffer.from([0xff,0xd8]),jpegSegment(0xed,payload),
  Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])
 ]);
 for(const id of [0x03ed,0x0400,0x0420]){
  const jpeg=makeJpeg(makeResource(id,Buffer.concat([Buffer.from("opaque resource "),hidden])));
  const findings=scanBinaryUnicode(jpeg,"unsupported-photoshop-"+id.toString(16)+".jpg",".jpg");
  assert.ok(findings.some(x=>x.codePoint==="UNSCANNED_JPEG_PHOTOSHOP_RESOURCE"),"resource 0x"+id.toString(16));
 }
});
 
test("JPEG scans hidden Unicode in Photoshop APP13 Pascal resource names",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const name=Buffer.concat([Buffer.from([hidden.length]),hidden]);
 const resource=Buffer.alloc(6+name.length+((1+hidden.length)&1)+4);
 resource.write("8BIM",0,"ascii");resource.writeUInt16BE(0x0404,4);
 name.copy(resource,6);
 const sizeOffset=6+name.length+((1+hidden.length)&1);
 resource.writeUInt32BE(0,sizeOffset);
 const app13=Buffer.concat([Buffer.from("Photoshop 3.0\0"),resource]);
 const jpeg=Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xed,app13),Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])]);
 assert.ok(scanBinaryUnicode(jpeg,"hidden-photoshop-pascal-name.jpg",".jpg").some(x=>x.codePoint==="U+200B"));
});

test("nested ZIP archives share one aggregate decompression budget with their parent",()=>{
 const fourMiB=()=>Buffer.alloc(4*1024*1024,0x41);
 const inner=makeZipEntries([
  {name:Buffer.from("inner-one.txt"),data:fourMiB(),method:8},
  {name:Buffer.from("inner-two.txt"),data:fourMiB(),method:8},
  {name:Buffer.from("inner-three.txt"),data:fourMiB(),method:8}
 ]);
 const outer=makeZipEntries([
  {name:Buffer.from("nested.zip"),data:inner,method:0},
  {name:Buffer.from("sibling-one.txt"),data:fourMiB(),method:8},
  {name:Buffer.from("sibling-two.txt"),data:fourMiB(),method:8}
 ]);
 assert.ok(scanBinaryUnicode(outer,"nested-aggregate-budget.zip",".zip")
  .some(x=>x.codePoint==="NESTED_ZIP_DECOMPRESSED_TEXT_BUDGET_EXCEEDED"||x.codePoint==="ZIP_DECOMPRESSED_TEXT_BUDGET_EXCEEDED"));
});

test("JPEG scans Photoshop APP13 Pascal names and XMP resource 0x0424",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const xmp=Buffer.from("<x>"+String.fromCodePoint(0x200b)+"</x>");
 const name=Buffer.concat([Buffer.from([hidden.length]),hidden]);
 const namePadding=(1+hidden.length)&1;
 const sizeOffset=6+name.length+namePadding,xmpOffset=sizeOffset+4;
 const resource=Buffer.alloc(xmpOffset+xmp.length);
 resource.write("8BIM",0,"ascii");resource.writeUInt16BE(0x0424,4);
 name.copy(resource,6);resource.writeUInt32BE(xmp.length,sizeOffset);xmp.copy(resource,xmpOffset);
 const app13=Buffer.concat([Buffer.from("Photoshop 3.0\0"),resource]);
 const jpeg=Buffer.concat([Buffer.from([0xff,0xd8]),jpegSegment(0xed,app13),Buffer.from([0xff,0xda,0,2,0xff,0x00,0xff,0xd9])]);
 assert.ok(scanBinaryUnicode(jpeg,"photoshop-xmp.jpg",".jpg").some(x=>x.codePoint==="U+200B"),"hidden Pascal name and XMP resource");
});

test("ICC desc scans legacy ScriptCode bytes and rejects unexplained trailing bytes",()=>{
 const script=Buffer.alloc(67);Buffer.from(String.fromCodePoint(0x200b),"utf8").copy(script,0);
 const profile=makeIccDesc("Visible","Unicode fallback",script);
 const png=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(profile)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(png,"icc-script-hidden.png",".png").some(x=>x.codePoint==="U+200B"));
 const malformed=Buffer.from(profile);
 malformed.writeUInt32BE(malformed.readUInt32BE(0)+1,0);
 const badPng=makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(malformed)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(badPng,"icc-desc-trailing.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_PROFILE"));
});



test("pins the ISO code lists used by ICC mluc validation",()=>{
 const readCodes=name=>fs.readFileSync(path.join(__dirname,"../tools/data",name),"ascii").split(/\r?\n/).flatMap(line=>line.replace(/#.*$/,"").trim().split(/\s+/)).filter(Boolean);
 const languages=readCodes("icc-iso-639-1.txt"),countries=readCodes("icc-iso-3166-1-alpha2.txt");
 assert.equal(languages.length,183);
 assert.equal(new Set(languages).size,languages.length);
 assert.ok(languages.includes("en")&&languages.includes("nl"));
 assert.ok(!languages.includes("zz"));
 assert.equal(countries.length,249);
 assert.equal(new Set(countries).size,countries.length);
 assert.ok(countries.includes("US")&&countries.includes("NL"));
 assert.ok(!countries.includes("ZZ"));
});
test("ICC ISO code-list SHA-256 pins reject same-length tampering",()=>{
 const files=["icc-iso-639-1.txt","icc-iso-3166-1-alpha2.txt"];
 for(const name of files){
  const original=fs.readFileSync(path.join(__dirname,"../tools/data",name));
  assert.doesNotThrow(()=>loadIccCodeSet(name,original),name+" valid pinned bytes");
  const tampered=Buffer.from(original);
  const index=tampered.indexOf(0x0a)+1;
  tampered[index]=tampered[index]===0x61?0x62:0x61;
  assert.equal(tampered.length,original.length);
  assert.throws(()=>loadIccCodeSet(name,tampered),/Pinned ICC ISO code list SHA-256 mismatch/,name+" same-length tampering");
  const appended=Buffer.concat([original,Buffer.from("XX\n","ascii")]);
  assert.throws(()=>loadIccCodeSet(name,appended),/Pinned ICC ISO code list SHA-256 mismatch/,name+" appended data");
 }
 assert.throws(()=>loadIccCodeSet("unlisted-iso.txt",Buffer.from("en\n")),/Unpinned ICC ISO code list/);
});
test("ICC mluc validates raw locale bytes, assigned ISO codes, and reserved bytes",()=>{
 const wrap=profile=>makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(profile)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 const expectCode=(profile,code)=>assert.ok(scanBinaryUnicode(wrap(profile),"icc-mluc-validation.png",".png").some(x=>x.codePoint===code),code);
 // High-bit bytes must not be masked into ASCII letters by Buffer's ascii decoder.
 expectCode(makeIccMlucRecords([{languageBytes:Buffer.from([0xe5,0x6e]),country:"US",text:"x"}]),"INVALID_PNG_ICC_MLUC_LANGUAGE_CODE");
 expectCode(makeIccMlucRecords([{language:"en",countryBytes:Buffer.from([0xc5,0x53]),text:"x"}]),"INVALID_PNG_ICC_MLUC_COUNTRY_CODE");
 // Two-letter but unassigned codes are not ISO 639-1 / ISO 3166-1 values.
 expectCode(makeIccMlucRecords([{language:"zz",country:"US",text:"x"}]),"INVALID_PNG_ICC_MLUC_LANGUAGE_CODE");
 expectCode(makeIccMlucRecords([{language:"en",country:"ZZ",text:"x"}]),"INVALID_PNG_ICC_MLUC_COUNTRY_CODE");
 // The reserved uInt32 field must be zero; test a hidden-formatting byte sequence.
 expectCode(makeIccMlucRecords([{language:"en",country:"US",text:"x"}],{reservedBytes:Buffer.from([0x00,0xe2,0x80,0x8b])}),"INVALID_PNG_ICC_MLUC_RESERVED");
 assert.deepEqual(scanBinaryUnicode(wrap(makeIccMlucRecords([{language:"en",country:"US",text:"ok"}])),"valid-iso-mluc.png",".png"),[]);
 assert.deepEqual(scanBinaryUnicode(wrap(makeIccMlucRecords([{language:"EN",country:"us",text:"case-insensitive"}])),"case-insensitive-iso-mluc.png",".png"),[]);
});

test("ICC mluc accepts identical shared string ranges but rejects partial overlap",()=>{
 const wrap=profile=>makePng([["IHDR",Buffer.alloc(13)],["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(profile)])],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 const shared=makeIccMlucRecords([
  {language:"en",country:"US",text:"shared",storageKey:"same"},
  {language:"en",country:"GB",text:"shared",storageKey:"same"}
 ]);
 assert.deepEqual(scanBinaryUnicode(wrap(shared),"shared-mluc.png",".png"),[]);
 // ICC.1 explicitly documents UK as a compatible country-code example, although it is exceptionally reserved in ISO 3166-1.
 const iccUk=makeIccMlucRecords([{language:"en",country:"UK",text:"shared"}]);
 assert.deepEqual(scanBinaryUnicode(wrap(iccUk),"icc-uk-mluc.png",".png"),[]);
 const partial=Buffer.from(shared),tag=partial.subarray(144),secondRecord=16+12;
 // Point the second record one UTF-16 code unit into the shared first string.
 tag.writeUInt32BE(tag.readUInt32BE(secondRecord+8)+2,secondRecord+8);
 tag.writeUInt32BE(tag.readUInt32BE(secondRecord+4)-2,secondRecord+4);
 assert.ok(scanBinaryUnicode(wrap(partial),"partial-overlap-mluc.png",".png").some(x=>x.codePoint==="INVALID_PNG_ICC_MLUC_UNACCOUNTED_DATA"));
});
test("ICC mluc rejects hidden Unicode in languageCode and countryCode",()=>{
 const valid=makeIccMluc(Buffer.from("visible","utf8"));
 const wrap=profile=>makePng([
  ["IHDR",Buffer.alloc(13)],
  ["iCCP",Buffer.concat([Buffer.from("profile\0\0"),zlib.deflateSync(profile)])],
  ["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]
 ]);
 assert.deepEqual(scanBinaryUnicode(wrap(valid),"valid-mluc-locale.png",".png"),[]);
 // U+200B encoded as one UTF-16BE code unit in each two-byte locale field.
 for(const [field,offset,expected] of [
  ["languageCode",160,"INVALID_PNG_ICC_MLUC_LANGUAGE_CODE"],
  ["countryCode",162,"INVALID_PNG_ICC_MLUC_COUNTRY_CODE"]
 ]){
  const malformed=Buffer.from(valid);
  malformed[ offset ]=0x20;malformed[offset+1]=0x0b;
  const findings=scanBinaryUnicode(wrap(malformed),"hidden-mluc-"+field+".png",".png");
  assert.ok(findings.some(x=>x.codePoint===expected),field);
 }
});

test("ICC nested dict and psid mluc signatures reject high-bit and UTF-8 invisible bytes",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const attacks=[
  ["high-bit",Buffer.from([0xc1,0x6c,0x75,0x63])],
  ["utf8-invisible",Buffer.concat([hidden,Buffer.from([0x6c])])]
 ];
 const safeDict=makeIccDictTag([{
  name:"ProfilePurpose",value:"Photo",
  displayName:makeIccMlucTag([{language:"en",country:"US",text:"Display"}])
 }]);
 const safeDictOffset=safeDict.readUInt32BE(32);
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(makeIccProfile("meta",safeDict)),"valid-nested-dict-mluc.png",".png"),[]);
 const safePsid=makeIccPsidTag([{
  profileId:Buffer.alloc(16,1),
  description:makeIccMlucTag([{language:"en",country:"US",text:"Profile"}])
 }]);
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(makeIccProfile("psid",safePsid)),"valid-nested-psid-mluc.png",".png"),[]);
 for(const [label,bytes] of attacks){
  const badDict=Buffer.from(safeDict);bytes.copy(badDict,safeDictOffset);
  assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("meta",badDict)),"bad-nested-dict-mluc-"+label+".png",".png")
   .some(x=>x.codePoint==="INVALID_PNG_ICC_DICT_MLUC_TYPE"),label+" nested dict mluc signature");
  const badPsid=Buffer.from(safePsid),recordOffset=badPsid.readUInt32BE(12),nestedOffset=recordOffset+16;
  bytes.copy(badPsid,nestedOffset);
  assert.ok(scanBinaryUnicode(wrapIccInPng(makeIccProfile("psid",badPsid)),"bad-nested-psid-mluc-"+label+".png",".png")
   .some(x=>x.codePoint==="INVALID_PNG_ICC_PSID_MLUC_BOUNDS"),label+" nested psid mluc signature");
 }
});

test("ICC tag table enforces alignment, unique signatures and overlap safety while scanning unreferenced data",()=>{
 const wrap=profile=>wrapIccInPng(profile);
 const textTag=Buffer.from("text\0\0\0\0Visible\0","binary");
 const hiddenTag=Buffer.from("text\0\0\0\0Hidden\0","binary");
 const safe=makeIccProfileWithTags([
  {signature:"tst1",tag:textTag},
  {signature:"tst2",tag:hiddenTag}
 ]);
 assert.deepEqual(scanBinaryUnicode(wrap(safe),"valid-distinct-icc-tags.png",".png"),[]);
 const shared=makeIccProfileWithTags([
  {signature:"tst1",tag:textTag,sharedKey:"shared"},
  {signature:"tst2",tag:textTag,sharedKey:"shared"}
 ]);
 assert.deepEqual(scanBinaryUnicode(wrap(shared),"shared-icc-tag-data.png",".png"),[]);
 const duplicate=Buffer.from(safe);
 duplicate.write("tst1",144,"ascii");
 assert.ok(scanBinaryUnicode(wrap(duplicate),"duplicate-icc-tag-signature.png",".png")
  .some(x=>x.codePoint==="INVALID_PNG_ICC_DUPLICATE_TAG_SIGNATURE"));
 const misaligned=Buffer.from(safe);
 misaligned.writeUInt32BE(misaligned.readUInt32BE(136)+1,136);
 assert.ok(scanBinaryUnicode(wrap(misaligned),"misaligned-icc-tag-data.png",".png")
  .some(x=>x.codePoint==="INVALID_PNG_ICC_TAG_ALIGNMENT"));
 const overlapBytes=Buffer.from("text\0\0\0\0text\0\0\0\0","binary");
 const overlap=makeIccProfileWithTags([
  {signature:"tst1",tag:overlapBytes},
  {signature:"tst2",tag:Buffer.from("text\0\0\0\0","binary")}
 ]);
 const firstOffset=overlap.readUInt32BE(136);
 overlap.writeUInt32BE(firstOffset+8,148);
 assert.ok(scanBinaryUnicode(wrap(overlap),"partial-icc-tag-overlap.png",".png")
  .some(x=>x.codePoint==="INVALID_PNG_ICC_TAG_OVERLAP"));

 // A complete profile with one-byte NULL alignment padding is interoperable.
 const secondOffset=safe.readUInt32BE(148),secondLength=safe.readUInt32BE(152);
 assert.equal(safe[secondOffset+secondLength],0);
 assert.deepEqual(scanBinaryUnicode(wrap(safe),"valid-zero-icc-padding.png",".png"),[]);
 const nonzeroPadding=Buffer.from(safe);
 nonzeroPadding[secondOffset+secondLength]=0xe2;
 assert.deepEqual(scanBinaryUnicode(wrap(nonzeroPadding),"nonzero-icc-padding.png",".png"),[]);

 const insertGap=(profile,at,gap)=>{
  const changed=Buffer.alloc(profile.length+gap.length);
  profile.copy(changed,0,0,at);gap.copy(changed,at);profile.copy(changed,at+gap.length,at);
  changed.writeUInt32BE(changed.length,0);
  for(let i=0;i<profile.readUInt32BE(128);i++){
   const p=132+i*12,off=changed.readUInt32BE(p+4);
   if(off>=at)changed.writeUInt32BE(off+gap.length,p+4);
  }
  return changed;
 };
 const secondDataOffset=safe.readUInt32BE(148);
 const zeroGap=insertGap(safe,secondDataOffset,Buffer.alloc(4));
 assert.deepEqual(scanBinaryUnicode(wrap(zeroGap),"zero-icc-tag-gap.png",".png"),[]);
 const hiddenGap=insertGap(safe,secondDataOffset,Buffer.from([0xe2,0x80,0x8b,0]));
 assert.ok(scanBinaryUnicode(wrap(hiddenGap),"hidden-icc-tag-gap.png",".png")
  .some(x=>x.codePoint==="U+200B"));

 const trailing=Buffer.concat([safe,Buffer.from([0xe2,0x80,0x8b,0])]);
 trailing.writeUInt32BE(trailing.length,0);
 assert.ok(scanBinaryUnicode(wrap(trailing),"trailing-icc-tag-bytes.png",".png")
  .some(x=>x.codePoint==="U+200B"));
});

test("ICC rejects unknown tag data types while preserving registered binary XYZ payloads",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const unknown=Buffer.concat([Buffer.from("zzzz"),Buffer.alloc(4),hidden]);
 const rejected=scanBinaryUnicode(wrapIccInPng(makeIccProfile("priv",unknown)),"unknown-icc-type.png",".png");
 assert.ok(rejected.some(x=>x.codePoint==="UNSUPPORTED_PNG_ICC_UNKNOWN_TAG_TYPE"));
 // XYZ values are binary fixed-point numbers; bytes that happen to form a
 // UTF-8 invisible sequence are not text and must not be decoded as such.
 const xyz=Buffer.concat([Buffer.from("XYZ "),Buffer.alloc(4),hidden,Buffer.alloc(9)]);
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(makeIccProfile("wtpt",xyz)),"registered-icc-xyz.png",".png"),[]);
});

test("TIFF XMP tag 700 scans hidden Unicode and accepts valid UTF-8 metadata",()=>{
 const hidden=Buffer.from("<x>"+String.fromCodePoint(0x200b)+"</x>");
 const safe=Buffer.from("<x>Visible</x>");
 const wrap=data=>makeTiffFields([{tag:700,type:1,data}]);
 assert.ok(scanBinaryUnicode(wrap(hidden),"tiff-xmp-hidden.tif",".tif").some(x=>x.codePoint==="U+200B"));
 assert.deepEqual(scanBinaryUnicode(wrap(safe),"tiff-xmp-valid.tif",".tif"),[]);
 const malformed=scanBinaryUnicode(wrap(Buffer.from([0xff,0xfe,0x00])),"tiff-xmp-invalid.tif",".tif");
 assert.ok(malformed.some(x=>x.codePoint==="UNSCANNED_TIFF_XMP_ENCODING"));
});

test("TIFF ICC tag 34675 scans embedded profile text and preserves valid profiles",()=>{
 const hiddenProfile=makeIccMlucTag([{language:"en",country:"US",text:"Profile "+String.fromCodePoint(0x200b)}]);
 const profile=makeIccProfile("cprt",hiddenProfile);
 const wrap=data=>makeTiffFields([{tag:34675,type:7,data}]);
 assert.ok(scanBinaryUnicode(wrap(profile),"tiff-icc-hidden.tif",".tif").some(x=>x.codePoint==="U+200B"));
 const safeTag=Buffer.concat([Buffer.from("text"),Buffer.alloc(4),Buffer.from("Visible\0")]);
 assert.deepEqual(scanBinaryUnicode(wrap(makeIccProfile("cprt",safeTag)),"tiff-icc-valid.tif",".tif"),[]);
 assert.ok(scanBinaryUnicode(wrap(Buffer.from("not an ICC profile")),"tiff-icc-malformed.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_ICC_PROFILE"));
});

test("TIFF IPTC tag 33723 scans IIM datasets and validates extended lengths",()=>{
 const hidden=Buffer.from("Caption "+String.fromCodePoint(0x200b),"utf8");
 const dataset=(value)=>Buffer.concat([Buffer.from([0x1c,2,0x78,value.length>>8,value.length&0xff]),value]);
 const wrap=data=>makeTiffFields([{tag:33723,type:7,data}]);
 assert.ok(scanBinaryUnicode(wrap(dataset(hidden)),"tiff-iptc-hidden.tif",".tif").some(x=>x.codePoint==="U+200B"));
 assert.deepEqual(scanBinaryUnicode(wrap(dataset(Buffer.from("Visible"))),"tiff-iptc-valid.tif",".tif"),[]);
 const malformed=Buffer.from([0x1c,2,0x78,0,20,0x41]);
 assert.ok(scanBinaryUnicode(wrap(malformed),"tiff-iptc-truncated.tif",".tif")
  .some(x=>x.codePoint==="TRUNCATED_TIFF_IPTC_DATASET"));
 const extended=Buffer.concat([Buffer.from([0x1c,2,0x78,0x80,0x02,0x00,0x03]),Buffer.from("OK!")]);
 assert.deepEqual(scanBinaryUnicode(wrap(extended),"tiff-iptc-extended-valid.tif",".tif"),[]);
});

test("PNG EXIF TIFF metadata scans XMP, ICC and IPTC extension tags",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const xmp=makeTiffFields([{tag:700,type:1,data:Buffer.concat([Buffer.from("<x>"),hidden,Buffer.from("</x>")])}]);
 const iptc=makeTiffFields([{tag:33723,type:7,data:Buffer.concat([Buffer.from([0x1c,2,0x78,0,hidden.length]),hidden])}]);
 for(const [label,tiff] of [["xmp",xmp],["iptc",iptc]]){
  const png=makePng([["IHDR",Buffer.alloc(13)],["eXIf",tiff],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
  assert.ok(scanBinaryUnicode(png,"png-exif-"+label+".png",".png").some(x=>x.codePoint==="U+200B"),label);
 }
 const profile=makeIccProfile("cprt",makeIccMlucTag([{language:"en",country:"US",text:"ICC "+String.fromCodePoint(0x200b)}]));
 const icc=makeTiffFields([{tag:34675,type:7,data:profile}]);
 const png=makePng([["IHDR",Buffer.alloc(13)],["eXIf",icc],["IDAT",Buffer.from([0])],["IEND",Buffer.alloc(0)]]);
 assert.ok(scanBinaryUnicode(png,"png-exif-icc.png",".png").some(x=>x.codePoint==="U+200B"));
});


test("TIFF traverses SubIFDs through LONG and IFD offset types in both byte orders",()=>{
 for(const byteOrder of ["II","MM"])for(const pointerType of [4,13]){
  const hidden=makeTiffSubIfdFixture({byteOrder,pointerType,hidden:true});
  assert.ok(scanBinaryUnicode(hidden,"subifd-hidden-"+byteOrder+"-"+pointerType+".tif",".tif")
   .some(x=>x.codePoint==="U+200B"),byteOrder+" pointer type "+pointerType);
  const valid=makeTiffSubIfdFixture({byteOrder,pointerType,hidden:false});
  assert.deepEqual(scanBinaryUnicode(valid,"subifd-valid-"+byteOrder+"-"+pointerType+".tif",".tif"),[]);
 }
});

test("TIFF validates SubIFD offset arrays and preserves multiple-child compatibility",()=>{
 const valid=makeTiffSubIfdFixture({subIfdCount:2,hidden:true});
 assert.ok(scanBinaryUnicode(valid,"subifd-array-hidden.tif",".tif").some(x=>x.codePoint==="U+200B"));
 const bad=Buffer.from(valid);bad.writeUInt32LE(0xfffffff0,18);
 assert.ok(scanBinaryUnicode(bad,"subifd-array-oob.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_SUBIFD_BOUNDS"));
 const zero=Buffer.from(valid);zero.writeUInt32LE(0,26);
 assert.ok(scanBinaryUnicode(zero,"subifd-array-zero.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_SUBIFD_OFFSET"));
});

test("TIFF rejects empty root and child IFDs",()=>{
 const root=makeTiffSubIfdFixture();
 root.writeUInt16LE(0,8);
 assert.ok(scanBinaryUnicode(root,"empty-root-ifd.tif",".tif").some(x=>x.codePoint==="EMPTY_TIFF_IFD"));
 const child=makeTiffSubIfdFixture();
 child.writeUInt16LE(0,34);
 assert.ok(scanBinaryUnicode(child,"empty-subifd.tif",".tif").some(x=>x.codePoint==="EMPTY_TIFF_IFD"));
});
test("TIFF rejects empty next-IFDs and misaligned out-of-line metadata",()=>{
 const next=Buffer.alloc(40);
 next.write("II",0,"ascii");next.writeUInt16LE(42,2);next.writeUInt32LE(8,4);
 next.writeUInt16LE(1,8);next.writeUInt16LE(0x010e,10);next.writeUInt16LE(2,12);
 next.writeUInt32LE(4,14);next.write("OK\0\0",18,"binary");next.writeUInt32LE(34,22);
 next.writeUInt16LE(0,34);next.writeUInt32LE(0,36);
 const nextFindings=scanBinaryUnicode(next,"empty-next-ifd.tif",".tif");
 assert.ok(nextFindings.some(x=>x.codePoint==="EMPTY_TIFF_IFD"),JSON.stringify(nextFindings));
 const metadata=makeTiffSubIfdFixture({hidden:false});
 metadata.writeUInt32LE(89,44);
 assert.ok(scanBinaryUnicode(metadata,"odd-metadata-offset.tif",".tif").some(x=>x.codePoint==="MISALIGNED_TIFF_VALUE_OFFSET"));
});
test("TIFF rejects odd IFD, SubIFD target and external offset-array offsets",()=>{
 const root=makeTiffSubIfdFixture();
 root.writeUInt32LE(9,4);
 assert.ok(scanBinaryUnicode(root,"odd-root-ifd.tif",".tif").some(x=>x.codePoint==="MISALIGNED_TIFF_IFD_OFFSET"));
 const target=makeTiffSubIfdFixture();
 target.writeUInt32LE(35,18);
 assert.ok(scanBinaryUnicode(target,"odd-subifd-target.tif",".tif").some(x=>x.codePoint==="MISALIGNED_TIFF_IFD_OFFSET"));
 const array=makeTiffSubIfdFixture({subIfdCount:2});
 array.writeUInt32LE(27,18);
 assert.ok(scanBinaryUnicode(array,"odd-subifd-array.tif",".tif").some(x=>x.codePoint==="MISALIGNED_TIFF_SUBIFD_ARRAY_OFFSET"));
});
test("TIFF validates alignment of out-of-line values in unknown tags",()=>{
 const unknown=makeTiffSubIfdFixture({hidden:false});
 unknown.writeUInt16LE(0xc001,10);unknown.writeUInt32LE(2,14);unknown.writeUInt32LE(27,18);
 assert.ok(scanBinaryUnicode(unknown,"odd-unknown-value-offset.tif",".tif")
  .some(x=>x.codePoint==="MISALIGNED_TIFF_VALUE_OFFSET"));
});
test("TIFF accepts shared SubIFD references and big-endian offset arrays",()=>{
 const shared=makeTiffSharedSubIfdFixture({hidden:true});
 assert.ok(scanBinaryUnicode(shared,"shared-subifd-hidden.tif",".tif").some(x=>x.codePoint==="U+200B"));
 const sharedVisible=makeTiffSharedSubIfdFixture({hidden:false});
 assert.deepEqual(scanBinaryUnicode(sharedVisible,"shared-subifd-visible.tif",".tif"),[]);
 const bigEndian=makeTiffSubIfdFixture({byteOrder:"MM",pointerType:13,subIfdCount:2,hidden:true});
 assert.ok(scanBinaryUnicode(bigEndian,"big-endian-subifd-array.tif",".tif").some(x=>x.codePoint==="U+200B"));
});
test("TIFF SubIFD traversal detects cycles and rejects malformed pointer types",()=>{
 const cycle=makeTiffSubIfdFixture({cycle:true});
 assert.ok(scanBinaryUnicode(cycle,"subifd-cycle.tif",".tif").some(x=>x.codePoint==="TIFF_IFD_CYCLE"));
 const badType=makeTiffSubIfdFixture();
 badType.writeUInt16LE(3,12);
 assert.ok(scanBinaryUnicode(badType,"subifd-bad-type.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_SUBIFD_POINTER"));
 const badCount=makeTiffSubIfdFixture();
 badCount.writeUInt32LE(0,14);
 assert.ok(scanBinaryUnicode(badCount,"subifd-zero-count.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_SUBIFD_POINTER"));
});

test("TIFF SubIFD graph traversal enforces depth and offset-count resource limits",()=>{
 const deep=makeTiffSubIfdChain(10);
 assert.ok(scanBinaryUnicode(deep,"subifd-depth-limit.tif",".tif")
  .some(x=>x.codePoint==="TIFF_IFD_DEPTH_LIMIT_EXCEEDED"));
 const tooMany=makeTiffSubIfdFixture({subIfdCount:1});
 tooMany.writeUInt32LE(1025,14);
 assert.ok(scanBinaryUnicode(tooMany,"subifd-offset-budget.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_SUBIFD_POINTER"));
});


test("TIFF rejects unknown field types and unsupported UserComment encodings",()=>{
 const unknownType=makeTiffFields([{tag:0xc001,type:99,data:Buffer.from([0x41,0x42,0x43,0x44])}]);
 assert.ok(scanBinaryUnicode(unknownType,"unknown-tiff-field-type.tif",".tif")
  .some(x=>x.codePoint==="UNSUPPORTED_TIFF_FIELD_TYPE"));
 const userComment=Buffer.concat([Buffer.from("JUNK\0\0\0\0","binary"),Buffer.from("hidden")]);
 const badComment=makeTiffFields([{tag:0x9286,type:7,data:userComment}]);
 assert.ok(scanBinaryUnicode(badComment,"unknown-usercomment-encoding.tif",".tif")
  .some(x=>x.codePoint==="UNSUPPORTED_TIFF_USERCOMMENT_ENCODING"));
});

test("TIFF EXIF ASCII UserComment validates bytes and preserves compatible comments",()=>{
 const ascii=Buffer.from("ASCII\0\0\0");
 const makeComment=payload=>makeTiffFields([{tag:0x9286,type:7,data:Buffer.concat([ascii,payload])}]);
 const ordinary=makeComment(Buffer.from("A visible ASCII comment"));
 assert.deepEqual(scanBinaryUnicode(ordinary,"valid-ascii-usercomment.tif",".tif"),[]);
 const padded=makeComment(Buffer.from([0x48,0x69,0x09,0x0a,0x00,0x00]));
 assert.deepEqual(scanBinaryUnicode(padded,"padded-ascii-usercomment.tif",".tif"),[]);
 const highBit=makeComment(Buffer.from([0x41,0x80,0x42]));
 assert.ok(scanBinaryUnicode(highBit,"high-bit-ascii-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_ASCII"));
 const embeddedNul=makeComment(Buffer.from([0x41,0x00,0x42]));
 assert.ok(scanBinaryUnicode(embeddedNul,"embedded-nul-ascii-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_ASCII"));
 const utf16Like=makeComment(Buffer.from([0x41,0x00,0x42,0x00]));
 assert.ok(scanBinaryUnicode(utf16Like,"utf16-ascii-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_ASCII"));
 const control=makeComment(Buffer.from([0x41,0x1b,0x42]));
 assert.ok(scanBinaryUnicode(control,"control-ascii-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_ASCII"));
 const loneCr=makeComment(Buffer.from([0x41,0x0d]));
 assert.ok(scanBinaryUnicode(loneCr,"cr-ascii-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_ASCII"));
 const crlf=makeComment(Buffer.from([0x41,0x0d,0x0a]));
 assert.deepEqual(scanBinaryUnicode(crlf,"crlf-ascii-usercomment.tif",".tif"),[]);
 const crlfWithText=makeComment(Buffer.from([0x41,0x0d,0x0a,0x42]));
 assert.deepEqual(scanBinaryUnicode(crlfWithText,"crlf-text-ascii-usercomment.tif",".tif"),[]);
 const repeatedCrLf=makeComment(Buffer.from([0x41,0x0d,0x0a,0x42,0x0d,0x0a]));
 assert.deepEqual(scanBinaryUnicode(repeatedCrLf,"repeated-crlf-ascii-usercomment.tif",".tif"),[]);
 const crBeforeText=makeComment(Buffer.from([0x41,0x0d,0x42]));
 assert.ok(scanBinaryUnicode(crBeforeText,"cr-before-text-ascii-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_ASCII"));
 const crAtEnd=makeComment(Buffer.from([0x41,0x0d]));
 assert.ok(scanBinaryUnicode(crAtEnd,"cr-at-end-ascii-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_ASCII"));
 const wrongType=makeTiffFields([{tag:0x9286,type:2,data:Buffer.concat([ascii,Buffer.from("ordinary\0")])}]);
 assert.ok(scanBinaryUnicode(wrongType,"wrong-type-usercomment.tif",".tif")
  .some(x=>x.codePoint==="INVALID_TIFF_USERCOMMENT_TYPE"));
 const validUtf8Hidden=makeComment(Buffer.concat([Buffer.from("visible "),Buffer.from(String.fromCodePoint(0x200b),"utf8")]));
 assert.ok(scanBinaryUnicode(validUtf8Hidden,"utf8-hidden-usercomment.tif",".tif")
  .some(x=>x.codePoint==="U+200B"));
});

test("nested ZIP TIFF and TIFF UserComment hidden Unicode are scanned",()=>{
 const hidden=Buffer.from(String.fromCodePoint(0x200b),"utf8");
 const tiff=makeTiffFields([{tag:0x010e,type:7,data:Buffer.concat([Buffer.from("Visible "),hidden])}]);
 const nested=makeZipEntries([{name:Buffer.from("photo.tif"),data:tiff}]);
 assert.ok(scanBinaryUnicode(nested,"nested-tiff.zip",".zip").some(x=>x.codePoint==="U+200B"));
 const unknown=Buffer.concat([Buffer.from("JUNK\0\0\0\0","binary"),hidden]);
 const comment=makeTiffFields([{tag:0x9286,type:7,data:unknown}]);
 assert.ok(scanBinaryUnicode(comment,"hidden-unknown-usercomment.tif",".tif")
  .some(x=>x.codePoint==="UNSUPPORTED_TIFF_USERCOMMENT_ENCODING"));
});

test("ICC sig tags validate the embedded signature and reserved bytes",()=>{
 const makeSig=(reserved=0,signature=Buffer.from("TEST"))=>{
  const tag=Buffer.alloc(12);tag.write("sig ",0,"ascii");tag.writeUInt32BE(reserved,4);signature.copy(tag,8);
  return makeIccProfile("cprt",tag);
 };
 assert.deepEqual(scanBinaryUnicode(wrapIccInPng(makeSig()),"valid-icc-sig.png",".png"),[]);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeSig(1)),"bad-icc-sig-reserved.png",".png")
  .some(x=>x.codePoint==="INVALID_PNG_ICC_SIG_TAG"));
 const nonAscii=Buffer.from([0x54,0x45,0x80,0x54]);
 assert.ok(scanBinaryUnicode(wrapIccInPng(makeSig(0,nonAscii)),"bad-icc-sig-payload.png",".png")
  .some(x=>x.codePoint==="INVALID_PNG_ICC_SIG_TAG"));
});

test("ICC v2 and v4 profiles accept aligned tag gaps and trailing extension bytes while scanning gaps",()=>{
 const tag=makeIccMlucTag([{language:"en",country:"US",text:"ordinary profile text"}]);
 const makeProfile=(major,gap,tail)=>{
  const tableEnd=144,offset=tableEnd+gap.length;
  const profile=Buffer.alloc(offset+tag.length+tail.length);
  profile.writeUInt32BE(profile.length,0);profile[8]=major;profile.write("acsp",36,"ascii");
  profile.writeUInt32BE(1,128);profile.write("cprt",132,"ascii");
  profile.writeUInt32BE(offset,136);profile.writeUInt32BE(tag.length,140);
  gap.copy(profile,tableEnd);tag.copy(profile,offset);tail.copy(profile,offset+tag.length);
  return profile;
 };
 for(const major of [2,4]){
  const compatible=makeProfile(major,Buffer.from([0x41,0x42,0x43,0x44]),Buffer.from([0x45,0x46,0x47,0x48]));
  assert.deepEqual(scanBinaryUnicode(wrapIccInPng(compatible),"icc-v"+major+"-compatible.png",".png"),[]);
 }
 const hiddenGap=makeProfile(4,Buffer.from([0x41,0xe2,0x80,0x8b,0x42,0x43,0x44,0x45]),Buffer.alloc(0));
 assert.ok(scanBinaryUnicode(wrapIccInPng(hiddenGap),"icc-hidden-gap.png",".png").some(x=>x.codePoint==="U+200B"));
});
