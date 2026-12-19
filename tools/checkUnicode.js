#!/usr/bin/env node
"use strict";

const { execFileSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const INVISIBLE_SEPARATOR = String.fromCodePoint(0x2063);
const ALLOWED_LINES = Object.freeze({
  "lainRecovery.js": ['  const DB_MARK = "<U+2063>db1:";'],
  "src/lainRecovery.js": ['  const DB_MARK = "<U+2063>db1:";'],
  "stats.js": ['  const DB_MARK = "<U+2063>db1:"; // the mark of a post text sealed in the database (same as wired.js)'],
  "src/stats.js": ['  const DB_MARK = "<U+2063>db1:"; // the mark of a post text sealed in the database (same as wired.js)'],
  "tests/lainRecovery.test.js": [
    '  assert.equal(DB_MARK, "<U+2063>db1:");',
    '  assert.equal(isDbSealed("<U+2063>db1:payload"), true);',
    '  for (const value of ["", "plain text", "db1:payload", null, undefined, 0, {}, new String("<U+2063>db1:payload")]) {'
  ],
  "LainBoard/AI-HANDOVER.md": [
    '- **2026-12-19 — Database-sealed marker helper extraction (OpenAI assistant):** Extracts the pure `isDbSealed()` marker check into `src/lainRecovery.js`, preserving the exact `<U+2063>db1:` marker and string-only behavior. Adds Node coverage for marked, unmarked, empty, and non-string values; integrates the recovery test suite into both required PR jobs. Updates the recovery module cache reference and app patch version. Root copies are generated from `src/`; target is `development`, with `main` and production unchanged.'
  ],
  "LainBoard/architecture.md": [
    '- `isDbSealed()` lives in `src/lainRecovery.js` and checks the existing `<U+2063>db1:` prefix on string values. Encryption, decryption, and storage operations remain in `wired.js`.'
  ]
});

const BINARY_EXTENSIONS = /\.(?:png|jpe?g|gif|webp|avif|heic|ico|icns|bmp|tiff?|pdf|zip|gz|7z|rar|tar|woff2?|ttf|otf|mp3|m4a|aac|flac|ogg|mp4|m4v|webm|mov|avi|mpeg?|wasm|sqlite3?)$/i;
const FORMAT_CHARACTER = /\p{Cf}/u;
const DEFAULT_IGNORABLE = /\p{Default_Ignorable_Code_Point}/u;
const CONTROL_CHARACTER = /\p{Cc}/u;
// Generated PDF.js embeds compact font/CMap byte strings; still scan it for invisible Unicode.
const CONTROL_CHARACTER_EXEMPT_FILES = new Set(["lainpdf.worker.mjs"]);

// Unicode 18.0.0 emoji variation bases are pinned in tools/data. This file is a
// generated projection of the official emoji-variation-sequences.txt; it contains
// only bases listed by Unicode, not a heuristic emoji range.
const EMOJI_VARIATION_DATA_SHA256 = "9da2efb70e43e9fa3705e98a9624827564fc2f0f92922a18ba25a61750ca0c52";
const EMOJI_VARIATION_BASES = loadEmojiVariationBases();
const ICC_ISO_CODE_LIST_SHA256 = Object.freeze({
  "icc-iso-639-1.txt": "49b96431c57c1dd352da0583582d376a2a412e073d0632662c9bc59b5b55cf77",
  "icc-iso-3166-1-alpha2.txt": "1852721320ff20194d37256b82d323c3d08ddd3489b53dcfcd3f14d4bba50b3f"
});
const ICC_ISO639_1_CODES = loadIccCodeSet("icc-iso-639-1.txt");
const ICC_ISO3166_1_ALPHA2_CODES = loadIccCodeSet("icc-iso-3166-1-alpha2.txt");

function loadIccCodeSet(filename, rawData) {
  const expectedDigest = ICC_ISO_CODE_LIST_SHA256[filename];
  if (!expectedDigest) throw new Error("Unpinned ICC ISO code list: " + filename);
  const bytes = rawData === undefined
    ? fs.readFileSync(path.join(__dirname, "data", filename))
    : Buffer.isBuffer(rawData) ? rawData : Buffer.from(rawData, "ascii");
  const actualDigest = crypto.createHash("sha256").update(bytes).digest("hex");
  if (actualDigest !== expectedDigest) throw new Error("Pinned ICC ISO code list SHA-256 mismatch: " + filename);
  return new Set(bytes.toString("ascii").split(/\r?\n/).flatMap(line => line.replace(/#.*$/, "").trim().split(/\s+/)).filter(Boolean));
}

function loadEmojiVariationBases(rawData) {
  if (rawData === undefined) {
    const dataPath = path.join(__dirname, "data", "emoji-variation-bases-18.0.0.txt");
    rawData = fs.readFileSync(dataPath, "utf8");
  }
  const actualDigest = crypto.createHash("sha256").update(rawData, "utf8").digest("hex");
  if (actualDigest !== EMOJI_VARIATION_DATA_SHA256) {
    throw new Error("Pinned Unicode emoji variation data SHA-256 mismatch");
  }
  if (!rawData.startsWith("# Unicode Emoji 18.0.0 variation-sequence bases.")) {
    throw new Error("Unexpected pinned Unicode emoji variation data version");
  }
  const lines = rawData.split(/\r?\n/);
  const bases = new Set();
  for (const raw of lines) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const match = /^([0-9A-F]{4,6})(?:-([0-9A-F]{4,6}))?$/.exec(line);
    if (!match) throw new Error("Invalid pinned Unicode emoji variation data: " + line);
    const first = Number.parseInt(match[1], 16);
    const last = Number.parseInt(match[2] || match[1], 16);
    if (last < first || last > 0x10ffff) throw new Error("Invalid pinned Unicode emoji variation range: " + line);
    for (let cp = first; cp <= last; cp++) bases.add(cp);
  }
  if (bases.size !== 371 || !bases.has(0x0023) || !bases.has(0x1f004) || bases.has(0x2756)) {
    throw new Error("Pinned Unicode emoji variation data is incomplete");
  }
  return bases;
}

function isInvisibleOrFormatting(cp) {
  const ch = String.fromCodePoint(cp);
  return cp === 0x2800 || FORMAT_CHARACTER.test(ch) || DEFAULT_IGNORABLE.test(ch);
}

function isAllowedEmojiVariation(text, index, cp) {
  if (cp !== 0xfe0e && cp !== 0xfe0f) return false;
  if (index === 0) return false;
  const previous = text.codePointAt(index - (text.charCodeAt(index - 1) >= 0xdc00 && text.charCodeAt(index - 1) <= 0xdfff ? 2 : 1));
  return EMOJI_VARIATION_BASES.has(previous);
}

function allowedLine(filePath, line) {
  const expected = ALLOWED_LINES[filePath];
  if (!expected) return false;
  const markerCount = line.split(INVISIBLE_SEPARATOR).length - 1;
  return markerCount === 1 && expected.some((value) =>
    value.replaceAll("<U+2063>", INVISIBLE_SEPARATOR) === line
  );
}

function finding(file, line, column, codePoint) {
  return { file, line, column, codePoint };
}

function codePointLabel(cp) {
  return "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
}

function scanText(text, filePath = "<input>", options = {}) {
  const findings = [];
  const checkControls = options.checkControls !== false && !CONTROL_CHARACTER_EXEMPT_FILES.has(filePath);
  const lines = text.split("\n");
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    // Strip CR only when this split line was actually terminated by LF.
    // A final lone CR (without a following LF) remains visible to the control check.
    const line = lineIndex < lines.length - 1 ? lines[lineIndex].replace(/\r$/, "") : lines[lineIndex];
    const permittedMarkerLine = allowedLine(filePath, line);
    let column = 0;
    let charIndex = 0;
    for (const ch of line) {
      column++;
      const cp = ch.codePointAt(0);
      if (cp === 0 && options.checkNul !== false) {
        findings.push(finding(filePath, lineIndex + 1, column, "NUL_BYTE"));
        charIndex += ch.length;
        continue;
      }
      // Tabs are permitted. Other C0/C1 controls are rejected.
      if (checkControls && cp !== 0x09 && CONTROL_CHARACTER.test(ch)) {
        findings.push(finding(filePath, lineIndex + 1, column, codePointLabel(cp)));
        charIndex += ch.length;
        continue;
      }
      if (!isInvisibleOrFormatting(cp)) { charIndex += ch.length; continue; }
      if ((cp === 0xfe0e || cp === 0xfe0f) && isAllowedEmojiVariation(line, charIndex, cp)) { charIndex += ch.length; continue; }
      if (cp === 0x2063 && permittedMarkerLine) { charIndex += ch.length; continue; }
      findings.push(finding(filePath, lineIndex + 1, column, codePointLabel(cp)));
      charIndex += ch.length;
    }
  }
  return findings;
}

function scanFilename(relativePath) {
  const findings = [];
  let column = 0;
  for (const ch of relativePath) {
    column++;
    const cp = ch.codePointAt(0);
    if ((cp !== 0x09 && CONTROL_CHARACTER.test(ch)) || isInvisibleOrFormatting(cp)) {
      findings.push(finding(relativePath, 0, column, codePointLabel(cp)));
    }
  }
  return findings;
}

function hasPrefix(bytes, prefix) {
  return bytes.length >= prefix.length && prefix.every((value, index) => bytes[index] === value);
}

function hasAscii(bytes, offset, value) {
  return bytes.length >= offset + value.length &&
    bytes.subarray(offset, offset + value.length).toString("ascii") === value;
}

function isWellFormedPng(bytes) {
  if (!hasPrefix(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return false;
  let offset = 8;
  let sawHeader = false;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (end > bytes.length) return false;
    if (!sawHeader) {
      if (type !== "IHDR" || length !== 13) return false;
      sawHeader = true;
    }
    offset = end;
    if (type === "IEND") return sawHeader && length === 0 && offset === bytes.length;
  }
  return false;
}

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function readSubBlocks(bytes, offset, collect) {
  const parts = [];
  while (offset < bytes.length) {
    const size = bytes[offset++];
    if (size === 0) return { next: offset, data: collect ? Buffer.concat(parts) : null, ok: true };
    if (offset + size > bytes.length) return { next: offset, data: null, ok: false };
    if (collect) parts.push(bytes.subarray(offset, offset + size));
    offset += size;
  }
  return { next: offset, data: null, ok: false };
}

function decodeMetadataText(bytes) {
  // ignoreBOM:true preserves U+FEFF as decoded text instead of silently
  // consuming it as a transport signature; the Unicode scanner must see it.
  if(bytes.length>=2&&bytes[0]===0xfe&&bytes[1]===0xff){
    if((bytes.length-2)%2)return null;
    const swapped=Buffer.alloc(bytes.length);
    for(let i=0;i<bytes.length;i+=2){swapped[i]=bytes[i+1];swapped[i+1]=bytes[i];}
    try{return Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(swapped),"utf8");}catch{return null;}
  }
  if(bytes.length>=2&&bytes[0]===0xff&&bytes[1]===0xfe){
    if((bytes.length-2)%2)return null;
    try{return Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(bytes),"utf8");}catch{return null;}
  }
  if(bytes.length>=8&&bytes.length%2===0){
    const n=Math.min(bytes.length,4096),pairs=Math.floor(n/2);let e=0,o=0;
    for(let i=0;i<n;i++)if(bytes[i]===0){if(i&1)o++;else e++;}
    if(pairs>=4&&o/pairs>.30&&e/pairs<.10){try{return Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(bytes),"utf8");}catch{return null;}}
    if(pairs>=4&&e/pairs>.30&&o/pairs<.10){
      const swapped=Buffer.alloc(bytes.length);for(let i=0;i<bytes.length;i+=2){swapped[i]=bytes[i+1];swapped[i+1]=bytes[i];}
      try{return Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(swapped),"utf8");}catch{return null;}
    }
  }
  try{new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);return bytes;}catch{return null;}
}
function extractTiffText(tiff,segments,errors,prefix="TIFF"){
  if(tiff.length<8){errors.push("TRUNCATED_"+prefix+"_HEADER");return;}
  const little=tiff[0]===0x49&&tiff[1]===0x49,big=tiff[0]===0x4d&&tiff[1]===0x4d;
  if(!little&&!big){errors.push("INVALID_"+prefix+"_BYTE_ORDER");return;}
  const u16=p=>p+2<=tiff.length?(little?tiff.readUInt16LE(p):tiff.readUInt16BE(p)):null;
  const u32=p=>p+4<=tiff.length?(little?tiff.readUInt32LE(p):tiff.readUInt32BE(p)):null;
  if(u16(2)!==42){errors.push("INVALID_"+prefix+"_MAGIC");return;}
  // Track the semantic role of each IFD. A shared ordinary/GPS offset is ambiguous.
  const visited=new Map(),active=new Set(),knownTextTags=new Set([0x010e,0x0131,0x013b,0x8298,0x0001,0x9286]),sizes={1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8,13:4};
  // Bound graph traversal independently of file size: malicious SubIFD graphs
  // must not cause unbounded recursion or quadratic revisiting.
  const MAX_IFD_DEPTH=8,MAX_IFDS=256,MAX_TOTAL_ENTRIES=16384,MAX_SUBIFD_OFFSETS=1024;
  let totalEntries=0,totalSubIfdOffsets=0;
  function visit(ifd,depth,isGpsIfd=false){
    if(!ifd)return;
    if(active.has(ifd)){errors.push("TIFF_IFD_CYCLE");return;}
    if(visited.has(ifd)){
      if(visited.get(ifd)!==isGpsIfd)errors.push("TIFF_IFD_ROLE_CONFLICT");
      return;
    }
    if(depth>MAX_IFD_DEPTH){errors.push("TIFF_IFD_DEPTH_LIMIT_EXCEEDED");return;}
    if(visited.size>=MAX_IFDS){errors.push("TIFF_IFD_COUNT_LIMIT_EXCEEDED");return;}
    if(ifd<8||(ifd&1)!==0||ifd+2>tiff.length){errors.push((ifd&1)?"MISALIGNED_"+prefix+"_IFD_OFFSET":"INVALID_"+prefix+"_IFD_OFFSET");return;}
    visited.set(ifd,isGpsIfd);active.add(ifd);
    const count=u16(ifd);
    if(count===null||count===0||count>4096||ifd+2+count*12+4>tiff.length){errors.push(count===0?"EMPTY_"+prefix+"_IFD":"INVALID_"+prefix+"_IFD_BOUNDS");active.delete(ifd);return;}
    totalEntries+=count;
    if(totalEntries>MAX_TOTAL_ENTRIES){errors.push("TIFF_IFD_ENTRY_LIMIT_EXCEEDED");active.delete(ifd);return;}
    const pointers=[],gpsPointers=[],subIfdPointers=[],pointerTags=new Set();
    for(let i=0;i<count;i++){
      const q=ifd+2+i*12,tag=u16(q),type=u16(q+2),n=u32(q+4),value=u32(q+8);
      if(tag===0x014a){
        // SubIFDs is an array of offsets. Classic TIFF uses LONG; TIFF/EP
        // additionally defines IFD as an offset type. A single offset may be
        // stored inline; multiple offsets are stored at the value offset.
        if(!n||(type!==4&&type!==13)||n>MAX_SUBIFD_OFFSETS-totalSubIfdOffsets||value===null){
          errors.push("INVALID_"+prefix+"_SUBIFD_POINTER");active.delete(ifd);return;
        }
        const bytes=n*4,at=bytes<=4?q+8:value;
        if(bytes>4&&(value<8||(value&1)!==0)){errors.push("MISALIGNED_"+prefix+"_SUBIFD_ARRAY_OFFSET");active.delete(ifd);return;}
        if(at<0||at>tiff.length||bytes>tiff.length-at){
          errors.push("INVALID_"+prefix+"_SUBIFD_BOUNDS");active.delete(ifd);return;
        }
        totalSubIfdOffsets+=n;
        for(let j=0;j<n;j++){
          const target=u32(at+j*4);
          if(target===null||target===0){errors.push("INVALID_"+prefix+"_SUBIFD_OFFSET");active.delete(ifd);return;}
          subIfdPointers.push(target);
        }
        continue;
      }
      if(tag===0x8769||tag===0x8825||tag===0xa005){
        if(type!==4||n!==1||value===null||value<8||(value&1)!==0){errors.push((value&1)?"MISALIGNED_"+prefix+"_IFD_POINTER":"INVALID_"+prefix+"_IFD_POINTER");active.delete(ifd);return;}
        if(pointerTags.has(tag)||pointers.includes(value)||gpsPointers.includes(value)){errors.push("INVALID_"+prefix+"_IFD_POINTER");active.delete(ifd);return;}
        pointerTags.add(tag);
        if(tag===0x8825)gpsPointers.push(value);else pointers.push(value);
        continue;
      }
      // TIFF metadata-bearing extension tags are byte-oriented fields, not
      // generic UNDEFINED blobs. Parse their complete payloads explicitly.
      if(tag===0x02bc||tag===0x8773||tag===0x83bb){
        const allowed=tag===0x02bc?[1]:[1,7];
        if(!n||!allowed.includes(type)){errors.push("INVALID_"+prefix+"_EXTENSION_METADATA_TYPE");active.delete(ifd);return;}
        const length=n,at=length<=4?q+8:value;
        if(length>4&&(value<8||(value&1)!==0)){errors.push("MISALIGNED_"+prefix+"_METADATA_OFFSET");active.delete(ifd);return;}
        if(at<0||at>tiff.length||length>tiff.length-at){errors.push("INVALID_"+prefix+"_EXTENSION_METADATA_BOUNDS");active.delete(ifd);return;}
        const field=tiff.subarray(at,at+length);
        if(tag===0x02bc){
          const decoded=decodeMetadataText(field);
          if(!decoded){errors.push("UNSCANNED_"+prefix+"_XMP_ENCODING");active.delete(ifd);return;}
          segments.push(decoded);
        }else if(tag===0x8773){
          extractIccText(field,segments,errors,prefix+"_ICC");
          if(errors.length){active.delete(ifd);return;}
        }else{
          let p=0;
          while(p<field.length){
            if(p+5>field.length||field[p]!==0x1c){errors.push("MALFORMED_"+prefix+"_IPTC_DATASET");active.delete(ifd);return;}
            let size=field.readUInt16BE(p+3),header=5;
            if(size&0x8000){
              const width=size&0x7fff;
              if(width<1||width>4||p+5+width>field.length){errors.push("INVALID_"+prefix+"_IPTC_EXTENDED_LENGTH");active.delete(ifd);return;}
              size=0;for(let j=0;j<width;j++)size=size*256+field[p+5+j];header+=width;
            }
            if(p+header+size>field.length){errors.push("TRUNCATED_"+prefix+"_IPTC_DATASET");active.delete(ifd);return;}
            segments.push(field.subarray(p+header,p+header+size));p+=header+size;
          }
        }
        continue;
      }
      // GPSProcessingMethod and GPSAreaInformation are EXIF UNDEFINED
      // fields with an explicit eight-byte character-code designator. Do
      // not let an ASCII-typed field bypass that decoder via generic TIFF
      // type-2 handling (notably short UTF-16BE payloads).
      if(isGpsIfd&&(tag===0x001b||tag===0x001c)&&type!==7){
        errors.push("INVALID_"+prefix+"_GPS_TEXT_TYPE");active.delete(ifd);return;
      }
      const valueUnit=sizes[type];
      if(!valueUnit){errors.push("UNSUPPORTED_"+prefix+"_FIELD_TYPE");active.delete(ifd);return;}
      if(n&&valueUnit&&n*valueUnit>4&&(value<8||(value&1)!==0)){
        errors.push("MISALIGNED_"+prefix+"_VALUE_OFFSET");active.delete(ifd);return;
      }
      const xpTextTag=tag>=0x9c9b&&tag<=0x9c9f;
      // Unknown UNDEFINED fields may still be text-bearing metadata. Decode
      // recognizable UTF-8/UTF-16 payloads and scan their raw bytes otherwise;
      // opaque non-text binary remains compatible with the existing scanner.
      const inspectUndefined=type===7&&!knownTextTags.has(tag)&&!xpTextTag;
      if(!n||(!knownTextTags.has(tag)&&type!==2&&!xpTextTag&&!inspectUndefined))continue;
      const unit=sizes[type];
      if(!unit||n>Math.floor(tiff.length/unit)){errors.push("INVALID_"+prefix+"_TEXT_FIELD_TYPE");active.delete(ifd);return;}
      const length=n*unit,at=length<=4?q+8:value;
      if(length>4&&(value<8||(value&1)!==0)){errors.push("MISALIGNED_"+prefix+"_TEXT_FIELD_OFFSET");active.delete(ifd);return;}
      if(at<0||at+length>tiff.length){errors.push("INVALID_"+prefix+"_TEXT_FIELD_BOUNDS");active.delete(ifd);return;}
      let field=tiff.subarray(at,at+length);
      if(xpTextTag){
        if(type!==1&&type!==7){errors.push("INVALID_"+prefix+"_XP_TEXT_TYPE");active.delete(ifd);return;}
        if(field.length%2){errors.push("INVALID_"+prefix+"_XP_TEXT_LENGTH");active.delete(ifd);return;}
        try{field=Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(field),"utf8");}
        catch{errors.push("INVALID_"+prefix+"_XP_TEXT_ENCODING");active.delete(ifd);return;}
      }else if(tag===0x9286){
        // EXIF UserComment is defined as UNDEFINED (TIFF type 7). Do not
        // reinterpret a differently typed field as a character-code designator.
        if(type!==7){errors.push("INVALID_"+prefix+"_USERCOMMENT_TYPE");active.delete(ifd);return;}
        if(field.length<8){errors.push("INVALID_"+prefix+"_USERCOMMENT_PREFIX");active.delete(ifd);return;}
        if(field.subarray(0,8).equals(Buffer.from("ASCII\0\0\0"))){
          field=field.subarray(8);
          // The EXIF ASCII designator is a byte-level promise. Reject high-bit
          // bytes, embedded NULs, and control bytes that could conceal UTF-16
          // or another encoding; allow ordinary whitespace and trailing NUL
          // padding used by compatible writers.
          let end=field.length;
          while(end>0&&field[end-1]===0)end--;
          const ascii=field.subarray(0,end);
          if(ascii.some((byte,index)=>byte<0x20&&byte!==0x09&&byte!==0x0a&&!(byte===0x0d&&ascii[index+1]===0x0a))){
            errors.push("INVALID_"+prefix+"_USERCOMMENT_ASCII");active.delete(ifd);return;
          }
          // Some legacy writers place UTF-8 text after the EXIF ASCII
          // designator. Preserve compatibility only when the complete byte
          // sequence is valid UTF-8; decode it so hidden Unicode is still
          // scanned. Invalid high-bit bytes remain a hard validation error.
          if(ascii.some(byte=>byte>0x7e)){
            const decoded=decodeMetadataText(ascii);
            if(!decoded){errors.push("INVALID_"+prefix+"_USERCOMMENT_ASCII");active.delete(ifd);return;}
            field=decoded;
          }else field=ascii;
        }
        else if(field.subarray(0,8).equals(Buffer.from("UNICODE\0"))){
          field=field.subarray(8);
          if(field.length%2){errors.push("INVALID_"+prefix+"_UNICODE_LENGTH");active.delete(ifd);return;}
          if(!little){const b=Buffer.alloc(field.length);for(let j=0;j<field.length;j+=2){b[j]=field[j+1];b[j+1]=field[j];}field=b;}
          try{field=Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(field),"utf8");}
          catch{errors.push("INVALID_"+prefix+"_UNICODE_TEXT");active.delete(ifd);return;}
        }else{errors.push("UNSUPPORTED_"+prefix+"_USERCOMMENT_ENCODING");active.delete(ifd);return;}
      }else if(type===7){
        if(isGpsIfd&&(tag===0x001b||tag===0x001c)){
          // EXIF GPSProcessingMethod and GPSAreaInformation carry an
          // eight-byte character-code designator. "UNICODE\0" explicitly
          // means UTF-16BE regardless of the enclosing TIFF byte order.
          const designator=field.subarray(0,8),payload=field.subarray(8);
          if(field.length<8){errors.push("INVALID_"+prefix+"_GPS_TEXT_DESIGNATOR");active.delete(ifd);return;}
          if(designator.equals(Buffer.from("UNICODE\0","ascii"))){
            if(payload.length%2){errors.push("INVALID_"+prefix+"_GPS_UNICODE_LENGTH");active.delete(ifd);return;}
            const swapped=Buffer.alloc(payload.length);
            for(let j=0;j<payload.length;j+=2){swapped[j]=payload[j+1];swapped[j+1]=payload[j];}
            try{field=Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(swapped),"utf8");}
            catch{errors.push("INVALID_"+prefix+"_GPS_UNICODE_TEXT");active.delete(ifd);return;}
          }else if(designator.equals(Buffer.from("ASCII\0\0\0","ascii"))){
            let end=payload.length;
            while(end>0&&payload[end-1]===0)end--;
            const ascii=payload.subarray(0,end);
            if(ascii.some(byte=>byte>0x7e||(byte<0x20&&byte!==0x09&&byte!==0x0a&&byte!==0x0d))){
              errors.push("INVALID_"+prefix+"_GPS_ASCII_TEXT");active.delete(ifd);return;
            }
            field=ascii;
          }else{
            // JIS and unknown designators are not decoded heuristically.
            errors.push("UNSUPPORTED_"+prefix+"_GPS_TEXT_ENCODING");active.delete(ifd);return;
          }
        }else{
          const d=decodeMetadataText(field);
          if(d)field=d;
        }
      }else if(type===2){
        if(!field.length||field[field.length-1]!==0||field.some(byte=>byte>0x7f)){
          errors.push("INVALID_"+prefix+"_ASCII_TEXT");active.delete(ifd);return;
        }
      }else{errors.push("UNSUPPORTED_"+prefix+"_TEXT_ENCODING");active.delete(ifd);return;}
      segments.push(field);
    }
    const next=u32(ifd+2+count*12);
    for(const target of pointers){visit(target,depth+1,false);if(errors.length)break;}
    if(!errors.length)for(const target of gpsPointers){visit(target,depth+1,true);if(errors.length)break;}
    if(!errors.length)for(const target of subIfdPointers){visit(target,depth+1,false);if(errors.length)break;}
    if(!errors.length&&next)visit(next,depth+1);
    active.delete(ifd);
  }
  const first=u32(4);
  if(first===null||first===0){errors.push("INVALID_"+prefix+"_IFD_OFFSET");return;}
  visit(first,0);
}
function isPrintableIccSignature(bytes, offset=0) {
  if(offset<0||offset+4>bytes.length)return false;
  for(let i=0;i<4;i++)if(bytes[offset+i]<0x20||bytes[offset+i]>0x7e)return false;
  return true;
}
function decodeIccUtf16Be(bytes, prefix, code) {
  if(bytes.length%2)throw new Error("odd UTF-16BE length");
  const little=Buffer.alloc(bytes.length);
  for(let i=0;i<bytes.length;i+=2){little[i]=bytes[i+1];little[i+1]=bytes[i];}
  try{return Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(little),"utf8");}
  catch{throw new Error(code);}
}
function extractIccMlucTag(tag,segments,errors,prefix,allowPadding=false){
  const fail=code=>{errors.push("INVALID_"+prefix+"_MLUC_"+code);return false;};
  if(tag.length<16)return fail("HEADER");
  if(tag.readUInt32BE(4)!==0)return fail("RESERVED");
  const count=tag.readUInt32BE(8),recordSize=tag.readUInt32BE(12);
  if(count>4096||recordSize!==12||16+count*recordSize>tag.length)return fail("RECORDS");
  const recordEnd=16+count*recordSize,ranges=[];
  for(let i=0;i<count;i++){
    const p=16+i*recordSize;
    const a=tag[p],b=tag[p+1],c=tag[p+2],d=tag[p+3];
    const letter=x=>(x>=0x41&&x<=0x5a)||(x>=0x61&&x<=0x7a);
    if(!letter(a)||!letter(b))return fail("LANGUAGE_CODE");
    if(!letter(c)||!letter(d))return fail("COUNTRY_CODE");
    const language=String.fromCharCode(a,b).toLowerCase(),country=String.fromCharCode(c,d).toUpperCase();
    if(!ICC_ISO639_1_CODES.has(language))return fail("LANGUAGE_CODE");
    if(!ICC_ISO3166_1_ALPHA2_CODES.has(country)&&country!=="UK")return fail("COUNTRY_CODE");
    const size=tag.readUInt32BE(p+4),offset=tag.readUInt32BE(p+8);
    if((size&1)||offset<recordEnd||offset+size>tag.length)return fail("TEXT_BOUNDS");
    ranges.push([offset,offset+size]);
    try{segments.push(decodeIccUtf16Be(tag.subarray(offset,offset+size),prefix,"TEXT"));}
    catch{return fail("TEXT");}
  }
  ranges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const unique=[];
  for(const range of ranges){const previous=unique[unique.length-1];if(previous&&range[0]===previous[0]&&range[1]===previous[1])continue;unique.push(range);}
  let covered=recordEnd;
  for(const [a,b] of unique){if(a!==covered)return fail("UNACCOUNTED_DATA");covered=b;}
  if(covered!==tag.length){
    const padding=tag.subarray(covered);
    if(!allowPadding||padding.length>3||padding.some(byte=>byte!==0))return fail("UNACCOUNTED_DATA");
  }
  return true;
}
function readIccMlucElementLength(container,offset,limit,prefix,errorCode){
  const fail=()=>{return null;};
  if(offset<0||offset+16>limit||!container.subarray(offset,offset+4).equals(Buffer.from("mluc")))return fail();
  if(container.readUInt32BE(offset+4)!==0)return fail();
  const count=container.readUInt32BE(offset+8),recordSize=container.readUInt32BE(offset+12);
  if(count>4096||recordSize!==12)return fail();
  const recordEnd=16+count*12;
  if(offset+recordEnd>limit)return fail();
  let end=recordEnd;
  for(let i=0;i<count;i++){
    const p=offset+16+i*12,size=container.readUInt32BE(p+4),at=container.readUInt32BE(p+8);
    if((size&1)||at<recordEnd||at>limit-offset||size>limit-offset-at)return fail();
    end=Math.max(end,at+size);
  }
  const aligned=(end+3)&~3;
  if(offset+aligned>limit)return fail();
  if(container.subarray(offset+end,offset+aligned).some(byte=>byte!==0))return fail();
  return aligned;
}
function readIccDescElementLength(container,offset,limit){
  if(offset<0||offset+12>limit||!container.subarray(offset,offset+4).equals(Buffer.from("desc")))return null;
  if(container.readUInt32BE(offset+4)!==0)return null;
  const asciiCount=container.readUInt32BE(offset+8);
  if(asciiCount<1||asciiCount>limit-offset-12)return null;
  const unicodeHeader=offset+12+asciiCount;
  if(unicodeHeader+8>limit)return null;
  const unicodeCount=container.readUInt32BE(unicodeHeader+4);
  const unicodeStart=unicodeHeader+8,unicodeBytes=unicodeCount*2;
  if(unicodeBytes>limit-unicodeStart-70)return null;
  return unicodeStart+unicodeBytes+70-offset;
}
function extractIccDescTag(tag,segments,errors,prefix){
  const fail=code=>{errors.push("INVALID_"+prefix+"_DESC_"+code);return false;};
  if(tag.length<12||tag.readUInt32BE(4)!==0)return fail("HEADER");
  const asciiCount=tag.readUInt32BE(8);
  if(asciiCount<1||asciiCount>tag.length-12)return fail("ASCII_BOUNDS");
  const unicodeHeader=12+asciiCount;
  if(unicodeHeader+8>tag.length)return fail("UNICODE_HEADER");
  const unicodeCount=tag.readUInt32BE(unicodeHeader+4),unicodeStart=unicodeHeader+8,unicodeBytes=unicodeCount*2;
  if(unicodeBytes>tag.length-unicodeStart-70||unicodeStart+unicodeBytes+70!==tag.length)return fail("UNICODE_BOUNDS");
  const ascii=tag.subarray(12,12+asciiCount);
  if(ascii[ascii.length-1]!==0||ascii.subarray(0,-1).some(byte=>byte===0||byte>0x7f))
    return fail("ASCII_TEXT");
  segments.push(ascii.subarray(0,ascii.length-1));
  try{segments.push(decodeIccUtf16Be(tag.subarray(unicodeStart,unicodeStart+unicodeBytes),prefix,"DESC_UNICODE_TEXT"));}
  catch{return fail("UNICODE_TEXT");}
  const scriptCount=tag[unicodeStart+unicodeBytes+2];
  if(scriptCount>67)return fail("SCRIPT_CODE_COUNT");
  segments.push(tag.subarray(unicodeStart+unicodeBytes+3,unicodeStart+unicodeBytes+70));
  return true;
}
function extractIccPseqTag(tag,segments,errors,prefix){
  const fail=code=>{errors.push("INVALID_"+prefix+"_PSEQ_"+code);return false;};
  if(tag.length<12||tag.readUInt32BE(4)!==0)return fail("HEADER");
  const count=tag.readUInt32BE(8);
  if(count>4096)return fail("COUNT");
  let p=12;
  for(let i=0;i<count;i++){
    if(p+20>tag.length)return fail("ENTRY_BOUNDS");
    // ICC manufacturer, model, and technology fields are four-byte ASCII
    // signatures. Validate their raw bytes (not Buffer's 7-bit-masked ASCII
    // decoder) so UTF-8 encodings of invisible Unicode cannot pass unnoticed.
    // An all-zero signature is retained for unspecified manufacturer/model
    // values and the reserved/unspecified technology value.
    for(const at of [p,p+4,p+16]){
      const field=tag.subarray(at,at+4);
      const unspecified=field.every(byte=>byte===0);
      if(!unspecified&&field.some(byte=>byte<0x20||byte>0x7e))return fail("SIGNATURE_ASCII");
    }
    // The eight device-attributes bytes are binary, not text.
    p+=20;
    for(let j=0;j<2;j++){
      // ICC v2 profileSequenceDescType embeds complete textDescriptionType
      // (desc) tags; v4 uses mluc. Accept both without assuming alignment
      // between the two variable-length legacy descriptions.
      if(tag.subarray(p,p+4).equals(Buffer.from("mluc"))){
        const size=readIccMlucElementLength(tag,p,tag.length,prefix,"PSEQ");
        if(size===null)return fail("MLUC_BOUNDS");
        if(!extractIccMlucTag(tag.subarray(p,p+size),segments,errors,prefix,true))return false;
        p+=size;
      }else if(tag.subarray(p,p+4).equals(Buffer.from("desc"))){
        const size=readIccDescElementLength(tag,p,tag.length);
        if(size===null)return fail("DESC_BOUNDS");
        if(!extractIccDescTag(tag.subarray(p,p+size),segments,errors,prefix))return false;
        p+=size;
      }else return fail("DESCRIPTION_TYPE");
    }
  }
  if(p!==tag.length)return fail("TRAILING_DATA");
  return true;
}
function extractIccPsidTag(tag,segments,errors,prefix){
  const fail=code=>{errors.push("INVALID_"+prefix+"_PSID_"+code);return false;};
  if(tag.length<12||tag.readUInt32BE(4)!==0)return fail("HEADER");
  const count=tag.readUInt32BE(8),tableEnd=12+count*8;
  if(count>4096||tableEnd>tag.length)return fail("POSITIONS");
  const offsets=[];
  for(let i=0;i<count;i++){
    const offset=tag.readUInt32BE(12+i*8);
    if(offset<tableEnd||offset%4!==0||offset+16>tag.length)return fail("OFFSET");
    offsets.push(offset);
  }
  const unique=[...new Set(offsets)].sort((a,b)=>a-b);
  let covered=tableEnd;
  for(let i=0;i<unique.length;i++){
    const offset=unique[i],gap=tag.subarray(covered,offset);
    if(gap.length>3||gap.some(byte=>byte!==0))return fail("UNACCOUNTED_DATA");
    const mlucOffset=offset+16;
    const mlucSize=readIccMlucElementLength(tag,mlucOffset,tag.length,prefix,"PSID");
    if(mlucSize===null)return fail("MLUC_BOUNDS");
    if(!extractIccMlucTag(tag.subarray(mlucOffset,mlucOffset+mlucSize),segments,errors,prefix,true))return false;
    covered=mlucOffset+mlucSize;
    const next=unique[i+1]??tag.length;
    const padding=tag.subarray(covered,next);
    if(next<covered||padding.length>3||padding.some(byte=>byte!==0))return fail("STRUCTURE_BOUNDS");
    covered=next;
  }
  if(covered!==tag.length)return fail("UNACCOUNTED_DATA");
  return true;
}
function extractIccDictTag(tag,segments,errors,prefix){
  const fail=code=>{errors.push("INVALID_"+prefix+"_DICT_"+code);return false;};
  if(tag.length<16||tag.readUInt32BE(4)!==0)return fail("HEADER");
  const count=tag.readUInt32BE(8),recordSize=tag.readUInt32BE(12);
  if(count>4096||![16,24,32].includes(recordSize)||16+count*recordSize>tag.length)return fail("RECORDS");
  const storageStart=16+count*recordSize,ranges=[];
  for(let i=0;i<count;i++){
    const p=16+i*recordSize;
    const fields=[];
    for(let j=0;j<recordSize/8;j++)fields.push([tag.readUInt32BE(p+j*8),tag.readUInt32BE(p+j*8+4)]);
    // Name is required; value is present even when it is a zero-length string.
    if(!fields[0][1]||!fields[0][0]||!fields[1][0])return fail("REQUIRED_STRING");
    for(let j=0;j<fields.length;j++){
      const [offset,size]=fields[j];
      if(!offset){if(size!==0)return fail("UNDEFINED_FIELD_SIZE");continue;}
      if(offset<storageStart||offset%4!==0||offset+size>tag.length)return fail("STRING_BOUNDS");
      if(j===0||j===1){
        try{segments.push(decodeIccUtf16Be(tag.subarray(offset,offset+size),prefix,"STRING_ENCODING"));}
        catch{return fail("STRING_ENCODING");}
      }else if(size!==0){
        if(size<28)return fail("MLUC_BOUNDS");
        const nested=tag.subarray(offset,offset+size);
        if(!nested.subarray(0,4).equals(Buffer.from("mluc")))return fail("MLUC_TYPE");
        if(!extractIccMlucTag(nested,segments,errors,prefix))return false;
      }
      if(size)ranges.push([offset,offset+size]);
    }
  }
  ranges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const unique=[];
  for(const range of ranges){const previous=unique[unique.length-1];if(previous&&range[0]===previous[0]&&range[1]===previous[1])continue;if(previous&&range[0]<previous[1])return fail("OVERLAPPING_STRINGS");unique.push(range);}
  let covered=storageStart;
  for(const [a,b] of unique){
    const gap=tag.subarray(covered,a);
    if(gap.length>3||gap.some(byte=>byte!==0))return fail("UNACCOUNTED_DATA");
    covered=b;
  }
  const tail=tag.subarray(covered);
  if(tail.length>3||tail.some(byte=>byte!==0))return fail("UNACCOUNTED_DATA");
  return true;
}
function extractIccNcl2Tag(tag,segments,errors,prefix){
  const fail=code=>{errors.push("INVALID_"+prefix+"_NCL2_"+code);return false;};
  // ICC.1:2022 Table 66: the fixed header is 84 bytes. The first
  // root-name field starts at 84, followed by 6 PCS-coordinate bytes
  // and the optional device-coordinate array.
  if(tag.length<84||tag.readUInt32BE(4)!==0)return fail("HEADER");
  const count=tag.readUInt32BE(12),deviceCoordinates=tag.readUInt32BE(16);
  if(count>4096||deviceCoordinates>15||84+count*(38+2*deviceCoordinates)!==tag.length)return fail("BOUNDS");
  const scanName=(offset)=>{
    const field=tag.subarray(offset,offset+32),nul=field.indexOf(0);
    if(nul<0)return false;
    for(let i=0;i<field.length;i++){
      if(i<nul){if(field[i]<0x20||field[i]>0x7e)return false;}
      else if(field[i]!==0)return false;
    }
    if(nul)segments.push(field.subarray(0,nul));
    return true;
  };
  if(!scanName(20)||!scanName(52))return fail("ASCII");
  let p=84;
  for(let i=0;i<count;i++){
    if(!scanName(p))return fail("ASCII");
    p+=38+2*deviceCoordinates;
  }
  return true;
}
function extractIccText(profile,segments,errors,prefix="ICC"){
  if(profile.length<132||profile.readUInt32BE(0)!==profile.length||!profile.subarray(36,40).equals(Buffer.from("acsp"))){errors.push("INVALID_"+prefix+"_PROFILE");return;}
  // ICC header fields that are four-byte signatures must be byte-validated
  // before the tag table is trusted. All-zero values remain accepted for
  // unspecified legacy/vendor fields; nonzero values must be printable ASCII.
  for(const offset of [4,48,52,80]){
    const field=profile.subarray(offset,offset+4);
    if(!field.every(byte=>byte===0)&&!isPrintableIccSignature(profile,offset)){
      errors.push("INVALID_"+prefix+"_HEADER_SIGNATURE");return;
    }
  }
  const count=profile.readUInt32BE(128);if(count>4096||132+count*12>profile.length){errors.push("INVALID_"+prefix+"_TAG_TABLE");return;}
  const tableEnd=132+count*12,entries=[],signatures=new Set();
  for(let i=0;i<count;i++){
    const p=132+i*12,off=profile.readUInt32BE(p+4),len=profile.readUInt32BE(p+8);
    if(!isPrintableIccSignature(profile,p)){errors.push("INVALID_"+prefix+"_TAG_SIGNATURE");return;}
    const sig=profile.toString("latin1",p,p+4);
    if(signatures.has(sig)){errors.push("INVALID_"+prefix+"_DUPLICATE_TAG_SIGNATURE");return;}
    signatures.add(sig);
    if(off%4!==0){errors.push("INVALID_"+prefix+"_TAG_ALIGNMENT");return;}
    if(off<tableEnd||len<8||off>profile.length||len>profile.length-off){errors.push("INVALID_"+prefix+"_TAG_BOUNDS");return;}
    entries.push({sig,off,len});
  }
  // ICC v2/v4 and vendor profiles may contain alignment gaps or trailing
  // bytes between/after tag elements. Avoid imposing a contiguous zero-padding
  // layout. Reject partial overlaps, allow exact shared blocks, and scan every
  // unreferenced byte range for hidden Unicode.
  const ranges=entries.slice().sort((a,b)=>a.off-b.off||a.len-b.len);
  let previous=null,cursor=tableEnd;
  for(const entry of ranges){
    if(previous&&entry.off<previous.off+previous.len&&
       (entry.off!==previous.off||entry.len!==previous.len)){
      errors.push("INVALID_"+prefix+"_TAG_OVERLAP");return;
    }
    if(previous&&entry.off===previous.off&&entry.len===previous.len)continue;
    if(entry.off>cursor)segments.push(profile.subarray(cursor,entry.off));
    cursor=Math.max(cursor,entry.off+entry.len);
    previous=entry;
  }
  if(cursor<profile.length)segments.push(profile.subarray(cursor));
  for(const {sig,off,len} of entries){
    const tag=profile.subarray(off,off+len);
    if(!isPrintableIccSignature(tag,0)){errors.push("INVALID_"+prefix+"_TYPE_SIGNATURE");return;}
    const kind=tag.toString("latin1",0,4);
    if(sig==="meta"&&kind!=="dict"){errors.push("UNSUPPORTED_"+prefix+"_META_TAG_TYPE");return;}
    if(sig==="ncl2"&&kind!=="ncl2"){errors.push("UNSUPPORTED_"+prefix+"_NCL2_TAG_TYPE");return;}
    if(sig==="pseq"&&kind!=="pseq"){errors.push("UNSUPPORTED_"+prefix+"_PSEQ_TAG_TYPE");return;}
    if(sig==="psid"&&kind!=="psid"){errors.push("UNSUPPORTED_"+prefix+"_PSID_TAG_TYPE");return;}
    if(kind==="mluc"){if(!extractIccMlucTag(tag,segments,errors,prefix))return;}
    else if(kind==="dict"){if(!extractIccDictTag(tag,segments,errors,prefix))return;}
    else if(kind==="ncl2"){if(!extractIccNcl2Tag(tag,segments,errors,prefix))return;}
    else if(kind==="pseq"){if(!extractIccPseqTag(tag,segments,errors,prefix))return;}
    else if(kind==="psid"){if(!extractIccPsidTag(tag,segments,errors,prefix))return;}
    else if(kind==="desc"){if(!extractIccDescTag(tag,segments,errors,prefix))return;}
    else if(kind==="text"){
      if(tag.readUInt32BE(4)!==0){errors.push("INVALID_"+prefix+"_TEXT_RESERVED");return;}
      const ascii=tag.subarray(8);
      if(!ascii.length||ascii[ascii.length-1]!==0||ascii.subarray(0,-1).some(byte=>byte===0||byte>0x7f)){
        errors.push("INVALID_"+prefix+"_TEXT_ASCII");return;
      }
      segments.push(ascii.subarray(0,ascii.length-1));
    }
    else if(kind==="data"){
      if(len<12||tag.readUInt32BE(4)!==0){errors.push("INVALID_"+prefix+"_DATA_HEADER");return;}
      const flag=tag.readUInt32BE(8),data=tag.subarray(12);
      if(flag===0){
        if(!data.length||data[data.length-1]!==0||data.some(byte=>byte>0x7f)){errors.push("INVALID_"+prefix+"_DATA_ASCII");return;}
        segments.push(data.subarray(0,data.length-1));
      }else if(flag!==1){errors.push("INVALID_"+prefix+"_DATA_FLAG");return;}
    }
    else if(kind==="sig "){
      if(len!==12||tag.readUInt32BE(4)!==0||!isPrintableIccSignature(tag,8)){
        errors.push("INVALID_"+prefix+"_SIG_TAG");return;
      }
    }
    else {
      // ICC types are extensible. Only skip explicitly recognized registered
      // binary structures; an unknown/private type may carry opaque metadata
      // and must never be silently treated as harmless binary.
      const knownBinaryTypes=new Set([
        "XYZ ","curv","para","sf32","uf32","ui08","ui16","ui32","ui64","sig ",
        "meas","view","mft1","mft2","mAB ","mBA ","chrm","clro","clrt",
        "cicp","mpet","ncol","samp","dtim","devs","bfd ","crdi","adgc",
        "hagc","matf","mat2","vcgt","rcs2","scrn","spmd"
      ]);
      if(!knownBinaryTypes.has(kind)){
        errors.push("UNSUPPORTED_"+prefix+"_UNKNOWN_TAG_TYPE");return;
      }
    }
  }
}
function extractJpegText(bytes, segments, errors, depth=0) {
  if(depth>3){errors.push("JPEG_NESTED_THUMBNAIL_DEPTH_EXCEEDED");return;}
  if (!hasPrefix(bytes, [0xff, 0xd8])) { errors.push("MALFORMED_JPEG"); return; }
  let offset=2, sawSos=false, sawEoi=false, inEntropy=false;
  const iccChunks=new Map();let iccChunkCount=null,iccBytes=0;
  while(offset<bytes.length) {
    if(inEntropy) {
      while(offset<bytes.length) {
        if(bytes[offset]!==0xff) { offset++; continue; }
        let markerStart=offset;
        while(offset<bytes.length&&bytes[offset]===0xff) offset++;
        if(offset>=bytes.length) break;
        const code=bytes[offset];
        if(code===0x00 || (code>=0xd0&&code<=0xd7)) { offset++; continue; }
        offset=markerStart; inEntropy=false; break;
      }
      if(inEntropy) break;
    }
    if(offset>=bytes.length||bytes[offset]!==0xff) { errors.push("MALFORMED_JPEG_MARKER"); return; }
    while(offset<bytes.length&&bytes[offset]===0xff) offset++;
    if(offset>=bytes.length) break;
    const marker=bytes[offset++];
    if(marker===0xd9) { sawEoi=true; break; }
    if(marker===0xd8) { errors.push("UNEXPECTED_JPEG_SOI"); return; }
    if(marker===0x01||(marker>=0xd0&&marker<=0xd7)) continue;
    if(offset+2>bytes.length) { errors.push("TRUNCATED_JPEG_SEGMENT"); return; }
    const length=bytes.readUInt16BE(offset);
    if(length<2||offset+length>bytes.length) { errors.push("INVALID_JPEG_SEGMENT_LENGTH"); return; }
    const dataStart=offset+2, dataEnd=offset+length, payload=bytes.subarray(dataStart,dataEnd);
    if(marker===0xfe) segments.push(payload);
    // APPn payloads are metadata containers, not generic binary padding. Accept
    // only formats whose complete structure is understood; unknown APP markers
    // must not become an uninspected Unicode side channel.
    if(marker>=0xe0&&marker<=0xef){
      if(marker===0xe0){
        if(payload.subarray(0,5).equals(Buffer.from("JFIF\0","ascii"))){
          if(payload.length<14){errors.push("INVALID_JPEG_JFIF_HEADER");return;}
          const width=payload[12],height=payload[13],expected=14+3*width*height;
          if(payload.length!==expected){errors.push("INVALID_JPEG_JFIF_THUMBNAIL_BOUNDS");return;}
        }else if(payload.subarray(0,5).equals(Buffer.from("JFXX\0","ascii"))){
          if(payload.length<6){errors.push("INVALID_JPEG_JFXX_HEADER");return;}
          const kind=payload[5];
          if(kind===0x10){
            // The JPEG-compressed JFXX form has no separate width/height bytes.
            extractJpegText(payload.subarray(6),segments,errors,depth+1);
            if(errors.length)return;
          }else if(kind===0x11||kind===0x13){
            if(payload.length<8||payload[6]===0||payload[7]===0){errors.push("INVALID_JPEG_JFXX_DIMENSIONS");return;}
            const pixels=payload[6]*payload[7];
            if(kind===0x11){
              if(payload.length!==8+768+pixels){errors.push("INVALID_JPEG_JFXX_PALETTE_BOUNDS");return;}
            }else if(payload.length!==8+3*pixels){errors.push("INVALID_JPEG_JFXX_RGB_BOUNDS");return;}
          }else {errors.push("UNSUPPORTED_JPEG_JFXX_THUMBNAIL");return;}
        }else {errors.push("UNSCANNED_JPEG_APP0");return;}
      }else if(marker===0xe2){
        if(!payload.subarray(0,11).equals(Buffer.from("ICC_PROFILE","ascii"))){
          errors.push("UNSCANNED_JPEG_APP2");return;
        }
      }else if(marker===0xee){
        if(payload.length!==12||!payload.subarray(0,5).equals(Buffer.from("Adobe","ascii"))||payload.readUInt16BE(5)!==100||payload.readUInt16BE(7)!==0||payload.readUInt16BE(9)!==0||payload[11]>2){
          errors.push("UNSCANNED_JPEG_APP14");return;
        }
      }else if(marker!==0xe1&&marker!==0xed){
        errors.push("UNSCANNED_JPEG_APP_MARKER_"+marker.toString(16).toUpperCase().padStart(2,"0"));return;
      }
    }
    if(marker===0xe2&&payload.subarray(0,11).equals(Buffer.from("ICC_PROFILE","ascii"))){
      if(payload.length<14||payload[11]!==0){errors.push("INVALID_JPEG_ICC_CHUNK");return;}
      const sequence=payload[12],count=payload[13],chunk=payload.subarray(14);
      if(!sequence||!count||sequence>count||(iccChunkCount!==null&&iccChunkCount!==count)||iccChunks.has(sequence)){
        errors.push("INVALID_JPEG_ICC_CHUNK_SEQUENCE");return;
      }
      iccChunkCount=count;iccBytes+=chunk.length;
      if(iccBytes>16*1024*1024){errors.push("JPEG_ICC_PROFILE_TOO_LARGE");return;}
      iccChunks.set(sequence,chunk);
    }
    if(marker===0xe1) {
      const xmp=Buffer.from("http://ns.adobe.com/xap/1.0/\0");
      const extended=Buffer.from("http://ns.adobe.com/xmp/extension/\0");
      const exif=Buffer.from("Exif\0\0");
      const recognizedXmp=payload.subarray(0,xmp.length).equals(xmp);
      const recognizedExtended=payload.subarray(0,extended.length).equals(extended);
      const recognizedExif=payload.subarray(0,exif.length).equals(exif);
      if(!recognizedXmp&&!recognizedExtended&&!recognizedExif){errors.push("UNSCANNED_JPEG_APP1");return;}
      if(recognizedXmp){const d=decodeMetadataText(payload.subarray(xmp.length));if(!d){errors.push("UNSCANNED_JPEG_XMP_ENCODING");return;}segments.push(d);}
      else if(recognizedExtended){errors.push("UNSCANNED_JPEG_EXTENDED_XMP");return;}
      if(payload.subarray(0,exif.length).equals(exif)) {
        const tiff=payload.subarray(exif.length);
        extractTiffText(tiff,segments,errors,"JPEG_EXIF");if(errors.length)return;
        if(tiff.length<8){errors.push("TRUNCATED_JPEG_EXIF_HEADER");return;}
        {
          const little=tiff[0]===0x49&&tiff[1]===0x49, big=tiff[0]===0x4d&&tiff[1]===0x4d;
          if(!little&&!big){errors.push("INVALID_JPEG_EXIF_BYTE_ORDER");return;}
          if((little?tiff.readUInt16LE(2):tiff.readUInt16BE(2))!==42){errors.push("INVALID_JPEG_EXIF_MAGIC");return;}
          const u16=(p)=>p+2<=tiff.length?(little?tiff.readUInt16LE(p):tiff.readUInt16BE(p)):null;
          const u32=(p)=>p+4<=tiff.length?(little?tiff.readUInt32LE(p):tiff.readUInt32BE(p)):null;
          if(little||big) {
            const ifd0=u32(4);
            const visit=(ifd,depth)=>{
              if(depth>2||ifd===null||ifd<8||ifd+2>tiff.length){errors.push("INVALID_JPEG_EXIF_IFD_OFFSET");return;}
              const count=u16(ifd);if(count===null||count>4096||ifd+2+count*12>tiff.length){errors.push("INVALID_JPEG_EXIF_IFD_BOUNDS");return;}
              let exifIfd=null;
              for(let i=0;i<count;i++) {
                const q=ifd+2+i*12,tag=u16(q),type=u16(q+2),n=u32(q+4),value=u32(q+8);
                if(tag===0x8769) {
                  // ExifIFDPointer is a single LONG value stored inline. If the
                  // pointer tag is present but malformed, do not silently skip
                  // the Exif IFD: it may contain the UserComment we must inspect.
                  if(type!==4||n!==1||value===null||exifIfd!==null) {
                    errors.push("INVALID_JPEG_EXIF_IFD_POINTER");return;
                  }
                  exifIfd=value;
                }
                if(tag===0x9286&&n>0) {
                  const unit=({1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8})[type];
                  if(!unit||n>Math.floor(tiff.length/unit)){errors.push("INVALID_JPEG_EXIF_USERCOMMENT_TYPE");return;}
                  const size=n*unit,at=size<=4?q+8:value;
                  if(at<0||at+size>tiff.length){errors.push("INVALID_JPEG_EXIF_USERCOMMENT_BOUNDS");return;}
                  let field=tiff.subarray(at,at+size);
                  const ascii=Buffer.from("ASCII\0\0\0"),unicode=Buffer.from("UNICODE\0");
                  if(field.length<8){errors.push("INVALID_JPEG_EXIF_USERCOMMENT_PREFIX");return;}
                  if(field.subarray(0,8).equals(ascii))field=field.subarray(8);
                  else if(field.subarray(0,8).equals(unicode)) {
                    field=field.subarray(8);
                    if(field.length%2){errors.push("INVALID_JPEG_EXIF_UNICODE_LENGTH");return;}
                    try{if(!little){const swapped=Buffer.alloc(field.length);for(let j=0;j<field.length;j+=2){swapped[j]=field[j+1];swapped[j+1]=field[j];}field=swapped;}field=Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(field),"utf8");}
                    catch{errors.push("INVALID_JPEG_EXIF_UNICODE");return;}
                  }else{errors.push("UNSUPPORTED_JPEG_EXIF_USERCOMMENT_ENCODING");return;}
                  segments.push(field);
                }
              }
              if(exifIfd!==null)visit(exifIfd,depth+1);
            };
            if(ifd0===null){errors.push("INVALID_JPEG_EXIF_IFD_OFFSET");return;}visit(ifd0,0);
          }
        }
      }
    }
    if(marker===0xed){
      if(payload.subarray(0,14).toString("ascii")!=="Photoshop 3.0\0"){errors.push("UNSCANNED_JPEG_APP13");return;}
      let q=14;
      while(q<payload.length){
        if(q+8>payload.length||payload.toString("ascii",q,q+4)!=="8BIM"){errors.push("MALFORMED_JPEG_PHOTOSHOP_RESOURCE");return;}
        const id=payload.readUInt16BE(q+4);q+=6;if(q>=payload.length){errors.push("TRUNCATED_JPEG_PHOTOSHOP_NAME");return;}
        const nameLen=payload[q++];if(q+nameLen>payload.length){errors.push("TRUNCATED_JPEG_PHOTOSHOP_NAME");return;}if(nameLen)segments.push(payload.subarray(q,q+nameLen));q+=nameLen;if((1+nameLen)&1)q++;
        if(q+4>payload.length){errors.push("TRUNCATED_JPEG_PHOTOSHOP_SIZE");return;}
        const size=payload.readUInt32BE(q);q+=4;if(q+size>payload.length){errors.push("INVALID_JPEG_PHOTOSHOP_RESOURCE_LENGTH");return;}
        if(id===0x0424){const d=decodeMetadataText(payload.subarray(q,q+size));if(!d){errors.push("UNSCANNED_JPEG_PHOTOSHOP_XMP_ENCODING");return;}segments.push(d);}
        else if(id===0x0404){let r=q;while(r<q+size){
          if(r+5>q+size||payload[r]!==0x1c){errors.push("MALFORMED_JPEG_IPTC_DATASET");return;}
          let n=payload.readUInt16BE(r+3),head=5;
          if(n&0x8000){const width=n&0x7fff;if(width<1||width>4||r+5+width>q+size){errors.push("INVALID_JPEG_IPTC_EXTENDED_LENGTH");return;}n=0;for(let j=0;j<width;j++)n=n*256+payload[r+5+j];head+=width;}
          if(r+head+n>q+size){errors.push("TRUNCATED_JPEG_IPTC_DATASET");return;}
          segments.push(payload.subarray(r+head,r+head+n));r+=head+n;
        }}
        else {errors.push("UNSCANNED_JPEG_PHOTOSHOP_RESOURCE");return;}
        q+=size+(size&1);
      }
    }
    offset+=length;
    if(marker===0xda) { sawSos=true;inEntropy=true; }
  }
  if(!sawSos||!sawEoi) errors.push("MALFORMED_JPEG_SCAN_OR_EOI");
  else if(offset!==bytes.length) errors.push("JPEG_TRAILING_DATA_AFTER_EOI");
  if(iccChunkCount!==null&&!errors.length){
    if(iccChunks.size!==iccChunkCount){errors.push("INCOMPLETE_JPEG_ICC_PROFILE");return;}
    const ordered=[];
    for(let sequence=1;sequence<=iccChunkCount;sequence++){
      const chunk=iccChunks.get(sequence);
      if(!chunk){errors.push("INCOMPLETE_JPEG_ICC_PROFILE");return;}
      ordered.push(chunk);
    }
    extractIccText(Buffer.concat(ordered,iccBytes),segments,errors,"JPEG_ICC");
  }
}
function extractGifText(bytes, segments, errors) {
  if (!(hasAscii(bytes,0,"GIF87a")||hasAscii(bytes,0,"GIF89a")) || bytes.length<14) { errors.push("MALFORMED_GIF"); return; }
  let p=13, packed=bytes[10];
  if(packed&0x80) p+=3*(1<<((packed&7)+1));
  if(p>bytes.length) { errors.push("TRUNCATED_GIF_COLOR_TABLE"); return; }
  let trailer=false;
  while(p<bytes.length) {
    const intro=bytes[p++];
    if(intro===0x3b) { trailer=true; break; }
    if(intro===0x2c) {
      if(p+9>bytes.length) { errors.push("TRUNCATED_GIF_IMAGE_DESCRIPTOR"); return; }
      const flags=bytes[p+8]; p+=9;
      if(flags&0x80) p+=3*(1<<((flags&7)+1));
      if(p>=bytes.length) { errors.push("TRUNCATED_GIF_IMAGE_DATA"); return; }
      p++; // LZW minimum code size
      const data=readSubBlocks(bytes,p,false);
      if(!data.ok) { errors.push("TRUNCATED_GIF_IMAGE_SUBBLOCKS"); return; }
      p=data.next;
    } else if(intro===0x21) {
      if(p>=bytes.length) { errors.push("TRUNCATED_GIF_EXTENSION"); return; }
      const label=bytes[p++];
      if(label===0xfe) {
        const block=readSubBlocks(bytes,p,true);
        if(!block.ok) { errors.push("TRUNCATED_GIF_COMMENT"); return; }
        segments.push(block.data); p=block.next;
      } else if(label===0x01) {
        if(p>=bytes.length) { errors.push("TRUNCATED_GIF_PLAIN_TEXT"); return; }
        const headerSize=bytes[p++];
        if(headerSize!==12 || p+headerSize>bytes.length) { errors.push("INVALID_GIF_PLAIN_TEXT_HEADER"); return; }
        p+=headerSize;
        const block=readSubBlocks(bytes,p,true);
        if(!block.ok) { errors.push("TRUNCATED_GIF_PLAIN_TEXT_DATA"); return; }
        segments.push(block.data); p=block.next;
      } else {
        if(label===0xff) {
          if(p>=bytes.length) { errors.push("TRUNCATED_GIF_APPLICATION_HEADER"); return; }
          const n=bytes[p++];if(n!==11){errors.push("INVALID_GIF_APPLICATION_HEADER_SIZE");return;}if(p+n>bytes.length){errors.push("TRUNCATED_GIF_APPLICATION_HEADER");return;}const app=bytes.subarray(p,p+n).toString("ascii");p+=n;const block=readSubBlocks(bytes,p,true);if(!block.ok){errors.push("TRUNCATED_GIF_APPLICATION_DATA");return;}if(app==="XMP DataXMP"){const raw=block.data.length&&block.data[block.data.length-1]===1?block.data.subarray(0,-1):block.data;const d=decodeMetadataText(raw);if(!d){errors.push("UNSCANNED_GIF_XMP_ENCODING");return;}segments.push(d);}else if(app==="NETSCAPE2.0"||app==="ANIMEXTS1.0"){ 
            // Both supported loop extensions use exactly one 3-byte data
            // sub-block: function 1 followed by the little-endian loop count.
            // Do not flatten/ignore arbitrary sub-blocks: they may carry text.
            if(p>=bytes.length){errors.push("INVALID_GIF_LOOP_EXTENSION");return;}
            const size=bytes[p++];
            if(size!==3||p+size>=bytes.length||bytes[p]!==1){errors.push("INVALID_GIF_LOOP_EXTENSION");return;}
            p+=size;
            if(bytes[p]!==0){errors.push("INVALID_GIF_LOOP_EXTENSION");return;}
            p++;
          }else{errors.push("UNSCANNED_GIF_APPLICATION_EXTENSION");return;}p=block.next;continue;
        } else if(label===0xf9) {
          if(p>=bytes.length) { errors.push("TRUNCATED_GIF_GRAPHIC_CONTROL"); return; }
          const n=bytes[p++]; if(n!==4){errors.push("INVALID_GIF_GRAPHIC_CONTROL_SIZE");return;}
          if(p+n>=bytes.length) { errors.push("TRUNCATED_GIF_GRAPHIC_CONTROL"); return; }
          p+=n;
          if(bytes[p]!==0){errors.push("INVALID_GIF_GRAPHIC_CONTROL_TERMINATOR");return;}
          p++;
          continue;
        }
        errors.push("UNSCANNED_GIF_EXTENSION");
        return;
      }
    } else { errors.push("INVALID_GIF_BLOCK"); return; }
  }
  if(!trailer || p!==bytes.length) errors.push("MALFORMED_GIF_TRAILER");
}

