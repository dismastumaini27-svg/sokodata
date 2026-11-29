/* Home page: Tanzania map for the latest week, with a crop list beside it.
   Three layers: crop price, rainfall (last 7 days) and daytime temperature (last 7 days).
   Point at (or tap) a region to see its prices and weather.
   Reads data/crops.json, meta.json, tz_regions.json and weather.json (NASA POWER satellite/model estimates). */
"use strict";
(function () {
  const $ = id => document.getElementById(id);
  const L = (sw, en) => `<span class="sw">${sw}</span><span class="en">${en}</span>`;
  const CROPS = [["mahindi", "Mahindi", "Maize"], ["mchele", "Mchele", "Rice"], ["maharage", "Maharage", "Beans"], ["mtama", "Mtama", "Sorghum"], ["uwele", "Uwele", "Bulrush millet"], ["ulezi", "Ulezi", "Finger millet"], ["viazi mviringo", "Viazi mviringo", "Potatoes"]];
  const MON = { sw: ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ago", "Sep", "Okt", "Nov", "Des"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
  const PAL = {
    price: ["#f2ead0", "#d6e3ad", "#9fcb88", "#55a473", "#1d6b52"],
    rain: ["#eef4fb", "#c6dbef", "#85b8dc", "#3d8bc4", "#1b5d93"],
    temp: ["#fff1d6", "#fdd49e", "#f9a65a", "#e5702e", "#b3401f"]
  };
  const ZNZ = /Pemba|Unguja|Magharibi/;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = n => n == null ? "–" : Math.round(n).toLocaleString("en-US");
  const day = (d, l) => `${Number(d.slice(8))} ${MON[l][Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
  const name = n => n === "Dar-es-salaam" ? "Dar es Salaam" : n;
  const mean = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length / 10) * 10 : null;
  const chg = (a, b) => { if (a == null || !b) return ""; const p = (a - b) / b * 100, c = p > 0.05 ? "up" : p < -0.05 ? "down" : "flat"; return `<span class="chg ${c}">${p > 0.05 ? "▲" : p < -0.05 ? "▼" : "►"} ${Math.abs(p).toFixed(1)}%</span>`; };
  let rows = [], shapes = null, crop = "mahindi", layer = "price", wx = null;

  // weather for the last 7 days in the file: rain total (mm), mean daily max and min (°C)
  function wx7(region) {
    const R = wx && wx.regions[region];
    if (!R) return null;
    const n = R.rain.length, k = Math.min(7, n), sl = a => a.slice(n - k).filter(v => v != null);
    const r = sl(R.rain), hi = sl(R.tmax), lo = sl(R.tmin);
    if (!r.length) return null;
    return { rain: r.reduce((a, b) => a + b, 0), tmax: hi.reduce((a, b) => a + b, 0) / hi.length, tmin: lo.reduce((a, b) => a + b, 0) / lo.length };
  }
  function wxFrom() { const d = new Date(wx.end + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() - 6); return d.toISOString().slice(0, 10); }
  function wxLine(region) {
    const w = wx7(region);
    if (!w) return "";
    return `<p class="wx-line"><span>${L("Mvua siku 7", "Rain, 7 days")}</span><b>${Math.round(w.rain)} mm</b></p>` +
      `<p class="wx-line"><span>${L("Joto juu / chini", "Temp high / low")}</span><b>${w.tmax.toFixed(0)}° / ${w.tmin.toFixed(0)}°C</b></p>`;
  }

  function bandsOf(vals) {
    const u = [...new Set(vals)].sort((a, b) => a - b);
    if (u.length <= 5) return u.map(v => [v, v]);
    const v = [...vals].sort((a, b) => a - b), cuts = [];
    for (let i = 1; i < 5; i++) { const c = v[Math.floor(v.length * i / 5)]; if (!cuts.includes(c) && c > v[0]) cuts.push(c); }
    const out = []; let lo = v[0];
    cuts.forEach(c => { out.push([lo, Math.max(...v.filter(x => x < c))]); lo = c; });
    out.push([lo, v[v.length - 1]]);
    return out;
  }

  function avg(k) {
    const rs = rows.filter(r => r.crop === k);
    return [mean(rs.filter(r => r.price != null).map(r => r.price)), mean(rs.filter(r => r.previous != null).map(r => r.previous))];
  }

  // floating card on the hero photo: three main crops, this week's regional average
  function heroCard(last, end) {
    const box = $("heroCard");
    if (!box) return;
    box.innerHTML = `<p class="hc-h"><span class="live-dot" aria-hidden="true"></span>${L("Bei za wiki hii", "This week's prices")}</p>` +
      `<p class="hc-d">${L(`${day(last, "sw")} – ${day(end, "sw")} · wastani wa mikoa`, `${day(last, "en")} – ${day(end, "en")} · regional average`)}</p>` +
      CROPS.slice(0, 3).map(([k, sw, en]) => { const [cur, prev] = avg(k); return `<div class="hc-r"><span>${L(sw, en)}</span><b>${fmt(cur)} <small>TZS/kg</small></b>${chg(cur, prev)}</div>`; }).join("");
  }

  function list() {
    $("hmCrops").innerHTML = CROPS.map(([k, sw, en]) => {
      const [cur, prev] = avg(k);
      return `<button type="button" data-k="${k}" aria-pressed="${layer === "price" && k === crop}"><span class="n">${L(sw, en)}</span><span class="p">${fmt(cur)} <small>TZS/kg</small></span>${chg(cur, prev)}</button>`;
    }).join("");
    $("hmCrops").querySelectorAll("button").forEach(b => b.addEventListener("click", () => { crop = b.dataset.k; layer = "price"; list(); draw(); }));
  }

  function card(region, znz) {
    const wl = wxLine(region);
    if (znz) return `<b>${esc(region)}</b>${wl}<span class="tz">${L("Zanzibar haimo kwenye taarifa ya bei ya Wizara ya Kilimo", "Zanzibar is not in the Ministry of Agriculture price report")}</span>`;
    const rs = rows.filter(r => r.region === region);
    if (!rs.length) return `<b>${esc(region)}</b>${wl}<span class="tz">${L("Hakuna bei wiki hii", "No prices this week")}</span>`;
    return `<b>${esc(region)}</b><table class="tt">` + CROPS.map(([k, sw, en]) => {
      const r = rs.find(x => x.crop === k) || {};
      return `<tr class="${k === crop ? "sel" : ""}"><td>${L(sw, en)}</td><td>${fmt(r.price)}</td></tr>`;
    }).join("") + `</table>` + wl;
  }

  function draw() {
    const price = {};
    if (layer === "price") rows.filter(r => r.crop === crop && r.price != null).forEach(r => { price[r.region] = r.price; });
    else for (const raw of Object.keys(shapes.paths)) { const w = wx7(name(raw)); if (w) price[name(raw)] = layer === "rain" ? Math.round(w.rain) : Math.round(w.tmax); }
    const COLORS = PAL[layer];
    const vals = Object.values(price), bands = bandsOf(vals.length ? vals : [0]);
    const pal = bands.length >= 5 ? COLORS : COLORS.filter((c, i) => [[], [4], [1, 4], [0, 2, 4], [0, 1, 3, 4]][bands.length].includes(i));
    const color = v => pal[Math.max(0, bands.findIndex(b => v >= b[0] && v <= b[1]))];
    const unit = layer === "price" ? "" : layer === "rain" ? "" : "°";
    let s = `<svg viewBox="0 0 ${shapes.W} ${shapes.H}" role="img" aria-label="Tanzania"><defs><pattern id="hmNd" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#eef0f1"/><line x1="0" y1="0" x2="0" y2="6" stroke="#dfe2e5" stroke-width="2"/></pattern></defs><g id="hmRegions">`;
    for (const [raw, d] of Object.entries(shapes.paths)) {
      const n = name(raw), v = price[n];
      s += `<path d="${d}" data-r="${esc(n)}" data-z="${ZNZ.test(raw) ? 1 : 0}" fill="${v != null ? color(v) : "url(#hmNd)"}" class="reg" tabindex="0"><title>${esc(n)}</title></path>`;
    }
    s += `</g><g id="hmLabels" aria-hidden="true"></g></svg>`;
    $("hmSvg").innerHTML = s;
    const lab = $("hmLabels");
    $("hmSvg").querySelectorAll("path.reg").forEach(p => {
      const v = price[p.dataset.r];
      if (v == null) return;
      const b = p.getBBox();
      if (b.width < 22) return;
      const dark = color(v) === COLORS[4] || color(v) === COLORS[3];
      lab.insertAdjacentHTML("beforeend", `<text x="${b.x + b.width / 2}" y="${b.y + b.height / 2 + 4}" text-anchor="middle" class="mlab${dark ? " light" : ""}">${fmt(v)}${unit}</text>`);
    });
    $("hmSvg").querySelectorAll("path.reg").forEach(p => {
      p.addEventListener("mousemove", e => tip(e, p));
      p.addEventListener("mouseleave", () => { $("hmTip").hidden = true; });
      p.addEventListener("click", e => tip(e, p));
    });
    const title = layer === "price" ? "TZS/kg" : layer === "rain" ? L("Mvua, mm (siku 7)", "Rain, mm (7 days)") : L("Joto la mchana, °C (wastani siku 7)", "Daytime temp, °C (7-day average)");
    $("hmLegend").innerHTML = `<span class="lt">${title}</span>` + bands.map((b, i) => `<span><i style="background:${pal[i]}"></i>${b[0] === b[1] ? fmt(b[0]) : fmt(b[0]) + "–" + fmt(b[1])}</span>`).join("") + (layer === "price" ? `<span><i class="nd"></i>${L("Hakuna bei", "No price")}</span>` : "");
    const note = $("hmWxNote");
    if (note) note.innerHTML = wx && layer !== "price" ? L(`Makadirio ya satelaiti na modeli ya hali ya hewa, ${day(wxFrom(), "sw")} – ${day(wx.end, "sw")}. Chanzo: NASA POWER`, `Satellite and weather-model estimates, ${day(wxFrom(), "en")} – ${day(wx.end, "en")}. Source: NASA POWER`) : "";
    document.querySelectorAll("#hmLayer button").forEach(b => b.setAttribute("aria-pressed", b.dataset.l === layer));
  }

  function tip(e, p) {
    const t = $("hmTip"), w = $("hmWrap").getBoundingClientRect();
    t.innerHTML = card(p.dataset.r, p.dataset.z === "1");
    t.hidden = false;
    let x = e.clientX - w.left + 14, y = e.clientY - w.top + 14;
    if (x + t.offsetWidth > w.width) x = e.clientX - w.left - t.offsetWidth - 14;
    if (y + t.offsetHeight > w.height) y = Math.max(0, w.height - t.offsetHeight);
    t.style.left = x + "px"; t.style.top = y + "px";
  }

  const wxLoad = fetch("data/weather.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null);
  Promise.all(["data/crops.json", "data/meta.json", "data/tz_regions.json"].map(u => fetch(u, { cache: "no-cache" }).then(r => r.json())).concat(wxLoad)).then(([crops, meta, geo, weather]) => {
    wx = weather && weather.regions ? weather : null;
    const sw = $("hmLayer");
    if (sw) {
      if (!wx) sw.hidden = true;
      else sw.querySelectorAll("button").forEach(b => b.addEventListener("click", () => { layer = b.dataset.l; list(); draw(); }));
    }
    const weeks = meta.crop_weeks || [], last = weeks[weeks.length - 1];
    rows = crops.filter(r => r.week_start === last); shapes = geo;
    const end = (rows[0] || {}).week_end || last;
    $("stats").innerHTML =
      `<div><b>${weeks.length}</b><span>${L("wiki za bei", "weeks of prices")}</span></div>` +
      `<div><b>${new Set(crops.map(r => r.region)).size}</b><span>${L("mikoa", "regions")}</span></div>` +
      `<div><b>${fmt(crops.length)}</b><span>${L("bei zilizohifadhiwa", "prices on record")}</span></div>` +
      `<div><b>7</b><span>${L("mazao makuu", "main crops")}</span></div>`;
    $("latestSub").innerHTML = L(`Bei ya jumla, TZS kwa kilo · ${day(last, "sw")} – ${day(end, "sw")} · Wizara ya Kilimo`, `Wholesale, TZS per kg · ${day(last, "en")} – ${day(end, "en")} · Ministry of Agriculture`);
    list(); draw(); heroCard(last, end);
  }).catch(() => { const s = $("hmSection"); if (s) s.hidden = true; });
})();
