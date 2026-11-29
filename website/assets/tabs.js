/* Page tabs: <div class="tabs page-tabs"><div role="tablist"><button data-tab="x"> shows <div id="tab-x">.
   The URL hash (#x) opens a tab, also when a link on the same page changes it. Arrow keys move between tabs. */
"use strict";
(function () {
  const bar = document.querySelector(".page-tabs");
  if (!bar) return;
  const btns = [...bar.querySelectorAll("button[data-tab]")];
  function show(k, push) {
    if (!btns.some(b => b.dataset.tab === k)) k = btns[0].dataset.tab;
    btns.forEach(b => {
      const on = b.dataset.tab === k;
      b.setAttribute("aria-selected", on);
      b.tabIndex = on ? 0 : -1;
      const p = document.getElementById("tab-" + b.dataset.tab);
      if (p) p.hidden = !on;
    });
    if (push) history.replaceState(null, "", "#" + k);
    window.dispatchEvent(new CustomEvent("sd-tab", { detail: k }));
  }
  btns.forEach((b, i) => {
    b.addEventListener("click", () => show(b.dataset.tab, true));
    b.addEventListener("keydown", e => {
      const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : null;
      if (j == null) return;
      e.preventDefault();
      const t = btns[(j + btns.length) % btns.length];
      show(t.dataset.tab, true); t.focus();
    });
  });
  window.addEventListener("hashchange", () => show(location.hash.slice(1), false));
  show(location.hash.slice(1), false);
})();