function extractPngText(bytes, segments, errors, budget={remaining:4*1024*1024}) {
  if(!hasPrefix(bytes,[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])) { errors.push("MALFORMED_PNG"); return; }
  let p=8, first=true, sawIend=false, sawIdat=false, idatEnded=false;
  while(p+12<=bytes.length) {
    const n=bytes.readUInt32BE(p), type=bytes.toString("ascii",p+4,p+8), end=p+12+n;
    if(end>bytes.length) { errors.push("TRUNCATED_PNG_CHUNK"); return; }
    const typeBytes=bytes.subarray(p+4,p+8), data=bytes.subarray(p+8,p+8+n);
    const expected=bytes.readUInt32BE(p+8+n);
    if(crc32(Buffer.concat([typeBytes,data]))!==expected) { errors.push("PNG_CRC_MISMATCH"); return; }
    if(first && (type!=="IHDR"||n!==13)) { errors.push("INVALID_PNG_IHDR"); return; }
    first=false;
    if(!new Set(["IHDR","PLTE","IDAT","IEND","eXIf","iCCP","tEXt","zTXt","iTXt","gAMA","cHRM","sRGB","pHYs","bKGD","tRNS","sBIT","hIST","sPLT","tIME"]).has(type)){errors.push("UNSCANNED_PNG_CHUNK");return;}
    if(type==="sPLT"){const z=data.indexOf(0);if(z<1||z+2>data.length||(data[z+1]!==8&&data[z+1]!==16)){errors.push("INVALID_PNG_sPLT");return;}const entrySize=data[z+1]===8?6:10;if((data.length-z-2)%entrySize!==0||(data.length-z-2)===0){errors.push("INVALID_PNG_sPLT_ENTRIES");return;}segments.push(data.subarray(0,z));}
    if(type==="IDAT") { if(idatEnded) { errors.push("NONCONTIGUOUS_PNG_IDAT"); return; } sawIdat=true; }
    else if(sawIdat && type!=="IEND") idatEnded=true;
    if(type==="eXIf"){extractTiffText(data,segments,errors,"PNG_EXIF");if(errors.length)return;}else if(type==="iCCP"){const z=data.indexOf(0);if(z<1||z+2>data.length||data[z+1]!==0){errors.push("INVALID_PNG_iCCP");return;}try{if(budget.remaining<=0)throw new Error("budget");const input=data.subarray(z+2),r=zlib.inflateSync(input,{maxOutputLength:Math.min(4*1024*1024,budget.remaining),info:true});if(r.engine.bytesWritten!==input.length)throw new Error("trailing");budget.remaining-=r.buffer.length;extractIccText(r.buffer,segments,errors,"PNG_ICC");if(errors.length)return;}catch{errors.push("INVALID_PNG_iCCP_COMPRESSION_OR_BUDGET");return;}}else if(type==="tEXt") {
      const z=data.indexOf(0); if(z<1) { errors.push("INVALID_PNG_TEXt"); return; }
      segments.push(data.subarray(0,z),data.subarray(z+1));
    } else if(type==="zTXt") {
      const z=data.indexOf(0);
      if(z<1||z+2>data.length||data[z+1]!==0) { errors.push("INVALID_PNG_zTXt"); return; }
      segments.push(data.subarray(0,z));
      try{if(budget.remaining<=0)throw new Error("PNG text budget exhausted");const input=data.subarray(z+2),r=zlib.inflateSync(input,{maxOutputLength:budget.remaining,info:true});if(r.engine.bytesWritten!==input.length)throw new Error("trailing");budget.remaining-=r.buffer.length;segments.push(r.buffer);}catch{errors.push("INVALID_PNG_COMPRESSED_TEXT_OR_BUDGET");return;}
    } else if(type==="iTXt") {
      const k=data.indexOf(0);
      if(k<1||k+2>=data.length) { errors.push("INVALID_PNG_iTXt"); return; }
      const flag=data[k+1], method=data[k+2];
      if((flag!==0&&flag!==1)||method!==0) { errors.push("INVALID_PNG_iTXt_COMPRESSION"); return; }
      const langEnd=data.indexOf(0,k+3);
      if(langEnd<0) { errors.push("INVALID_PNG_iTXt_LANGUAGE"); return; }
      const translatedEnd=data.indexOf(0,langEnd+1);
      if(translatedEnd<0) { errors.push("INVALID_PNG_iTXt_KEYWORD"); return; }
      segments.push(data.subarray(0,k));
      const text=data.subarray(translatedEnd+1);
      if(flag===1) {
        try{if(budget.remaining<=0)throw new Error("PNG text budget exhausted");const r=zlib.inflateSync(text,{maxOutputLength:budget.remaining,info:true});if(r.engine.bytesWritten!==text.length)throw new Error("trailing");budget.remaining-=r.buffer.length;segments.push(r.buffer);}catch{errors.push("INVALID_PNG_COMPRESSED_TEXT_OR_BUDGET");return;}
      } else segments.push(text);
      segments.push(data.subarray(langEnd+1,translatedEnd));
    }
    p=end;
    if(type==="IEND") {
      if(n!==0||!sawIdat||p!==bytes.length) errors.push("INVALID_PNG_IEND");
      sawIend=true; break;
    }
  }
  if(!sawIend) errors.push("MISSING_PNG_IEND");
}

