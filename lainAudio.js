/*
 * Lain License 1.0
 * Copyright (c) 2026 Robert J. Tomsons. All rights reserved.
 * Free for non-commercial use and sharing. Modified versions for private use only.
 * Commercial use requires written permission. See LICENSE.
 * Provided AS IS, without warranty.
 */

// Pure music metadata and byte helpers, shared by Wired and browser-independent Node tests.
(function (root) {
  "use strict";

  const AUDIO_MIME = Object.freeze({
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    aac: "audio/aac",
    wav: "audio/wav",
    ogg: "audio/ogg"
  });

  function durationText(seconds) {
    if (!seconds || !isFinite(seconds)) return "";
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  }

  function audioFieldsOf(audio, meta) {
    if (!audio || !meta) {
      return { audio: null, audioName: "", audioTitle: "", audioArtist: "", audioAlbum: "", audioYear: "", audioDuration: 0, audioCover: null };
    }
    return {
      audio: audio,
      audioName: meta.name,
      audioTitle: meta.title,
      audioArtist: meta.artist,
      audioAlbum: meta.album,
      audioYear: meta.year,
      audioDuration: meta.duration,
      audioCover: meta.cover
    };
  }

  function bytesToDataUrl(bytes, mime) {
    let text = "";
    for (let key = 0; key < bytes.length; key += 0x8000) {
      text += String.fromCharCode.apply(null, bytes.subarray(key, key + 0x8000));
    }
    return "data:" + mime + ";base64," + btoa(text);
  }

  function audioMimeForExtension(extension, fallbackType) {
    const ext = String(extension || "").toLowerCase();
    return AUDIO_MIME[ext] || fallbackType || "audio/mpeg";
  }

  const api = Object.freeze({ durationText, audioFieldsOf, bytesToDataUrl, audioMimeForExtension });
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.LainAudio = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
