/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */
(function (root) {
  "use strict";
  const MEDIA_AD = new TextEncoder().encode("media");
  function create(options) {
    const db=options.db, getKey=options.getKey, decryptFirst=options.decryptFirst;
    const cryptoProvider=options.crypto || globalThis.crypto, BlobType=options.Blob || Blob;
    const dataUrlToBlob=options.dataUrlToBlob, mediaHelpers=options.mediaHelpers;
    const createObjectURL=options.createObjectURL, revokeObjectURL=options.revokeObjectURL;
    const makeKey=options.makeKey || (()=>"v"+Date.now().toString(36)+Math.random().toString(36).slice(2,8));
    const onError=options.onError || (()=>{});
    if(!db || typeof db.put!=="function" || typeof db.del!=="function") throw new TypeError("LainDB adapter is required");
    if(typeof getKey!=="function" || typeof decryptFirst!=="function") throw new TypeError("media key adapters are required");
    if(!cryptoProvider || !cryptoProvider.subtle || typeof cryptoProvider.getRandomValues!=="function") throw new TypeError("WebCrypto is required");
    if(!BlobType || typeof dataUrlToBlob!=="function") throw new TypeError("Blob and data URL adapters are required");
    if(!mediaHelpers || typeof mediaHelpers.mediaKeysIn!=="function" || typeof mediaHelpers.unusedMediaKeys!=="function") throw new TypeError("LainMedia helpers are required");
    if(typeof createObjectURL!=="function" || typeof revokeObjectURL!=="function") throw new TypeError("Object URL adapters are required");
    const mediaUrls=new Map(), mediaInfo=new Map(), pendingMedia=[];
    let mediaWriteError="";
    async function sealedMedia(blob,mime=blob.type) {
      const key=await getKey(), iv=cryptoProvider.getRandomValues(new Uint8Array(12));
      const cipher=new Uint8Array(await cryptoProvider.subtle.encrypt({name:"AES-GCM",iv,additionalData:MEDIA_AD,tagLength:128},key,await blob.arrayBuffer()));
      const out=new Uint8Array(12+cipher.length); out.set(iv,0); out.set(cipher,12);
      return {mime,enc:1,data:out.buffer};
    }
    async function openMediaRecord(value) {
      if(BlobType && value instanceof BlobType) return value;
      if(!value || !value.data) return null;
      const data=value.data; let bytes;
      if(BlobType && data instanceof BlobType) bytes=new Uint8Array(await data.arrayBuffer());
      else if(data instanceof ArrayBuffer) bytes=new Uint8Array(data);
      else if(ArrayBuffer.isView(data)) bytes=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
      else return null;
      if(!value.enc) return data instanceof BlobType ? data : new BlobType([bytes],{type:value.mime||""});
      const plain=await decryptFirst({name:"AES-GCM",iv:bytes.subarray(0,12),additionalData:MEDIA_AD,tagLength:128},bytes.subarray(12));
      return new BlobType([plain],{type:value.mime||""});
    }
    function addMedia(key,blob) {
      const url=createObjectURL(blob); mediaUrls.set(key,url); mediaInfo.set(url,{key,mime:blob.type,blob}); return url;
    }
    function keyForMedia(src) {
      if(mediaInfo.has(src)) return mediaInfo.get(src).key;
      const key=makeKey(), blob=dataUrlToBlob(src); addMedia(key,blob);
      pendingMedia.push((async()=>{
        let record;
        try { record=await sealedMedia(blob); }
        catch(err) { mediaWriteError="encryption: "+((err&&err.name)||"Error")+(err&&err.message?" — "+err.message:""); onError("Could not encrypt restored media:",err); return false; }
        try { await db.put(key,record); return true; }
        catch(err) { mediaWriteError="IndexedDB: "+((err&&err.name)||"Error")+(err&&err.message?" — "+err.message:""); onError("Could not save media in IndexedDB:",err); return false; }
      })());
      return key;
    }
    function flushMedia() { mediaWriteError=""; return Promise.all(pendingMedia.splice(0)).then(oks=>oks.every(Boolean)); }
    function removeUnusedMedia(posts) {
      const used=mediaHelpers.mediaKeysIn(posts);
      for(const key of mediaHelpers.unusedMediaKeys(mediaUrls.keys(),used)) {
        const url=mediaUrls.get(key); revokeObjectURL(url); mediaInfo.delete(url); mediaUrls.delete(key);
        db.del(key).catch(()=>{});
      }
    }
    return Object.freeze({mediaUrls,mediaInfo,sealedMedia,openMediaRecord,addMedia,keyForMedia,flushMedia,removeUnusedMedia,get mediaWriteError(){return mediaWriteError;}});
  }
  const api=Object.freeze({create});
  if(typeof module==="object"&&module.exports) module.exports=api;
  if(root) root.LainMediaStore=api;
})(typeof globalThis!=="undefined"?globalThis:this);
