/* Livestock by region (tab on regions.html): census leaders per animal + latest ministry market prices.
   Reads data/livestock_regions.json, data/livestock.json and data/tz_regions.json. */
"use strict";
(function () {
  const $ = id => document.getElementById(id);
  if (!$("lvSvg")) return;
  const L = (sw, en) => `<span class="sw">${sw}</span><span class="en">${en}</span>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const name = n => n === "Dar-es-salaam" ? "Dar es Salaam" : n;
  const fmt = n => Math.round(n).toLocaleString("en-US");
  const big = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + " " + L("milioni", "million") : fmt(n);
  const MON = { sw: ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ago", "Sep", "Okt", "Nov", "Des"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
  const day = (d, l) => `${Number(d.slice(8))} ${MON[l][Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
  let meta = null, prices = [], shapes = null, sel = null, region = null;

  const marketsIn = (r, animal) => prices.filter(p => meta.market_region[p.market] === r && (!animal || p.animal === animal));

  function chips() {
    $("lvChips").innerHTML = meta.animals.map(a => `<button type="button" data-k="${a.k}" aria-pressed="${!region && sel.k === a.k}"><i style="background:${a.color}"></i>${L(a.sw, a.en)}</button>`).join("");
    $("lvChips").querySelectorAll("button").forEach(b => b.addEventListener("click", () => { sel = meta.animals.find(a => a.k === b.dataset.k); region = null; render(); }));
  }

  function priceList(list) {
    if (!list.length) return "";
    const w = list[0];
    return `<p class="sp-h">${L("Bei minadani", "Market prices")} <span class="muted">(${L(`${day(w.week_start, "sw")} – ${day(w.week_end, "sw")}`, `${day(w.week_start, "en")} – ${day(w.week_end, "en")}`)})</span></p>
      <table class="tt lv-tt"><thead><tr><th>${L("Mnada", "Market")}</th><th>TZS</th><th>${L("Uzito kg", "Weight kg")}</th></tr></thead><tbody>` +
      list.map(p => `<tr><td>${esc(p.market)}${region ? "" : ` <span class="muted">· ${esc(meta.market_region[p.market])}</span>`}${region ? ` <span class="muted">· ${esc(p.animal)}</span>` : ""}</td><td>${fmt(p.low)} – ${fmt(p.high)}</td><td>${esc(p.weight)}</td></tr>`).join("") + `</tbody></table>`;
  }

  function panel() {
    const p = $("lvPanel");
    const src = `<p class="sp-src">${L("Vyanzo", "Sources")}: <a href="${meta.census.atlas}" rel="noopener" target="_blank">NBS, ${L("Atlasi ya Sensa ya Kilimo 2019/20", "Agriculture Census 2019/20 Atlas")}</a>; <a href="${meta.prices_source.url}" rel="noopener" target="_blank">${esc(meta.prices_source.title)}</a></p>`;
    if (region) {
      const lead = meta.animals.map(a => { const t = a.top.findIndex(x => x[0] === region); return t >= 0 ? `<li>${L(a.sw, a.en)}: <b>${big(a.top[t][1])}</b> ${L(esc(a.unit_sw), esc(a.unit_en))} · ${L(`nafasi ya ${t + 1} nchini`, `rank ${t + 1} nationally`)}</li>` : ""; }).join("");
      const mk = marketsIn(region);
      p.innerHTML = `<p class="eyebrow">${L("Mkoa", "Region")}</p><h3>${esc(region)}</h3>` +
        (lead ? `<p class="sp-h">${L("Inaongoza kwa", "Leads in")}</p><ul class="lv-lead">${lead}</ul>` : "") +
        (mk.length ? priceList(mk) : `<p class="muted">${L("Hakuna mnada wa mkoa huu kwenye taarifa ya bei ya Wizara.", "No market from this region is in the ministry's price report.")}</p>`) +
        (!lead && !mk.length ? "" : "") + src;
      return;
    }
    const a = sel;
    p.innerHTML = `<p class="eyebrow">${L("Mfugo", "Livestock")}</p><h3>${L(a.sw, a.en)}</h3>` +
      (a.total ? `<p>${L(`Jumla nchini: <b>${big(a.total)}</b> (1 Agosti 2020)`, `National total: <b>${big(a.total)}</b> (1 August 2020)`)}</p>` : "") +
      `<p class="sp-h">${L("Mikoa inayoongoza", "Leading regions")}</p><ol class="lv-lead">${a.top.map(t => `<li>${esc(t[0])}: <b>${big(t[1])}</b> ${L(esc(a.unit_sw), esc(a.unit_en))} (${t[2]}%)</li>`).join("")}</ol>` +
      (a.low.length ? `<p class="muted">${L("Chini kabisa", "Lowest")}: ${a.low.map(t => `${esc(t[0])} ${big(t[1])} (${t[2]}%)`).join(", ")}</p>` : "") +
      (a.market ? priceList(prices.filter(x => x.animal === a.market)) : `<p class="muted">${L("Bei za kila wiki za bidhaa hii bado hazikusanywi. Tunapanga kuzikusanya kupitia mawakala wa masoko.", "Weekly prices for this product are not collected yet. We plan to collect them through market agents.")}</p>`) + src;
  }

  function draw() {
    let s = `<svg viewBox="0 0 ${shapes.W} ${shapes.H}" role="img" aria-label="Tanzania"><g>`;
    for (const [raw, d] of Object.entries(shapes.paths)) {
      const n = name(raw); let fill = "#eef0ee", op = 1;
      if (region) fill = n === region ? "#1A6A4F" : "#eef0ee";
      else { const i = sel.top.findIndex(t => t[0] === n); if (i >= 0) { fill = sel.color; op = [1, .75, .55][i]; } }
      s += `<path d="${d}" data-r="${esc(n)}" class="reg" tabindex="0" fill="${fill}" fill-opacity="${op}"><title>${esc(n)}</title></path>`;
    }
    s += `</g><g id="lvMk" aria-hidden="true"></g><g id="lvLab" aria-hidden="true"></g></svg>`;
    $("lvSvg").innerHTML = s;
    const withMk = new Set(prices.filter(p => region || !sel.market || p.animal === sel.market).map(p => meta.market_region[p.market]));
    $("lvSvg").querySelectorAll("path.reg").forEach(p => {
      const n = p.dataset.r, b = p.getBBox(), cx = b.x + b.width / 2, cy = b.y + b.height / 2;
      if ((region || sel.market) && withMk.has(n)) $("lvMk").insertAdjacentHTML("beforeend", `<circle cx="${cx}" cy="${cy + 12}" r="5" fill="#fff" stroke="#17201b" stroke-width="2"/>`);
      const i = region ? (n === region ? 0 : -1) : sel.top.findIndex(t => t[0] === n);
      if (i >= 0 && b.width >= 22) $("lvLab").insertAdjacentHTML("beforeend", `<text x="${cx}" y="${cy}" text-anchor="middle" class="mlab light">${region ? esc(n) : (i + 1) + ". " + esc(n)}</text>`);
      const go = () => { region = n; render(); };
      p.addEventListener("click", go);
      p.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    $("lvLegend").innerHTML = region ? L("Chagua mfugo juu kurudi", "Pick an animal above to go back") :
      `<span><i style="background:${sel.color}"></i>${L("Mikoa 3 inayoongoza (sensa 2019/20)", "Top 3 regions (2019/20 census)")}</span>` +
      (sel.market ? `<span><i class="dot"></i>${L("Mnada wenye bei", "Market with prices")}</span>` : "") + `<span>${L("Bofya mkoa", "Click a region")}</span>`;
  }

  function render() { chips(); draw(); panel(); }

  Promise.all(["data/livestock_regions.json", "data/livestock.json", "data/tz_regions.json"].map(u => fetch(u, { cache: "no-cache" }).then(r => r.json()))).then(([m, lv, geo]) => {
    meta = m; prices = lv; shapes = geo; sel = meta.animals[0];
    const ws = [...new Set(prices.map(p => p.week_start))].sort(); const last = ws[ws.length - 1];
    prices = prices.filter(p => p.week_start === last).sort((a, b) => (meta.market_region[a.market] || "").localeCompare(meta.market_region[b.market] || ""));
    window.addEventListener("sd-tab", e => { if (e.detail === "mifugo") render(); });
    render();
  }).catch(() => { $("lvPanel").textContent = "Data haikupatikana / Data could not be loaded."; });
})();
