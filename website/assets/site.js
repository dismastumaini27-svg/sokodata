/* Shared site parts: header with navigation and language switch, footer with newsletter, form sending.
   Every page has <div id="site-header"></div> at the top and <div id="site-footer"></div> at the bottom,
   and <body data-page="home|prices|regions|inputs|analysis|reports|data|about|project">. Text in both languages uses
   <span class="sw">…</span><span class="en">…</span>; the stylesheet hides the other language. */
"use strict";
(function () {
  const CFG = window.SOKO_CONFIG || {};
  const L = (sw, en) => `<span class="sw">${sw}</span><span class="en">${en}</span>`;
  const page = document.body.dataset.page || "";
  /* Menu in the style of a market-intelligence firm: Solutions, Sectors, Insights, Reports.
     Each group: [key, label sw, label en, intro sw, intro en, [[href, page, title sw, title en, line sw, line en], …]] */
  const MENU = [
    ["huduma", "Huduma", "Solutions", "Data na utafiti kwa maamuzi ya biashara na sera.", "Data and research for business and policy decisions.", [
      ["prices.html", "prices", "Bei za kila wiki", "Weekly prices", "Mazao 7, mikoa yote, bure", "7 crops, every region, free"],
      ["reports.html", "", "Ripoti za soko", "Market reports", "Mwenendo wa bidhaa na sekta", "Trends by product and sector"],
      ["reports.html#utafiti", "", "Utafiti maalum", "Custom research", "Kazi ya ushauri kwa mahitaji yako", "Consulting work for your needs"],
      ["data.html", "data", "Omba data", "Request data", "Data ya kina yenye vyanzo", "Detailed, sourced data"]]],
    ["sekta", "Sekta", "Sectors", "Kila sekta: bei, mikoa, misimu na uchambuzi.", "Each sector: prices, regions, seasons and analysis.", [
      ["prices.html", "", "Nafaka na mikunde", "Grains and pulses", "Mahindi, mchele, maharage, mtama", "Maize, rice, beans, sorghum"],
      ["regions.html", "regions", "Mazao ya biashara na mauzo nje", "Cash crops and exports", "Korosho, kahawa, chai, ufuta, parachichi", "Cashew, coffee, tea, sesame, avocado"],
      ["regions.html#mifugo", "", "Mifugo na maziwa", "Livestock and dairy", "Minada, mikoa, idadi ya mifugo", "Auctions, regions, herd numbers"],
      ["inputs.html", "inputs", "Pembejeo na usafiri", "Inputs and transport", "Mbolea kwa mkoa, gharama za usafiri", "Fertiliser by region, transport costs"],
      ["reports.html#walaji", "", "Bidhaa za walaji", "Consumer goods", "Unga, vinywaji, sabuni (inakuja)", "Flour, drinks, soap (coming)"]]],
    ["maarifa", "Maarifa", "Insights", "Tunachokiona kwenye takwimu, kila wiki.", "What we see in the data, every week.", [
      ["analysis.html", "analysis", "Uchambuzi", "Analysis", "Makala fupi zenye takwimu", "Short, data-led articles"],
      ["index.html#briefSection", "", "Soko wiki hii", "The market this week", "Bei, mvua na matarajio", "Prices, rain and outlook"],
      ["index.html#hmSection", "", "Ramani ya bei na hali ya hewa", "Price and weather map", "Mkoa kwa mkoa", "Region by region"],
      ["#jarida", "", "Jarida", "Newsletter", "Muhtasari wa wiki kwa barua pepe", "A weekly summary by email"]]]
  ];
  const UTIL = [["about", "about.html", "Kuhusu sisi", "About us"], ["project", "project.html", "Mradi", "The project"], ["data", "data.html", "Data", "Data"], ["", "about.html#mawasiliano", "Wasiliana", "Contact"]];
  const inGroup = g => g[5].some(it => it[1] && it[1] === page);
  const chev = '<svg class="ic chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  let lang = "sw";
  try { lang = localStorage.getItem("sd-lang") || "sw"; } catch (e) { /* storage unavailable */ }
  document.documentElement.lang = lang;

  const head = document.getElementById("site-header");
  if (head) head.outerHTML = `<div class="util-bar"><div class="wrap">
      <nav aria-label="${lang === "en" ? "Company" : "Kampuni"}">${UTIL.map(([k, href, sw, en]) => `<a href="${href}"${k && k === page ? ' aria-current="page"' : ""}>${L(sw, en)}</a>`).join("")}</nav>
      <div class="lang" role="group" aria-label="Lugha / Language">
        <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg><button id="lang-sw" type="button" aria-pressed="${lang === "sw"}">SW</button><button id="lang-en" type="button" aria-pressed="${lang === "en"}">EN</button>
      </div></div></div>
    <header class="site-head"><div class="wrap">
    <a class="logo logo-img" href="index.html"><img src="assets/logo.png" alt="SokoData Tanzania" width="110" height="44"></a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mainnav"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>${L("Menyu", "Menu")}</button>
    <nav class="mega-nav" id="mainnav" aria-label="Main"><ul class="mn">
      ${MENU.map(g => `<li class="mn-item${inGroup(g) ? " active" : ""}">
        <button class="mn-btn" type="button" aria-expanded="false" aria-controls="mn-${g[0]}">${L(g[1], g[2])}${chev}</button>
        <div class="mn-panel" id="mn-${g[0]}"><div class="mn-inner">
          <div class="mn-intro"><p class="eyebrow">${L(g[1], g[2])}</p><p>${L(g[3], g[4])}</p></div>
          <ul class="mn-links">${g[5].map(([href, k, tsw, ten, lsw, len]) => `<li><a href="${href}"${k && k === page ? ' aria-current="page"' : ""}><b>${L(tsw, ten)}</b><span>${L(lsw, len)}</span></a></li>`).join("")}</ul>
        </div></div></li>`).join("")}
      <li class="mn-item${page === "reports" ? " active" : ""}"><a class="mn-btn" href="reports.html"${page === "reports" ? ' aria-current="page"' : ""}>${L("Ripoti", "Reports")}</a></li>
    </ul>
    <a class="btn small head-cta" href="about.html#mawasiliano">${L("Wasiliana nasi", "Get in touch")}</a></nav>
    </div></header>`;

  // Menu behaviour: one panel open at a time; click or Enter opens; Escape and clicks outside close.
  const items = [...document.querySelectorAll(".mn-item")].filter(li => li.querySelector("button.mn-btn"));
  const closeAll = except => items.forEach(li => { if (li !== except) { li.classList.remove("open"); li.querySelector("button.mn-btn").setAttribute("aria-expanded", "false"); } });
  items.forEach(li => {
    const b = li.querySelector("button.mn-btn");
    b.addEventListener("click", e => { e.stopPropagation(); const open = !li.classList.contains("open"); closeAll(li); li.classList.toggle("open", open); b.setAttribute("aria-expanded", String(open)); });
  });
  document.addEventListener("click", e => { if (!e.target.closest(".mn-item")) closeAll(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { const o = document.querySelector(".mn-item.open button.mn-btn"); closeAll(); if (o) o.focus(); } });
  const tog = document.querySelector(".menu-toggle"), nav = document.getElementById("mainnav");
  if (tog && nav) tog.addEventListener("click", () => { const open = tog.getAttribute("aria-expanded") !== "true"; tog.setAttribute("aria-expanded", String(open)); nav.classList.toggle("show", open); if (!open) closeAll(); });
  document.querySelectorAll(".mn-links a").forEach(a => a.addEventListener("click", () => { closeAll(); if (nav) nav.classList.remove("show"); if (tog) tog.setAttribute("aria-expanded", "false"); }));

  const foot = document.getElementById("site-footer");
  if (foot) foot.outerHTML = `<footer class="site-foot">
    <section class="news-band" id="jarida"><div class="wrap">
      <div><h2>${L("Jiunge na Maarifa ya SokoData", "Join SokoData Insights")}</h2>
      <p>${L("Muhtasari wa soko wa kila wiki: bei, mvua, matarajio na uchambuzi mpya, moja kwa moja kwenye barua pepe yako. Bila malipo.", "A weekly market summary: prices, rain, outlook and new analysis, straight to your inbox. Free.")}</p></div>
      <form class="news-form" data-form="newsletter" novalidate>
        <input type="email" name="email" required autocomplete="email" data-ph-sw="Barua pepe yako" data-ph-en="Your email address" aria-label="Email">
        <input type="text" name="company" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn" type="submit">${L("Jiunge", "Subscribe")}</button>
        <p class="form-status" role="status"></p>
      </form>
    </div></section>
    <div class="wrap foot-cols foot-cols-5">
      <div><a class="logo logo-img" href="index.html"><img src="assets/logo.png" alt="SokoData Tanzania" width="110" height="44"></a>
        <p style="margin-top:8px">${L("Taarifa za soko kwa uchumi wa chakula na kilimo wa Tanzania: wazi, zenye vyanzo, kwa mkoa.", "Market intelligence for Tanzania's food and farm economy: open, sourced, by region.")}</p></div>
      ${MENU.map(g => `<div><h4>${L(g[1], g[2])}</h4><ul>${g[5].map(([href, , tsw, ten]) => `<li><a href="${href}">${L(tsw, ten)}</a></li>`).join("")}</ul></div>`).join("")}
      <div><h4>${L("Kampuni", "Company")}</h4><ul>
        <li><a href="reports.html">${L("Ripoti", "Reports")}</a></li>
        ${UTIL.map(([, href, sw, en]) => `<li><a href="${href}">${L(sw, en)}</a></li>`).join("")}
        <li><a href="${CFG.repo || "#"}" rel="noopener">GitHub</a></li></ul></div>
    </div>
    <div class="foot-base"><div class="wrap">© ${new Date().getFullYear()} SokoData Tanzania · ${L("Bei zinatoka kwenye taarifa rasmi; si takwimu rasmi za serikali. Uchambuzi ni maoni ya SokoData.", "Prices come from official reports; they are not official government statistics. Analysis is SokoData's view.")}</div></div>
  </footer>`;

  function applyPlaceholders() {
    const l = document.documentElement.lang === "en" ? "en" : "sw";
    document.querySelectorAll("[data-ph-sw]").forEach(el => { el.placeholder = el.dataset["ph" + (l === "en" ? "En" : "Sw")]; });
    document.querySelectorAll("option[data-sw]").forEach(o => { o.textContent = o.dataset[l]; });
    const t = document.querySelector("meta[name=title-" + l + "]");
    if (t) document.title = t.content;
    const sw = document.getElementById("lang-sw"), en = document.getElementById("lang-en");
    if (sw) sw.setAttribute("aria-pressed", l === "sw");
    if (en) en.setAttribute("aria-pressed", l === "en");
  }
  window.siteSetLang = function (l) {
    try { localStorage.setItem("sd-lang", l); } catch (e) { /* ignore */ }
    document.documentElement.lang = l;
    document.dispatchEvent(new CustomEvent("sd-lang", { detail: l }));
  };
  // The prices page has its own language handler in app.js (setLang); other pages use this one.
  ["sw", "en"].forEach(l => {
    const b = document.getElementById("lang-" + l);
    if (b) b.addEventListener("click", () => { if (typeof window.setLang !== "function") window.siteSetLang(l); });
  });
  new MutationObserver(applyPlaceholders).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  applyPlaceholders();

  /* Forms: <form data-form="newsletter|request">. Sent to CFG.formEndpoint when set; otherwise an email
     is prepared for CFG.contactEmail. */
  const MSG = {
    sending: ["Inatuma…", "Sending…"],
    ok: { newsletter: ["Asante! Umejiunga na jarida.", "Thank you! You are subscribed."], request: ["Asante! Ombi lako limepokelewa; tutakujibu kwa barua pepe.", "Thank you! Your request has arrived; we will reply by email."] },
    mail: ["Programu yako ya barua pepe imefunguliwa na ujumbe tayari. Bonyeza 'Tuma' kukamilisha.", "Your email app has opened with the message ready. Press Send to finish."],
    bad: ["Tafadhali andika barua pepe sahihi.", "Please enter a valid email address."],
    fail: ["Imeshindikana kutuma. Jaribu tena baadaye.", "Sending failed. Please try again later."],
    off: ["Fomu hii bado inaandaliwa. Tafadhali rudi hivi karibuni.", "This form is still being set up. Please come back soon."]
  };
  const say = (el, m, cls) => { el.className = "form-status" + (cls ? " " + cls : ""); el.innerHTML = L(m[0], m[1]); };
  document.addEventListener("submit", async ev => {
    const f = ev.target.closest("form[data-form]");
    if (!f) return;
    ev.preventDefault();
    const kind = f.dataset.form, st = f.querySelector(".form-status");
    const fd = new FormData(f);
    if (fd.get("company")) return; // filled only by bots
    fd.delete("company");
    const email = String(fd.get("email") || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say(st, MSG.bad, "err"); return; }
    fd.set("form", kind); fd.set("page", location.pathname); fd.set("language", document.documentElement.lang);
    if (CFG.formEndpoint) {
      say(st, MSG.sending);
      try {
        const r = await fetch(CFG.formEndpoint, { method: "POST", body: fd, headers: { Accept: "application/json" } });
        if (!r.ok) throw new Error(r.status);
        f.reset(); say(st, MSG.ok[kind] || MSG.ok.request, "ok");
      } catch (e) { say(st, MSG.fail, "err"); }
      return;
    }
    if (CFG.contactEmail) {
      const subject = kind === "newsletter" ? "SokoData: jiunge na jarida / newsletter sign-up" : "SokoData: ombi la data / data request";
      const body = [...fd.entries()].map(([k, v]) => `${k}: ${v}`).join("\n");
      location.href = `mailto:${CFG.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      say(st, MSG.mail, "ok");
      return;
    }
    say(st, MSG.off, "err");
  });
})();
