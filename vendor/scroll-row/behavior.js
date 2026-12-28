/* ============================================================================
   scroll-row · behaviour · v1.0.0 · component

   No visible scroll bars. A sideways row gets arrows that show only when there
   is more; a panel scrolls with no bar.

   Mounts itself on every [data-component="scroll-row"] when the page loads.
   A row the page draws later: DSScrollRow.mount(element or root).

   For each row (a .srow frame holding a .srow-track):
     arrows   a previous and a next button, the button component's outline
              icon square with the icon component's chevrons, each with an
              aria-label. Each shows only when there is more in its direction
              and moves the row by nine tenths of what is in view, smoothly
              (at once under reduced motion).
     keys     Left and Right move the track by one card while the track
              itself has focus; Home and End go to either end. A key pressed
              on a card inside the row is the card's own.
     watch    the arrows follow scrolling, a resize, a picture loading, and a
              change inside the row's section (a filter hiding cards, a View
              all that wraps the row).
   A panel (data-scroll="y") gets nothing from here: its bar is hidden by CSS.

   The page's own scroll is untouched: no wheel is taken over and nothing
   scrolls the window. Plain script, so a page that opens from disk inlines it.
   ============================================================================ */
(function () {
  if (window.DSScrollRow) return;

  // The two chevrons, as components/icon/icons.json has them (chevron-left, chevron-right, 2026-12-03).
  var CHEVRON = { prev: "M12.5 15L7.5 10L12.5 5", next: "M7.5 15L12.5 10L7.5 5" };
  var LABEL = { prev: "Scroll back", next: "Scroll on" };

  function smooth() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  }

  function arrow(dir, name) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn--outline btn--icon srow-arrow";
    b.setAttribute("data-component", "button");
    b.setAttribute("data-owner", "scroll-row");
    b.setAttribute("data-dir", dir);
    b.setAttribute("aria-label", LABEL[dir] + (name ? ": " + name : ""));
    b.hidden = true;
    b.innerHTML = '<svg class="icon" data-component="icon" data-icon="chevron-' + (dir === "prev" ? "left" : "right") +
      '" viewBox="0 0 20 20" aria-hidden="true"><path d="' + CHEVRON[dir] + '" stroke-width="1.66667"/></svg>';
    return b;
  }

  function nameOf(track) {
    var l = track.getAttribute("aria-label");
    if (l) return l;
    var id = track.getAttribute("aria-labelledby"), el = id && document.getElementById(id.split(" ")[0]);
    return el ? el.textContent.trim() : "";
  }

  function rtl(track) { return getComputedStyle(track).direction === "rtl"; }

  function one(frame) {
    if (frame.__srow || frame.getAttribute("data-scroll") === "y") return;
    var track = frame.querySelector(":scope > .srow-track");
    if (!track || track.getAttribute("data-scroll") === "y") return;
    frame.__srow = true;
    if (!track.hasAttribute("tabindex")) track.setAttribute("tabindex", "0");

    var name = nameOf(track), prev = arrow("prev", name), next = arrow("next", name);
    frame.appendChild(prev);
    frame.appendChild(next);

    var queued = false;
    function sync() {
      queued = false;
      var max = track.scrollWidth - track.clientWidth;
      var at = Math.abs(track.scrollLeft);           // rtl counts down from 0
      var over = max > 1 && track.clientWidth > 0;
      var hp = !over || at <= 1, hn = !over || at >= max - 1;
      if (prev.hidden !== hp) prev.hidden = hp;     // only on a change: the observer below watches hidden
      if (next.hidden !== hn) next.hidden = hn;
    }
    function later() { if (!queued) { queued = true; requestAnimationFrame(sync); } }

    function move(dir, by) {
      var sign = (dir === "next" ? 1 : -1) * (rtl(track) ? -1 : 1);
      track.scrollBy({ left: sign * by, behavior: smooth() });
    }
    function view() { return Math.max(1, Math.round(track.clientWidth * 0.9)); }
    function card() {
      var c = track.firstElementChild, gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      while (c && c.offsetWidth === 0) c = c.nextElementSibling;
      return c ? c.offsetWidth + gap : view();
    }

    prev.addEventListener("click", function () { move("prev", view()); });
    next.addEventListener("click", function () { move("next", view()); });
    track.addEventListener("keydown", function (e) {
      if (e.target !== track || e.altKey || e.ctrlKey || e.metaKey) return;
      if (track.scrollWidth - track.clientWidth <= 1) return;
      var k = e.key;
      if (k === "ArrowRight" || k === "ArrowLeft") {
        e.preventDefault();
        move((k === "ArrowRight") !== rtl(track) ? "next" : "prev", card());
      } else if (k === "Home" || k === "End") {
        e.preventDefault();
        track.scrollTo({ left: k === "Home" ? 0 : (rtl(track) ? -1 : 1) * track.scrollWidth, behavior: smooth() });
      }
    });

    track.addEventListener("scroll", later, { passive: true });
    track.addEventListener("load", later, true);
    window.addEventListener("resize", later);
    if (window.ResizeObserver) new ResizeObserver(later).observe(track);
    if (window.MutationObserver) {
      new MutationObserver(later).observe(frame.parentNode || frame,
        { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "data-all", "class", "style"] });
    }
    sync();
  }

  function mount(root) {
    root = root || document;
    if (root.nodeType === 1 && root.matches('[data-component="scroll-row"]')) one(root);
    Array.prototype.forEach.call(root.querySelectorAll('[data-component="scroll-row"]'), one);
  }

  window.DSScrollRow = { mount: mount };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { mount(); });
  else mount();
})();
