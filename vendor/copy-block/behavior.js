


(function () {
  if (window.__dsCopyBlock) return;
  window.__dsCopyBlock = true;

  function select(el) {
    try { var r = document.createRange(); r.selectNodeContents(el); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var src = document.getElementById(b.getAttribute('data-copy'));
    if (!src) return;
    var lab = b.querySelector('[data-slot="label"]') || b;
    var idle = b.getAttribute('data-copy-label') || 'Copy';
    var done = b.getAttribute('data-copied-label') || 'Copied';
    var shown = function () { lab.textContent = done; setTimeout(function () { lab.textContent = idle; }, 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(src.textContent).then(shown, function () { select(src); });
    } else {
      select(src);
    }
  });
})();
