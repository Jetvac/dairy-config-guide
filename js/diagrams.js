/* M-Complex guide: motion and diagrams. Runs after site.js (needs window.MC).
   Diagrams are declared in page HTML; this script turns them into interactive visuals:
     .flow                         — animated connectors + a highlight that walks the steps
     figure.dg[data-dg="fan"]      — one source → many targets, optional groups to filter
     figure.dg[data-dg="cycle"]    — circular lifecycle with auto-advancing focus
     figure.dg[data-dg="player"]   — step-through explainer with play / pause
     figure.dg[data-dg="metro"]    — map of the guide built from the navigation
   Everything degrades to readable static content without JS or with reduced motion. */
(function () {
  "use strict";
  const MC = window.MC || {};
  const BY = MC.BY || new Map();
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");
  if (!reduced) root.classList.add("motion");
  const content = document.getElementById("content");
  if (!content) return;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Render an object name as a catalog link (or plain code when it is not in the catalog). */
  function chip(name) {
    name = name.trim();
    const o = BY.get(name);
    if (o) return '<a class="ref k-' + o.k + '" data-ref="' + esc(name) + '" href="' + MC.refHref(name) + '">' + esc(name.split(".").pop()) + "</a>";
    return "<code>" + esc(name.split(".").pop()) + "</code>";
  }

  /* Run fn while the element is on screen; stop when it leaves. */
  function whileVisible(el, start, stop) {
    if (!("IntersectionObserver" in window)) { start(); return; }
    new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { threshold: 0.25 }).observe(el);
  }

  /* ---------------- page hero ---------------- */
  (function hero() {
    const crumbs = content.querySelector(":scope > .crumbs");
    const h1 = content.querySelector(":scope > h1");
    if (!h1) return;
    const box = document.createElement("header");
    box.className = "hero";
    content.insertBefore(box, crumbs || h1);
    [crumbs, h1, content.querySelector(":scope > .lead"), content.querySelector(":scope > .meta-line")]
      .forEach((el) => { if (el) box.appendChild(el); });
    const n = crumbs && (crumbs.textContent.match(/[A-ZА-Я]?\d+\s*$/) || [""])[0].trim();
    if (n) box.insertAdjacentHTML("beforeend", '<span class="hero-n" aria-hidden="true">' + esc(n) + "</span>");
  })();

  /* ---------------- heading anchors, copy buttons ---------------- */
  content.querySelectorAll(":scope > h2[id]").forEach((h) => h.insertAdjacentHTML("beforeend", '<a class="h-a" href="#' + h.id + '" aria-label="Ссылка на раздел">#</a>'));
  content.querySelectorAll("pre").forEach((pre) => {
    const wrap = document.createElement("div");
    wrap.className = "pre-wrap";
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    const b = document.createElement("button");
    b.className = "copy"; b.type = "button"; b.textContent = "Копировать";
    b.onclick = () => {
      const done = () => { b.textContent = "Скопировано"; setTimeout(() => (b.textContent = "Копировать"), 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(pre.innerText).then(done, () => {});
    };
    wrap.appendChild(b);
  });

  /* ---------------- progress bar, back to top ---------------- */
  const bar = document.createElement("div");
  bar.className = "progress";
  document.body.appendChild(bar);
  const up = document.createElement("button");
  up.className = "to-top"; up.type = "button"; up.setAttribute("aria-label", "Наверх"); up.textContent = "↑";
  up.onclick = () => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  document.body.appendChild(up);
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.setProperty("--p", h > 0 ? Math.min(1, window.scrollY / h) : 0);
    up.classList.toggle("show", window.scrollY > 700);
  };
  document.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- flows ---------------- */
  content.querySelectorAll(".flow").forEach((flow) => {
    let k = 0;
    flow.querySelectorAll(":scope > .arrow").forEach((a) => {
      const l = document.createElement("div");
      l.className = "link"; l.setAttribute("aria-hidden", "true");
      l.style.setProperty("--i", k++);
      l.innerHTML = "<i></i>";
      a.replaceWith(l);
    });
    const steps = [...flow.querySelectorAll(":scope > .step")];
    steps.forEach((s, i) => s.style.setProperty("--i", i));
    if (reduced || steps.length < 2) return;
    let i = -1, t = null;
    const tick = () => { steps.forEach((s) => s.classList.remove("lit")); i = (i + 1) % (steps.length + 1); if (steps[i]) steps[i].classList.add("lit"); };
    whileVisible(flow, () => { if (!t) t = setInterval(tick, 1300); }, () => { clearInterval(t); t = null; });
  });

  /* ---------------- fan ---------------- */
  function fan(fig) {
    const items = [...fig.querySelectorAll(".dg-data > li")].map((li) => ({
      g: li.dataset.g || "", to: (li.dataset.to || "").split("|").filter(Boolean).map((s) => s.trim()), html: li.innerHTML
    }));
    const all = [];
    items.forEach((it) => it.to.forEach((t) => { if (all.indexOf(t) < 0) all.push(t); }));
    const grouped = items.some((it) => it.g);
    const from = fig.dataset.from || "";
    const fromLabel = fig.dataset.fromLabel || from.split(".").pop();
    const box = document.createElement("div");
    box.innerHTML =
      (fig.dataset.title ? '<div class="dg-title">' + esc(fig.dataset.title) + "</div>" : "") +
      (grouped ? '<div class="fan-tabs" role="tablist">' + items.map((it, i) => '<button type="button" data-i="' + i + '">' + esc(it.g) + "</button>").join("") + "</div>" : "") +
      (grouped ? '<div class="fan-desc" aria-live="polite"></div>' : "") +
      '<div class="fan-stage"><div class="fan-src"><b>' + esc(fromLabel) + "</b>" + (from && BY.get(from) ? chip(from) : "") + (fig.dataset.fromNote ? "<div>" + esc(fig.dataset.fromNote) + "</div>" : "") + "</div>" +
      '<svg class="fan-svg" aria-hidden="true"></svg><div class="fan-dst">' + all.map((t) => '<span class="tg" data-t="' + esc(t) + '">' + chip(t) + "</span>").join("") + "</div></div>";
    fig.insertBefore(box, fig.firstChild);
    const stage = box.querySelector(".fan-stage"), svg = box.querySelector(".fan-svg"), dst = box.querySelector(".fan-dst"), src = box.querySelector(".fan-src");
    const tgs = [...dst.children], tabs = [...box.querySelectorAll(".fan-tabs button")], desc = box.querySelector(".fan-desc");
    let cur = grouped ? 0 : -1;
    const NS = "http://www.w3.org/2000/svg";

    function draw() {
      if (getComputedStyle(svg).display === "none") return;
      const sr = stage.getBoundingClientRect(), a = src.getBoundingClientRect();
      const x1 = a.right - sr.left, y1 = a.top + a.height / 2 - sr.top;
      svg.setAttribute("viewBox", "0 0 " + sr.width + " " + sr.height);
      svg.innerHTML = "";
      const on = cur >= 0 ? items[cur].to : all;
      tgs.forEach((tg) => {
        if (tg.hidden) return;
        const b = tg.getBoundingClientRect();
        const x2 = b.left - sr.left - 6, y2 = b.top + b.height / 2 - sr.top, dx = (x2 - x1) * 0.5;
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", "M" + x1 + " " + y1 + " C" + (x1 + dx) + " " + y1 + " " + (x2 - dx) + " " + y2 + " " + x2 + " " + y2);
        const lit = on.indexOf(tg.dataset.t) >= 0;
        if (lit) p.classList.add("on");
        svg.appendChild(p);
        if (lit && !reduced) {
          const len = p.getTotalLength();
          p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
          p.getBoundingClientRect();
          p.style.transition = "stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)";
          p.style.strokeDashoffset = 0;
          const c = document.createElementNS(NS, "circle");
          c.setAttribute("r", "3.5");
          const m = document.createElementNS(NS, "animateMotion");
          m.setAttribute("dur", (1.4 + Math.random() * 0.8).toFixed(2) + "s");
          m.setAttribute("repeatCount", "indefinite");
          m.setAttribute("begin", "0s");
          m.setAttribute("path", p.getAttribute("d"));
          c.appendChild(m);
          svg.appendChild(c);
        }
      });
    }
    function select(i) {
      cur = i;
      const on = i >= 0 ? items[i].to : all;
      tabs.forEach((t, k) => { t.classList.toggle("on", k === i); t.setAttribute("aria-selected", k === i); });
      tgs.forEach((tg) => {
        const lit = on.indexOf(tg.dataset.t) >= 0;
        tg.classList.toggle("on", grouped && lit);
        tg.hidden = grouped && !lit;
      });
      dst.style.minHeight = grouped && getComputedStyle(svg).display !== "none" ? Math.max.apply(null, items.map((it) => it.to.length)) * 30 + "px" : "";
      if (desc && i >= 0) desc.innerHTML = "<div>" + items[i].html + "</div>";
      draw();
    }
    let auto = null, user = false;
    tabs.forEach((t, k) => t.addEventListener("click", () => { user = true; clearInterval(auto); select(k); }));
    select(cur);
    window.addEventListener("resize", draw);
    if (grouped && !reduced) whileVisible(fig, () => { if (!auto && !user) auto = setInterval(() => select((cur + 1) % items.length), 3800); }, () => { clearInterval(auto); auto = null; });
    else whileVisible(fig, draw, () => {});
  }

  /* ---------------- cycle ---------------- */
  function cycle(fig) {
    const items = [...fig.querySelectorAll(".dg-data > li")].map((li) => ({ k: li.dataset.k || "", t: li.querySelector("b") ? li.querySelector("b").innerHTML : "", d: li.querySelector("span") ? li.querySelector("span").innerHTML : "" }));
    const n = items.length, R = 40;
    const C = 2 * Math.PI * R;
    const pos = (i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; return [50 + R * Math.cos(a), 50 + R * Math.sin(a)]; };
    let html = (fig.dataset.title ? '<div class="dg-title">' + esc(fig.dataset.title) + "</div>" : "") + '<div class="cy"><svg viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle class="track" cx="50" cy="50" r="' + R + '"/><circle class="prog" cx="50" cy="50" r="' + R + '" transform="rotate(-90 50 50)" stroke-dasharray="' + C + '" stroke-dashoffset="' + C + '"/>';
    for (let i = 0; i < n; i++) { const p = pos(i + 0.5); html += '<circle class="tick" cx="' + p[0].toFixed(2) + '" cy="' + p[1].toFixed(2) + '" r=".7"/>'; }
    html += "</svg>";
    items.forEach((it, i) => { const p = pos(i); html += '<button type="button" class="cy-node k-' + it.k + '" style="left:' + p[0] + "%;top:" + p[1] + '%" data-i="' + i + '">' + it.t + "</button>"; });
    html += '<div class="cy-center" aria-live="polite"></div></div>';
    const box = document.createElement("div");
    box.innerHTML = html;
    fig.insertBefore(box, fig.firstChild);
    const nodes = [...box.querySelectorAll(".cy-node")], center = box.querySelector(".cy-center"), prog = box.querySelector(".prog");
    let cur = 0, auto = null, hold = 0;
    function select(i) {
      cur = i;
      nodes.forEach((nd, k) => nd.classList.toggle("on", k === i));
      prog.style.strokeDashoffset = C - (C * (i + 0.001)) / n;
      center.innerHTML = "<div><b>" + items[i].t + "</b>" + items[i].d + "<small>шаг " + (i + 1) + " из " + n + "</small></div>";
    }
    nodes.forEach((nd, k) => nd.addEventListener("click", () => { hold = Date.now() + 12000; select(k); }));
    select(0);
    if (!reduced) whileVisible(fig, () => { if (!auto) auto = setInterval(() => { if (Date.now() > hold) select((cur + 1) % n); }, 3200); }, () => { clearInterval(auto); auto = null; });
  }

  /* ---------------- player ---------------- */
  function player(fig) {
    const items = [...fig.querySelectorAll(".dg-data > li")].map((li) => {
      const b = li.querySelector(":scope > b"); const t = b ? b.innerHTML : "";
      const body = li.cloneNode(true); const bb = body.querySelector(":scope > b"); if (bb) bb.remove();
      return { t, html: body.innerHTML };
    });
    const n = items.length, DUR = +(fig.dataset.dur || 7000);
    const box = document.createElement("div");
    box.innerHTML =
      '<div class="pl-head"><div class="dg-title">' + esc(fig.dataset.title || "Пошагово") + "</div>" +
      '<button type="button" class="pl-btn" data-a="prev" aria-label="Назад">◀</button>' +
      '<button type="button" class="pl-btn main" data-a="play" aria-label="Воспроизвести">▶</button>' +
      '<button type="button" class="pl-btn" data-a="next" aria-label="Вперёд">▶▶</button></div>' +
      '<div class="pl-body"><ol class="pl-rail">' + items.map((it, i) => '<li><button type="button" data-i="' + i + '"><span>' + (i + 1) + "</span><em>" + it.t + "</em></button></li>").join("") + "</ol>" +
      '<div><div class="pl-stage" aria-live="polite"></div><div class="pl-bar"><i></i></div></div></div>';
    fig.insertBefore(box, fig.firstChild);
    const stage = box.querySelector(".pl-stage"), rail = [...box.querySelectorAll(".pl-rail button")], fill = box.querySelector(".pl-bar i"), play = box.querySelector('[data-a="play"]');
    let cur = 0, timer = null, t0 = 0, raf = 0;
    function show(i) {
      cur = (i + n) % n;
      rail.forEach((b, k) => { b.classList.toggle("on", k === cur); b.classList.toggle("done", k < cur); });
      stage.innerHTML = "<div><h4>" + items[cur].t + "</h4>" + items[cur].html + "</div>";
      t0 = performance.now();
      if (!timer) fill.style.width = ((cur + 1) / n) * 100 + "%";
    }
    function frame(now) {
      const p = Math.min(1, (now - t0) / DUR);
      fill.style.width = ((cur + p) / n) * 100 + "%";
      if (p >= 1) { if (cur === n - 1) { stop(); return; } show(cur + 1); }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (cur === n - 1) show(0); timer = true; play.textContent = "❚❚"; play.setAttribute("aria-label", "Пауза"); t0 = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { timer = null; cancelAnimationFrame(raf); play.textContent = "▶"; play.setAttribute("aria-label", "Воспроизвести"); fill.style.width = ((cur + 1) / n) * 100 + "%"; }
    play.onclick = () => (timer ? stop() : start());
    box.querySelector('[data-a="prev"]').onclick = () => { stop(); show(cur - 1); };
    box.querySelector('[data-a="next"]').onclick = () => { stop(); show(cur + 1); };
    rail.forEach((b, k) => (b.onclick = () => { stop(); show(k); }));
    show(0);
    fill.style.width = (1 / n) * 100 + "%";
  }

  /* ---------------- metro map of the guide ---------------- */
  function metro(fig) {
    const NAV = MC.NAV || [];
    const colors = ["var(--accent)", "var(--k-hist)", "var(--k-doc)", "var(--k-view)", "var(--k-plan)", "var(--k-ref)"];
    let html = '<div class="dg-title">' + esc(fig.dataset.title || "Карта гайда") + '</div><div class="metro">', g = -1, open = false;
    NAV.forEach((it) => {
      if (it.group) { if (open) html += "</div></div>"; g++; html += '<div class="mt-line" style="--c:' + colors[g % colors.length] + '"><b>' + esc(it.group) + '</b><div class="mt-st">'; open = true; }
      else html += '<a href="' + it.href + '"><i></i><span>' + esc(it.t) + "</span></a>";
    });
    if (open) html += "</div></div>";
    html += "</div>";
    const box = document.createElement("div");
    box.innerHTML = html;
    fig.insertBefore(box, fig.firstChild);
  }

  const KINDS = { fan, cycle, player, metro };
  content.querySelectorAll("figure.dg[data-dg]").forEach((fig) => { const f = KINDS[fig.dataset.dg]; if (f) f(fig); });

  /* ---------------- live filter over tables: <div class="gl-bar" data-filter> ---------------- */
  content.querySelectorAll("[data-filter]").forEach((bar) => {
    const inp = bar.querySelector("input"), out = bar.querySelector("span");
    const norm = (t) => t.toLowerCase().replace(/ё/g, "е");
    const tables = [...content.querySelectorAll(".tbl")].filter((t) => bar.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING);
    const rows = tables.flatMap((t) => [...t.querySelectorAll("tr")].filter((r) => r.querySelector("td")).map((r) => ({ r, t, h: norm(r.textContent) })));
    const total = rows.length;
    const head = (t) => { let p = t.previousElementSibling; while (p && p.tagName !== "H2") p = p.previousElementSibling; return p; };
    const run = () => {
      const words = norm(inp.value).split(/\s+/).filter(Boolean);
      const shown = new Map();
      let n = 0;
      rows.forEach(({ r, t, h }) => { const ok = words.every((w) => h.includes(w)); r.classList.toggle("gl-hide", !ok); if (ok) { n++; shown.set(t, (shown.get(t) || 0) + 1); } });
      tables.forEach((t) => { const hide = !shown.get(t); t.classList.toggle("gl-hide", hide); const h = head(t); if (h) h.classList.toggle("gl-hide", hide); });
      out.textContent = words.length ? n + " из " + total : total + " терминов";
      tables.forEach((t) => t.classList.add("in"));
    };
    inp.addEventListener("input", run);
    inp.addEventListener("keydown", (e) => { if (e.key === "Escape") { inp.value = ""; run(); } });
    run();
  });

  /* ---------------- scroll reveal ---------------- */
  if (!reduced && "IntersectionObserver" in window) {
    const targets = content.querySelectorAll(".card, .tbl, .note, .trap, figure.dg, .route, .pre-wrap, .flow .step, .flow .link, .tree li, .lay, .pipe, .cal, .answer, .gantt, .fun");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px" });
    const seen = new Map();
    targets.forEach((el) => {
      const p = el.parentElement;
      const k = seen.get(p) || 0;
      seen.set(p, k + 1);
      if (!el.style.getPropertyValue("--i")) el.style.setProperty("--i", Math.min(k, 8));
      el.classList.add("rv");
      io.observe(el);
    });
    // safety net: whatever is on screen or above it is shown even if the observer is throttled
    const sweep = () => { const h = window.innerHeight; targets.forEach((el) => { if (!el.classList.contains("in") && el.getBoundingClientRect().top < h) el.classList.add("in"); }); };
    let st = 0;
    document.addEventListener("scroll", () => { clearTimeout(st); st = setTimeout(sweep, 120); }, { passive: true });
    setTimeout(sweep, 1200);
    // anything still hidden after a jump (anchor, search) shows up anyway
    window.addEventListener("hashchange", () => targets.forEach((el) => el.classList.add("in")));
    if (location.hash) setTimeout(() => targets.forEach((el) => el.classList.add("in")), 50);
  }
})();