function decodePdfName(raw) {
  const out=[];for(let i=0;i<raw.length;i++){if(raw[i]===0x23){if(i+2>=raw.length||!/[0-9a-f]/i.test(String.fromCharCode(raw[i+1]))||!/[0-9a-f]/i.test(String.fromCharCode(raw[i+2])))return null;out.push(parseInt(raw.subarray(i+1,i+3).toString("ascii"),16));i+=2;}else out.push(raw[i]);}return Buffer.from(out).toString("latin1");
}
function normalizePdfTextBytes(value) {
  if(value.length>=2&&value[0]===0xfe&&value[1]===0xff) {
    if(value.length%2)return null;
    const swapped=Buffer.alloc(value.length-2);
    for(let i=2;i<value.length;i+=2){swapped[i-2]=value[i+1];swapped[i-1]=value[i];}
    try{return Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(swapped),"utf8")]);}
    catch{return null;}
  }
  if(value.length>=2&&value[0]===0xff&&value[1]===0xfe) {
    if(value.length%2)return null;
    try{return Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),Buffer.from(new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(value.subarray(2)),"utf8")]);}
    catch{return null;}
  }
  return value;
}

function extractPdfContentText(bytes, segments, errors) {
  let p=0; const operands=[];
  // PDF delimiters include both quote operators. Without them, a quote immediately
  // following a numeric operand can be absorbed into that token and hide its operator.
const delim=(v)=>v===undefined||v===0||v===9||v===10||v===12||v===13||v===32||[0x28,0x29,0x3c,0x3e,0x5b,0x5d,0x7b,0x7d,0x2f,0x25,0x27,0x22].includes(v);
  while(p<bytes.length) {
    const c=bytes[p];
    if(c===0||c===9||c===10||c===12||c===13||c===32){p++;continue;}
    if(c===0x25){while(p<bytes.length&&bytes[p]!==10&&bytes[p]!==13)p++;continue;}
    if(c===0x2f){p++;while(p<bytes.length&&!delim(bytes[p]))p++;operands.push(null);continue;}
    if(c===0x28) {
      p++;let depth=1;const out=[];
      while(p<bytes.length&&depth) {
        const v=bytes[p++];
        if(v===0x5c) {
          if(p>=bytes.length)break;
          const e=bytes[p++];
          if(e>=0x30&&e<=0x37) {
            let oct=String.fromCharCode(e),n=1;
            while(n<3&&p<bytes.length&&bytes[p]>=0x30&&bytes[p]<=0x37){oct+=String.fromCharCode(bytes[p++]);n++;}
            out.push(parseInt(oct,8)&0xff);
          } else if(e===13||e===10) {
            if(e===13&&bytes[p]===10)p++;
          } else {
            const map={110:10,114:13,116:9,98:8,102:12};
            out.push(map[e]??e);
          }
        } else if(v===0x28){depth++;out.push(v);}
        else if(v===0x29){depth--;if(depth)out.push(v);}
        else out.push(v);
      }
      if(depth){errors.push("UNTERMINATED_PDF_CONTENT_STRING");return;}
      const normalized=normalizePdfTextBytes(Buffer.from(out));if(!normalized){errors.push("INVALID_PDF_UTF16_TEXT");return;}operands.push(normalized);continue;
    }
    if(c===0x3c&&bytes[p+1]!==0x3c) {
      const start=++p;while(p<bytes.length&&bytes[p]!==0x3e)p++;
      if(p>=bytes.length){errors.push("UNTERMINATED_PDF_CONTENT_HEX");return;}
      const raw=bytes.subarray(start,p).toString("ascii").replace(/\s/g,"");
      if(!/^[0-9a-f]*$/i.test(raw)){errors.push("INVALID_PDF_CONTENT_HEX");return;}
      const normalized=normalizePdfTextBytes(Buffer.from(raw.length%2?raw+"0":raw,"hex"));if(!normalized){errors.push("INVALID_PDF_UTF16_TEXT");return;}operands.push(normalized);p++;continue;
    }
    if(c===0x3c&&bytes[p+1]===0x3c){p+=2;operands.push(null);continue;}
    if(c===0x3e&&bytes[p+1]===0x3e){p+=2;operands.push(null);continue;}
    if(c===0x5b||c===0x5d){p++;operands.push(null);continue;}
    if(c===0x27||c===0x22){for(const value of operands)if(Buffer.isBuffer(value))segments.push(value);operands.length=0;p++;continue;}
    const start=p;while(p<bytes.length&&!delim(bytes[p]))p++;
    if(p===start){p++;continue;}
    const word=bytes.subarray(start,p).toString("latin1");
    if(word==="BI"){errors.push("UNSCANNED_PDF_INLINE_IMAGE");return;}
    if(word==="Tj"||word==="TJ"||word==="'"||word==='"') {
      for(const value of operands)if(Buffer.isBuffer(value))segments.push(value);
      operands.length=0;
    } else if(!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(word)&&word!=="true"&&word!=="false"&&word!=="null") {
      operands.length=0;
    } else operands.push(null);
  }
}

