/* LIORAH — development status.
   The status page ships with static, manually verified content. When served over
   HTTP this script re-reads data/project-status.json (the same source the static
   HTML is generated from) and shows its "last verified" date. No telemetry. */
(function () {
  'use strict';
  var stamp = document.querySelector('[data-status-updated]');
  if (!stamp || !window.fetch || location.protocol === 'file:') return;
  fetch(stamp.getAttribute('data-src'), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (d && d.lastVerified) stamp.textContent = d.lastVerified + ' (from project-status.json)';
    })
    .catch(function () { /* static content remains authoritative */ });
})();
