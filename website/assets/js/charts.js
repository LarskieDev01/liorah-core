/* LIORAH — monetary schedule chart.
   Computes the proposed issuance schedule with integer (BigInt) arithmetic,
   mirroring the consensus rule: subsidy = 5,000,000,000 Lumi >> era. */
(function () {
  'use strict';
  if (typeof BigInt === 'undefined') return;

  var LUMI_PER_LIO = BigInt(100000000);
  var INITIAL_SUBSIDY = BigInt(5000000000);
  var INTERVAL = BigInt(210000);

  function schedule() {
    var eras = [];
    var total = BigInt(0);
    for (var i = 0; i < 64; i++) {
      var subsidy = INITIAL_SUBSIDY >> BigInt(i);
      if (subsidy === BigInt(0)) break;
      total += subsidy * INTERVAL;
      eras.push({ era: i, startHeight: BigInt(i) * INTERVAL, subsidy: subsidy, cumulative: total });
    }
    return { eras: eras, total: total };
  }

  function fmtLio(lumi) {
    var whole = lumi / LUMI_PER_LIO;
    var frac = (lumi % LUMI_PER_LIO).toString().padStart(8, '0');
    return whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + frac;
  }
  function fmtInt(n) { return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  var data = schedule();

  document.querySelectorAll('[data-supply-total]').forEach(function (el) { el.textContent = fmtLio(data.total) + ' LIRH'; });
  document.querySelectorAll('[data-supply-spendable]').forEach(function (el) { el.textContent = fmtLio(data.total - INITIAL_SUBSIDY) + ' LIRH'; });

  var tbody = document.querySelector('[data-halving-table]');
  if (tbody) {
    var rows = '';
    data.eras.forEach(function (e) {
      rows += '<tr><td class="num">' + e.era + '</td><td class="num">' + fmtInt(e.startHeight) + '</td><td class="num">' +
        fmtLio(e.subsidy) + '</td><td class="num">' + fmtLio(e.cumulative) + '</td></tr>';
    });
    tbody.innerHTML = rows;
  }

  var host = document.querySelector('[data-supply-chart]');
  if (!host) return;

  var shown = data.eras.slice(0, 12);
  var W = 720, H = 340, P = { l: 56, r: 56, t: 20, b: 44 };
  var iw = W - P.l - P.r, ih = H - P.t - P.b;
  var maxSupply = 21000000, maxSub = 50;
  function x(i) { return P.l + (i / shown.length) * iw; }
  function ySupply(v) { return P.t + ih - (v / maxSupply) * ih; }
  function ySub(v) { return P.t + ih - (v / maxSub) * ih; }

  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Proposed cumulative LIRH supply and block subsidy for the first 12 halving eras. Supply approaches 21 million LIRH; subsidy halves from 50 LIRH every 210,000 blocks.');

  var parts = [];
  [0, 5, 10, 15, 20].forEach(function (m) {
    var yy = ySupply(m * 1e6);
    parts.push('<line x1="' + P.l + '" x2="' + (W - P.r) + '" y1="' + yy + '" y2="' + yy + '" stroke="#1A2738"/>');
    parts.push('<text x="' + (P.l - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="11" fill="#94A3B8">' + m + 'M</text>');
  });
  [0, 25, 50].forEach(function (s) {
    parts.push('<text x="' + (W - P.r + 8) + '" y="' + (ySub(s) + 4) + '" font-size="11" fill="#94A3B8">' + s + '</text>');
  });
  shown.forEach(function (e, i) {
    if (i % 2 === 0) parts.push('<text x="' + x(i) + '" y="' + (H - P.b + 18) + '" text-anchor="middle" font-size="11" fill="#94A3B8">' + (Number(e.startHeight) / 1000) + 'k</text>');
  });
  parts.push('<text x="' + (P.l + iw / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#94A3B8">Block height</text>');
  parts.push('<text x="14" y="' + (P.t + ih / 2) + '" font-size="11" fill="#94A3B8" transform="rotate(-90 14 ' + (P.t + ih / 2) + ')" text-anchor="middle">Cumulative supply (LIRH)</text>');
  parts.push('<text x="' + (W - 12) + '" y="' + (P.t + ih / 2) + '" font-size="11" fill="#94A3B8" transform="rotate(90 ' + (W - 12) + ' ' + (P.t + ih / 2) + ')" text-anchor="middle">Subsidy (LIRH / block)</text>');

  var sub = '', sup = 'M' + x(0) + ' ' + ySupply(0);
  shown.forEach(function (e, i) {
    var s = Number(e.subsidy) / 1e8;
    sub += (i === 0 ? 'M' : 'L') + x(i) + ' ' + ySub(s) + ' L' + x(i + 1) + ' ' + ySub(s) + ' ';
    sup += ' L' + x(i + 1) + ' ' + ySupply(Number(e.cumulative) / 1e8);
  });
  parts.push('<path d="' + sub + '" fill="none" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="4 4"/>');
  parts.push('<path d="' + sup + '" fill="none" stroke="#D4AF37" stroke-width="2.5" stroke-linejoin="round"/>');
  shown.forEach(function (e, i) {
    parts.push('<circle cx="' + x(i + 1) + '" cy="' + ySupply(Number(e.cumulative) / 1e8) + '" r="3.5" fill="#D4AF37"/>');
    parts.push('<rect data-i="' + i + '" x="' + x(i) + '" y="' + P.t + '" width="' + (iw / shown.length) + '" height="' + ih + '" fill="transparent"/>');
  });
  svg.innerHTML = parts.join('');
  host.innerHTML = '';
  host.style.position = 'relative';
  host.appendChild(svg);

  var tip = document.createElement('div');
  tip.className = 'chart-tip';
  tip.hidden = true;
  host.appendChild(tip);
  svg.addEventListener('pointermove', function (ev) {
    var t = ev.target;
    if (!t.hasAttribute || !t.hasAttribute('data-i')) { tip.hidden = true; return; }
    var e = shown[Number(t.getAttribute('data-i'))];
    var rect = host.getBoundingClientRect();
    tip.innerHTML = 'Era ' + e.era + ' · from block ' + fmtInt(e.startHeight) + '<br>Subsidy ' + fmtLio(e.subsidy) + ' LIRH<br>Supply after era ' + fmtLio(e.cumulative) + ' LIRH';
    tip.style.left = (ev.clientX - rect.left) + 'px';
    tip.style.top = (ev.clientY - rect.top) + 'px';
    tip.hidden = false;
  });
  svg.addEventListener('pointerleave', function () { tip.hidden = true; });
})();
