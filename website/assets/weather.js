/* Prices page: weather from data/weather.json (NASA POWER satellite and weather-model estimates).
   1. Map card and tooltip: rainfall total and average high/low temperature for the selected price week.
   2. Price history tab: weekly rainfall bars with the price line, for the chosen crop and region.
   Uses the globals from app.js and map.js: D, S, $, fmt, esc, cropName, mean, MONTHS, regionCard, renderHistory. */
"use strict";
let WX = null;
const WL = (sw, en) => `<span class="sw">${sw}</span><span class="en">${en}</span>`;
const wxIdx = d => Math.round((Date.parse(d + "T00:00:00Z") - Date.parse(WX.start + "T00:00:00Z")) / 864e5);
const wxDay = d => `${Number(d.slice(8))} ${MONTHS[S.lang][Number(d.slice(5, 7)) - 1]}`;
const addDays = (d, n) => { const t = new Date(d + "T00:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

// rain total and mean high/low for one region between two dates (inclusive); null if no data
function wxRange(region, from, to) {
  const R = WX && WX.regions[region];
  if (!R) return null;
  const a = Math.max(0, wxIdx(from)), b = Math.min(R.rain.length - 1, wxIdx(to));
  if (b < a) return null;
  const pick = arr => arr.slice(a, b + 1).filter(v => v != null);
  const r = pick(R.rain), hi = pick(R.tmax), lo = pick(R.tmin);
  if (!r.length) return null;
  const avg = x => x.reduce((s, v) => s + v, 0) / x.length;
  return { rain: r.reduce((s, v) => s + v, 0), tmax: avg(hi), tmin: avg(lo), days: r.length };
}

// the 7 days shown for a price week: the week itself, or the latest 7 days if weather is not yet available for it
function wxWindow() {
  const row = D.crops.find(r => r.week_start === S.week) || {};
  let from = S.week, to = addDays(S.week, 6);
  if (!from || to > WX.end) { to = WX.end; from = addDays(WX.end, -6); }
  if (from < WX.start) return null;
  return [from, to, row.week_end];
}

function wxCard(region) {
  if (!WX) return "";
  const w = wxWindow(); if (!w) return "";
  const v = wxRange(region, w[0], w[1]); if (!v) return "";
  return `<div class="wx-box"><p class="wx-h">${WL("Hali ya hewa", "Weather")} · ${wxDay(w[0])} – ${wxDay(w[1])}</p>` +
    `<p class="wx-line"><span>${WL("Mvua", "Rain")}</span><b>${Math.round(v.rain)} mm</b></p>` +
    `<p class="wx-line"><span>${WL("Joto juu / chini", "Temp high / low")}</span><b>${v.tmax.toFixed(0)}° / ${v.tmin.toFixed(0)}°C</b></p></div>`;
}

// weekly rainfall bars and price line for the price history tab
function renderWxChart() {
  const box = $("wxChart"); if (!box || !WX) return;
  const regs = S.histRegion ? [S.histRegion] : [...new Set(D.crops.map(r => r.region))].filter(r => WX.regions[r]);
  const label = S.histRegion || (S.lang === "sw" ? "mikoa yote" : "all regions");
  $("wxTitle").innerHTML = WL(`Mvua kwa wiki na bei ya ${cropName(S.histCrop).toLowerCase()} · ${esc(label)}`, `Weekly rainfall and ${cropName(S.histCrop).toLowerCase()} price · ${esc(label)}`);
  // weeks starting on Monday, from the first Monday in the weather file
  let w0 = WX.start; while (new Date(w0 + "T00:00:00Z").getUTCDay() !== 1) w0 = addDays(w0, 1);
  const weeks = [];
  for (let w = w0; addDays(w, 6) <= WX.end; w = addDays(w, 7)) {
    const vals = regs.map(r => wxRange(r, w, addDays(w, 6))).filter(Boolean).map(v => v.rain);
    if (vals.length) weeks.push({ w, v: vals.reduce((a, b) => a + b, 0) / vals.length });
  }
  const pts = (D.meta.crop_weeks || []).map(w => {
    const rs = D.crops.filter(r => r.week_start === w && r.crop === S.histCrop && r.price != null && (!S.histRegion || r.region === S.histRegion));
    return { w, v: rs.length ? (S.histRegion ? rs[0].price : mean(rs.map(r => r.price))) : null };
  }).filter(p => p.v != null);
  if (weeks.length < 2) { box.innerHTML = ""; return; }
  const W = 720, H = 300, L = 52, R = 62, T0 = 20, B = 40;
  const t0 = Date.parse(weeks[0].w), t1 = Math.max(Date.parse(weeks[weeks.length - 1].w), pts.length ? Date.parse(pts[pts.length - 1].w) : 0);
  const x = w => L + (Date.parse(w) - t0) / Math.max(1, t1 - t0) * (W - L - R);
  const rmax = Math.max(10, ...weeks.map(p => p.v)), rstep = rmax > 120 ? 50 : rmax > 60 ? 25 : 10, rtop = Math.ceil(rmax / rstep) * rstep;
  const yr = v => T0 + (1 - v / rtop) * (H - T0 - B);
  const pmax = pts.length ? Math.max(...pts.map(p => p.v)) * 1.1 : 1, pstep = pmax > 2000 ? 500 : 250, ptop = Math.ceil(pmax / pstep) * pstep;
  const yp = v => T0 + (1 - v / ptop) * (H - T0 - B);
  const bw = Math.max(1.5, (W - L - R) / ((t1 - t0) / (7 * 864e5) + 1) - 1);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc($("wxTitle").textContent)}">`;
  for (let v = 0; v <= rtop; v += rstep) s += `<line x1="${L}" x2="${W - R}" y1="${yr(v)}" y2="${yr(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${yr(v) + 4}" text-anchor="end" font-size="11.5" fill="#1b5d93">${v}</text>`;
  for (let v = 0; v <= ptop; v += pstep) s += `<text x="${W - R + 8}" y="${yp(v) + 4}" font-size="11.5" fill="var(--accent)">${fmt(v)}</text>`;
  s += `<text x="${L - 8}" y="${T0 - 6}" text-anchor="end" font-size="11" fill="#1b5d93">mm</text><text x="${W - R + 8}" y="${T0 - 6}" font-size="11" fill="var(--accent)">TZS/kg</text>`;
  weeks.forEach(p => { s += `<rect x="${(x(p.w) - bw / 2).toFixed(1)}" y="${yr(p.v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(yr(0) - yr(p.v)).toFixed(1)}" fill="#85b8dc"><title>${p.w}: ${p.v.toFixed(0)} mm</title></rect>`; });
  // month ticks every ~4 months
  let lastX = -1e9;
  for (let d = weeks[0].w.slice(0, 8) + "01"; Date.parse(d) <= t1; d = addDays(d, 32).slice(0, 8) + "01") {
    const px = x(d); if (px < L || px - lastX < 80) continue; lastX = px;
    s += `<text x="${px}" y="${H - 14}" text-anchor="middle" font-size="11.5" fill="var(--muted)">${MONTHS[S.lang][Number(d.slice(5, 7)) - 1]} ${d.slice(2, 4)}</text>`;
  }
  if (pts.length > 1) {
    const path = pts.map((p, i) => `${i && Date.parse(p.w) - Date.parse(pts[i - 1].w) <= 35 * 864e5 ? "L" : "M"}${x(p.w).toFixed(1)} ${yp(p.v).toFixed(1)}`).join("");
    s += `<path d="${path}" fill="none" stroke="var(--accent)" stroke-width="2.5"/>`;
    pts.forEach(p => { s += `<circle cx="${x(p.w)}" cy="${yp(p.v)}" r="3" fill="var(--accent)"><title>${p.w}: ${fmt(p.v)} TZS/kg</title></circle>`; });
  }
  box.innerHTML = s + `</svg>`;
}

(async function initWeather() {
  try {
    const r = await fetch("data/weather.json", { cache: "no-cache" });
    if (!r.ok) return;
    WX = await r.json();
    if (!WX || !WX.regions) { WX = null; return; }
  } catch (e) { return; }
  // map card and tooltip
  if (typeof regionCard === "function") {
    const _card = regionCard;
    regionCard = function (name, znz) { return _card(name, znz) + wxCard(name); };
    if (typeof renderPanel === "function") renderPanel();
  }
  // chart card under the price history chart
  const hist = $("histChart") && $("histChart").closest(".card");
  if (hist && !$("wxChart")) {
    hist.insertAdjacentHTML("afterend", `<div class="card"><div class="card-head"><h3 id="wxTitle"></h3>
      <p>${WL("Mvua: makadirio ya satelaiti na modeli (NASA POWER), wastani wa mikoa iliyochaguliwa", "Rain: satellite and weather-model estimates (NASA POWER), average of the chosen regions")}</p></div>
      <div class="chart" id="wxChart"></div>
      <div class="legend"><span><i style="background:#85b8dc"></i>${WL("Mvua kwa wiki (mm)", "Weekly rain (mm)")}</span><span><i style="background:var(--accent);height:3px"></i>${WL("Bei (TZS/kg)", "Price (TZS/kg)")}</span></div></div>`);
  }
  const _rh = renderHistory;
  renderHistory = function () { _rh(); renderWxChart(); };
  renderWxChart();
})();
