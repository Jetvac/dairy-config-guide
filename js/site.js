/* M-Complex guide shell: navigation, object links, table of contents, search, theme. */
(function () {
  "use strict";

  const NAV = [
    { group: "Начало" },
    { id: "start", href: "index.html", n: "00", t: "Обзор и маршрут" },
    { group: "Основы модели" },
    { id: "model", href: "model.html", n: "01", t: "Как устроены данные" },
    { id: "farm", href: "farm.html", n: "02", t: "Хозяйство и доступ" },
    { id: "animal", href: "animal.html", n: "03", t: "Животное и состояния" },
    { id: "event", href: "event.html", n: "04", t: "Событие" },
    { group: "Процессы" },
    { id: "repro", href: "repro.html", n: "05", t: "Воспроизводство" },
    { id: "calving", href: "calving.html", n: "06", t: "Отёл и рождение" },
    { id: "milking", href: "milking.html", n: "07", t: "Доение и надои" },
    { id: "tank", href: "tank.html", n: "08", t: "Танк: приход и расход" },
    { id: "colostrum", href: "colostrum.html", n: "09", t: "Молозиво" },
    { id: "feeding", href: "feeding.html", n: "10", t: "Кормление" },
    { id: "vet", href: "vet.html", n: "11", t: "Ветеринария и анализы" },
    { id: "herd", href: "herd.html", n: "12", t: "Движение стада и вес" },
    { id: "workplan", href: "workplan.html", n: "13", t: "План работ" },
    { id: "stock", href: "stock.html", n: "14", t: "Склады, семя, аптека" },
    { id: "kpi", href: "kpi.html", n: "15", t: "Витрины, KPI, тревоги" },
    { group: "Справочник" },
    { id: "objects", href: "objects.html", n: "R1", t: "Каталог объектов" },
    { id: "jobs", href: "jobs.html", n: "R2", t: "Регламентные задания" },
    { id: "glossary", href: "glossary.html", n: "R3", t: "Словарь" },
    { group: "Практика" },
    { id: "questions", href: "questions.html", n: "P1", t: "Как ответить на вопрос" },
    { id: "traps", href: "traps.html", n: "P2", t: "Частые ошибки" },
    { group: "Разработка" },
    { id: "code", href: "code.html", n: "D1", t: "Код и GitLab Bridge" }
  ];

  const OBJ = window.OBJECTS || [];
  const BY = new Map(OBJ.map((o) => [o.n, o]));
  const KIND_LABEL = { doc: "первичный документ", hist: "история / факт", view: "витрина", plan: "план / намерение", ref: "справочник / служебное" };
  const page = document.body.dataset.page || "";
  const content = document.getElementById("content");

  /* ---------- theme ---------- */
  function readTheme() { try { return localStorage.getItem("mc-theme"); } catch (e) { return null; } }
  function writeTheme(v) { try { localStorage.setItem("mc-theme", v); } catch (e) { /* private mode */ } }
  const saved = readTheme();
  if (saved) document.documentElement.dataset.theme = saved;

  /* ---------- shell ---------- */
  const top = document.createElement("header");
  top.className = "top";
  top.innerHTML =
    '<button class="icon-btn menu-btn" aria-label="Меню" data-menu>☰</button>' +
    '<a class="brand" href="index.html"><span class="brand-mark">MC</span><span>Гайд M-Complex <small>· внутренний</small></span></a>' +
    '<div class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>' +
    '<input type="search" placeholder="Поиск по гайду и объектам  ( / )" aria-label="Поиск" data-q><div class="search-results" data-res></div></div>' +
    '<button class="icon-btn" aria-label="Тема" title="Светлая / тёмная тема" data-theme-btn>◐</button>';
  document.body.prepend(top);

  const side = document.createElement("nav");
  side.className = "side";
  side.innerHTML = NAV.map((i) => i.group
    ? '<div class="grp">' + i.group + "</div>"
    : '<a href="' + i.href + '"' + (i.id === page ? ' class="on"' : "") + '><span class="n">' + i.n + "</span>" + i.t + "</a>").join("");
  top.after(side);

  const main = document.createElement("div");
  main.className = "main";
  const wrap = document.createElement("div");
  wrap.className = "page";
  const toc = document.createElement("aside");
  toc.className = "toc";
  content.classList.add("content");
  content.parentNode.insertBefore(main, content);
  main.appendChild(wrap);
  wrap.appendChild(content);
  wrap.appendChild(toc);

  /* footer with prev / next */
  const pages = NAV.filter((i) => i.href);
  const idx = pages.findIndex((i) => i.id === page);
  const foot = document.createElement("div");
  foot.className = "foot";
  foot.innerHTML =
    "<span>" + (idx > 0 ? '← <a href="' + pages[idx - 1].href + '">' + pages[idx - 1].t + "</a>" : "") + "</span>" +
    "<span>" + (idx >= 0 && idx < pages.length - 1 ? '<a href="' + pages[idx + 1].href + '">' + pages[idx + 1].t + "</a> →" : "") + "</span>";
  content.appendChild(foot);

  document.querySelector("[data-menu]").onclick = () => document.body.classList.toggle("nav-open");
  document.querySelector("[data-theme-btn]").onclick = () => {
    const dark = document.documentElement.dataset.theme
      ? document.documentElement.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    writeTheme(next);
  };

  /* ---------- object references ---------- */
  function refHref(name) { return "objects.html#" + encodeURIComponent(name); }
  document.querySelectorAll("a[data-ref]").forEach((a) => {
    const name = a.dataset.ref;
    const o = BY.get(name);
    if (!a.textContent.trim()) a.textContent = name.split(".").pop();
    a.href = refHref(name);
    a.classList.add("ref", o ? "k-" + o.k : "missing");
    if (!o) a.title = "Нет в каталоге: " + name;
  });

  const card = document.createElement("div");
  card.className = "hover-card";
  document.body.appendChild(card);
  document.addEventListener("mouseover", (e) => {
    const a = e.target.closest && e.target.closest("a.ref");
    if (!a) return;
    const o = BY.get(a.dataset.ref);
    if (!o) return;
    card.innerHTML = "<b>" + o.n + "</b><span class='s'>" + (o.s || "") + " · " + KIND_LABEL[o.k] + "</span>" + (o.d ? "<div class='d'>" + o.d + "</div>" : "");
    const r = a.getBoundingClientRect();
    card.style.display = "block";
    const w = Math.min(380, window.innerWidth - 24);
    card.style.left = Math.max(12, Math.min(r.left, window.innerWidth - w - 12)) + "px";
    card.style.top = (r.bottom + 8 + 160 > window.innerHeight ? r.top - card.offsetHeight - 8 : r.bottom + 8) + "px";
  });
  document.addEventListener("mouseout", (e) => { if (e.target.closest && e.target.closest("a.ref")) card.style.display = "none"; });

  /* ---------- table of contents ---------- */
  const heads = [...content.querySelectorAll("h2, h3")].filter((h) => !h.closest(".obj, .card"));
  heads.forEach((h, i) => { if (!h.id) h.id = "s" + i; });
  if (heads.length > 1) {
    toc.innerHTML = "<b>На странице</b>" + heads.map((h) => '<a href="#' + h.id + '"' + (h.tagName === "H3" ? ' class="sub"' : "") + ">" + h.textContent + "</a>").join("");
    const links = [...toc.querySelectorAll("a")];
    const spy = () => {
      let cur = 0;
      heads.forEach((h, i) => { if (h.getBoundingClientRect().top < 120) cur = i; });
      links.forEach((l, i) => l.classList.toggle("on", i === cur));
    };
    document.addEventListener("scroll", spy, { passive: true });
    spy();
  }

  /* ---------- search ---------- */
  const q = top.querySelector("[data-q]");
  const res = top.querySelector("[data-res]");
  const INDEX = (window.SEARCH_INDEX || []).concat(OBJ.map((o) => ({ p: "Каталог", h: refHref(o.n), t: o.n, x: (o.s || "") + " " + (o.d || "") })));
  const norm = (s) => (s || "").toLowerCase().replace(/ё/g, "е");
  let active = -1;
  function run() {
    // crude Russian stemming: drop the last 1–2 letters of longer words so «молозиво» finds «молозива»
    const terms = norm(q.value).split(/\s+/).filter(Boolean).map((t) => (t.length > 5 ? t.slice(0, t.length - 2) : t.length > 4 ? t.slice(0, -1) : t));
    if (!terms.length) { res.classList.remove("open"); return; }
    const hits = [];
    for (const it of INDEX) {
      const hay = norm(it.t + " " + it.x + " " + it.p);
      if (terms.every((t) => hay.includes(t))) {
        const score = (norm(it.t).includes(terms[0]) ? 0 : 1) + (it.p === "Каталог" ? 0.5 : 0);
        hits.push([score, it]);
      }
    }
    hits.sort((a, b) => a[0] - b[0]);
    active = -1;
    res.innerHTML = hits.slice(0, 30).map(([, it]) => '<a href="' + it.h + '">' + it.t + "<small>" + it.p + "</small></a>").join("") ||
      '<a href="objects.html">Ничего не найдено<small>Откройте каталог объектов</small></a>';
    res.classList.add("open");
  }
  q.addEventListener("input", run);
  q.addEventListener("keydown", (e) => {
    const items = [...res.querySelectorAll("a")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items.forEach((a, i) => a.classList.toggle("active", i === active));
    } else if (e.key === "Enter" && items.length) {
      location.href = items[Math.max(active, 0)].getAttribute("href");
    } else if (e.key === "Escape") { res.classList.remove("open"); q.blur(); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search")) res.classList.remove("open"); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== q && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
  });

  window.MC = { BY, KIND_LABEL, refHref };
})();