// Return a dictionary view in which PDF comments and string objects are masked.
// A slash-name-looking byte sequence inside either construct is data, not a key
// or value. Preserve line endings so token boundaries remain unchanged.
function maskPdfCommentsAndStrings(raw) {
  const chars=raw.split("");
  let p=0;
  while(p<chars.length) {
    if(chars[p]==="%") {
      while(p<chars.length&&chars[p]!=="\r"&&chars[p]!=="\n")chars[p++]=" ";
      continue;
    }
    if(chars[p]==="(") {
      let depth=1;chars[p++]=" ";
      while(p<chars.length&&depth) {
        const c=chars[p];
        chars[p++] = c==="\r"||c==="\n"?c:" ";
        if(c==="\\"&&p<chars.length) {
          const escaped=chars[p];chars[p++]=escaped==="\r"||escaped==="\n"?escaped:" ";
          if(escaped==="\r"&&chars[p]==="\n")chars[p++]="\n";
        } else if(c==="(")depth++;
        else if(c===")")depth--;
      }
      continue;
    }
    // Keep dictionary delimiters atomic while masking PDF string data. Otherwise the second
    // '<' in '<<' is mistaken for a hex string and masks the rest of the dict.
    if((chars[p]==="<"&&chars[p+1]==="<")||(chars[p]===">"&&chars[p+1]===">")) {
      p+=2;
      continue;
    }
    if(chars[p]==="<") {
      chars[p++]=" ";
      while(p<chars.length&&chars[p]!==">") {
        const c=chars[p];chars[p++]=c==="\r"||c==="\n"?c:" ";
      }
      if(p<chars.length)chars[p++]=" ";
      continue;
    }
    p++;
  }
  return chars.join("");
}

