/* LIORAH Research Studio — bounded proof-of-work search in a Web Worker. SIMULATION ONLY. */
'use strict';
importScripts('engine.js');
self.onmessage = (ev) => {
  const { id, header, start, max } = ev.data;
  const t0 = Date.now();
  const r = LiorahSim.searchNonce(header, start >>> 0, Math.max(1, Math.min(max | 0, 1 << 22)));
  self.postMessage({ id, found: r.found, nonce: r.nonce, hash: r.hash, tries: r.tries, ms: Date.now() - t0 });
};
