/* Home page: "Habari za soko wiki hii" (weekly market brief from data/brief.json)
   and "Matukio na fursa" (agricultural events and opportunities from data/events.json). */
"use strict";
(function () {
  const $ = id => document.getElementById(id);
  const L = (sw, en) => `<span class="sw">${sw}</span><span class="en">${en}</span>`;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const MON = { sw: ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ago", "Sep", "Okt", "Nov", "Des"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
  const day = (d, l) => `${Number(d.slice(8))} ${MON[l][Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;
  const ARROW = { up: "▲", down: "▼", flat: "►" };
  const KIND = { event: ["Tukio", "Event"], investment: ["Uwekezaji", "Investment"], opportunity: ["Fursa", "Opportunity"], product: ["Bidhaa", "Product"] };

  function brief(b) {
    const box = $("briefBody");
    if (!box || !b) return;
    $("briefSub").innerHTML = L(`Wiki ya ${day(b.week_start, "sw")} – ${day(b.week_end, "sw")} · mikoa ${b.regions_reporting} iliripoti · Wizara ya Kilimo`, `Week of ${day(b.week_start, "en")} – ${day(b.week_end, "en")} · ${b.regions_reporting} regions reported · Ministry of Agriculture`);
    const items = b.items.map(i => `<article class="brief-item">
        <p class="bi-tag ${i.tag}">${ARROW[i.tag] || ""} ${esc(i.figure)}</p>
        <h3>${L(esc(i.title_sw), esc(i.title_en))}</h3>
        <p>${L(esc(i.body_sw), esc(i.body_en))}</p>
        ${i.why_sw ? `<p class="bi-why">${L(esc(i.why_sw), esc(i.why_en))}</p>` : ""}
      </article>`).join("");
    const r = b.rain;
    const row = ([n, now, last]) => `<tr><td>${esc(n)}</td><td>${now} mm</td><td>${last} mm</td></tr>`;
    const rain = r ? `<article class="brief-item brief-rain">
        <p class="bi-tag rain">${L("Mvua", "Rain")}</p>
        <h3>${L("Mvua wiki hii na msimu", "This week's rain and the season")}</h3>
        <p>${L(esc(r.summary_sw), esc(r.summary_en))}</p>
        <table class="tt rain-tt"><thead><tr><th>${L("Mkoa", "Region")}</th><th>2026</th><th>2025</th></tr></thead>
        <tbody><tr class="grp"><td colspan="3">${L("Mvua zaidi", "Wetter")}</td></tr>${r.wetter.map(row).join("")}
        <tr class="grp"><td colspan="3">${L("Kavu zaidi", "Drier")}</td></tr>${r.drier.map(row).join("")}</tbody></table>
        <p class="credit">${L(esc(r.period_sw), esc(r.period_en))}. ${L("Chanzo", "Source")}: ${esc(r.source)}</p>
        ${b.season ? `<p class="bi-why">${L(esc(b.season.sw), esc(b.season.en))}</p>` : ""}
      </article>` : "";
    box.innerHTML = items + rain;
    const a = $("briefAuctions");
    if (a && b.auctions) a.innerHTML = L(esc(b.auctions.sw), esc(b.auctions.en));
  }

  function events(e) {
    const box = $("eventsBody");
    if (!box) return;
    const today = new Date().toISOString().slice(0, 10);
    const list = ((e && e.items) || []).filter(x => (x.end || x.date) >= today).sort((a, b) => a.date < b.date ? -1 : 1);
    // The section stays hidden until there is at least one current item: an empty block on the home page looks unfinished.
    const sec = $("eventsSection");
    if (!list.length) { if (sec) sec.hidden = true; return; }
    if (sec) sec.hidden = false;
    box.innerHTML = `<div class="ev-grid">` + list.map(x => {
      const k = KIND[x.kind] || KIND.event;
      const when = x.end && x.end !== x.date ? `${day(x.date, "sw")} – ${day(x.end, "sw")}` : day(x.date, "sw");
      const whenEn = x.end && x.end !== x.date ? `${day(x.date, "en")} – ${day(x.end, "en")}` : day(x.date, "en");
      return `<article class="card ev">
        <p class="ev-meta"><span class="ev-kind">${L(k[0], k[1])}</span> ${L(when, whenEn)}${x.place ? ` · ${esc(x.place)}` : ""}</p>
        <h3>${L(esc(x.title_sw), esc(x.title_en || x.title_sw))}</h3>
        ${x.text_sw ? `<p>${L(esc(x.text_sw), esc(x.text_en || x.text_sw))}</p>` : ""}
        ${x.url ? `<a href="${esc(x.url)}" rel="noopener" target="_blank">${L("Maelezo zaidi", "More details")} →</a>` : ""}
      </article>`;
    }).join("") + `</div>`;
  }

  // Latest analysis: teasers read straight from analysis.html, so each article is written in one place only.
  function posts(html) {
    const box = $("postsBody"), sec = $("postsSection");
    if (!box || !html) return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    const list = [...doc.querySelectorAll("article.post")].slice(0, 3);
    if (!list.length) return;
    const both = (el, fb) => el ? el.innerHTML : fb;
    box.innerHTML = list.map(a => {
      const tag = a.querySelector(".post-tag"), time = a.querySelector("time"), h = a.querySelector("h2"), lead = a.querySelector(".lead-p");
      return `<a class="card post-card" href="analysis.html#${esc(a.id)}">
        <p class="post-meta">${tag ? `<span class="post-tag">${both(tag, "")}</span>` : ""}${time ? esc(time.textContent) : ""}</p>
        <h3>${both(h, "")}</h3>
        ${lead ? `<p class="post-lead">${lead.innerHTML}</p>` : ""}
        <span class="more">${L("Soma zaidi", "Read more")} →</span></a>`;
    }).join("");
    sec.hidden = false;
  }

  const get = u => fetch(u, { cache: "no-cache" }).then(r => r.ok ? r.json() : null).catch(() => null);
  fetch("analysis.html", { cache: "no-cache" }).then(r => r.ok ? r.text() : null).catch(() => null).then(posts);
  Promise.all([get("data/brief.json"), get("data/events.json")]).then(([b, e]) => {
    if (b) brief(b); else { const s = $("briefSection"); if (s) s.hidden = true; }
    events(e);
  });
})();
