/* Interactive GitHub contribution graph — crystal cells, wave reveal, 3D tilt,
   hover tooltips, year switching, click crack-pulse into the ice block.
   Classic script (works on file://). Real data via public contributions API
   when online; deterministic demo dataset when offline / API unavailable.
   Username is read from window.SITE.socials (GitHub entry in js/data.js). */
"use strict";
(function () {
  var grid = document.getElementById("ghGrid");
  var wrap = document.getElementById("ghWrap");
  var tip = document.getElementById("ghTip");
  var yearsEl = document.getElementById("ghYears");
  if (!grid || !wrap) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var user = "";
  var socials = (window.SITE && window.SITE.socials) || [];
  for (var si = 0; si < socials.length; si++) {
    var m = /github\.com\/([^/?#]+)/.exec(socials[si].url || "");
    if (m) { user = m[1]; break; }
  }
  var userLabel = document.getElementById("ghUserLabel");
  var totalLabel = document.getElementById("ghTotalLabel");
  var streakLabel = document.getElementById("ghStreak");
  var bestLabel = document.getElementById("ghBest");

  /* ---------- deterministic demo data ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function daysInYearUTC(year) {
    var days = [];
    var d = new Date(Date.UTC(year, 0, 1));
    while (d.getUTCFullYear() === year) {
      days.push(new Date(d.getTime()));
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return days;
  }
  function demoDays(year) {
    var rng = mulberry32(year * 7919 + 104729);
    var out = [];
    var burstLeft = 0;
    daysInYearUTC(year).forEach(function (d) {
      var wd = d.getUTCDay();
      var weekend = wd === 0 || wd === 6;
      var r = rng();
      var c;
      if (burstLeft > 0) { burstLeft--; c = 4 + Math.floor(rng() * 11); }
      else if (r < (weekend ? 0.62 : 0.24)) c = 0;
      else {
        c = 1 + Math.floor(rng() * rng() * 13);
        if (rng() < 0.012) burstLeft = 3 + Math.floor(rng() * 5);
      }
      out.push({ date: d, count: c });
    });
    return out;
  }

  /* ---------- live data cache (GitHub via ghchart SVG: real per-day levels) ---------- */
  var liveCache = null; /* { byYear: { "2026": [{date, count:null, score}] } } */
  var liveReady = false;
  var userPicked = false;
  function parseGhchart(svgText) {
    var doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    var rects = doc.querySelectorAll("rect[data-date]");
    if (!rects.length) return null;
    var byYear = {};
    rects.forEach(function (r) {
      var ds = r.getAttribute("data-date");
      var sc = parseInt(r.getAttribute("data-score") || "0", 10);
      var p = ds.split("-");
      if (!byYear[p[0]]) byYear[p[0]] = [];
      byYear[p[0]].push({ date: new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])), count: null, score: sc });
    });
    return { byYear: byYear, total: {} };
  }
  function pickDefaultYear() {
    if (!liveReady || !liveCache) return new Date().getFullYear();
    var nowY = new Date().getFullYear();
    var cands = [nowY, nowY - 1, nowY - 2];
    for (var i = 0; i < cands.length; i++) {
      var arr = liveCache.byYear[cands[i]];
      if (arr && arr.length >= 300) return cands[i];
    }
    var best = nowY, bv = -1;
    cands.forEach(function (y) {
      var a2 = liveCache.byYear[y];
      if (a2 && a2.length > bv) { bv = a2.length; best = y; }
    });
    return best;
  }
  function loadLive() {
    if (!user || typeof fetch !== "function") return;
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 8000) : null;
    fetch("https://ghchart.rshah.org/" + encodeURIComponent(user), ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.text(); })
      .then(function (txt) {
        if (timer) clearTimeout(timer);
        var parsed = parseGhchart(txt);
        if (!parsed) throw new Error("no data in chart");
        liveCache = parsed;
        liveReady = true;
        if (userLabel) userLabel.textContent = "@" + user + " · live";
        if (!userPicked) render(pickDefaultYear());
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        if (userLabel && !liveReady) userLabel.textContent = "@" + user + " · demo data (offline)";
      });
  }
  function yearDays(year) {
    if (liveReady && liveCache && liveCache.byYear[year] && liveCache.byYear[year].length) return liveCache.byYear[year];
    return demoDays(year);
  }

  /* ---------- rendering ---------- */
  function levelOf(c) { return c <= 0 ? 0 : c <= 2 ? 1 : c <= 5 ? 2 : c <= 9 ? 3 : 4; }
  function levelOfDay(day) { return (day.score !== undefined && day.score !== null) ? day.score : levelOf(day.count || 0); }
  function dayValue(day) { return (day.count !== null && day.count !== undefined) ? day.count : (day.score || 0); }
  function fmtDate(d) {
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  var currentYear = new Date().getFullYear();
  var crackTimer = null;
  var cellEls = [];

  function render(year) {
    currentYear = year;
    var days = yearDays(year);
    var firstDow = days[0].date.getUTCDay();
    var frag = document.createDocumentFragment();
    cellEls = [];
    var i, c;
    for (i = 0; i < firstDow; i++) {
      var b = document.createElement("div");
      b.className = "gh-cell blank";
      frag.appendChild(b);
    }
    days.forEach(function (day, idx) {
      c = document.createElement("div");
      c.className = "gh-cell l" + levelOfDay(day);
      c.dataset.date = fmtDate(day.date);
      c.dataset.count = String(dayValue(day));
      c.dataset.vtype = (day.count === null || day.count === undefined) ? "score" : "count";
      c.setAttribute("tabindex", "0");
      c.setAttribute("aria-label", (day.count === null || day.count === undefined ? "Activity level " + dayValue(day) + " on " : day.count + " contributions on ") + fmtDate(day.date));
      var col = Math.floor((idx + firstDow) / 7);
      var row = (idx + firstDow) % 7;
      c.dataset.row = String(row);
      c.dataset.col = String(col);
      if (!reduced) {
        c.style.transitionDelay = Math.max(0, col * 16 - row * 8) + "ms";
      }
      cellEls.push(c);
      frag.appendChild(c);
    });
    grid.textContent = "";
    grid.appendChild(frag);
    if (!reduced) {
      grid.classList.add("pre");
      requestAnimationFrame(function () { requestAnimationFrame(activateWave); });
    }

    /* stats */
    var total = 0, best = null, streak = 0, run = 0;
    var scoreBased = days.length > 0 && (days[0].count === null || days[0].count === undefined);
    days.forEach(function (day) {
      var v = dayValue(day);
      total += v;
      if (!best || v > dayValue(best)) best = day;
      if (v > 0) { run++; if (run > streak) streak = run; } else run = 0;
    });
    if (!scoreBased && liveReady && liveCache && liveCache.total && typeof liveCache.total[year] === "number") total = liveCache.total[year];
    var totalSuffix = scoreBased ? " activity points · " : " contributions · ";
    if (totalLabel) {
      if (reduced) {
        totalLabel.textContent = total.toLocaleString("en-US") + totalSuffix + year;
      } else {
        var cStart = performance.now(), cTarget = total;
        (function countTick(now) {
          var p = Math.min(1, (now - cStart) / 850);
          var v = Math.round(cTarget * (1 - Math.pow(1 - p, 3)));
          totalLabel.textContent = v.toLocaleString("en-US") + totalSuffix + year;
          if (p < 1) requestAnimationFrame(countTick);
        })(cStart);
      }
    }
    if (streakLabel) streakLabel.textContent = streak + " day streak";
    if (bestLabel && best) bestLabel.textContent = "Best day " + (scoreBased ? "level " + dayValue(best) : dayValue(best)) + " · " + fmtDate(best.date);

    /* year buttons */
    if (yearsEl) {
      yearsEl.textContent = "";
      var ylist;
      if (liveReady && liveCache) {
        var nowY2 = new Date().getFullYear();
        ylist = [nowY2, nowY2 - 1].filter(function (y) { return liveCache.byYear[y] && liveCache.byYear[y].length > 0; });
        if (!ylist.length) ylist = [year];
      } else {
        var cy2 = new Date().getFullYear();
        ylist = [cy2, cy2 - 1, cy2 - 2];
      }
      ylist.forEach(function (y) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = String(y);
        if (y === year) btn.className = "on";
        btn.addEventListener("click", function () { userPicked = true; render(y); });
        yearsEl.appendChild(btn);
      });
    }
  }

  function activateWave() {
    grid.classList.remove("pre");
    setTimeout(function () {
      cellEls.forEach(function (c) { c.style.transitionDelay = ""; });
    }, 1600);
  }

  /* ---------- hover tooltip + click crack-pulse ---------- */
  function highlightCrosshair(cell) {
    var r = cell.dataset.row, cidx = cell.dataset.col;
    cellEls.forEach(function (c) {
      c.classList.toggle("rowhl", c.dataset.row === r);
      c.classList.toggle("colhl", c.dataset.col === cidx);
    });
  }
  function clearHighlight() {
    cellEls.forEach(function (c) { c.classList.remove("rowhl", "colhl"); });
  }
  function showTip(cell) {
    if (!tip) return;
    var n = parseInt(cell.dataset.count || "0", 10);
    if (cell.dataset.vtype === "score") {
      tip.textContent = (n === 0 ? "No activity" : "Activity level " + n) + " · " + cell.dataset.date;
    } else {
      tip.textContent = n + (n === 1 ? " contribution" : " contributions") + " · " + cell.dataset.date;
    }
    var r = cell.getBoundingClientRect();
    tip.style.left = Math.max(96, Math.min(window.innerWidth - 96, r.left + r.width / 2)) + "px";
    tip.style.top = r.top + "px";
    tip.classList.add("on");
    cell.classList.add("on");
    highlightCrosshair(cell);
  }
  function hideTip(cell) {
    if (tip) tip.classList.remove("on");
    if (cell) cell.classList.remove("on");
    clearHighlight();
  }
  grid.addEventListener("pointerover", function (e) {
    var cell = e.target.classList && e.target.classList.contains("gh-cell") && !e.target.classList.contains("blank") ? e.target : null;
    if (cell) showTip(cell);
  });
  grid.addEventListener("pointerout", function (e) {
    var cell = e.target.classList && e.target.classList.contains("gh-cell") ? e.target : null;
    if (cell) hideTip(cell);
  });
  grid.addEventListener("focusin", function (e) {
    if (e.target.classList && e.target.classList.contains("gh-cell")) showTip(e.target);
  });
  grid.addEventListener("focusout", function (e) {
    if (e.target.classList && e.target.classList.contains("gh-cell")) hideTip(e.target);
  });
  function popCell(cell) {
    cell.classList.remove("pop");
    void cell.offsetWidth;
    cell.classList.add("pop");
    /* pulse the existing ice-block crack hook (block.js untouched) */
    if (typeof window.__setHeroCrack === "function") {
      window.__setHeroCrack(0.55);
      if (crackTimer) clearTimeout(crackTimer);
      crackTimer = setTimeout(function () { window.__setHeroCrack(0); }, 450);
    }
  }
  grid.addEventListener("click", function (e) {
    var cell = e.target.classList && e.target.classList.contains("gh-cell") && !e.target.classList.contains("blank") ? e.target : null;
    if (cell) popCell(cell);
  });
  grid.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var cell = e.target.classList && e.target.classList.contains("gh-cell") && !e.target.classList.contains("blank") ? e.target : null;
    if (!cell) return;
    e.preventDefault();
    popCell(cell);
  });

  /* ---------- 3D tilt following the mouse ---------- */
  if (!reduced && finePointer) {
    wrap.addEventListener("pointermove", function (e) {
      var r = wrap.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      grid.style.transform = "rotateX(" + (-ny * 4).toFixed(2) + "deg) rotateY(" + (nx * 5).toFixed(2) + "deg)";
    }, { passive: true });
    wrap.addEventListener("pointerleave", function () { grid.style.transform = ""; });
  }

  /* ---------- init ---------- */
  if (userLabel) userLabel.textContent = user ? "@" + user : "Commits";
  /* baked real snapshot (js/github-data.js) — correct data even offline / on file://
     (ghchart sends no CORS header, so browser fetch is blocked; live fetch is
     still attempted and wins when it succeeds) */
  if (window.GH_FALLBACK && window.GH_FALLBACK.days && window.GH_FALLBACK.days.length) {
    var fbByYear = {};
    window.GH_FALLBACK.days.forEach(function (d) {
      var y = String(d[0]).slice(0, 4);
      var p = String(d[0]).split("-");
      if (!fbByYear[y]) fbByYear[y] = [];
      fbByYear[y].push({ date: new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])), count: null, score: d[1] || 0 });
    });
    liveCache = { byYear: fbByYear, total: {} };
    liveReady = true;
  }
  render(liveReady ? pickDefaultYear() : currentYear);
  loadLive();

  /* re-trigger wave when section first scrolls into view (render already waves on load;
     this covers the case where the user is above the fold at load) */
  if (!reduced && "IntersectionObserver" in window) {
    var seen = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && !seen) {
          seen = true;
          grid.classList.add("pre");
          requestAnimationFrame(function () { requestAnimationFrame(activateWave); });
          io.disconnect();
        }
      });
    }, { threshold: 0.25 });
    io.observe(wrap);
  }
})();
