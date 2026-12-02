/* LIORAH — roadmap filtering. */
(function () {
  'use strict';
  var bar = document.querySelector('[data-roadmap-filter]');
  if (!bar) return;
  var items = document.querySelectorAll('[data-roadmap] li[data-status]');
  var live = document.querySelector('[data-roadmap-count]');
  bar.hidden = false;

  bar.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    var f = btn.getAttribute('data-filter');
    bar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
    var n = 0;
    items.forEach(function (li) {
      var show = f === 'all' || li.getAttribute('data-status') === f;
      li.hidden = !show;
      if (show) n++;
    });
    if (live) live.textContent = n + ' item' + (n === 1 ? '' : 's') + ' shown';
  });
})();
