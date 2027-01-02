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
  var copyEmailBtn = $("#copyEmailBtn");
  var copyTimer = null;
  function copyEmail() {
    var addr = S.email || "krish@shadowagents.online";
    function markCopied() {
      if (!copyEmailBtn) return;
      copyEmailBtn.classList.add("is-copied");
      if (window.__playUiTick) window.__playUiTick();
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(function () { copyEmailBtn.classList.remove("is-copied"); }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(addr).then(markCopied).catch(function () { fallbackCopy(addr, markCopied); });
    } else {
      fallbackCopy(addr, markCopied);
    }
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.cssText = "position:fixed;opacity:0;left:-9999px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta); done();
  }
  if (copyEmailBtn) copyEmailBtn.addEventListener("click", copyEmail);
  var heroX = $("#heroX");
  var star = S.socials && S.socials[0];
  if (heroX && star) heroX.href = star.url;
  var lab = (S.projects[0] && S.projects[0].link) || "#";
  ["labLink", "labLinkM"].forEach(function (id) { var a = document.getElementById(id); if (a) a.href = lab; });
  $("#yearNow").textContent = new Date().getFullYear();
  $("#socialList").innerHTML = (S.socials || []).map(function (s) {
    return '<a class="label ul" style="display:block;width:max-content;margin-bottom:8px" href="' + s.url + '" target="_blank" rel="noopener">' + s.label + " ↗</a>";
  }).join("");

  /* ---------- clock ---------- */
  var clockEl = $("#localTime");
  function tickClock() {
    var d = new Date();
    var hh = String(d.getHours()).padStart(2, "0");
    var mm = String(d.getMinutes()).padStart(2, "0");
    var ss = String(d.getSeconds()).padStart(2, "0");
    if (clockEl) clockEl.textContent = hh + ":" + mm + ":" + ss;
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- preloader ---------- */
  var pre = $("#preloader"), preCount = $("#preCount"), preEnter = $("#preEnter");
  var entered = false;
  function enterSite() {
    if (entered) return; entered = true;
    pre.classList.add("done");
    awMain.classList.add("a7-in");
    document.body.classList.remove("a10-hold");
    setTimeout(function () { pre.remove(); }, 300);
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
      n = Math.min(100, n + Math.random() * 22 + 10);
      preCount.textContent = String(Math.floor(n)).padStart(3, "0");
      if (n >= 100) { clearInterval(iv); preCount.textContent = "100"; preEnter.classList.add("ready"); }
    }, 12);
  } else { preCount.textContent = "100"; preEnter.classList.add("ready"); }
  preEnter.addEventListener("click", enterSite);
  pre.addEventListener("click", enterSite);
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
  var marqueeX = 0;
  function marqueeStep() {
    if (!reduced && track && track.children.length > 1 && !document.hidden) {
      var half = track.children[0].offsetWidth + track.children[0].getBoundingClientRect().width * 0;
      var w = track.children[0].getBoundingClientRect().width;
      marqueeX -= 0.35 + Math.min(6, Math.abs(window.__scrollVel || 0) * 0.45);
      if (w > 0 && -marqueeX >= w) marqueeX += w;
      track.style.transform = "translate3d(" + marqueeX + "px,0,0)";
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
    /* Statement word-by-word reading sweep */
    var sr = aboutStatementEl.getBoundingClientRect();
    var stmtP = Math.max(0, Math.min(1, (vh * 0.92 - sr.top) / (vh * 0.62)));
    updateAboutWords(stmtWords, stmtP, 0.16, 10, 2.2);

    /* Subtle hairline rule draw + bio paragraphs progressive word reveal */
    var br = aboutBioWrap.getBoundingClientRect();
    var ruleP = Math.max(0, Math.min(1, (vh * 0.94 - br.top) / (vh * 0.36)));
    if (aboutBioBox) aboutBioBox.style.setProperty("--rule-p", ruleP.toFixed(3));

    var leadP = Math.max(0, Math.min(1, (vh * 0.92 - br.top) / (vh * 0.44)));
    var bodyP = Math.max(0, Math.min(1, (vh * 0.80 - br.top) / (vh * 0.48)));
    aboutLeadEl.style.setProperty("--bo", (0.2 + 0.8 * Math.min(1, leadP * 1.4)).toFixed(3));
    aboutLeadEl.style.setProperty("--by", ((1 - leadP) * 14).toFixed(1) + "px");
    aboutLeadEl.style.setProperty("--bb", ((1 - leadP) * 2).toFixed(2) + "px");
    aboutBodyEl.style.setProperty("--bo", (0.14 + 0.86 * Math.min(1, bodyP * 1.4)).toFixed(3));
    aboutBodyEl.style.setProperty("--by", ((1 - bodyP) * 18).toFixed(1) + "px");
    aboutBodyEl.style.setProperty("--bb", ((1 - bodyP) * 2.4).toFixed(2) + "px");
    updateAboutWords(leadWords, leadP, 0.22, 8, 1.4);
    updateAboutWords(bodyWords, bodyP, 0.18, 8, 1.6);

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
    return '<li data-on="1"><span class="n label">(' + d.n + ')</span><span class="t">' + d.title +
      '</span><span class="d">' + d.tag + "</span></li>";
  }).join("");
  $("[data-count-disc]").textContent = String(S.disciplines.length).padStart(2, "0");

  /* ---------- works filmstrip ---------- */
  var workTrack = $("#workTrack");
  workTrack.innerHTML = S.projects.map(function (p, i) {
    var next = S.projects[i + 1];
    var ghost = next ? '<figure class="a13b-g a13b-g1" aria-hidden="true"><span class="a13b-gimg"><img src="' + next.image + '" alt="" loading="lazy"></span></figure>' : "";
    return '<article class="a12-work" data-index="' + i + '">' +
      '<button type="button" class="a12-plate" data-open-case="' + i + '" data-cursor="View project" aria-label="Open ' + p.title + '">' +
      '<img src="' + p.image + '" alt="' + p.title + ' key visual" loading="' + (i === 0 ? "eager" : "lazy") + '"><i class="a12-sheen" aria-hidden="true"></i></button>' +
      ghost +
      '<div class="a12-wtext">' +
        '<span class="label a12-wk">' + p.number + " — " + p.type + "</span>" +
        '<h3 class="a12-wt" data-open-case="' + i + '">' + p.title + "</h3>" +
        '<dl class="a12-wmeta"><dt>Role</dt><dd>' + p.category + "</dd><dt>Year</dt><dd>" + p.year + "</dd></dl>" +
        '<button type="button" class="a12-wopen" data-open-case="' + i + '"><span class="ul">Open project</span><span class="a12-warr">↗</span></button>' +
      "</div></article>";
  }).join("");

  var worksSection = $("#work");
  var workCounter = $("#workCounter");
  var workSlides = $$(".a12-work", workTrack);
  function filmstrip() {
    if (!worksSection || window.innerWidth <= 1180) {
      if (workTrack) workTrack.style.transform = "";
      workSlides.forEach(function (sl) {
        var wt = sl.querySelector(".a12-wtext"); if (wt) wt.style.transform = "";
      });
      return;
    }
    var rect = worksSection.getBoundingClientRect();
    var total = worksSection.offsetHeight - window.innerHeight;
    var p = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
    var maxX = Math.max(0, workTrack.scrollWidth - window.innerWidth);
    var offsetX = -p * maxX;
    workTrack.style.transform = "translate3d(" + offsetX + "px,0,0)";
    var vw = window.innerWidth;
    for (var si = 0; si < workSlides.length; si++) {
      var rel = (si * vw + offsetX) / vw; /* 0 = centered in viewport */
      var wt = workSlides[si].querySelector(".a12-wtext");
      if (wt) wt.style.transform = "translate3d(" + (Math.max(-1.2, Math.min(1.2, rel)) * 46).toFixed(1) + "px,0,0)";
    }
    var idx = Math.min(S.projects.length - 1, Math.round(p * (S.projects.length - 1)));
    workCounter.textContent = String(idx + 1).padStart(2, "0") + " / " + String(S.projects.length).padStart(2, "0");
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

  /* ---------- awards ---------- */
  var awardNum = $("#awardNum");
  awardNum.innerHTML = "<span>" + String(S.awards.length).padStart(2, "0") + "</span>";
  /* count-up when the awards number scrolls into view */
  if (!reduced && "IntersectionObserver" in window) {
    var awardCounted = false;
    var awardIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || awardCounted) return;
        awardCounted = true;
        var targetCount = S.awards.length, countStart = performance.now();
        (function countTick(now) {
          var p = Math.min(1, (now - countStart) / 1200);
          var v = Math.round(targetCount * (1 - Math.pow(1 - p, 3)));
          awardNum.innerHTML = "<span>" + String(v).padStart(2, "0") + "</span>";
          if (p < 1) requestAnimationFrame(countTick);
        })(countStart);
        awardIO.disconnect();
      });
    }, { threshold: 0.35 });
    awardIO.observe(awardNum);
  }
  var lastYear = null;
  $("#awardList").innerHTML = S.awards.map(function (a) {
    var gap = a.year !== lastYear ? " g" : ""; lastYear = a.year;
    return '<li class="a12-rrow' + gap + '" tabindex="0"><span class="y">' + a.year +
      '</span><span class="p">' + a.project + '</span><span class="org">' + a.org +
      '</span><span class="hn">' + a.honor + "</span></li>";
  }).join("");
  var awardList = $("#awardList");
  var awardPreview = $("#awardPreview");
  var apImg = awardPreview ? awardPreview.querySelector("img") : null;
  var apTxt = awardPreview ? awardPreview.querySelector("span") : null;
  var apTX = 0, apTY = 0, apX = 0, apY = 0, apOpen = false;
  function findProjectForAward(projName) {
    var needle = String(projName || "").toLowerCase().trim();
    for (var i = 0; i < S.projects.length; i++) {
      if (S.projects[i].title.toLowerCase() === needle) return S.projects[i];
    }
    return null;
  }
  if (awardPreview && finePointer && !reduced) {
    (function apTick() {
      if (apOpen) {
        apX += (apTX - apX) * 0.16;
        apY += (apTY - apY) * 0.16;
        awardPreview.style.setProperty("--ax", apX.toFixed(1) + "px");
        awardPreview.style.setProperty("--ay", apY.toFixed(1) + "px");
      }
      requestAnimationFrame(apTick);
    })();
  }
  $$(".a12-rrow", awardList).forEach(function (row) {
    var pNameEl = row.querySelector(".p");
    var proj = pNameEl ? findProjectForAward(pNameEl.textContent) : null;
    row.addEventListener("mouseenter", function (e) {
      awardList.classList.add("hov");
      $$(".a12-rrow", awardList).forEach(function (r) { r.classList.toggle("on", r === row); });
      if (awardPreview && proj && finePointer && apImg && apTxt) {
        apImg.src = proj.image;
        apTxt.textContent = proj.title + " · " + proj.year + " · " + proj.type;
        var rr = row.getBoundingClientRect();
        var cx = typeof e.clientX === "number" ? e.clientX : rr.left + Math.min(rr.width * 0.45, 220);
        var cy = typeof e.clientY === "number" ? e.clientY : rr.top + rr.height * 0.5;
        apTX = Math.min(window.innerWidth - 260, cx + 24);
        apTY = Math.max(24, Math.min(window.innerHeight - 190, cy - 82));
        if (!apOpen) { apX = apTX; apY = apTY; }
        apOpen = true;
        awardPreview.classList.add("on");
      }
    });
    row.addEventListener("mousemove", function (e) {
      if (!apOpen) return;
      var maxLeft = window.innerWidth - 260;
      apTX = Math.min(maxLeft, e.clientX + 24);
      apTY = Math.max(24, Math.min(window.innerHeight - 190, e.clientY - 82));
    }, { passive: true });
    row.addEventListener("mouseleave", function () {
      awardList.classList.remove("hov");
      $$(".a12-rrow.on", awardList).forEach(function (r) { r.classList.remove("on"); });
      if (awardPreview) { apOpen = false; awardPreview.classList.remove("on"); }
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

  /* ---------- Lenis heavy ultra-smooth inertial scrolling ---------- */
  var lenis = null;
  if (!reduced && typeof window.Lenis === "function") {
    lenis = new window.Lenis({
      lerp: 0.048,
      smoothWheel: true,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.35,
      syncTouch: true,
      syncTouchLerp: 0.065,
      infinite: false
    });
    window.__lenis = lenis;
    window.__lenisScrollY = window.scrollY;
    var smoothVel = 0;
    var plates = $$(".a12-plate");
    lenis.on("scroll", function (e) {
      if (e && typeof e.scroll === "number") window.__lenisScrollY = e.scroll;
      if (e && typeof e.velocity === "number") smoothVel = e.velocity;
    });
    (function lenisRaf(time) {
      lenis.raf(time);
      /* Drive every scroll-linked visual directly from Lenis's damped sub-pixel state */
      window.__lenisScrollY = typeof lenis.scroll === "number" ? lenis.scroll : window.scrollY;
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      document.documentElement.style.setProperty("--sp", Math.max(0, Math.min(1, window.__lenisScrollY / maxScroll)).toFixed(4));
      /* Cinema hero depth parallax + #2 room temperature shift approaching SHADOW */
      var heroP = Math.max(0, Math.min(1, window.__lenisScrollY / Math.max(1, window.innerHeight * 0.92)));
      document.documentElement.style.setProperty("--hero-y", (heroP * -72).toFixed(1) + "px");
      document.documentElement.style.setProperty("--hero-s", (1 + heroP * 0.085).toFixed(4));
      document.documentElement.style.setProperty("--hero-o", Math.max(0, 1 - heroP * 1.15).toFixed(3));
      var dmEl = document.getElementById("dream-mode");
      if (dmEl) {
        var dr = dmEl.getBoundingClientRect();
        var temp = dr.top > 0 ? Math.max(0, Math.min(1, 1 - dr.top / (window.innerHeight * 1.8))) : Math.max(0, Math.min(1, (dr.bottom + window.innerHeight * 0.8) / (window.innerHeight * 1.6)));
        document.documentElement.style.setProperty("--temp", temp.toFixed(3));
      }
      filmstrip();
      discDim();
      updateAboutScroll();
      /* Silky velocity decay for kinetic skew + chromatic drift + card perspective tilt */
      smoothVel *= 0.90;
      window.__scrollVel = smoothVel;
      var sk = Math.max(-1.8, Math.min(1.8, smoothVel * 0.048));
      var ca = Math.max(-2.4, Math.min(2.4, smoothVel * 0.075));
      var ry = Math.max(-3.0, Math.min(3.0, smoothVel * -0.085));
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
      pl.style.setProperty("--mx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
      pl.style.setProperty("--my", (((e.clientY - r.top) / r.height) * 100).toFixed(1) + "%");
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
      lenis.scrollTo(0, { duration: 1.85 });
      return;
    }
    var target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      lenis.scrollTo(target, { duration: 1.85 });
    }
  });

  /* Magnetic pull on header links + bottom pill buttons (spring back on leave) */
  if (!reduced && finePointer) {
    $$(".site-header a, .wake-pill button").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var mx = e.clientX - (r.left + r.width / 2);
        var my = e.clientY - (r.top + r.height / 2);
        el.style.transition = "transform .18s ease-out";
        el.style.transform = "translate3d(" + (mx * 0.18).toFixed(1) + "px," + (my * 0.3).toFixed(1) + "px,0)";
      }, { passive: true });
      el.addEventListener("pointerleave", function () {
        el.style.transition = "transform .5s cubic-bezier(.19,1,.22,1)";
        el.style.transform = "";
      });
    });
  }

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
    if (e.key === "Escape") { closeCase(); if (window.__closeDream) window.__closeDream(); return; }
    if (!overlay.hidden && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      var step = e.key === "ArrowRight" ? 1 : -1;
      var nextIdx = (currentCase + step + S.projects.length) % S.projects.length;
      currentCase = nextIdx;
      overlay.scrollTop = 0;
      fillCase(nextIdx);
      if (window.__playUiTick) window.__playUiTick();
    }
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
  var tiltVel = 0;
  function cursorFollow() {
    if (!reduced) {
      curX += (targetCX - curX) * 0.45;
      curY += (targetCY - curY) * 0.45;
      if (Math.abs(targetCX - curX) < 0.6) curX = targetCX;
      if (Math.abs(targetCY - curY) < 0.6) curY = targetCY;
      cursor.style.transform = "translate3d(" + curX.toFixed(1) + "px," + curY.toFixed(1) + "px,0)";
      tiltVel *= 0.85;
      cursor.style.setProperty("--tilt", (Math.abs(tiltVel) < 0.05 ? 0 : tiltVel).toFixed(1) + "deg");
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
    var link = e.target.closest && e.target.closest("a,button");
    var bigType = e.target.closest && e.target.closest(".a12-name, .a12-say, .a12-dl .t, .a12-rnum, .a12-hello, .a7-dl");
    cursor.dataset.mode = labelled ? "lens" : (bigType && !link ? "glass" : "");
    cursor.style.setProperty("--cs", labelled ? "8.64" : link ? "2.6" : "1");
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

  /* ---------- mobile menu ---------- */
  var menuBtn = $("#menuBtn"), mobileMenu = $("#mobileMenu");
  menuBtn.addEventListener("click", function () {
    var open = mobileMenu.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.textContent = open ? "Close" : "Menu";
  });
  $$("a", mobileMenu).forEach(function (a) {
    a.addEventListener("click", function () { mobileMenu.classList.remove("open"); menuBtn.textContent = "Menu"; });
  });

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
    if (!soundBtn || !soundText) return;
    soundText.textContent = on ? "Sound on" : "Sound off";
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
  }
  var soundOn = loadSoundPref();
  reflectSound(soundOn);
  if (soundBtn) soundBtn.addEventListener("click", function () {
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
    tiltVel = tilt;
  }, { passive: true });

  /* init reveals for below-fold even before preloader dismissed (IO handles) */
  initReveals();
})();
