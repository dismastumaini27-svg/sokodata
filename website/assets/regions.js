/* Crops by region: map + chips + side panel + table.
   Reads data/specialties.json (crops with main/also regions and sources) and data/tz_regions.json. */
"use strict";
(function () {
  const $ = id => document.getElementById(id);
  const L = (sw, en) => `<span class="sw">${sw}</span><span class="en">${en}</span>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const name = n => n === "Dar-es-salaam" ? "Dar es Salaam" : n;
  let crops = [], shapes = null, sel = null, region = null;

  function cropsOf(r) {
    return crops.map(c => ({ c, lvl: c.main.includes(r) ? 2 : c.also.includes(r) ? 1 : 0 })).filter(x => x.lvl).sort((a, b) => b.lvl - a.lvl);
  }
  function src(c) {
    return `<p class="sp-src">${L("Chanzo", "Source")}: ${c.src.map(s => `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a>`).join("; ")}</p>`;
  }
  function chips() {
    $("spChips").innerHTML = crops.map(c => `<button type="button" data-k="${c.k}" aria-pressed="${sel && sel.k === c.k}"><i style="background:${c.color}"></i>${L(c.sw, c.en)}</button>`).join("");
    $("spChips").querySelectorAll("button").forEach(b => b.addEventListener("click", () => { sel = crops.find(c => c.k === b.dataset.k); region = null; render(); }));
  }

  function panel() {
    const p = $("spPanel");
    if (region) {
      const list = cropsOf(region);
      p.innerHTML = `<p class="eyebrow">${L("Mkoa", "Region")}</p><h3>${esc(region)}</h3>` +
        (list.length ? `<ul class="sp-list">${list.map(({ c, lvl }) => `<li><button type="button" data-k="${c.k}"><i style="background:${c.color}"></i>${L(c.sw, c.en)}</button><span class="sp-lvl">${lvl === 2 ? L("mkoa mkuu", "main region") : L("pia huzalisha", "also grown")}</span></li>`).join("")}</ul>`
          : `<p>${L("Hatuna bado taarifa yenye chanzo ya mazao maalum ya mkoa huu.", "We do not yet have sourced information on this region's special crops.")}</p>`);
      p.querySelectorAll("button[data-k]").forEach(b => b.addEventListener("click", () => { sel = crops.find(c => c.k === b.dataset.k); region = null; render(); }));
      return;
    }
    const c = sel;
    p.innerHTML = `<p class="eyebrow">${L("Zao", "Crop")}</p><h3>${L(c.sw, c.en)}</h3><p>${L(esc(c.sw_note), esc(c.en_note))}</p>` +
      `<p class="sp-h">${L("Mikoa mikuu", "Main regions")}</p><p class="sp-regs">${c.main.map(esc).join(", ")}</p>` +
      (c.also.length ? `<p class="sp-h">${L("Mikoa mingine", "Other regions")}</p><p class="sp-regs muted">${c.also.map(esc).join(", ")}</p>` : "") + src(c);
  }

  function draw() {
    let s = `<svg viewBox="0 0 ${shapes.W} ${shapes.H}" role="img" aria-label="Tanzania"><g>`;
    for (const [raw, d] of Object.entries(shapes.paths)) {
      const n = name(raw);
      let fill = "#eef0ee", op = 1;
      if (region) { fill = n === region ? "#1A6A4F" : "#eef0ee"; }
      else if (sel) { if (sel.main.includes(n)) fill = sel.color; else if (sel.also.includes(n)) { fill = sel.color; op = .35; } }
      s += `<path d="${d}" data-r="${esc(n)}" class="reg" tabindex="0" fill="${fill}" fill-opacity="${op}"><title>${esc(n)}</title></path>`;
    }
    s += `</g><g aria-hidden="true" id="spLab"></g></svg>`;
    $("spSvg").innerHTML = s;
    const lab = $("spLab");
    $("spSvg").querySelectorAll("path.reg").forEach(p => {
      const b = p.getBBox(), n = p.dataset.r;
      const on = region ? n === region : sel && (sel.main.includes(n));
      if (b.width >= 26 && on) lab.insertAdjacentHTML("beforeend", `<text x="${b.x + b.width / 2}" y="${b.y + b.height / 2 + 4}" text-anchor="middle" class="mlab light">${esc(n)}</text>`);
      const go = () => { region = n; render(); };
      p.addEventListener("click", go);
      p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    $("spLegend").innerHTML = region ? L("Bofya zao upande wa kulia, au chagua zao juu", "Click a crop on the right, or pick a crop above") :
      `<span><i style="background:${sel.color}"></i>${L("Mikoa mikuu", "Main regions")}</span><span><i style="background:${sel.color};opacity:.35"></i>${L("Mikoa mingine", "Other regions")}</span><span>${L("Bofya mkoa kuona mazao yake", "Click a region to see its crops")}</span>`;
  }

  function table() {
    $("spTable").innerHTML = `<thead><tr><th>${L("Zao", "Crop")}</th><th>${L("Mikoa mikuu", "Main regions")}</th><th>${L("Mikoa mingine", "Other regions")}</th><th>${L("Chanzo", "Source")}</th></tr></thead><tbody>` +
      crops.map(c => `<tr><td><b>${L(c.sw, c.en)}</b></td><td>${c.main.map(esc).join(", ")}</td><td>${c.also.map(esc).join(", ") || "–"}</td><td>${c.src.map(s => `<a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.title)}</a>`).join("<br>")}</td></tr>`).join("") + `</tbody>`;
  }

  function render() { chips(); draw(); panel(); }

  Promise.all(["data/specialties.json", "data/tz_regions.json"].map(u => fetch(u, { cache: "no-cache" }).then(r => r.json()))).then(([sp, geo]) => {
    crops = sp.crops; shapes = geo; sel = crops[0];
    const want = location.hash.slice(1);
    if (want) sel = crops.find(c => c.k === want) || sel;
    table(); render();
    window.addEventListener("sd-tab", e => { if (e.detail === "mazao") render(); });
  }).catch(() => { $("spPanel").textContent = "Data haikupatikana / Data could not be loaded."; });
})();
