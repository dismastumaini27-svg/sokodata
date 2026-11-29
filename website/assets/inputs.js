/* Inputs and transport page.
   Fertiliser tab: TFRA DAP guide prices by region (median of wards), map + table.
   Transport tab: regional gap vs Dar es Salaam in the TFRA DAP price, a calculator and a road distance/time table.
   Reads data/inputs.json and data/tz_regions.json. */
"use strict";
(function () {
  const $ = id => document.getElementById(id);
  const L = (sw, en) => `<span class="sw">${sw}</span><span class="en">${en}</span>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const name = n => n === "Dar-es-salaam" ? "Dar es Salaam" : n;
  const fmt = n => n == null ? "–" : Math.round(n).toLocaleString("en-US");
  const MON = { sw: ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ago", "Sep", "Okt", "Nov", "Des"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
  const day = (d, l) => `${Number(d.slice(8))} ${MON[l][Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
  const ZNZ = /Pemba|Unguja|Magharibi/;
  const PAL = { fz: ["#fdf3dc", "#f6dc9c", "#e8b54f", "#c98a1c", "#8f5c06"], tr: ["#eef4fb", "#c6dbef", "#85b8dc", "#3d8bc4", "#1b5d93"] };
  let D = null, shapes = null, selFz = null, selTr = null;

  function bands(vals) {
    const v = [...vals].sort((a, b) => a - b), lo = v[0], hi = v[v.length - 1], step = (hi - lo) / 5 || 1;
    return [0, 1, 2, 3, 4].map(i => [lo + step * i, i === 4 ? hi : lo + step * (i + 1)]);
  }

  function map(key, value, pal, sel, onPick, label) {
    const R = D.fertilizer.regions, vals = Object.values(R).map(value).filter(v => v != null), bs = bands(vals);
    const col = v => pal[Math.max(0, bs.findIndex(b => v <= b[1] + 0.5))];
    let s = `<svg viewBox="0 0 ${shapes.W} ${shapes.H}" role="img" aria-label="Tanzania"><defs><pattern id="${key}Nd" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#eef0f1"/><line x1="0" y1="0" x2="0" y2="6" stroke="#dfe2e5" stroke-width="2"/></pattern></defs><g>`;
    for (const [raw, d] of Object.entries(shapes.paths)) {
      const n = name(raw), r = R[n], v = r ? value(r) : null;
      s += `<path d="${d}" data-r="${esc(n)}" data-z="${ZNZ.test(raw) ? 1 : 0}" class="reg${n === sel ? " sel" : ""}" tabindex="0" fill="${v != null ? col(v) : `url(#${key}Nd)`}"><title>${esc(n)}</title></path>`;
    }
    s += `</g><g class="lab" aria-hidden="true"></g></svg>`;
    const box = $(key + "Svg"); box.innerHTML = s;
    const lab = box.querySelector("g.lab");
    box.querySelectorAll("path.reg").forEach(p => {
      const r = R[p.dataset.r], b = p.getBBox();
      if (r && b.width >= 24) { const v = value(r), dark = [3, 4].includes(pal.indexOf(col(v))); lab.insertAdjacentHTML("beforeend", `<text x="${b.x + b.width / 2}" y="${b.y + b.height / 2 + 4}" text-anchor="middle" class="mlab${dark ? " light" : ""}">${label(v)}</text>`); }
      const go = () => onPick(p.dataset.r);
      p.addEventListener("click", go);
      p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    $(key + "Legend").innerHTML = bs.map((b, i) => `<span><i style="background:${pal[i]}"></i>${label(b[0])}–${label(b[1])}</span>`).join("") + `<span><i class="nd"></i>${L("Hakuna bei elekezi", "No guide price")}</span>`;
  }

  // ---------- fertiliser ----------
  function fzPanel() {
    const F = D.fertilizer, r = F.regions[selFz], p = $("fzPanel");
    if (!r) { p.innerHTML = `<p class="eyebrow">${L("Mkoa", "Region")}</p><h3>${esc(selFz)}</h3><p>${L("TFRA haijatoa bei elekezi ya mkoa huu kwenye orodha hii (Zanzibar ina mfumo wake).", "TFRA gives no guide price for this region in this list (Zanzibar has its own system).")}</p>`; return; }
    p.innerHTML = `<p class="eyebrow">${L("Mkoa", "Region")} · DAP ${F.bag_kg} kg</p><h3>${esc(selFz)}</h3>
      <p class="fz-big">${fmt(r.farmer_med)} <small>TZS</small></p>
      <p class="muted">${L("Bei ya kati anayolipa mkulima kwa mfuko", "Median price a farmer pays per bag")}</p>
      <table class="tt fz-tt"><tbody>
        <tr><td>${L("Kiwango cha bei kwa mkulima (kata)", "Farmer price range (wards)")}</td><td>${fmt(r.farmer_min)} – ${fmt(r.farmer_max)}</td></tr>
        <tr><td>${L("Bei kamili ya mfuko", "Full bag price")}</td><td>${fmt(r.sell_med)}</td></tr>
        <tr><td>${L("Ruzuku ya Serikali", "Government subsidy")}</td><td>${fmt(F.subsidy)}</td></tr>
        <tr><td>${L("Kwa kilo (mkulima)", "Per kg (farmer)")}</td><td>${fmt(r.farmer_med / F.bag_kg)}</td></tr>
        <tr><td>${L("Kata/vituo vya mauzo", "Wards / sales points")}</td><td>${r.wards}</td></tr>
      </tbody></table>
      <p class="sp-src">${L("Chanzo", "Source")}: <a href="${esc(F.url)}" rel="noopener" target="_blank">${esc(F.source)}</a></p>`;
  }
  function fzDraw() {
    map("fz", r => r.farmer_med, PAL.fz, selFz, n => { selFz = n; fzDraw(); }, v => fmt(v / 1000) + "k");
    fzPanel();
  }
  function fzTable() {
    const F = D.fertilizer, rows = Object.entries(F.regions).sort((a, b) => a[1].farmer_med - b[1].farmer_med);
    $("fzTable").innerHTML = `<thead><tr><th>${L("Mkoa", "Region")}</th><th>${L("Mkulima, bei ya kati", "Farmer, median")}</th><th>${L("Kiwango (kata)", "Range (wards)")}</th><th>${L("Bei kamili", "Full price")}</th><th>${L("Kata", "Wards")}</th></tr></thead><tbody>` +
      rows.map(([n, r]) => `<tr><td>${esc(n)}</td><td><b>${fmt(r.farmer_med)}</b></td><td>${fmt(r.farmer_min)} – ${fmt(r.farmer_max)}</td><td>${fmt(r.sell_med)}</td><td>${r.wards}</td></tr>`).join("") + `</tbody>`;
    $("fzSub").innerHTML = L(`TZS kwa mfuko wa kilo ${F.bag_kg}, bei elekezi za TFRA kuanzia ${day(F.effective, "sw")}, kata ${fmt(F.wards)} nchi nzima. Serikali inalipa ruzuku ya TZS ${fmt(F.subsidy)} kwa kila mfuko.`, `TZS per ${F.bag_kg} kg bag, TFRA guide prices from ${day(F.effective, "en")}, ${fmt(F.wards)} wards across the country. The government pays a subsidy of TZS ${fmt(F.subsidy)} per bag.`);
    $("fzCredit").innerHTML = L(`Bei ya kati ni wastani wa katikati (median) wa kata zote za mkoa. Chanzo: <a href="${esc(F.url)}" rel="noopener" target="_blank">${esc(F.source)}</a>. Bei elekezi za CAN, UREA na mbolea nyingine: <a href="${esc(F.list_url)}" rel="noopener" target="_blank">tovuti ya TFRA</a>.`,
      `The median is the middle value across all wards in a region. Source: <a href="${esc(F.url)}" rel="noopener" target="_blank">${esc(F.source)}</a>. Guide prices for CAN, UREA and other fertilisers: <a href="${esc(F.list_url)}" rel="noopener" target="_blank">TFRA website</a>.`);
  }

  // ---------- transport ----------
  function trPanel() {
    const F = D.fertilizer, r = F.regions[selTr], p = $("trPanel");
    if (!r) { p.innerHTML = `<h3>${esc(selTr)}</h3><p>${L("Hakuna takwimu kwa mkoa huu.", "No figure for this region.")}</p>`; return; }
    const g = r.gap_vs_dar;
    p.innerHTML = `<p class="eyebrow">${L("Kutoka Dar es Salaam hadi", "From Dar es Salaam to")}</p><h3>${esc(selTr)}</h3>
      <p class="fz-big">+${fmt(g)} <small>TZS</small></p><p class="muted">${L("kwa mfuko wa kilo 50", "per 50 kg bag")}</p>
      <table class="tt fz-tt"><tbody>
        <tr><td>${L("Kwa kilo", "Per kg")}</td><td>${fmt(g / 50)} TZS</td></tr>
        <tr><td>${L("Kwa tani", "Per tonne")}</td><td>${fmt(g * 20)} TZS</td></tr>
        <tr><td>${L("Bei kamili mkoani / Dar", "Full price here / Dar")}</td><td>${fmt(r.sell_med)} / ${fmt(F.regions["Dar es Salaam"].sell_med)}</td></tr>
      </tbody></table>
      <p class="muted">${L("Hii ni gharama iliyomo kwenye bei elekezi ya mbolea; usafiri wa mazao kurudi Dar unaweza kuwa tofauti.", "This is the cost built into the fertiliser guide price; moving crops back to Dar may cost differently.")}</p>
      <p class="sp-src">${L("Imekokotolewa kutoka", "Worked out from")}: <a href="${esc(F.url)}" rel="noopener" target="_blank">${esc(F.source)}</a></p>`;
  }
  function trDraw() {
    map("tr", r => r.gap_vs_dar, PAL.tr, selTr, n => { selTr = n; trDraw(); }, v => "+" + fmt(v / 1000) + "k");
    trPanel();
  }
  function roads() {
    const R = D.roads, t = R.towns;
    $("roadTable").innerHTML = `<thead><tr><th>km / ${L("saa", "hours")}</th>${t.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>` +
      t.map((a, i) => `<tr><td><b>${esc(a)}</b></td>${t.map((b, j) => i === j ? "<td>–</td>" : `<td>${fmt(R.km[i][j])} <span class="muted">/ ${R.hours[i][j]}</span></td>`).join("")}</tr>`).join("") + `</tbody>`;
    $("roadCredit").innerHTML = L(`Umbali kwa km na muda wa safari kwa saa kwa lori. Chanzo: <a href="${esc(R.url)}" rel="noopener" target="_blank">${esc(R.source)}</a> (tarehe haijatajwa).`, `Distance in km and travel time in hours by truck. Source: <a href="${esc(R.url)}" rel="noopener" target="_blank">${esc(R.source)}</a> (no date given).`);
    const opts = t.map((x, i) => `<option value="${i}">${esc(x)}</option>`).join("");
    $("cFrom").innerHTML = opts; $("cTo").innerHTML = opts;
    $("cFrom").value = String(t.indexOf("Mbeya")); $("cTo").value = String(t.indexOf("Dar es Salaam"));
    ["cFrom", "cTo", "cT", "cR"].forEach(id => $(id).addEventListener("input", calc));
    calc();
  }
  function calc() {
    const R = D.roads, i = +$("cFrom").value, j = +$("cTo").value, km = R.km[i][j], tons = parseFloat($("cT").value), rate = parseFloat($("cR").value);
    let out = `<p>${L("Umbali", "Distance")}: <b>${fmt(km)} km</b> · ${L("muda", "time")}: <b>${i === j ? 0 : R.hours[i][j]} ${L("saa", "hours")}</b></p>`;
    if (i !== j && rate > 0 && tons > 0) {
      const total = km * rate * tons;
      out += `<p class="fz-big">${fmt(total)} <small>TZS</small></p><p>${L(`kwa tani ${tons}; sawa na <b>${fmt(total / (tons * 1000))} TZS kwa kilo</b>`, `for ${tons} tonnes; that is <b>${fmt(total / (tons * 1000))} TZS per kg</b>`)}</p>`;
    } else if (i !== j) out += `<p class="muted">${L("Weka kiwango chako kupata gharama.", "Enter your rate to get the cost.")}</p>`;
    $("cOut").innerHTML = out;
  }

  Promise.all(["data/inputs.json", "data/tz_regions.json"].map(u => fetch(u, { cache: "no-cache" }).then(r => r.json()))).then(([d, geo]) => {
    D = d; shapes = geo;
    const regs = Object.entries(D.fertilizer.regions);
    selFz = regs.sort((a, b) => b[1].farmer_med - a[1].farmer_med)[0][0];
    selTr = regs.sort((a, b) => b[1].gap_vs_dar - a[1].gap_vs_dar)[0][0];
    fzTable(); roads();
    const draw = k => { if (k === "usafiri") trDraw(); else fzDraw(); };
    window.addEventListener("sd-tab", e => draw(e.detail));
    draw(location.hash.slice(1) === "usafiri" ? "usafiri" : "mbolea");
  }).catch(() => { $("fzPanel").textContent = "Data haikupatikana / Data could not be loaded."; });
})();
