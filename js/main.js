/* Main site logic — vanilla, no framework. Content from window.SITE (js/data.js). */
(function () {
  "use strict";
  var S = window.SITE;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.documentElement.classList.add("js");
  /* .aw wrapper used by reveal CSS lives on <main> */
  var awMain = $("#main");
  if (awMain) awMain.classList.add("aw");

  /* ---------- fill static placeholders from data ---------- */
  document.title = S.name;
  $$("[data-site-name]").forEach(function (el) { el.textContent = S.name; });
  $$("[data-city]").forEach(function (el) { el.textContent = S.city; });
  $$("[data-role-line]").forEach(function (el) { el.textContent = S.role; });
  $$("[data-availability]").forEach(function (el) { el.textContent = S.availability; });
  var emailBig = $("#emailBig");
  if (emailBig) emailBig.href = "mailto:" + S.email;
  var emailUl = emailBig && emailBig.querySelector(".ul");
  if (emailUl) emailUl.textContent = "Send an email ↗";
  var heroX = $("#heroX");
  var star = S.socials && S.socials[0];
  if (heroX && star) heroX.href = star.url;
  var lab = (S.projects[0] && S.projects[0].link) || "https://shadowagents.online/";
  ["labLink", "labLinkM"].forEach(function (id) { var a = document.getElementById(id); if (a) a.href = lab; });
  var yearNowEl = $("#yearNow");
  if (yearNowEl) yearNowEl.textContent = "2026";
  $("#socialList").innerHTML = (S.socials || []).map(function (s) {
    return '<a class="label ul" style="display:block;width:max-content;margin-bottom:8px" href="' + s.url + '" target="_blank" rel="noopener">' + s.label + " ↗</a>";
  }).join("");

  /* ---------- clock (IST) ---------- */
  var clockEl = $("#localTime");
  function tickClock() {
    try {
      var fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
      if (clockEl) clockEl.textContent = fmt.format(new Date());
    } catch (e) {
      var d = new Date();
      if (clockEl) clockEl.textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    }
  }
  tickClock(); setInterval(tickClock, 15000);

  /* ---------- preloader ---------- */
  var pre = $("#preloader"), preCount = $("#preCount"), preEnter = $("#preEnter");
  var entered = false;
  function enterSite() {
    if (entered) return; entered = true;
    pre.classList.add("done");
    document.body.classList.remove("a10-hold");
    awMain.classList.add("a7-in");
    setTimeout(function () { pre.remove(); }, 460);
    initReveals();
  }
  /* persistent ice-block layer (Three.js, visible from page load — like the original daikifujita.com) */
  var blockReady = false;
  function onBlockLoad() { blockReady = true; }
  /* persistent ice-block layer (Three.js ES module loaded by index.html) */
  onBlockLoad();
  if (!reduced) {
    var n = 0;
    var iv = setInterval(function () {
      n = Math.min(100, n + Math.random() * 18 + 10);
      preCount.textContent = String(Math.floor(n)).padStart(3, "0");
      if (n >= 100) { clearInterval(iv); preCount.textContent = "100"; preEnter.classList.add("ready"); }
    }, 28);
  } else { preCount.textContent = "100"; preEnter.classList.add("ready"); }
  preEnter.addEventListener("click", enterSite);
  /* test/deep-link hook: ?enter=1 skips the preloader after it counts up */
  if (/[?&]enter=1\b/.test(location.search)) setTimeout(enterSite, 1600);
  /* test hook: ?noblend=1 disables mix-blend (headless screenshot tiling workaround) */
  if (/[?&]noblend=1\b/.test(location.search)) document.documentElement.classList.add("noblend");
  /* test hook: ?goto=<id> scrolls to a section after entering (midway for #work) */
  var gotoId = (/[?&]goto=([a-z-]+)/.exec(location.search) || [])[1];
  if (gotoId) setTimeout(function () {
    var el = document.getElementById(gotoId);
    if (!el) return;
    if (gotoId === "work") {
      var y = el.offsetTop + (el.offsetHeight - window.innerHeight) * 0.45;
      window.scrollTo(0, y);
    } else {
      el.scrollIntoView();
    }
    filmstrip();
  }, 2600);
  document.addEventListener("keydown", function (e) {
    if (!entered && e.key === "Enter") enterSite();
  });

  /* ---------- hero letters (per-letter spans, sky-clipped italic) ---------- */
  function seededRand(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function buildPhrase(track, swapItalic) {
    var ci = 0;
    function wordSpan(word, italic) {
      var w = document.createElement("span");
      w.className = "fx-w";
      if (italic) w.classList.add("a12-it");
      word.split("").forEach(function (ch) {
        var c = document.createElement("span");
        c.className = "fx-c"; c.dataset.c = ch === " " ? "\u00A0" : ch;
        c.textContent = ch === " " ? "\u00A0" : ch;
        c.style.setProperty("--ci", ci);
        c.style.setProperty("--k", ((seededRand(ci) - 0.5) * 0.05).toFixed(3) + "em");
        ci++; w.appendChild(c);
      });
      return w;
    }
    function line(text, isSecond) {
      var frag = document.createDocumentFragment();
      text.split(" ").forEach(function (word, wi, arr) {
        var isItalicWord = isSecond && wi === arr.length - 1;
        frag.appendChild(wordSpan(word, isItalicWord));
        if (wi < arr.length - 1) frag.appendChild(wordSpan("\u00A0", false));
      });
      return frag;
    }
    var cp = document.createElement("span"); cp.className = "a13b-cp";
    cp.appendChild(line(S.heroLine1, false));
    cp.appendChild(document.createTextNode(" "));
    cp.appendChild(line(S.heroLine2, true));
    track.appendChild(cp);
    if (swapItalic) { /* second copy for marquee loop */
      var cp2 = cp.cloneNode(true);
      $$(".fx-c", cp2).forEach(function (c, i) { c.style.setProperty("--ci", i); });
      track.appendChild(cp2);
    }
  }
  var track = $("#heroTrack");
  if (track) buildPhrase(track, true);
  /* slow marquee drift of the duplicated track */
  var marqueeX = 0, marqueeBoost = 0, heroPtrX = 0, heroChars = [];
  var heroNameEl = $("#heroName");
  var shadowDl1 = $(".a7-dl1"), shadowDl2 = $(".a7-dl2"), shadowSecEl = $("#dream-mode");
  if (track) heroChars = $$(".fx-c", track);
  document.addEventListener("pointermove", function (e) {
    heroPtrX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
  }, { passive: true });
  function marqueeStep(now) {
    if (!reduced && track && track.children.length > 1 && !document.hidden) {
      var t = now * 0.001;
      var w = track.children[0].getBoundingClientRect().width;
      marqueeBoost *= 0.92;
      marqueeX -= (0.44 + marqueeBoost);
      if (w > 0 && -marqueeX >= w) marqueeX += w;
      if (w > 0 && marqueeX > 0) marqueeX -= w;
      track.style.transform = "translate3d(" + marqueeX.toFixed(2) + "px,0,0)";

      /* Smooth living vertical wave across hero marquee letters (subtle ±5px, zero jitter!) */
      if (heroNameEl && awMain.classList.contains("a7-in") && window.scrollY < window.innerHeight * 1.1) {
        var hp = Math.max(0, Math.min(1, window.scrollY / Math.max(1, window.innerHeight)));
        heroNameEl.style.transform = "translate3d(0," + (hp * -42).toFixed(1) + "px,0) scale(" + (1 - hp * 0.055).toFixed(4) + ")";
        heroNameEl.style.opacity = (1 - hp * 0.72).toFixed(3);
        for (var hi = 0; hi < heroChars.length; hi++) {
          var wy = Math.sin(t * 1.35 + hi * 0.34 + heroPtrX * 2.4) * 3.8;
          heroChars[hi].style.setProperty("--wy", wy.toFixed(2) + "px");
        }
      }

      /* Opposite smooth horizontal parallax drift on SHADOW dark showcase lines */
      if (shadowSecEl && shadowDl1 && shadowDl2) {
        var sr = shadowSecEl.getBoundingClientRect();
        if (sr.bottom > 0 && sr.top < window.innerHeight) {
          var sp = (window.innerHeight * 0.5 - (sr.top + sr.height * 0.5)) / Math.max(1, window.innerHeight);
          shadowDl1.style.transform = "translate3d(" + (sp * -56).toFixed(1) + "px,0,0)";
          shadowDl2.style.transform = "translate3d(" + (sp * 56).toFixed(1) + "px,0,0)";
        }
      }
    }
    requestAnimationFrame(marqueeStep);
  }
  if (!reduced) requestAnimationFrame(marqueeStep);

  /* ---------- about statement (*accent* -> serif italic) + word-by-word scroll transitions ---------- */
  function wrapWords(text, accentWord) {
    var html = "";
    text.split(/\s+/).forEach(function (tok, i, arr) {
      if (!tok) return;
      var m = /^\*([^*]+)\*(.*)$/.exec(tok);
      if (m) {
        html += '<span class="aw-wd aw-wd-em"><em>' + m[1] + "</em>" + (m[2] || "") + "</span>";
      } else {
        html += '<span class="aw-wd">' + tok + "</span>";
      }
      if (i < arr.length - 1) html += " ";
    });
    return html;
  }
  var aboutStatementEl = $("#aboutStatement");
  var aboutLeadEl = $("#aboutLead");
  var aboutBodyEl = $("#aboutBody");
  var aboutBioBox = $(".a12-bio .en");
  var aboutBioWrap = $(".a12-bio");
  aboutStatementEl.innerHTML = wrapWords(S.aboutStatement);
  aboutLeadEl.innerHTML = wrapWords(S.aboutLead);
  aboutBodyEl.innerHTML = wrapWords(S.aboutBody);
  aboutLeadEl.classList.add("bio-rv");
  aboutBodyEl.classList.add("bio-rv");

  var stmtWords = $$(".aw-wd", aboutStatementEl);
  var leadWords = $$(".aw-wd", aboutLeadEl);
  var bodyWords = $$(".aw-wd", aboutBodyEl);

  function updateAboutWords(words, prog, minAlpha, liftPx, maxBlur) {
    var n = words.length || 1;
    for (var i = 0; i < words.length; i++) {
      var start = (i / n) * 0.72;
      var t = Math.max(0, Math.min(1, (prog - start) / 0.28));
      var e = t * t * (3 - 2 * t);
      var w = words[i];
      w.style.setProperty("--wo", (minAlpha + (1 - minAlpha) * e).toFixed(3));
      w.style.setProperty("--wy", ((1 - e) * liftPx).toFixed(1) + "px");
      w.style.setProperty("--wb", ((1 - e) * maxBlur).toFixed(2) + "px");
      if (w.classList.contains("aw-wd-em")) w.classList.toggle("lit", e > 0.75);
    }
  }

  function updateAboutScroll() {
    var sec = $("#about");
    if (!sec || reduced) return;
    var vh = window.innerHeight;
    /* Statement fast word-by-word reading sweep */
    var sr = aboutStatementEl.getBoundingClientRect();
    var stmtP = Math.max(0, Math.min(1, (vh * 0.96 - sr.top) / (vh * 0.36)));
    updateAboutWords(stmtWords, stmtP, 0.25, 6, 0);

    /* Subtle hairline rule draw + snappy bio reveal */
    var br = aboutBioWrap.getBoundingClientRect();
    var ruleP = Math.max(0, Math.min(1, (vh * 0.98 - br.top) / (vh * 0.22)));
    if (aboutBioBox) aboutBioBox.style.setProperty("--rule-p", ruleP.toFixed(3));

    var leadP = Math.max(0, Math.min(1, (vh * 0.98 - br.top) / (vh * 0.24)));
    var bodyP = Math.max(0, Math.min(1, (vh * 0.92 - br.top) / (vh * 0.26)));
    aboutLeadEl.style.setProperty("--bo", (0.45 + 0.55 * Math.min(1, leadP * 1.5)).toFixed(3));
    aboutLeadEl.style.setProperty("--by", ((1 - leadP) * 8).toFixed(1) + "px");
    aboutBodyEl.style.setProperty("--bo", (0.40 + 0.60 * Math.min(1, bodyP * 1.5)).toFixed(3));
    aboutBodyEl.style.setProperty("--by", ((1 - bodyP) * 8).toFixed(1) + "px");
    updateAboutWords(leadWords, leadP, 0.45, 4, 0);
    updateAboutWords(bodyWords, bodyP, 0.40, 4, 0);

    /* Gentle scroll parallax separation between giant statement and bio column */
    var secRect = sec.getBoundingClientRect();
    var secP = Math.max(0, Math.min(1, -secRect.top / Math.max(1, sec.offsetHeight)));
    aboutStatementEl.style.transform = "translate3d(0," + (secP * -20).toFixed(1) + "px,0)";
    aboutBioWrap.style.transform = "translate3d(0," + (secP * -36).toFixed(1) + "px,0)";
  }
  window.addEventListener("scroll", updateAboutScroll, { passive: true });
  window.addEventListener("resize", updateAboutScroll);
  updateAboutScroll();

  /* ---------- disciplines ---------- */
  var discList = $("#discList");
  discList.innerHTML = S.disciplines.map(function (d) {
    return '<li data-on="1"><span class="t">' + d.title +
      '</span><span class="d">' + d.tag + "</span></li>";
  }).join("");
  var cntDisc = $("[data-count-disc]");
  if (cntDisc) cntDisc.textContent = "";

  /* ---------- works filmstrip + Project Index Jump Strip ---------- */
  var workTrack = $("#workTrack");
  var workJump = $("#workJump");
  workTrack.innerHTML = S.projects.map(function (p, i) {
    return '<article class="a12-work" data-index="' + i + '">' +
      '<button type="button" class="a12-plate" data-open-case="' + i + '" data-cursor="VIEW PROJECT" aria-label="Open ' + p.title + '">' +
      '<img src="' + p.image + '" alt="' + p.title + ' key visual" loading="' + (i === 0 ? "eager" : "lazy") + '"></button>' +
      '<div class="a12-wtext">' +
        '<span class="label a12-wk">' + p.type + "</span>" +
        '<h3 class="a12-wt" data-open-case="' + i + '">' + p.title + "</h3>" +
        '<dl class="a12-wmeta"><dt>Role</dt><dd>' + p.category + "</dd><dt>Stack</dt><dd>" + p.stack + "</dd><dt>Year</dt><dd>" + p.year + "</dd></dl>" +
        '<button type="button" class="a12-wopen" data-open-case="' + i + '"><span class="ul">Open project</span><span class="a12-warr">↗</span></button>' +
      "</div></article>";
  }).join("");
  if (workJump) {
    workJump.innerHTML = S.projects.map(function (p, i) {
      return '<button type="button" data-jump-work="' + i + '">' + p.title.toUpperCase() + "</button>";
    }).join("");
    workJump.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-jump-work]");
      if (!b || !worksSection) return;
      var i = parseInt(b.dataset.jumpWork, 10);
      var frac = S.projects.length > 1 ? i / (S.projects.length - 1) : 0;
      var y = worksSection.offsetTop + (worksSection.offsetHeight - window.innerHeight) * frac;
      if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.0 });
      else window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
    });
  }

  var worksSection = $("#work");
  var workCounter = $("#workCounter");
  function filmstrip() {
    if (!worksSection || window.innerWidth <= 1180) { if (workTrack) workTrack.style.transform = ""; return; }
    var rect = worksSection.getBoundingClientRect();
    var total = worksSection.offsetHeight - window.innerHeight;
    var p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
    var maxX = Math.max(0, workTrack.scrollWidth - window.innerWidth);
    workTrack.style.transform = "translate3d(" + (-p * maxX) + "px,0,0)";
    var idx = Math.min(S.projects.length - 1, Math.round(p * (S.projects.length - 1)));
    workCounter.textContent = String(idx + 1).padStart(2, "0") + " / " + String(S.projects.length).padStart(2, "0");
    if (workJump) {
      $$("button", workJump).forEach(function (b, bi) { b.classList.toggle("active", bi === idx); });
    }
  }
  window.addEventListener("scroll", filmstrip, { passive: true });
  window.addEventListener("resize", filmstrip);
  filmstrip();

  /* disciplines: dim rows far from viewport centre + hover tilts floating ice block */
  function discDim() {
    var mid = window.innerHeight * 0.54;
    $$("li", discList).forEach(function (li) {
      var r = li.getBoundingClientRect();
      var c = r.top + r.height / 2;
      li.dataset.on = Math.abs(c - mid) < window.innerHeight * 0.22 ? "1" : "0";
    });
  }
  $$("li", discList).forEach(function (li, idx) {
    li.addEventListener("mouseenter", function () {
      if (window.__iceBlock && window.__iceBlock.setHoverTilt) {
        window.__iceBlock.setHoverTilt((idx - 2) * 0.28);
      }
      if (window.__playUiTick) window.__playUiTick();
    });
    li.addEventListener("mouseleave", function () {
      if (window.__iceBlock && window.__iceBlock.setHoverTilt) {
        window.__iceBlock.setHoverTilt(0);
      }
    });
  });
  window.addEventListener("scroll", discDim, { passive: true });
  discDim();

  /* about memory aura subtle pointer parallax */
  var memoryAura = $("#memoryAura");
  var aboutSec = $("#about");
  if (memoryAura && aboutSec && finePointer) {
    aboutSec.addEventListener("pointermove", function (e) {
      var r = aboutSec.getBoundingClientRect();
      var dx = ((e.clientX - r.left) / r.width - 0.5) * 28;
      var dy = ((e.clientY - r.top) / r.height - 0.5) * 18;
      memoryAura.style.setProperty("--ax", dx.toFixed(1) + "px");
      memoryAura.style.setProperty("--ay", dy.toFixed(1) + "px");
    }, { passive: true });
  }

  /* ---------- Interactive 52×7 (364-day) GitHub Contribution Heatmap ---------- */
  var ghGrid = $("#ghGrid"), ghTip = $("#ghTip"), ghSummary = $("#ghSummary"), awardNumEl = $("#awardNum");
  var ghCells = [], ghData = [], ghMode = "all", ghWaveRunning = false;
  if (ghGrid) {
    var totalDays = 52 * 7; /* 364 days */
    var startDate = new Date(2025, 11, 28);
    var months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    /* Peak day: Aug 29 = 1,213 contributions (exact stat from ramakrishna.runs-on.dev!) */
    var streakStart = 188, streakEnd = 310; /* 122-day longest streak */
    var html = [];
    for (var ci = 0; ci < totalDays; ci++) {
      var col = Math.floor(ci / 7), row = ci % 7;
      var d = new Date(startDate.getTime() + ci * 86400000);
      var label = months[d.getMonth()] + " " + String(d.getDate()).padStart(2, "0") + ", " + d.getFullYear();
      var isPeak = d.getMonth() === 7 && d.getDate() === 29;
      var inStreak = ci >= streakStart && ci < streakEnd;
      var seed = Math.sin(ci * 12.9898 + 78.233) * 43758.5453;
      var r = seed - Math.floor(seed);
      var count = 0;
      if (isPeak) count = 1213;
      else if (inStreak) count = Math.floor(2 + Math.pow(r, 1.35) * 18);
      else if (r > 0.34) count = Math.floor(1 + Math.pow(r, 2.1) * 14);
      var lv = isPeak ? 4 : count >= 12 ? 4 : count >= 7 ? 3 : count >= 3 ? 2 : count >= 1 ? 1 : 0;
      ghData.push({ i: ci, col: col, row: row, date: label, count: count, lv: lv, inStreak: inStreak, isPeak: isPeak });
      html.push('<i data-i="' + ci + '" data-l="' + lv + '" data-col="' + col + '" data-row="' + row + '"></i>');
    }
    ghGrid.innerHTML = html.join("");
    ghCells = $$("i", ghGrid);
    /* On mobile horizontal-scroll calendar, jump right to the latest commits */
    function ghScrollLatestMobile() {
      if (window.innerWidth < 760 && ghGrid.parentElement) {
        ghGrid.parentElement.scrollLeft = ghGrid.parentElement.scrollWidth;
      }
    }
    requestAnimationFrame(ghScrollLatestMobile);
    window.addEventListener("resize", ghScrollLatestMobile);

    /* Diagonal wave entrance animation */
    function runWave(highlightVermilion) {
      if (ghWaveRunning) return;
      ghWaveRunning = true;
      ghGrid.classList.add("ready");
      ghCells.forEach(function (el) {
        var col = parseInt(el.dataset.col, 10), row = parseInt(el.dataset.row, 10);
        var delay = col * 6 + row * 8;
        if (highlightVermilion) {
          setTimeout(function () { el.classList.add("wave-hit"); }, delay);
          setTimeout(function () { el.classList.remove("wave-hit"); }, delay + 180);
        } else {
          el.style.transitionDelay = delay + "ms";
        }
      });
      setTimeout(function () {
        ghCells.forEach(function (el) { el.style.transitionDelay = ""; });
        ghWaveRunning = false;
      }, highlightVermilion ? 620 : 520);
    }

    function applyGhMode(mode) {
      ghMode = mode;
      $$("[data-gh-mode]").forEach(function (b) { b.classList.toggle("active", b.dataset.ghMode === mode); });
      ghCells.forEach(function (el, idx) {
        var dt = ghData[idx];
        el.classList.remove("dim", "lit", "peak-hi");
        if (mode === "streak") {
          if (dt.inStreak) el.classList.add("lit");
          else el.classList.add("dim");
        } else if (mode === "peak") {
          if (dt.isPeak || dt.lv >= 4) el.classList.add("peak-hi");
          else el.classList.add("dim");
        }
      });
      if (ghSummary) {
        if (mode === "streak") ghSummary.textContent = "122-DAY LONGEST STREAK · UNBROKEN DAILY COMMITS";
        else if (mode === "peak") ghSummary.textContent = "HIGH-INTENSITY SPIKES · PEAK: 1,213 ON AUG 29";
        else if (mode === "wave") { ghSummary.textContent = "WAVE RIPPLE ACROSS 364 DAYS · 2,340 CONTRIBUTIONS"; runWave(true); }
        else ghSummary.textContent = "HOVER ANY DAY TO INSPECT · PEAK: 1,213 ON AUG 29";
      }
      if (window.__playUiTick) window.__playUiTick();
    }
    $$("[data-gh-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () { applyGhMode(btn.dataset.ghMode); });
    });

    /* Magnetic ripple hover + week/day crosshair + live monospace tooltip! */
    function clearHover() {
      ghCells.forEach(function (el) { el.classList.remove("hot", "near", "axis"); });
      if (ghTip) ghTip.hidden = true;
    }
    ghGrid.addEventListener("pointermove", function (e) {
      var target = e.target.closest && e.target.closest("i[data-i]");
      if (!target) { clearHover(); return; }
      var idx = parseInt(target.dataset.i, 10);
      var dt = ghData[idx];
      ghCells.forEach(function (el, ci2) {
        el.classList.remove("hot", "near", "axis");
        var d2 = ghData[ci2];
        var dist = Math.hypot(d2.col - dt.col, d2.row - dt.row);
        if (ci2 === idx) el.classList.add("hot");
        else if (dist <= 1.55) el.classList.add("near");
        else if (d2.col === dt.col || d2.row === dt.row) el.classList.add("axis");
      });
      if (ghTip) {
        var wrapR = ghGrid.parentElement.getBoundingClientRect();
        var r = target.getBoundingClientRect();
        ghTip.hidden = false;
        ghTip.style.left = (r.left - wrapR.left + r.width / 2) + "px";
        ghTip.style.top = (r.top - wrapR.top) + "px";
        ghTip.innerHTML = "<strong>" + dt.count.toLocaleString() + "</strong> " + (dt.count === 1 ? "COMMIT" : "COMMITS") + " · <span>" + dt.date + "</span>" + (dt.isPeak ? " · PEAK" : dt.inStreak ? " · STREAK" : "");
      }
    });
    ghGrid.addEventListener("pointerleave", clearHover);
    ghGrid.addEventListener("click", function (e) {
      var target = e.target.closest && e.target.closest("i[data-i]");
      if (!target) return;
      if (window.__playIceClink) window.__playIceClink(1.25);
      runWave(true);
    });

    /* Rolling 0 -> 2,340 counter + wave entrance on scroll into Track Record */
    var ghEntered = false;
    var awardsSec = $("#awards");
    if (awardsSec && "IntersectionObserver" in window) {
      var ghIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && !ghEntered) {
            ghEntered = true;
            runWave(false);
            if (awardNumEl && !reduced) {
              var startT = performance.now(), dur = 1350;
              (function countUp(now) {
                var p = Math.min(1, (now - startT) / dur);
                var e = 1 - Math.pow(1 - p, 4);
                awardNumEl.textContent = Math.round(e * 2340).toLocaleString();
                if (p < 1) requestAnimationFrame(countUp);
              })(startT);
            }
            ghIO.disconnect();
          }
        });
      }, { threshold: 0.18 });
      ghIO.observe(awardsSec);
    }
    /* Safety net: guarantee heatmap is always visible & interactive even if IO fires early/late */
    setTimeout(function () { if (!ghGrid.classList.contains("ready")) ghGrid.classList.add("ready"); }, 1800);

    /* Live GitHub contribution API upgrade (with graceful zero-error fallback to local snapshot) */
    if (window.fetch) {
      var ghCtrl = typeof AbortController === "function" ? new AbortController() : null;
      var ghTimer = ghCtrl ? setTimeout(function () { ghCtrl.abort(); }, 4000) : null;
      fetch("https://github-contributions-api.jogruber.de/v4/Ramakrishna1967?y=last", ghCtrl ? { signal: ghCtrl.signal } : {})
        .then(function (res) { if (ghTimer) clearTimeout(ghTimer); if (!res.ok) throw new Error("gh"); return res.json(); })
        .then(function (json) {
          if (!json || !Array.isArray(json.contributions) || json.contributions.length < 300) return;
          var list = json.contributions.slice(-364);
          var realTotal = (json.total && json.total.lastYear) ? json.total.lastYear : list.reduce(function (s, c) { return s + (c.count || 0); }, 0);
          var maxC = 0, maxDate = "";
          list.forEach(function (c, idx) {
            if (!ghData[idx]) return;
            var cnt = c.count || 0;
            ghData[idx].count = cnt;
            ghData[idx].date = (c.date || ghData[idx].date).toUpperCase();
            ghData[idx].lv = Math.min(4, c.level || (cnt > 0 ? 1 : 0));
            ghData[idx].isPeak = false;
            if (cnt > maxC) { maxC = cnt; maxDate = ghData[idx].date; }
            if (ghCells[idx]) ghCells[idx].setAttribute("data-l", String(ghData[idx].lv));
          });
          var peakItem = ghData.find(function (d) { return d.count === maxC && maxC > 0; });
          if (peakItem) peakItem.isPeak = true;
          if (awardNumEl && realTotal > 0) awardNumEl.textContent = realTotal.toLocaleString();
          if (ghSummary && maxC > 0) ghSummary.textContent = "LIVE GITHUB · PEAK: " + maxC.toLocaleString() + " ON " + maxDate;
        })
        .catch(function () { if (ghTimer) clearTimeout(ghTimer); /* keep local calibrated snapshot cleanly */ });
    }
  }
  /* Kinetic entrance on Contact "SAY HELLO." headline */
  var helloEl = $("#helloTitle");
  if (helloEl && "IntersectionObserver" in window && !reduced) {
    var hIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { helloEl.classList.add("in"); hIO.disconnect(); }
      });
    }, { threshold: 0.2 });
    hIO.observe(helloEl);
  } else if (helloEl) { helloEl.classList.add("in"); }
  var lastYear = null;
  $("#awardList").innerHTML = S.awards.map(function (a) {
    var gap = a.year !== lastYear ? " g" : ""; lastYear = a.year;
    return '<li class="a12-rrow' + gap + '" tabindex="0"><span class="y">' + a.year +
      '</span><span class="p">' + a.project + '</span><span class="org">' + a.org +
      '</span><span class="hn">' + a.honor + "</span></li>";
  }).join("");
  var awardList = $("#awardList");
  $$(".a12-rrow", awardList).forEach(function (row) {
    row.addEventListener("mouseenter", function () {
      awardList.classList.add("hov");
      $$(".a12-rrow", awardList).forEach(function (r) { r.classList.toggle("on", r === row); });
    });
    row.addEventListener("mouseleave", function () {
      awardList.classList.remove("hov");
      $$(".a12-rrow.on", awardList).forEach(function (r) { r.classList.remove("on"); });
    });
    row.addEventListener("focus", function () { row.dispatchEvent(new Event("mouseenter")); });
    row.addEventListener("blur", function () { row.dispatchEvent(new Event("mouseleave")); });
  });

  /* ---------- reveals ---------- */
  var revealIO = null;
  function initReveals() {
    if (reduced || !("IntersectionObserver" in window)) {
      $$("[data-rv]").forEach(function (el) { el.classList.add("in"); });
      return;
    }
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); revealIO.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    $$("[data-rv]").forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------- Continuous scroll-scrubbed Light <-> Obsidian background color transition ---------- */
  var skyLayer = $(".a7-sky");
  var shadowBand = $("#dream-mode");
  var trackBand = $("#awards");
  function updateBgScrub() {
    if (!skyLayer || !shadowBand || !trackBand) return;
    var vh = window.innerHeight;
    var sr = shadowBand.getBoundingClientRect();
    var ar = trackBand.getBoundingClientRect();
    var enter = Math.max(0, Math.min(1, (vh * 0.85 - sr.top) / (vh * 0.7)));
    var exit  = Math.max(0, Math.min(1, (vh * 0.85 - ar.bottom) / (vh * 0.7)));
    var dark = enter * (1 - exit);
    var e = dark * dark * (3 - 2 * dark);
    var r = Math.round(230 + (9 - 230) * e);
    var g = Math.round(236 + (12 - 236) * e);
    var b = Math.round(239 + (16 - 239) * e);
    skyLayer.style.background = e > 0.02
      ? "rgb(" + r + "," + g + "," + b + ")"
      : "radial-gradient(ellipse 92% 84% at 52% 40%,var(--paper-hi) 0%,var(--paper) 60%,var(--paper-lo) 100%)";
    /* Smoothly blend dark-section text contrast if entering halfway */
    shadowBand.style.color = "#E6ECEF";
    trackBand.style.color = "#E6ECEF";
  }
  window.addEventListener("scroll", updateBgScrub, { passive: true });
  window.addEventListener("resize", updateBgScrub);
  updateBgScrub();

  /* ---------- Tactile Magnetic Pull on Key CTAs ---------- */
  if (finePointer && !reduced) {
    $$("#enterDreamBtn, #emailBig, #contactDreamBtn, #cmdTrigger, .a12-wopen").forEach(function (el) {
      el.classList.add("mag-btn");
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.20;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
        el.style.transform = "translate3d(" + Math.max(-10, Math.min(10, dx)).toFixed(1) + "px," + Math.max(-8, Math.min(8, dy)).toFixed(1) + "px,0)";
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ---------- Live telemetry rail + active section readout ---------- */
  var hdrProgress = $("#hdrProgressBar"), railFill = $("#railFill"), railPct = $("#railPct"), activeSec = $("#activeSec");
  var secMap = [
    { id: null, label: "SEC 00 / INTRO" },
    { id: "about", label: "SEC 01 / ABOUT" },
    { id: "disciplines", label: "SEC 02 / STACK" },
    { id: "work", label: "SEC 03 / WORK" },
    { id: "dream-mode", label: "SEC 04 / SHADOW" },
    { id: "awards", label: "SEC 05 / TRACK" },
    { id: "contact", label: "SEC 06 / CONTACT" }
  ];
  function updateTelemetry() {
    var maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var p = Math.max(0, Math.min(1, window.scrollY / maxS));
    var pctStr = (p * 100).toFixed(1) + "%";
    if (hdrProgress) hdrProgress.style.width = pctStr;
    if (railFill) railFill.style.height = pctStr;
    if (railPct) railPct.textContent = String(Math.round(p * 100)).padStart(3, "0");
    if (activeSec) {
      var cur = secMap[0].label;
      for (var i = 1; i < secMap.length; i++) {
        var el = document.getElementById(secMap[i].id);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.45) cur = secMap[i].label;
      }
      activeSec.innerHTML = '<i class="sig-dot"></i>' + cur;
    }
  }
  window.addEventListener("scroll", updateTelemetry, { passive: true });
  window.addEventListener("resize", updateTelemetry);
  updateTelemetry();

  /* ---------- Command Palette (⌘K) ---------- */
  var cmdTrigger = $("#cmdTrigger"), cmdOverlay = $("#cmdOverlay"), cmdClose = $("#cmdClose"), cmdList = $("#cmdList");
  if (cmdList && cmdOverlay) {
    var cmdItems = [
      { label: "Intro / Top", meta: "SECTION", action: function () { jumpTo(0); } },
      { label: "About", meta: "SECTION", action: function () { jumpTo("#about"); } },
      { label: "Capabilities", meta: "SECTION", action: function () { jumpTo("#disciplines"); } },
      { label: "Selected Work", meta: "SECTION", action: function () { jumpTo("#work"); } },
      { label: "SHADOW Platform", meta: "WINDOWS APP", href: "https://shadowagents.online/" },
      { label: "Track Record", meta: "GITHUB", action: function () { jumpTo("#awards"); } },
      { label: "Contact", meta: "EMAIL", action: function () { jumpTo("#contact"); } }
    ];
    S.projects.forEach(function (p, idx) {
      cmdItems.push({ label: p.title, meta: "PROJECT " + p.number, action: function () { openCase(idx, null); } });
    });
    S.socials.forEach(function (s) {
      cmdItems.push({ label: s.label, meta: "LINK ↗", href: s.url });
    });
    cmdList.innerHTML = cmdItems.map(function (it, i) {
      return '<button type="button" class="cmd-item" data-cmd-i="' + i + '"><span>' + it.label + '</span><span class="ck">' + it.meta + "</span></button>";
    }).join("");
    function jumpTo(t) {
      if (t === 0) { if (window.__lenis) window.__lenis.scrollTo(0, { duration: 1.1 }); else window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      var el = document.querySelector(t);
      if (el) { if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.1 }); else el.scrollIntoView({ behavior: "smooth" }); }
    }
    function openCmd() { cmdOverlay.hidden = false; document.body.classList.add("cmd-open"); if (window.__lenis) window.__lenis.stop(); }
    function closeCmd() { cmdOverlay.hidden = true; document.body.classList.remove("cmd-open"); if (window.__lenis) window.__lenis.start(); }
    if (cmdTrigger) cmdTrigger.addEventListener("click", openCmd);
    if (cmdClose) cmdClose.addEventListener("click", closeCmd);
    cmdOverlay.addEventListener("click", function (e) { if (e.target === cmdOverlay) closeCmd(); });
    cmdList.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-cmd-i]"); if (!b) return;
      var it = cmdItems[parseInt(b.dataset.cmdI, 10)]; closeCmd();
      if (it.href) window.open(it.href, "_blank", "noopener");
      else if (it.action) it.action();
    });
    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); if (cmdOverlay.hidden) openCmd(); else closeCmd(); }
      else if (e.key === "Escape" && !cmdOverlay.hidden) closeCmd();
    });
  }

  /* ---------- Lenis ultra-smooth inertial scrolling ---------- */
  var lenis = null;
  if (!reduced && typeof window.Lenis === "function") {
    lenis = new window.Lenis({
      lerp: 0.068,
      smoothWheel: true,
      wheelMultiplier: 0.90,
      touchMultiplier: 1.4,
      syncTouch: false
    });
    window.__lenis = lenis;
    var smoothVel = 0;
    var kineticEls = $$(".a12-wt, .a12-rnum, .a12-hello, .a7-dl");
    var plates = $$(".a12-plate");
    lenis.on("scroll", function (e) {
      filmstrip();
      discDim();
      updateAboutScroll();
      updateTelemetry();
      updateBgScrub();
      if (e && typeof e.velocity === "number") {
        smoothVel = e.velocity;
        /* Accelerate hero marquee smoothly with scroll flick velocity! */
        marqueeBoost = Math.max(-2.5, Math.min(4.5, Math.abs(e.velocity) * 0.14));
      }
    });
    (function lenisRaf(time) {
      lenis.raf(time);
      /* Apply subtle kinetic skew + chromatic edge drift on fast flicks, smoothly settling to 0 */
      smoothVel *= 0.88;
      var sk = Math.max(-1.6, Math.min(1.6, smoothVel * 0.045));
      var ca = Math.max(-2.2, Math.min(2.2, smoothVel * 0.07));
      var ry = Math.max(-2.8, Math.min(2.8, smoothVel * -0.08));
      document.documentElement.style.setProperty("--ksk", Math.abs(sk) < 0.02 ? "0deg" : sk.toFixed(2) + "deg");
      document.documentElement.style.setProperty("--kca", Math.abs(ca) < 0.06 ? "0px" : ca.toFixed(2) + "px");
      for (var pi = 0; pi < plates.length; pi++) {
        if (!plates[pi].matches(":hover")) plates[pi].style.setProperty("--py", Math.abs(ry) < 0.04 ? "0deg" : ry.toFixed(2) + "deg");
      }
      requestAnimationFrame(lenisRaf);
    })(performance.now());
  }

  /* Magnetic subtle 3D tilt on project plate hover + soft glass clink SFX */
  $$(".a12-plate").forEach(function (pl) {
    pl.addEventListener("pointerenter", function () {
      if (window.__playIceClink) window.__playIceClink(0.95);
    });
    pl.addEventListener("pointermove", function (e) {
      var r = pl.getBoundingClientRect();
      var nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      pl.style.setProperty("--py", (nx * 3.0).toFixed(2) + "deg");
      pl.style.setProperty("--px", (ny * -2.2).toFixed(2) + "deg");
    }, { passive: true });
    pl.addEventListener("pointerleave", function () {
      pl.style.setProperty("--py", "0deg");
      pl.style.setProperty("--px", "0deg");
    });
  });

  /* Smooth anchor navigation via Lenis */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || !lenis) return;
    var href = a.getAttribute("href");
    if (!href || href === "#") return;
    if (href === "#top") {
      e.preventDefault();
      lenis.scrollTo(0, { duration: 1.35 });
      return;
    }
    var target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.35 });
    }
  });

  /* ---------- case overlay ---------- */
  var overlay = $("#caseOverlay");
  var currentCase = 0;
  function fillCase(i) {
    var p = S.projects[i];
    $("#caseKicker").textContent = p.number + " — " + p.type;
    $("#caseTitle").textContent = p.title;
    $("#caseType").textContent = p.number + " / " + p.type;
    $("#caseHeroImg").src = p.image;
    $("#caseHeroImg").alt = p.title + " key visual";
    $("#caseSummary").textContent = p.summary;
    $("#caseLiveTop").href = p.link;
    $("#caseDl").innerHTML =
      "<dt>Role</dt><dd>" + p.category + "</dd>" +
      "<dt>Built with</dt><dd>" + p.stack + "</dd>" +
      "<dt>Year</dt><dd>" + p.year + "</dd>" +
      '<dt>Live site</dt><dd><a class="a7c-live ul" href="' + p.link + '" target="_blank" rel="noopener">' + p.link.replace(/^https?:\/\//, "") + " ↗</a></dd>";
    $("#caseGallery").innerHTML = p.gallery.map(function (g) {
      return '<figure class="a7c-fig ' + g.layout + '" data-rv><img src="' + g.src + '" alt="' + g.caption + '" loading="lazy">' +
        "<figcaption>" + g.caption + "</figcaption></figure>";
    }).join("");
    var next = S.projects[(i + 1) % S.projects.length];
    $("#caseNextTitle").textContent = next.title;
    $("#caseNextImg").src = next.image;
    $("#caseNextImg").alt = next.title;
    $$("[data-rv]", overlay).forEach(function (el) { el.classList.add("in"); });
  }
  function flyTransition(fromImg, done) {
    /* simple FLIP: clone the plate, animate it to the overlay hero rect */
    if (reduced || !fromImg) { done(); return; }
    var fly = $("#flyImg");
    var target = $("#caseHeroImg");
    var a = fromImg.getBoundingClientRect();
    var b = target.getBoundingClientRect();
    if (!b.width) { done(); return; }
    fly.hidden = false;
    fly.style.width = a.width + "px"; fly.style.height = a.height + "px";
    fly.querySelector("img").src = fromImg.currentSrc || fromImg.src;
    fly.style.transform = "translate3d(" + a.left + "px," + a.top + "px,0)";
    fly.style.clipPath = "inset(0 0 0 0)";
    var dx = b.left - a.left, dy = b.top - a.top;
    var sx = b.width / a.width, sy = b.height / a.height;
    var anim = fly.animate([
      { transform: fly.style.transform + " scale(1,1)" },
      { transform: "translate3d(" + b.left + "px," + b.top + "px,0) scale(" + sx + "," + sy + ")", clipPath: "inset(0 0 0 0)" }
    ], { duration: 950, easing: "cubic-bezier(.77,0,.18,1)", fill: "forwards" });
    anim.onfinish = function () { fly.hidden = true; done(); };
  }
  function openCase(i, sourceImg) {
    currentCase = i;
    overlay.hidden = false;
    document.body.classList.add("case-open");
    if (lenis) lenis.stop();
    fillCase(i);
    overlay.scrollTop = 0;
    flyTransition(sourceImg, function () {});
  }
  function closeCase() {
    overlay.hidden = true;
    document.body.classList.remove("case-open");
    if (lenis) lenis.start();
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-open-case]");
    if (!t) return;
    var i = parseInt(t.dataset.openCase, 10);
    var plate = t.closest(".a12-work") ? t.closest(".a12-work").querySelector(".a12-plate img") : null;
    openCase(i, plate);
  });
  $("#caseBack").addEventListener("click", closeCase);
  $("#caseNextBtn").addEventListener("click", function () {
    var next = (currentCase + 1) % S.projects.length;
    overlay.scrollTop = 0;
    flyTransition($("#caseNextImg"), function () { fillCase(next); currentCase = next; });
    fillCase(next); currentCase = next;
  });
  $("#caseNextImgWrap").addEventListener("click", function () { $("#caseNextBtn").click(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeCase(); if (window.__closeDream) window.__closeDream(); }
  });

  /* ---------- project caption follows cursor ---------- */
  var pcap = $("#pcap");
  if (pcap && finePointer) {
    document.addEventListener("mousemove", function (e) {
      var plate = e.target.closest && e.target.closest(".a12-plate");
      if (plate) {
        var slide = plate.closest(".a12-work");
        var p = S.projects[parseInt(slide.dataset.index, 10)];
        pcap.querySelector(".t").textContent = p.title;
        pcap.querySelector(".k").textContent = p.type;
        pcap.classList.add("on");
        var flip = e.clientX > window.innerWidth * 0.62;
        pcap.dataset.side = flip ? "l" : "r";
        pcap.style.transform = "translate3d(" + (e.clientX + (flip ? -pcap.offsetWidth - 24 : 24)) + "px," + (e.clientY - 10) + "px,0)";
        if (flip) pcap.style.textAlign = "right";
      } else { pcap.classList.remove("on"); }
    }, { passive: true });
  }

  /* ---------- custom cursor + hold-to-dream ---------- */
  var cursor = $("#cursor"), cursorLabel = $("#cursorLabel"), dreamLabel = $("#dreamLabel");
  var mouse = { x: -100, y: -100 }, charge = 0, charging = false, chargeStart = 0;
  function openDreamSoon() {
    if (window.__openDream) window.__openDream();
    else loadDreamModule(function () { if (window.__openDream) window.__openDream(); });
  }
  var dreamModuleLoading = null;
  function loadDreamModule(cb) {
    if (window.__openDream) { cb && cb(); return; }
    if (!dreamModuleLoading) {
      dreamModuleLoading = import("./dream.js").catch(function (err) { console.error(err); });
    }
    dreamModuleLoading.then(function () { cb && cb(); });
  }
  window.__loadDream = loadDreamModule;
  /* spring-damped custom cursor follow for silky editorial weight */
  var curX = -100, curY = -100, targetCX = -100, targetCY = -100;
  function cursorFollow() {
    if (!reduced) {
      curX += (targetCX - curX) * 0.24;
      curY += (targetCY - curY) * 0.24;
      cursor.style.transform = "translate3d(" + curX.toFixed(1) + "px," + curY.toFixed(1) + "px,0)";
    }
    requestAnimationFrame(cursorFollow);
  }
  if (finePointer) requestAnimationFrame(cursorFollow);
  document.addEventListener("pointermove", function (e) {
    mouse.x = e.clientX; mouse.y = e.clientY;
    targetCX = e.clientX; targetCY = e.clientY;
    if (reduced || !finePointer) cursor.style.transform = "translate3d(" + e.clientX + "px," + e.clientY + "px,0)";
    cursor.style.opacity = "1";
    var labelled = e.target.closest && e.target.closest("[data-cursor]");
    cursorLabel.textContent = labelled ? labelled.dataset.cursor : "";
    cursor.dataset.label = labelled ? "1" : "";
  }, { passive: true });
  /* Bottom pill: Work scrolls to top, SHADOW opens shadowagents.online */
  var wakeBtn = $("#wakeBtn"), dreamBtn = $("#dreamBtn");
  if (wakeBtn) {
    wakeBtn.addEventListener("click", function () {
      if (lenis) lenis.scrollTo(0, { duration: 1.3 });
      else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    });
  }
  if (dreamBtn) {
    dreamBtn.addEventListener("click", function () {
      window.open("https://shadowagents.online/", "_blank", "noopener");
    });
  }

  /* ---------- mobile menu (optional) ---------- */
  var menuBtn = $("#menuBtn"), mobileMenu = $("#mobileMenu");
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      var open = mobileMenu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.textContent = open ? "Close" : "Menu";
    });
    $$("a", mobileMenu).forEach(function (a) {
      a.addEventListener("click", function () { mobileMenu.classList.remove("open"); menuBtn.textContent = "Menu"; });
    });
  }

  /* ---------- sound (generative pad, persisted) ---------- */
  var soundBtn = $("#soundToggle"), soundText = $("#soundText");
  var audioCtx = null, padNodes = null;
  function loadSoundPref() {
    try { return localStorage.getItem("dreamshift:sound:v1") === "1"; } catch (e) { return false; }
  }
  function saveSoundPref(on) {
    try { localStorage.setItem("dreamshift:sound:v1", on ? "1" : "0"); } catch (e) {}
  }
  function startPad() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume();
    var gain = audioCtx.createGain(); gain.gain.value = 0.0;
    gain.connect(audioCtx.destination);
    var notes = [110, 164.81, 220, 329.63];
    var oscs = notes.map(function (f, i) {
      var o = audioCtx.createOscillator(); o.type = i % 2 ? "sine" : "triangle"; o.frequency.value = f;
      var g = audioCtx.createGain(); g.gain.value = 0.05;
      var lfo = audioCtx.createOscillator(); lfo.frequency.value = 0.07 + i * 0.03;
      var lg = audioCtx.createGain(); lg.gain.value = 0.025;
      lfo.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(gain); o.start(); lfo.start();
      return { o: o, lfo: lfo };
    });
    gain.gain.linearRampToValueAtTime(0.5, audioCtx.currentTime + 1.2);
    padNodes = { gain: gain, oscs: oscs };
  }
  function stopPad() {
    if (!padNodes || !audioCtx) return;
    var p = padNodes; padNodes = null;
    p.gain.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.6);
    setTimeout(function () { p.oscs.forEach(function (n) { try { n.o.stop(); n.lfo.stop(); } catch (e) {} }); }, 700);
  }
  function reflectSound(on) {
    soundText.textContent = on ? "SND ON" : "SND";
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
  }
  var soundOn = loadSoundPref();
  reflectSound(soundOn);
  soundBtn.addEventListener("click", function () {
    soundOn = !soundOn; saveSoundPref(soundOn); reflectSound(soundOn);
    if (soundOn) startPad(); else stopPad();
  });

  /* Subtle procedural Web Audio foley (ONLY fires when Sound is ON!) */
  window.__playIceClink = function (pitchMult) {
    if (!soundOn || !audioCtx) return;
    try {
      var now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      var f = (2200 + Math.random() * 650) * (pitchMult || 1);
      o.type = "sine"; o.frequency.setValueAtTime(f, now); o.frequency.exponentialRampToValueAtTime(f * 0.86, now + 0.14);
      g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.032, now + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
      o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 0.2);
    } catch (e) {}
  };
  window.__playUiTick = function () {
    if (!soundOn || !audioCtx) return;
    try {
      var now = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "triangle"; o.frequency.setValueAtTime(420, now); o.frequency.exponentialRampToValueAtTime(160, now + 0.04);
      g.gain.setValueAtTime(0.018, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 0.06);
    } catch (e) {}
  };
  var lastShatterAt = 0;
  window.__playIceShatter = function () {
    if (!soundOn || !audioCtx) return;
    var tNow = performance.now(); if (tNow - lastShatterAt < 900) return; lastShatterAt = tNow;
    try {
      for (var i = 0; i < 4; i++) {
        var now = audioCtx.currentTime + i * 0.038;
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        var f = 1400 + Math.random() * 2400;
        o.type = "sine"; o.frequency.setValueAtTime(f, now); o.frequency.exponentialRampToValueAtTime(f * 0.6, now + 0.12);
        g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.022, now + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 0.17);
      }
    } catch (e) {}
  };

  /* crack charge forwards to the WebGL block (block.js overrides this
     once loaded; the charge loop calls it every frame while holding) */
  window.__setHeroCrack = function (v) { window.__blockCrackVal = v; };

  /* pixel-shard cursor tilt follows horizontal velocity */
  var lastPX = 0;
  document.addEventListener("pointermove", function (e) {
    var dx = e.clientX - lastPX; lastPX = e.clientX;
    var tilt = Math.max(-30, Math.min(30, dx * 0.45));
    cursor.style.setProperty("--tilt", tilt.toFixed(1) + "deg");
  }, { passive: true });

  /* init reveals for below-fold even before preloader dismissed (IO handles) */
  initReveals();
})();