function parsePdfStreamDictionary(dict) {
  // The scanner's dictionary slice also includes whitespace before `stream`.
  // Normalize that suffix so the top-level loop stops at the actual closing `>>`.
  dict=dict.trimEnd();
  const critical=new Set(["Length","Type","Subtype","Filter","FontFile","FontFile2","FontFile3","Length1","Length2","Length3"]);
  const entries=new Map();
  let p=2;
  const ws=c=>c===" "||c==="\t"||c==="\r"||c==="\n"||c==="\f"||c==="\0";
  const skipSpace=()=>{
    while(p<dict.length) {
      if(ws(dict[p])){p++;continue;}
      if(dict[p]==="%"){while(p<dict.length&&dict[p]!=="\r"&&dict[p]!=="\n")p++;continue;}
      break;
    }
  };
  const readName=()=>{
    if(dict[p]!=="/")return null;
    const start=++p;
    while(p<dict.length&&!ws(dict[p])&&!"()<>[]{}/%".includes(dict[p]))p++;
    return decodePdfName(Buffer.from(dict.slice(start,p),"latin1"));
  };
  const skipLiteral=()=>{
    p++;let depth=1;
    while(p<dict.length&&depth) {
      const c=dict[p++];
      if(c==="\\"){if(p<dict.length){if(dict[p]==="\r"&&dict[p+1]==="\n")p+=2;else p++;}}
      else if(c==="(")depth++;
      else if(c===")")depth--;
    }
    return depth===0;
  };
  const skipHex=()=>{
    p++;
    while(p<dict.length&&dict[p]!==">")p++;
    if(p>=dict.length)return false;
    p++;return true;
  };
  const skipComposite=(kind)=>{
    const stack=[kind];
    p+=kind==="dict"?2:1;
    while(p<dict.length&&stack.length) {
      if(ws(dict[p])){p++;continue;}
      if(dict[p]==="%"){while(p<dict.length&&dict[p]!=="\r"&&dict[p]!=="\n")p++;continue;}
      if(dict[p]==="("){if(!skipLiteral())return false;continue;}
      if(dict[p]==="<"&&dict[p+1]==="<"){stack.push("dict");p+=2;continue;}
      if(dict[p]===">"&&dict[p+1]===">"){
        if(stack[stack.length-1]!=="dict")return false;
        stack.pop();p+=2;continue;
      }
      if(dict[p]==="["){stack.push("array");p++;continue;}
      if(dict[p]==="]"){
        if(stack[stack.length-1]!=="array")return false;
        stack.pop();p++;continue;
      }
      if(dict[p]==="<"&&dict[p+1]!== "<"){if(!skipHex())return false;continue;}
      p++;
    }
    return stack.length===0;
  };
  const readValue=()=>{
    skipSpace();
    if(p>=dict.length-2)return null;
    if(dict[p]==="<"&&dict[p+1]==="<"){const at=p;if(!skipComposite("dict"))return null;return {kind:"composite",raw:dict.slice(at,p)};}
    if(dict[p]==="["){const at=p;if(!skipComposite("array"))return null;return {kind:"array",raw:dict.slice(at,p)};}
    if(dict[p]==="("){if(!skipLiteral())return null;return {kind:"string"};}
    if(dict[p]==="<"){if(!skipHex())return null;return {kind:"string"};}
    if(dict[p]==="/"){const name=readName();return name===null?null:{kind:"name",value:name};}
    const at=p;
    while(p<dict.length-2&&!ws(dict[p])&&!"()<>[]{}/%".includes(dict[p]))p++;
    if(at===p)return null;
    const value=dict.slice(at,p);
    if(/^[0-9]+$/.test(value)) {
      const afterFirst=p;
      skipSpace();
      const secondStart=p;
      while(p<dict.length-2&&!ws(dict[p])&&!"()<>[]{}/%".includes(dict[p]))p++;
      const second=dict.slice(secondStart,p);
      if(/^[0-9]+$/.test(second)) {
        skipSpace();
        if(dict.slice(p,p+1)==="R"&&(p+1===dict.length-2||ws(dict[p+1])||dict[p+1]===">")) {
          p++;return {kind:"reference",value:value+" "+second+" R"};
        }
      }
      p=afterFirst;
    }
    return {kind:"word",value};
  };
  if(!dict.startsWith("<<")||!dict.trimEnd().endsWith(">>"))return {error:"INVALID_PDF_STREAM_DICTIONARY"};
  while(p<dict.length-2) {
    skipSpace();
    if(p>=dict.length-2)break;
    if(dict[p]!=="/")return {error:"INVALID_PDF_STREAM_DICTIONARY"};
    const key=readName();
    if(key===null)return {error:"INVALID_PDF_NAME_ESCAPE"};
    const value=readValue();
    if(!value)return {error:"INVALID_PDF_STREAM_DICTIONARY"};
    if(critical.has(key)&&entries.has(key))return {error:"AMBIGUOUS_PDF_STREAM_DICTIONARY_KEY"};
    if(critical.has(key))entries.set(key,value);
  }
  return {entries};
}
function pdfNameEntry(entries,key) {
  const value=entries.get(key);
  return value&&value.kind==="name"?value.value:null;
}
function pdfEmbeddedExtension(entries) {
  const subtype=pdfNameEntry(entries,"Subtype");
  if(subtype===null)return null;
  const types={
    "text/plain":".txt","text/xml":".xml","application/xml":".xml",
    "text/html":".html","application/json":".json","application/pdf":".pdf",
    "image/png":".png","image/jpeg":".jpg","image/gif":".gif",
    "image/tiff":".tif","image/x-icon":".ico","application/zip":".zip"
  };
  return types[subtype.toLowerCase()]||"";
}
function extractPdfText(bytes, segments, errors, context={depth:0,budget:{remaining:16*1024*1024}}) {
  if(context.depth>3){errors.push("PDF_EMBEDDED_FILE_DEPTH_EXCEEDED");return;}
  if(!hasAscii(bytes,0,"%PDF-")) { errors.push("MALFORMED_PDF"); return; }
  let p=0, segmentStart=0, lastDictStart=-1, lastDictEnd=-1, inflateRemaining=Math.min(4*1024*1024,context.budget.remaining), lastPdfName="";
  const dictStack=[];
  const isDelim=(v)=>v===undefined||v===0||v===9||v===10||v===12||v===13||v===32||"()<>[]{}/%".includes(String.fromCharCode(v));
  while(p<bytes.length) {
    const c=bytes[p];
    if(c===0x25) { while(p<bytes.length&&bytes[p]!==10&&bytes[p]!==13)p++; continue; }
    if(c===0x2f) { const nameStart=++p;while(p<bytes.length&&!isDelim(bytes[p]))p++;const name=decodePdfName(bytes.subarray(nameStart,p));if(name===null){errors.push("INVALID_PDF_NAME_ESCAPE");return;}lastPdfName=name;continue;}
    if(c===0x28) {
      p++;let depth=1;const decoded=[];
      while(p<bytes.length&&depth){
        const v=bytes[p++];
        if(v===0x5c){
          if(p>=bytes.length)break;
          const e=bytes[p++];
          if(e>=48&&e<=55){let oct=String.fromCharCode(e),n=1;while(n<3&&p<bytes.length&&bytes[p]>=48&&bytes[p]<=55){oct+=String.fromCharCode(bytes[p++]);n++;}decoded.push(parseInt(oct,8)&255);}
          else if(e===13||e===10){if(e===13&&bytes[p]===10)p++;}
          else decoded.push(({110:10,114:13,116:9,98:8,102:12})[e]??e);
        }else if(v===40){depth++;decoded.push(v);}
        else if(v===41){depth--;if(depth)decoded.push(v);}
        else decoded.push(v);
      }
      if(depth){errors.push("UNTERMINATED_PDF_STRING");return;}
      if(/^(?:Title|Subject|Author|Keywords|Creator|Producer|Alt|ActualText|Lang)$/i.test(lastPdfName)) {
        const normalized=normalizePdfTextBytes(Buffer.from(decoded));if(!normalized){errors.push("INVALID_PDF_UTF16_TEXT");return;}segments.push(normalized);
      }
      lastPdfName="";continue;
    }
    if(c===0x3c&&bytes[p+1]===0x3c) { dictStack.push(p); p+=2; continue; }
    if(c===0x3e&&bytes[p+1]===0x3e) {
      const start=dictStack.pop();
      if(start===undefined) { errors.push("UNMATCHED_PDF_DICTIONARY_END"); return; }
      if(dictStack.length===0){lastDictStart=start;lastDictEnd=p+2;}
      p+=2; continue;
    }
    if(c===0x3c&&bytes[p+1]!==0x3c) {
      const hexStart=++p;
      while(p<bytes.length&&bytes[p]!==0x3e)p++;
      if(p>=bytes.length){errors.push("UNTERMINATED_PDF_HEX_STRING");return;}
      const raw=bytes.subarray(hexStart,p).toString("ascii").replace(/\s/g,"");
      if(!/^[0-9a-f]*$/i.test(raw)){errors.push("INVALID_PDF_HEX_STRING");return;}
      if(/^(?:Title|Subject|Author|Keywords|Creator|Producer|Alt|ActualText|Lang)$/i.test(lastPdfName)){
        const even=raw.length%2?raw+"0":raw;
        const normalized=normalizePdfTextBytes(Buffer.from(even,"hex"));if(!normalized){errors.push("INVALID_PDF_UTF16_TEXT");return;}segments.push(normalized);
      }
      lastPdfName="";p++;continue;
    }
    if(c===0x73&&hasAscii(bytes,p,"stream")&&isDelim(bytes[p-1])&&isDelim(bytes[p+6])) {
      segments.push(bytes.subarray(segmentStart,p));
      let dict=lastDictStart>=0&&bytes.subarray(lastDictEnd,p).toString("latin1").trim()===""?bytes.subarray(lastDictStart,p).toString("latin1"):"";
      const parsed=parsePdfStreamDictionary(dict);
      if(parsed.error){errors.push(parsed.error);return;}
      const entries=parsed.entries;
      const lengthEntry=entries.get("Length");
      if(!lengthEntry||lengthEntry.kind!=="word"||!/^[0-9]+$/.test(lengthEntry.value)) { errors.push("UNSCANNED_PDF_STREAM_LENGTH"); return; }
      const lengthValue=lengthEntry.value;
      const type=pdfNameEntry(entries,"Type"),subtype=pdfNameEntry(entries,"Subtype");
      const filterEntry=entries.get("Filter");
      const hasFilter=!!filterEntry;
      const flateOnly=!!filterEntry&&filterEntry.kind==="name"&&filterEntry.value==="FlateDecode";
      const metadata=type==="Metadata"||subtype==="XML";
      const embeddedFile=type==="EmbeddedFile";
      if((metadata||embeddedFile)&&hasFilter&&!flateOnly) {
        errors.push(embeddedFile?"UNSCANNED_PDF_EMBEDDED_FILE_FILTER":"UNSCANNED_PDF_METADATA_FILTER");return;
      }
      let body=p+6;
      if(bytes[body]===13&&bytes[body+1]===10)body+=2;
      else if(bytes[body]===10||bytes[body]===13)body++;
      const length=Number(lengthValue), bodyEnd=body+length;
      if(!Number.isSafeInteger(length)||bodyEnd>bytes.length) { errors.push("INVALID_PDF_STREAM_LENGTH"); return; }
      let tail=bodyEnd;
      if(bytes[tail]===13)tail++;
      if(bytes[tail]===10)tail++;
      if(!hasAscii(bytes,tail,"endstream")||!isDelim(bytes[tail+9])) { errors.push("INVALID_PDF_ENDSTREAM"); return; }
      const raw=bytes.subarray(body,bodyEnd);
      let streamContent=raw;
      if(flateOnly) {
        try {
          const r=zlib.inflateSync(raw,{maxOutputLength:Math.min(inflateRemaining,context.budget.remaining),info:true});
          if(r.engine.bytesWritten!==raw.length)throw new Error("trailing");
          streamContent=r.buffer;
          inflateRemaining-=streamContent.length;
          context.budget.remaining-=streamContent.length;
        } catch {
          errors.push(embeddedFile?"INVALID_PDF_EMBEDDED_FILE_COMPRESSION_OR_BUDGET":metadata?"INVALID_PDF_METADATA_COMPRESSION_OR_BUDGET":"INVALID_PDF_CONTENT_COMPRESSION_OR_BUDGET");return;
        }
      }
      if(embeddedFile) {
        if(!flateOnly) {
          if(streamContent.length>inflateRemaining||streamContent.length>context.budget.remaining) {
            errors.push("PDF_EMBEDDED_FILE_BUDGET_EXCEEDED");return;
          }
          inflateRemaining-=streamContent.length;
          context.budget.remaining-=streamContent.length;
        }
        const extension=pdfEmbeddedExtension(entries);
        if(extension===null) { errors.push("UNSCANNED_PDF_EMBEDDED_FILE_SUBTYPE");return; }
        if(!extension) { errors.push("UNSUPPORTED_PDF_EMBEDDED_FILE_TYPE");return; }
        if([".txt",".xml",".html",".json"].includes(extension)) {
          const decoded=decodeMetadataText(streamContent);
          if(!decoded) { errors.push("UNSCANNED_PDF_EMBEDDED_TEXT_ENCODING");return; }
          segments.push(decoded);
        } else {
          const nested=binaryTextRanges(streamContent,extension,{depth:context.depth+1,budget:context.budget});
          if(nested.errors.length) { errors.push(...nested.errors.map(code=>"PDF_EMBEDDED_"+code));return; }
          segments.push(...nested.segments);
        }
      } else if(metadata) {
        const decoded=decodeMetadataText(streamContent);
        if(!decoded){errors.push("INVALID_PDF_METADATA_COMPRESSION_OR_BUDGET");return;}
        segments.push(decoded);
      } else if(subtype==="Image"||type==="Font"||entries.has("FontFile")||entries.has("FontFile2")||entries.has("FontFile3")||entries.has("Length1")||entries.has("Length2")||entries.has("Length3")||(
        hasFilter&&filterEntry.kind==="name"&&["DCTDecode","JPXDecode","CCITTFaxDecode","JBIG2Decode"].includes(filterEntry.value)
      )) {
        // Only direct top-level dictionary entries can classify a binary stream.
      } else if(hasFilter&&!flateOnly) {
        errors.push("UNSCANNED_PDF_STREAM_FILTER"); return;
      } else {
        extractPdfContentText(streamContent,segments,errors);
        if(errors.length)return;
      }
      p=tail+9; segmentStart=p; lastDictStart=-1; lastDictEnd=-1; dictStack.length=0; continue;
    }
    if(c===0x42&&hasAscii(bytes,p,"BI")&&isDelim(bytes[p-1])&&isDelim(bytes[p+2])) {
      segments.push(bytes.subarray(segmentStart,p));
      errors.push("UNSCANNED_PDF_INLINE_IMAGE");
      return;
    }
    p++;
  }
  if(dictStack.length) { errors.push("UNTERMINATED_PDF_DICTIONARY"); return; }
  segments.push(bytes.subarray(segmentStart));
}
function validateZipBinaryExtra(id, data, isCentral = false) {
  // Extended Timestamp (0x5455): flags select the exact 32-bit timestamp fields.
  if(id===0x5455) {
    if(data.length<1||(data[0]&~0x07)!==0||(isCentral&&(data[0]&~0x01)!==0))return false;
    let expected=1;
    for(let bit=0;bit<3;bit++)if(data[0]&(1<<bit))expected+=4;
    return data.length===expected;
  }
  // NTFS (0x000a): four reserved bytes followed by bounded tag/size/value records.
  if(id===0x000a) {
    if(data.length<4||data.readUInt32LE(0)!==0)return false;
    let p=4;
    while(p<data.length) {
      if(p+4>data.length)return false;
      const tag=data.readUInt16LE(p),size=data.readUInt16LE(p+2);p+=4;
      if(p+size>data.length)return false;
      // Only the standard NTFS timestamp attribute (tag 1) is understood.
      // Unknown tags may carry arbitrary text, so never treat their payloads
      // as safe opaque binary metadata.
      if(tag!==1||size!==24)return false;
      p+=size;
    }
    return p===data.length;
  }
  // Info-ZIP Unix UID/GID (0x7875), version 1, with length-prefixed integers.
  if(id===0x7875) {
    if(data.length<3||data[0]!==1)return false;
    const uidSize=data[1],gidSizeOffset=2+uidSize;
    if(uidSize===0||gidSizeOffset>=data.length)return false;
    const gidSize=data[gidSizeOffset];
    return gidSize>0&&gidSizeOffset+1+gidSize===data.length;
  }
  return false;
}

