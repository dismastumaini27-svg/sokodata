/* Simple page tabs: <div class="page-tabs"><button data-tab="x"> shows <div id="tab-x">. The URL hash (#x) opens a tab. */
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
      const p = document.getElementById("tab-" + b.dataset.tab);
      if (p) p.hidden = !on;
    });
    if (push) history.replaceState(null, "", "#" + k);
    window.dispatchEvent(new CustomEvent("sd-tab", { detail: k }));
  }
  btns.forEach(b => b.addEventListener("click", () => show(b.dataset.tab, true)));
  show(location.hash.slice(1), false);
})();