function zipUnicodeExtra(extra, raw, wantedId, isCentral = false) {
  let p=0,value=null,seen=false;
  while(p<extra.length){
    if(p+4>extra.length)return {value:null,error:true};
    const id=extra.readUInt16LE(p),n=extra.readUInt16LE(p+2);p+=4;
    if(p+n>extra.length)return {value:null,error:true};
    const data=extra.subarray(p,p+n);
    if(id!==0x7075&&id!==0x6375) {
      if(!validateZipBinaryExtra(id,data,isCentral))return {value:null,error:true,unsupported:true};
      p+=n;
      continue;
    }
    if(id===wantedId){
      if(seen)return {value:null,error:true};
      seen=true;
      if(n<5||extra[p]!==1)return {value:null,error:true};
      if(extra.readUInt32LE(p+1)!==crc32(raw))return {value:null,error:true};
      value=data.subarray(5);
    }
    p+=n;
  }
  return {value,error:false};
}
function zipUnicodePath(extra,raw,isCentral=false){return zipUnicodeExtra(extra,raw,0x7075,isCentral);}
function zipUnicodeComment(extra,raw,isCentral=false){return zipUnicodeExtra(extra,raw,0x6375,isCentral);}

function extractZipText(bytes, segments, errors, context={depth:0,budget:{remaining:16*1024*1024}}) {
  if(context.depth>3){errors.push("NESTED_ZIP_DEPTH_EXCEEDED");return;}
  let eocd=-1;
  const min=Math.max(0,bytes.length-65557);
  for(let p=bytes.length-22;p>=min;p--) {
    if(p+22<=bytes.length&&bytes.readUInt32LE(p)===0x06054b50) {
      const comment=bytes.readUInt16LE(p+20);
      if(p+22+comment===bytes.length) { eocd=p; break; }
    }
  }
  if(eocd<0) { errors.push("MALFORMED_ZIP_EOCD"); return; }
  const archiveCommentLength=bytes.readUInt16LE(eocd+20);
  const archiveComment=bytes.subarray(eocd+22,eocd+22+archiveCommentLength);
  const disk=bytes.readUInt16LE(eocd+4),cdDisk=bytes.readUInt16LE(eocd+6);
  const onDisk=bytes.readUInt16LE(eocd+8),total=bytes.readUInt16LE(eocd+10);
  const cdSize=bytes.readUInt32LE(eocd+12),cdOffset=bytes.readUInt32LE(eocd+16);
  if(disk||cdDisk||onDisk!==total||total===0xffff||cdSize===0xffffffff||cdOffset===0xffffffff||
     cdOffset+cdSize!==eocd) {
    errors.push("UNSUPPORTED_OR_INVALID_ZIP_DIRECTORY"); return;
  }

  // Phase one validates the complete archive structure before any entry is
  // inflated or scanned. This prevents malformed later records from being
  // discovered only after earlier attacker-controlled decompression work.
  let p=cdOffset,count=0;
  const entries=[],localRanges=[],localOffsets=new Set();
  while(p<eocd) {
    if(p+46>eocd||bytes.readUInt32LE(p)!==0x02014b50) {
      errors.push("MALFORMED_ZIP_CENTRAL_DIRECTORY"); return;
    }
    const flags=bytes.readUInt16LE(p+8),method=bytes.readUInt16LE(p+10);
    const centralCrc=bytes.readUInt32LE(p+16);
    const compressed=bytes.readUInt32LE(p+20),uncompressed=bytes.readUInt32LE(p+24);
    const nameLen=bytes.readUInt16LE(p+28),extraLen=bytes.readUInt16LE(p+30),commentLen=bytes.readUInt16LE(p+32);
    const local=bytes.readUInt32LE(p+42);
    const end=p+46+nameLen+extraLen+commentLen;
    if(end>eocd||local+30>cdOffset||localOffsets.has(local)||
       bytes.readUInt32LE(local)!==0x04034b50) {
      errors.push("INVALID_ZIP_ENTRY_BOUNDS"); return;
    }
    localOffsets.add(local);
    const name=bytes.subarray(p+46,p+46+nameLen);
    const extra=bytes.subarray(p+46+nameLen,p+46+nameLen+extraLen);
    const entryComment=bytes.subarray(p+46+nameLen+extraLen,end);
    const localNameLen=bytes.readUInt16LE(local+26),localExtraLen=bytes.readUInt16LE(local+28);
    const localFlags=bytes.readUInt16LE(local+6),localMethod=bytes.readUInt16LE(local+8);
    const localCrc=bytes.readUInt32LE(local+14),localCompressed=bytes.readUInt32LE(local+18);
    const localUncompressed=bytes.readUInt32LE(local+22);
    const dataStart=local+30+localNameLen+localExtraLen;
    const dataEnd=dataStart+compressed;
    if(dataStart>cdOffset||dataEnd>cdOffset||localFlags!==flags||localMethod!==method) {
      errors.push("INVALID_ZIP_LOCAL_ENTRY_BOUNDS"); return;
    }
    if(flags&1) { errors.push("UNSUPPORTED_ENCRYPTED_ZIP_ENTRY"); return; }
    if(method!==0&&method!==8) { errors.push("UNSUPPORTED_ZIP_COMPRESSION_METHOD"); return; }
    if(!(flags&8) &&
       (localCrc!==centralCrc||localCompressed!==compressed||localUncompressed!==uncompressed)) {
      errors.push("ZIP_LOCAL_CENTRAL_SIZE_MISMATCH"); return;
    }
    if((flags&8) &&
       ((localCrc!==0&&localCrc!==centralCrc)||
        (localCompressed!==0&&localCompressed!==compressed)||
        (localUncompressed!==0&&localUncompressed!==uncompressed))) {
      errors.push("ZIP_LOCAL_CENTRAL_SIZE_MISMATCH"); return;
    }

    let recordEnd=dataEnd;
    if(flags&8) {
      const validAt=(d)=>d+12<=cdOffset&&bytes.readUInt32LE(d)===centralCrc&&
        bytes.readUInt32LE(d+4)===compressed&&bytes.readUInt32LE(d+8)===uncompressed;
      let descriptor=dataEnd;
      if(!validAt(descriptor)&&descriptor+4<=cdOffset&&bytes.readUInt32LE(descriptor)===0x08074b50&&validAt(descriptor+4)) {
        descriptor+=4;
      }
      if(!validAt(descriptor)) { errors.push("INVALID_ZIP_DATA_DESCRIPTOR"); return; }
      recordEnd=descriptor+12;
      if(recordEnd>cdOffset) { errors.push("INVALID_ZIP_DATA_DESCRIPTOR"); return; }
    }

    const localName=bytes.subarray(local+30,local+30+localNameLen);
    const localExtra=bytes.subarray(local+30+localNameLen,dataStart);
    if(!localName.equals(name)) { errors.push("ZIP_LOCAL_CENTRAL_NAME_MISMATCH"); return; }
    const unicode=zipUnicodePath(extra,name,true);
    const localUnicode=zipUnicodePath(localExtra,localName);
    const unicodeComment=zipUnicodeComment(extra,entryComment,true);
    const localUnicodeComment=zipUnicodeComment(localExtra,Buffer.alloc(0));
    if(unicode.error||localUnicode.error||unicodeComment.error||localUnicodeComment.error) {
      const fields=[unicode,localUnicode,unicodeComment,localUnicodeComment];
      errors.push(fields.some(field=>field.unsupported)
        ?"UNSUPPORTED_ZIP_EXTRA_FIELD":"MALFORMED_ZIP_EXTRA_FIELD"); return;
    }
    if(unicode.value&&localUnicode.value&&!unicode.value.equals(localUnicode.value)) {
      errors.push("ZIP_LOCAL_CENTRAL_UNICODE_PATH_MISMATCH"); return;
    }
    if(localUnicodeComment.value) {
      errors.push("UNEXPECTED_LOCAL_ZIP_UNICODE_COMMENT"); return;
    }
    localRanges.push([local,recordEnd]);
    entries.push({name,flags,method,centralCrc,compressed,uncompressed,dataStart,dataEnd,unicode,
      localUnicode,unicodeComment,entryComment});
    p=end;count++;
  }
  if(p!==eocd||count!==total) { errors.push("ZIP_ENTRY_COUNT_MISMATCH"); return; }
  localRanges.sort((a,b)=>a[0]-b[0]);
  // The supported ZIP layout has local records covering the entire byte range
  // from offset zero to the central directory. Reject orphan records, gaps,
  // prepended stubs/self-extracting prefixes, and unparsed archive data rather
  // than assuming another ZIP reader will interpret those bytes identically.
  let coveredUntil=0;
  for(const [start,end] of localRanges) {
    if(start<coveredUntil) { errors.push("OVERLAPPING_ZIP_LOCAL_RECORDS"); return; }
    if(start>coveredUntil) { errors.push("UNREFERENCED_ZIP_LOCAL_DATA"); return; }
    coveredUntil=end;
  }
  if(coveredUntil!==cdOffset) { errors.push("UNREFERENCED_ZIP_LOCAL_DATA"); return; }

  // Only structurally valid archives reach this phase.
  const zipTextBudget=context.budget,maxEntryText=4*1024*1024;
  const textExtension=/\.(?:txt|text|md|markdown|csv|tsv|json|jsonl|xml|html?|xhtml|css|js|mjs|cjs|ts|tsx|jsx|yaml|yml|toml|ini|cfg|conf|log|svg|sql|sh|py|rb|java|c|h|cpp|rs|go|properties)$/i;
  for(const entry of entries) {
    const {name,flags,method,centralCrc,compressed,uncompressed,dataStart,dataEnd}=entry;
    if(uncompressed>maxEntryText||uncompressed>zipTextBudget.remaining) {
      errors.push("ZIP_DECOMPRESSED_TEXT_BUDGET_EXCEEDED"); return;
    }
    const compressedData=bytes.subarray(dataStart,dataEnd);
    let entryText;
    try {
      if(method===0) {
        if(compressed!==uncompressed) { errors.push("INVALID_STORED_ZIP_ENTRY_SIZE"); return; }
        entryText=compressedData;
      } else {
        const inflated=zlib.inflateRawSync(compressedData,{
          maxOutputLength:Math.max(1,Math.min(maxEntryText,zipTextBudget.remaining)),info:true
        });
        entryText=inflated.buffer;
        // bytesWritten is the number of compressed input bytes actually
        // consumed by the inflater. Reject trailing bytes and concatenated
        // Deflate streams that some ZIP readers may interpret differently.
        if(inflated.engine.bytesWritten!==compressedData.length) {
          errors.push("ZIP_DEFLATE_TRAILING_DATA"); return;
        }
      }
    } catch {
      errors.push("INVALID_OR_OVERSIZED_DEFLATED_ZIP_ENTRY"); return;
    }
    if(entryText.length!==uncompressed||crc32(entryText)!==centralCrc) {
      errors.push("ZIP_ENTRY_SIZE_OR_CRC_MISMATCH"); return;
    }
    zipTextBudget.remaining-=entryText.length;

    // UTF-16 BOMs and unmarked UTF-16 ASCII-like text are decoded explicitly.
    // NUL-containing files with text-like names must not silently become
    // "binary" exemptions: decode UTF-16 if recognizable, otherwise fail closed.
    let decoded=null;
    if(entryText.length>=2&&entryText.length%2===0) {
      if(entryText[0]===0xfe&&entryText[1]===0xff) {
        const swapped=Buffer.alloc(entryText.length);
        for(let i=0;i<entryText.length;i+=2){swapped[i]=entryText[i+1];swapped[i+1]=entryText[i];}
        try{decoded=new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(swapped);}catch{}
      } else if(entryText[0]===0xff&&entryText[1]===0xfe) {
        try{decoded=new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(entryText);}catch{}
      } else {
        let evenZero=0,oddZero=0,sample=Math.min(entryText.length,4096);
        for(let i=0;i<sample;i++){if(entryText[i]===0){if(i&1)oddZero++;else evenZero++;}}
        const pairs=Math.floor(sample/2);
        if(pairs>=4&&oddZero/pairs>0.30&&evenZero/pairs<0.10) {
          try{decoded=new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(entryText);}catch{}
        } else if(pairs>=4&&evenZero/pairs>0.30&&oddZero/pairs<0.10) {
          const swapped=Buffer.alloc(entryText.length);
          for(let i=0;i<entryText.length;i+=2){swapped[i]=entryText[i+1];swapped[i+1]=entryText[i];}
          try{decoded=new TextDecoder("utf-16le",{fatal:true,ignoreBOM:true}).decode(swapped);}catch{}
        }
      }
    }
    const entryName=(flags&0x0800)?name.toString("utf8"):name.toString("latin1");
    const nestedExtension=path.extname(entryName).toLowerCase();
    if([".png",".jpg",".jpeg",".gif",".pdf",".ico",".zip",".tif",".tiff"].includes(nestedExtension)){const nested=binaryTextRanges(entryText,nestedExtension,{depth:context.depth+1,budget:context.budget});if(nested.errors.length){errors.push(...nested.errors.map(code=>"NESTED_"+code));return;}segments.push(...nested.segments);}
    else if(decoded!==null) {
      segments.push(Buffer.from(decoded,"utf8"));
    } else if(entryText.length&&!entryText.includes(0)) {
      try {
        new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(entryText);
        segments.push(entryText);
      } catch {
        // Non-UTF-8 binary resources are not text. Text-like entries, however,
        // must not use invalid encodings to evade the source guard.
        if(textExtension.test(entryName)) { errors.push("UNSCANNABLE_TEXT_ZIP_ENTRY_ENCODING"); return; }
      }
    } else if(entryText.includes(0)&&textExtension.test(entryName)) {
      errors.push("UNSCANNABLE_NUL_TEXT_ZIP_ENTRY"); return;
    }

    if((flags&0x0800)&&entryName)segments.push(name);
    if(entry.unicode.value)segments.push(entry.unicode.value);
    if(entry.localUnicode.value)segments.push(entry.localUnicode.value);
    if(entry.unicodeComment.value)segments.push(entry.unicodeComment.value);
    if((flags&0x0800)&&entry.entryComment.length)segments.push(entry.entryComment);
  }
  if(archiveComment.length)segments.push(archiveComment);
}
function extractIcoDibText(image,segments,errors) {
  if(image.length<40){errors.push("UNSUPPORTED_OR_MALFORMED_ICO_IMAGE");return;}
  const header=image.readUInt32LE(0);
  if(![40,52,56,108,124].includes(header)||header>image.length){errors.push("UNSUPPORTED_OR_MALFORMED_ICO_DIB_HEADER");return;}
  const width=image.readInt32LE(4),storedHeight=image.readInt32LE(8),planes=image.readUInt16LE(12),bpp=image.readUInt16LE(14);
  const compression=image.readUInt32LE(16),colorsUsed=image.readUInt32LE(32);
  if(width<1||width>32768||storedHeight===0||Math.abs(storedHeight)%2!==0||Math.abs(storedHeight)>65536||planes!==1||![1,4,8,16,24,32].includes(bpp)){errors.push("INVALID_ICO_DIB_DIMENSIONS_OR_FORMAT");return;}
  if(![0,3,6].includes(compression)||(compression!==0&&bpp!==16&&bpp!==32)){errors.push("UNSUPPORTED_ICO_DIB_COMPRESSION");return;}
  let pixelOffset=header;
  if(header===40&&(compression===3||compression===6)){const masks=compression===6?16:12;if(pixelOffset+masks>image.length){errors.push("INVALID_ICO_DIB_MASK_BOUNDS");return;}pixelOffset+=masks;}
  const paletteCount=bpp<=8?(colorsUsed||2**bpp):0;
  if(paletteCount>2**bpp||paletteCount>256){errors.push("INVALID_ICO_DIB_PALETTE");return;}
  pixelOffset+=paletteCount*4;
  if(pixelOffset>image.length){errors.push("INVALID_ICO_DIB_PALETTE_BOUNDS");return;}
  const height=Math.abs(storedHeight)/2,xorStride=Math.ceil(width*bpp/32)*4,maskStride=Math.ceil(width/32)*4;
  const xorSize=xorStride*height,maskSize=maskStride*height,bitmapEnd=pixelOffset+xorSize+maskSize;
  if(!Number.isSafeInteger(xorSize)||!Number.isSafeInteger(maskSize)||!Number.isSafeInteger(bitmapEnd)||bitmapEnd>image.length){errors.push("INVALID_ICO_DIB_PIXEL_BOUNDS");return;}
  // For the supported uncompressed BI_RGB/BI_BITFIELDS layouts, biSizeImage
  // is either zero (permitted by the DIB format) or the exact XOR bitmap size.
  // Do not let a contradictory size advertise a shorter/longer payload than
  // the dimensions and bit depth actually require.
  const sizeImage=image.readUInt32LE(20);
  if(sizeImage!==0&&sizeImage!==xorSize){errors.push("INVALID_ICO_DIB_IMAGE_SIZE");return;}
  let expectedEnd=bitmapEnd;
  if(header===124){
    const profileOffset=image.readUInt32LE(112),profileSize=image.readUInt32LE(116);
    if((profileOffset===0)!==(profileSize===0)){errors.push("INVALID_ICO_DIB_PROFILE_BOUNDS");return;}
    if(profileOffset||profileSize){
      if(profileOffset<bitmapEnd||profileOffset+profileSize>image.length||profileSize<132){errors.push("INVALID_ICO_DIB_PROFILE_BOUNDS");return;}
      if(profileOffset>bitmapEnd&&image.subarray(bitmapEnd,profileOffset).some(byte=>byte!==0)){errors.push("UNPARSED_ICO_DIB_DATA");return;}
      extractIccText(image.subarray(profileOffset,profileOffset+profileSize),segments,errors,"ICO_ICC");if(errors.length)return;
      expectedEnd=profileOffset+profileSize;
    }
    if(image.readUInt32LE(56)===0x4c494e4b){errors.push("UNSUPPORTED_LINKED_ICO_ICC_PROFILE");return;}
  }
  if(expectedEnd!==image.length)errors.push("UNPARSED_ICO_DIB_DATA");
}
function extractIcoText(bytes,segments,errors){
  if(bytes.length<6||bytes.readUInt16LE(0)!==0||bytes.readUInt16LE(2)!==1){errors.push("MALFORMED_ICO_HEADER");return;}
  const count=bytes.readUInt16LE(4),directoryEnd=6+count*16;
  if(count===0||directoryEnd>bytes.length){errors.push("MALFORMED_ICO_DIRECTORY");return;}
  const ranges=[],pngTextBudget={remaining:4*1024*1024};
  for(let i=0;i<count;i++){
    const p=6+i*16,size=bytes.readUInt32LE(p+8),offset=bytes.readUInt32LE(p+12),end=offset+size;
    if(size===0||offset<directoryEnd||end>bytes.length){errors.push("INVALID_ICO_IMAGE_BOUNDS");return;}
    ranges.push([offset,end]);const image=bytes.subarray(offset,end);
    if(hasPrefix(image,[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))extractPngText(image,segments,errors,pngTextBudget);
    else extractIcoDibText(image,segments,errors);
    if(errors.length)return;
  }
  ranges.sort((x,y)=>x[0]-y[0]);let coveredUntil=directoryEnd;
  for(const [start,end] of ranges){
    if(start<coveredUntil){errors.push("OVERLAPPING_ICO_IMAGES");return;}
    if(start>coveredUntil&&bytes.subarray(coveredUntil,start).some(byte=>byte!==0)){errors.push("UNREFERENCED_ICO_DATA");return;}
    coveredUntil=end;
  }
  if(coveredUntil!==bytes.length)errors.push("TRAILING_ICO_DATA");
}
function binaryTextRanges(bytes, extension, context={depth:0,budget:{remaining:16*1024*1024}}) {
  const segments=[], errors=[];
  if(extension===".jpg"||extension===".jpeg") extractJpegText(bytes,segments,errors);
  else if(extension===".gif") extractGifText(bytes,segments,errors);
  else if(extension===".png") extractPngText(bytes,segments,errors);
  else if(extension===".pdf") extractPdfText(bytes,segments,errors,context);
  else if(extension===".zip") extractZipText(bytes,segments,errors,context);
  else if(extension===".ico") extractIcoText(bytes,segments,errors);
  else if(extension===".tif"||extension===".tiff") extractTiffText(bytes,segments,errors);
  else errors.push("UNSCANNED_BINARY_FORMAT");
  return {segments,errors};
}

/** Scan valid UTF-8 code points wholly contained in extracted text segments. */
function scanBinaryUnicode(bytes, filePath, extension) {
  const findings=[];
  const parsed=binaryTextRanges(bytes,extension);
  for(const error of parsed.errors) findings.push(finding(filePath,1,1,error));
  for(const segment of parsed.segments) {
    let previousCodePoint = null;
    for(let offset=0;offset<segment.length;) {
      const first=segment[offset]; let length=0, cp=0;
      if(first>=0xc2&&first<=0xdf){length=2;cp=first&0x1f;}
      else if(first>=0xe0&&first<=0xef){length=3;cp=first&0x0f;}
      else if(first>=0xf0&&first<=0xf4){length=4;cp=first&0x07;}
      else { previousCodePoint = first; offset++; continue; }
      if(offset+length>segment.length){offset++;continue;}
      let valid=true;
      for(let i=1;i<length;i++){const next=segment[offset+i];if((next&0xc0)!==0x80){valid=false;break;}cp=(cp<<6)|(next&0x3f);}
      const min=length===2?0x80:length===3?0x800:0x10000;
      if(!valid||cp<min||cp>0x10ffff||(cp>=0xd800&&cp<=0xdfff)){previousCodePoint=null;offset++;continue;}
      if(isInvisibleOrFormatting(cp)) {
        if(!((cp===0xfe0e||cp===0xfe0f)&&previousCodePoint!==null&&EMOJI_VARIATION_BASES.has(previousCodePoint))) findings.push(finding(filePath,1,offset+1,codePointLabel(cp)));
      }
      previousCodePoint=cp;
      offset+=length;
    }
  }
  return findings;
}

// Extensions are only hints. Skip a file only when its bytes also match a
// recognized format signature; a text file renamed to image.png is still scanned.
function isKnownBinaryFile(relativePath, bytes) {
  if (!BINARY_EXTENSIONS.test(relativePath)) return false;
  const ext = path.extname(relativePath).toLowerCase();
  if (ext === ".png") return isWellFormedPng(bytes);
  if (ext === ".jpg" || ext === ".jpeg") return hasPrefix(bytes, [0xff, 0xd8, 0xff]) && bytes.length >= 4 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
  if (ext === ".gif") return (hasAscii(bytes, 0, "GIF87a") || hasAscii(bytes, 0, "GIF89a")) && bytes.length >= 14 && bytes[bytes.length - 1] === 0x3b;
  if (ext === ".webp") return hasAscii(bytes, 0, "RIFF") && hasAscii(bytes, 8, "WEBP");
  if ([".avif", ".heic"].includes(ext)) return hasAscii(bytes, 4, "ftyp");
  if (ext === ".ico") return hasPrefix(bytes, [0x00, 0x00, 0x01, 0x00]);
  if (ext === ".icns") return hasAscii(bytes, 0, "icns");
  if (ext === ".bmp") return hasAscii(bytes, 0, "BM");
  if (ext === ".tif" || ext === ".tiff") {
    return hasPrefix(bytes, [0x49, 0x49, 0x2a, 0x00]) || hasPrefix(bytes, [0x4d, 0x4d, 0x00, 0x2a]);
  }
  if (ext === ".pdf") return hasAscii(bytes, 0, "%PDF-");
  if (ext === ".zip") return hasPrefix(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    hasPrefix(bytes, [0x50, 0x4b, 0x05, 0x06]) || hasPrefix(bytes, [0x50, 0x4b, 0x07, 0x08]);
  if (ext === ".gz") return hasPrefix(bytes, [0x1f, 0x8b]);
  if (ext === ".7z") return hasPrefix(bytes, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]);
  if (ext === ".rar") return hasPrefix(bytes, [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07]);
  if (ext === ".tar") return hasAscii(bytes, 257, "ustar");
  if (ext === ".woff") return hasAscii(bytes, 0, "wOFF");
  if (ext === ".woff2") return hasAscii(bytes, 0, "wOF2");
  if (ext === ".ttf") return hasPrefix(bytes, [0x00, 0x01, 0x00, 0x00]);
  if (ext === ".otf") return hasAscii(bytes, 0, "OTTO");
  if (ext === ".mp3") return hasAscii(bytes, 0, "ID3") || (bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (ext === ".m4a" || ext === ".mp4" || ext === ".m4v" || ext === ".mov") return hasAscii(bytes, 4, "ftyp");
  if (ext === ".aac") return bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0;
  if (ext === ".flac") return hasAscii(bytes, 0, "fLaC");
  if (ext === ".ogg") return hasAscii(bytes, 0, "OggS");
  if (ext === ".webm" || ext === ".mkv") return hasPrefix(bytes, [0x1a, 0x45, 0xdf, 0xa3]);
  if (ext === ".avi") return hasAscii(bytes, 0, "RIFF") && hasAscii(bytes, 8, "AVI ");
  if (ext === ".mpg" || ext === ".mpeg") return hasPrefix(bytes, [0x00, 0x00, 0x01, 0xba]) || hasPrefix(bytes, [0x00, 0x00, 0x01, 0xb3]);
  if (ext === ".wasm") return hasPrefix(bytes, [0x00, 0x61, 0x73, 0x6d]);
  if (ext === ".sqlite" || ext === ".sqlite3") return hasAscii(bytes, 0, "SQLite format 3\u0000");
  return false;
}

function scanRepository(root = process.cwd()) {
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
    .split("\0").filter(Boolean);
  const findings = [];
  let scanned = 0;
  let skippedBinary = 0;

  for (const relativePath of tracked) {
    findings.push(...scanFilename(relativePath));
    const absolutePath = path.join(root, relativePath);
    const stat = fs.lstatSync(absolutePath);
    if (stat.isSymbolicLink()) {
      const target = fs.readlinkSync(absolutePath);
      scanned++;
      findings.push(...scanText(target, relativePath + " (symlink target)"));
      continue;
    }
    if (!stat.isFile()) continue;
    const bytes = fs.readFileSync(absolutePath);
    if (isKnownBinaryFile(relativePath, bytes)) {
      skippedBinary++;
      // Inspect valid UTF-8 Unicode sequences without decoding arbitrary binary data.
      findings.push(...scanBinaryUnicode(bytes, relativePath.split(path.sep).join("/"), path.extname(relativePath).toLowerCase()));
      continue;
    }
    let content;
    try {
      content = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      // Inspect decodable UTF-8 runs in malformed binary-looking files too.
      // This catches a valid-looking magic prefix followed by hidden payloads.
      const decoded = new TextDecoder("utf-8", { fatal: false, ignoreBOM: true }).decode(bytes);
      findings.push(...scanText(decoded, relativePath.split(path.sep).join("/"), { checkControls: false, checkNul: false }));
      findings.push(finding(relativePath, 1, 1, "INVALID_UTF8"));
      continue;
    }
    scanned++;
    findings.push(...scanText(content, relativePath.split(path.sep).join("/")));
  }
  return { scanned, skippedBinary, findings };
}

if (require.main === module) {
  const result = scanRepository();
  if (result.findings.length) {
    for (const item of result.findings) {
      const location = item.line === 0
        ? `filename:column ${item.column}`
        : `${item.line}:${item.column}`;
      process.stderr.write(`${JSON.stringify(item.file)}:${location}: ${item.codePoint}\n`);
    }
    process.stderr.write(`Unicode guard: ${result.findings.length} unapproved finding(s) across ${result.scanned} text files.\n`);
    process.exitCode = 1;
  } else {
    process.stdout.write(`Unicode guard: ${result.scanned} tracked text files scanned; ${result.skippedBinary} recognized binary files skipped; no unapproved invisible/formatting characters found.\n`);
  }
}

module.exports = { isInvisibleOrFormatting, loadEmojiVariationBases, loadIccCodeSet, scanText, scanFilename, isKnownBinaryFile, binaryTextRanges, scanBinaryUnicode, scanRepository };
