/* Redesign interactions: navbar, hero, footer. No dependencies. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, r) {
    return (r || document).querySelector(s);
  };
  var $$ = function (s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };

  /* ------------------------------ theme toggle --------------------------- */
  var themeBtn = $("#rd-theme");
  var root = document.documentElement;
  var themeMeta = $('meta[name="theme-color"]');
  var paintTheme = function (t) {
    root.setAttribute("data-theme", t);
    if (themeMeta) themeMeta.setAttribute("content", t === "dark" ? "#11111b" : "#f6f4ee");
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }
  };
  paintTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try { localStorage.setItem("rd-theme", next); } catch (e) {}
      if (document.startViewTransition && !reduce) {
        var r = themeBtn.getBoundingClientRect();
        var x = r.left + r.width / 2, y = r.top + r.height / 2;
        var rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        var vt = document.startViewTransition(function () { paintTheme(next); });
        vt.ready.then(function () {
          root.animate(
            { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + rad + "px at " + x + "px " + y + "px)"] },
            { duration: 750, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
          );
        }).catch(function () {});
      } else {
        root.classList.add("rd-theme-fade");
        paintTheme(next);
        setTimeout(function () { root.classList.remove("rd-theme-fade"); }, 600);
      }
    });
  }

  /* ------------------------------ navbar -------------------------------- */
  var wrap = $(".rd-nav-wrap");
  var linksUl = $(".rd-links");
  var pill = $(".rd-pill");
  var links = $$(".rd-links a");
  var sheet = $(".rd-sheet");
  var burger = $(".rd-burger");
  var activeLink = null;

  function movePill(a) {
    if (!pill || !a) {
      if (pill) pill.style.opacity = 0;
      return;
    }
    pill.style.opacity = 1;
    pill.style.width = a.offsetWidth + "px";
    pill.style.transform = "translateX(" + a.offsetLeft + "px)";
  }
  function setActive(id) {
    activeLink = null;
    links.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("is-active", on);
      if (on) activeLink = a;
    });
    movePill(activeLink);
  }
  links.forEach(function (a) {
    a.addEventListener("mouseenter", function () {
      movePill(a);
    });
  });
  if (linksUl)
    linksUl.addEventListener("mouseleave", function () {
      movePill(activeLink);
    });
  window.addEventListener("resize", function () {
    movePill(activeLink);
  });

  var spyIds = ["projects", "services", "ex", "about"];
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (wrap) wrap.classList.toggle("is-scrolled", y > 40);
    var current = "";
    spyIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4)
        current = id;
    });
    if (current !== onScroll.last) {
      onScroll.last = current;
      setActive(current);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function toggleSheet(open) {
    if (!sheet || !burger) return;
    var on = typeof open === "boolean" ? open : !sheet.classList.contains("is-open");
    sheet.classList.toggle("is-open", on);
    burger.setAttribute("aria-expanded", on ? "true" : "false");
    sheet.setAttribute("aria-hidden", on ? "false" : "true");
    document.body.classList.toggle("rd-lock", on);
  }
  if (burger) burger.addEventListener("click", function () { toggleSheet(); });
  $$(".rd-sheet a").forEach(function (a) {
    a.addEventListener("click", function () { toggleSheet(false); });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") toggleSheet(false);
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 860) toggleSheet(false);
  });

  /* ----------------------------- background sound ------------------------ */
  var soundBtn = $("#rd-sound");
  if (soundBtn) {
    var track = null, fadeRaf = 0, wantOn = false;
    var targetVol = parseFloat(soundBtn.getAttribute("data-volume")) || 0.35;
    var store = {
      get: function () { try { return localStorage.getItem("rd-sound"); } catch (e) { return null; } },
      set: function (v) { try { localStorage.setItem("rd-sound", v); } catch (e) {} },
    };
    var paintSound = function (on) {
      soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
      soundBtn.setAttribute("aria-label", on ? "Pause background music" : "Play background music");
      soundBtn.classList.add("is-used");
    };
    var fadeTo = function (to, ms, done) {
      cancelAnimationFrame(fadeRaf);
      var from = track.volume, t0 = null;
      var step = function (t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / ms, 1);
        track.volume = Math.max(0, Math.min(1, from + (to - from) * p));
        if (p < 1) fadeRaf = requestAnimationFrame(step);
        else if (done) done();
      };
      fadeRaf = requestAnimationFrame(step);
    };
    var soundOn = function () {
      if (!track) {
        track = new Audio(soundBtn.getAttribute("data-src"));
        track.loop = true;
        track.preload = "auto";
        track.volume = 0;
      }
      wantOn = true;
      var p = track.play();
      var ok = function () {
        if (!wantOn) return;
        paintSound(true);
        store.set("on");
        fadeTo(targetVol, 1400);
      };
      if (p && p.then) {
        p.then(ok, function () {
          wantOn = false;
          paintSound(false);
          showToast("Couldn't play the music file");
        });
      } else { ok(); }
    };
    var soundOff = function () {
      wantOn = false;
      paintSound(false);
      store.set("off");
      if (track) fadeTo(0, 700, function () { if (!wantOn) track.pause(); });
    };
    soundBtn.addEventListener("click", function () {
      if (wantOn) soundOff(); else soundOn();
    });
    // pause when the tab is hidden, resume when it is back
    document.addEventListener("visibilitychange", function () {
      if (!track || !wantOn) return;
      if (document.hidden) track.pause();
      else track.play().catch(function () {});
    });
    // if the visitor had music on last time, start it at their first interaction
    if (store.get() === "on") {
      var resume = function () {
        window.removeEventListener("pointerdown", resume);
        window.removeEventListener("keydown", resume);
        if (!wantOn) soundOn();
      };
      window.addEventListener("pointerdown", resume);
      window.addEventListener("keydown", resume);
    }
  }

  /* ------------------------- hero: interactive desk ---------------------- */
  var scene = $("#rd-scene");
  var hint = $("#rd-hint");
  if (scene && hint) {
    var hintDefault = hint.getAttribute("data-default");
    var objs = $$("[data-hint]", scene);
    var setHint = function (txt) {
      hint.textContent = txt || hintDefault;
      hint.classList.toggle("is-active", !!txt);
    };
    var lamp = $("#rd-lamp");
    var plant = $(".rd-plant", scene);
    var lampHint = function () {
      var off = scene.classList.contains("is-dark");
      return off ? "Turn the lamp on" : "Turn the lamp off";
    };
    var speaker = $("#rd-speaker");
    var speakerHint = function () {
      return scene.classList.contains("is-playing") ? "Pause the music" : "Play some music";
    };
    objs.forEach(function (o) {
      var show = function () {
        setHint(o === lamp ? lampHint() : o === speaker ? speakerHint() : o.getAttribute("data-hint"));
      };
      o.addEventListener("mouseenter", show);
      o.addEventListener("focus", show);
      o.addEventListener("mouseleave", function () { setHint(""); });
      o.addEventListener("blur", function () { setHint(""); });
    });
    var activate = function (el, fn) {
      el.addEventListener("click", fn);
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
      });
    };
    if (lamp) {
      activate(lamp, function () {
        var dark = scene.classList.toggle("is-dark");
        lamp.setAttribute("aria-pressed", dark ? "false" : "true");
        lamp.setAttribute("data-hint", dark ? "Turn the lamp on" : "Turn the lamp off");
        setHint(lampHint());
      });
    }
    if (speaker && soundBtn) {
      // the speaker and the navbar button control the same music
      activate(speaker, function () { soundBtn.click(); });
      var syncSpeaker = function () {
        var on = soundBtn.getAttribute("aria-pressed") === "true";
        scene.classList.toggle("is-playing", on);
        speaker.setAttribute("aria-pressed", on ? "true" : "false");
        speaker.setAttribute("data-hint", on ? "Pause the music" : "Play some music");
        if (hint.classList.contains("is-active") && (speaker.matches(":hover") || speaker === document.activeElement)) {
          setHint(speakerHint());
        }
      };
      new MutationObserver(syncSpeaker).observe(soundBtn, { attributes: true, attributeFilter: ["aria-pressed"] });
      syncSpeaker();
    } else if (speaker) {
      speaker.style.display = "none";
    }
    if (plant) {
      var waterT;
      activate(plant, function () {
        plant.classList.remove("is-watered");
        void plant.getBoundingClientRect();
        plant.classList.add("is-watered");
        setHint("Thanks! It was thirsty.");
        clearTimeout(waterT);
        waterT = setTimeout(function () { plant.classList.remove("is-watered"); }, 1000);
      });
    }
  }

  /* ------------------------- magnetic elements -------------------------- */
  if (fine && !reduce) {
    $$("[data-magnetic]").forEach(function (el) {
      var strength = parseFloat(el.getAttribute("data-magnetic")) || 0.3;
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = e.clientX - (r.left + r.width / 2);
        var y = e.clientY - (r.top + r.height / 2);
        el.style.transform = "translate(" + x * strength + "px," + y * strength + "px)";
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = "";
      });
    });
  }

  /* ---------------------- work: filters + stagger ------------------------ */
  var grid = $("#rd-work-grid");
  var filterBar = $("#rd-filters");
  function layoutGrid() {
    var i = 0;
    $$(".rd-proj", grid).forEach(function (c) {
      if (c.hidden) return;
      c.classList.toggle("is-even", i % 2 === 1);
      i++;
    });
  }
  if (grid && filterBar) {
    var all = $$(".rd-proj", grid);
    var kinds = [
      { key: "all", label: "All work", n: all.length },
      { key: "site", label: "Live websites", n: all.filter(function (c) { return c.dataset.kind === "site"; }).length },
      { key: "case", label: "Case studies", n: all.filter(function (c) { return c.dataset.kind === "case"; }).length },
    ];
    kinds.forEach(function (k, idx) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "rd-filter";
      b.setAttribute("data-filter", k.key);
      b.setAttribute("aria-pressed", idx === 0 ? "true" : "false");
      b.innerHTML = k.label + " <small>" + k.n + "</small>";
      filterBar.appendChild(b);
    });
    filterBar.addEventListener("click", function (e) {
      var b = e.target.closest(".rd-filter");
      if (!b) return;
      var key = b.getAttribute("data-filter");
      $$(".rd-filter", filterBar).forEach(function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      all.forEach(function (c) {
        var show = key === "all" || c.dataset.kind === key;
        c.hidden = !show;
        if (show) c.classList.add("is-in");
      });
      layoutGrid();
    });
    layoutGrid();
  }

  /* ------------------------ experience accordion ------------------------- */
  var expList = $("#rd-exp-list");
  if (expList) {
    expList.addEventListener("click", function (e) {
      var head = e.target.closest(".rd-exp-head");
      if (!head) return;
      var item = head.parentNode;
      var open = !item.classList.contains("is-open");
      item.classList.toggle("is-open", open);
      head.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ------------------------- about: portrait fx -------------------------- */
  var pf = $("#rd-pf");
  if (pf && !reduce) {
    var pr = 0, prTarget = 0, rafId = 0, auto = false, tiltX = 0, tiltY = 0;
    var LENS = 0.3; // lens radius as a fraction of the frame width
    var frameBox = function () { return pf.getBoundingClientRect(); };
    var applyR = function () { pf.style.setProperty("--r", pr.toFixed(1) + "px"); };
    var loop = function () {
      pr += (prTarget - pr) * 0.14;
      if (Math.abs(prTarget - pr) < 0.4) pr = prTarget;
      applyR();
      rafId = pr !== prTarget || auto ? requestAnimationFrame(loop) : 0;
    };
    var kick = function () { if (!rafId) rafId = requestAnimationFrame(loop); };
    var place = function (x, y, b) {
      pf.style.setProperty("--mx", x.toFixed(1) + "px");
      pf.style.setProperty("--my", y.toFixed(1) + "px");
      pf.style.setProperty("--gx", ((x / b.width) * 100).toFixed(1) + "%");
      pf.style.setProperty("--gy", ((y / b.height) * 100).toFixed(1) + "%");
    };

    if (fine) {
      pf.addEventListener("pointerenter", function () {
        pf.classList.add("is-hover");
        prTarget = frameBox().width * LENS;
        kick();
      });
      pf.addEventListener("pointermove", function (e) {
        var b = frameBox();
        var x = e.clientX - b.left, y = e.clientY - b.top;
        place(x, y, b);
        prTarget = b.width * LENS;
        pf.style.setProperty("--rx", ((0.5 - y / b.height) * 9).toFixed(2) + "deg");
        pf.style.setProperty("--ry", ((x / b.width - 0.5) * 11).toFixed(2) + "deg");
        kick();
      });
      pf.addEventListener("pointerleave", function () {
        pf.classList.remove("is-hover");
        prTarget = 0;
        pf.style.setProperty("--rx", "0deg");
        pf.style.setProperty("--ry", "0deg");
        kick();
      });
    } else if ("IntersectionObserver" in window) {
      // touch screens: let the lens drift across the photo on its own
      var t0 = performance.now();
      var drift = function (now) {
        if (!auto) return;
        var b = frameBox();
        var t = (now - t0) / 1000;
        place(b.width * (0.5 + 0.26 * Math.sin(t * 0.8)), b.height * (0.42 + 0.22 * Math.sin(t * 1.15 + 1)), b);
        requestAnimationFrame(drift);
      };
      new IntersectionObserver(function (entries) {
        var on = entries[0].isIntersecting;
        if (on === auto) return;
        auto = on;
        pf.classList.toggle("is-auto", on);
        prTarget = on ? frameBox().width * 0.24 : 0;
        if (on) requestAnimationFrame(drift);
        kick();
      }, { threshold: 0.4 }).observe(pf);
    }
  }

  /* ------------------------ footer wordmark ------------------------------ */
  var wm = $(".rd-wordmark");
  if (wm) {
    var text = wm.textContent.trim();
    var wordEl = document.createElement("span");
    wordEl.className = "rd-wm-word";
    var letters = [];
    for (var ci = 0; ci < text.length; ci++) {
      if (text.charAt(ci) === " ") {
        var sp = document.createElement("span");
        sp.className = "rd-wm-space";
        wordEl.appendChild(sp);
        continue;
      }
      var outer = document.createElement("span");
      outer.className = "rd-wm-ch";
      var inner = document.createElement("span");
      inner.className = "rd-wm-in";
      inner.style.setProperty("--i", letters.length);
      inner.textContent = text.charAt(ci);
      outer.appendChild(inner);
      wordEl.appendChild(outer);
      letters.push(inner);
    }
    wm.textContent = "";
    wm.appendChild(wordEl);

    // Scale the font so the full name always fits the width of the screen.
    var fitWordmark = function () {
      wm.style.fontSize = "100px";
      var w = wordEl.getBoundingClientRect().width;
      var avail = wm.clientWidth - 40;
      if (w > 0 && avail > 0) wm.style.fontSize = (100 * avail) / w + "px";
    };
    fitWordmark();
    window.addEventListener("resize", fitWordmark);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWordmark);
    window.addEventListener("load", fitWordmark);

    // Rise in when scrolled into view.
    if ("IntersectionObserver" in window && !reduce) {
      var wio = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { wm.classList.add("is-in"); wio.disconnect(); }
      }, { threshold: 0.35 });
      wio.observe(wm);
    } else {
      wm.classList.add("is-in");
    }

    // Letters near the cursor glow lime and lift a little.
    if (fine && !reduce) {
      var footer = $("#footer");
      var pending = false, mx = 0, my = 0;
      var paint = function () {
        pending = false;
        var size = parseFloat(wm.style.fontSize) || 100;
        var reach = size * 1.1;
        letters.forEach(function (l) {
          var r = l.getBoundingClientRect();
          var dx = mx - (r.left + r.width / 2);
          var dy = my - (r.top + r.height / 2);
          var p = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / reach);
          l.style.setProperty("--p", (p * p).toFixed(3));
        });
      };
      footer.addEventListener("mousemove", function (e) {
        mx = e.clientX; my = e.clientY;
        if (!pending) { pending = true; requestAnimationFrame(paint); }
      });
      footer.addEventListener("mouseleave", function () {
        letters.forEach(function (l) { l.style.setProperty("--p", 0); });
      });
    }
  }

  /* ------------------------- reveal on scroll ---------------------------- */
  var rev = $$(".rd-reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var el = en.target;
          el.classList.add("is-in");
          rio.unobserve(el);
          // drop the stagger delay afterwards so hover transitions stay instant
          setTimeout(function () { el.style.transitionDelay = ""; }, 1400);
        }
      });
    }, { threshold: 0.12 });
    rev.forEach(function (r, i) {
      r.style.transitionDelay = (i % 3) * 90 + "ms";
      rio.observe(r);
    });
  } else {
    rev.forEach(function (r) { r.classList.add("is-in"); });
  }

  var clock = $("#rd-clock");
  function tickClock() {
    if (!clock) return;
    try {
      clock.textContent = new Date().toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }).toUpperCase();
    } catch (e) {
      clock.textContent = "";
    }
  }
  tickClock();
  setInterval(tickClock, 15000);

  var toast = $(".rd-toast");
  var toastT;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toast.classList.remove("is-on"); }, 2200);
  }
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var text = b.getAttribute("data-copy");
      var done = function () { showToast("Email copied: " + text); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          window.location.href = "mailto:" + text;
        });
      } else {
        window.location.href = "mailto:" + text;
      }
    });
  });

  var top = $("[data-top]");
  if (top)
    top.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  /* ------------------------------- palette ------------------------------- */
  (function () {
    var btn = $("#rd-pal"), pop = $("#rd-pop"), grid = $("#rd-swatches");
    if (!btn || !pop || !grid || !window.rdApplyPalette) return;
    var c1 = $("#rd-c1"), c2 = $("#rd-c2"), gBtn = $("#rd-grad");
    var PRESETS = [
      { n: "Lime Pop", a: "#d1e659", b: "#8b7cff", g: 0 },
      { n: "Sunset", a: "#ff8a5b", b: "#ff4f9a", g: 1 },
      { n: "Ocean", a: "#3dc8ff", b: "#5b6bff", g: 1 },
      { n: "Berry", a: "#ff5fa2", b: "#a066ff", g: 1 },
      { n: "Mint", a: "#3ddc97", b: "#19b5c4", g: 1 },
      { n: "Tangerine", a: "#ffb020", b: "#ff5d3a", g: 1 },
      { n: "Lilac", a: "#a995ff", b: "#ff9bd2", g: 1 },
      { n: "Cobalt", a: "#4f6bff", b: "#00d1b2", g: 0 }
    ];
    var cur = { a: "#d1e659", b: "#8b7cff", g: 0 };
    try {
      var sv = JSON.parse(localStorage.getItem("rd-palette") || "null");
      if (sv && sv.a && sv.b) cur = { a: sv.a, b: sv.b, g: sv.g ? 1 : 0 };
    } catch (e) {}

    PRESETS.forEach(function (p, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "rd-sw";
      b.setAttribute("data-i", i);
      b.innerHTML = "<i style=\"--s1:" + p.a + ";--s2:" + p.b + "\"></i>" + p.n;
      grid.appendChild(b);
    });
    var sws = $$(".rd-sw", grid);

    function sync(save) {
      window.rdApplyPalette(cur);
      c1.value = cur.a;
      c2.value = cur.b;
      gBtn.setAttribute("aria-pressed", cur.g ? "true" : "false");
      sws.forEach(function (s, i) {
        var p = PRESETS[i];
        s.classList.toggle("is-on", p.a === cur.a && p.b === cur.b && !!p.g === !!cur.g);
      });
      if (save) { try { localStorage.setItem("rd-palette", JSON.stringify(cur)); } catch (e) {} }
    }
    sync(false);

    sws.forEach(function (s, i) {
      s.addEventListener("click", function () {
        var p = PRESETS[i];
        cur = { a: p.a, b: p.b, g: p.g };
        sync(true);
      });
    });
    c1.addEventListener("input", function () { cur.a = c1.value; sync(true); });
    c2.addEventListener("input", function () { cur.b = c2.value; sync(true); });
    gBtn.addEventListener("click", function () { cur.g = cur.g ? 0 : 1; sync(true); });
    $("#rd-reset").addEventListener("click", function () {
      cur = { a: PRESETS[0].a, b: PRESETS[0].b, g: PRESETS[0].g };
      try { localStorage.removeItem("rd-palette"); } catch (e) {}
      sync(false);
    });
    $("#rd-share").addEventListener("click", function () {
      var u = new URL(location.href);
      u.search = "";
      u.hash = "";
      u.searchParams.set("a", cur.a.slice(1));
      u.searchParams.set("b", cur.b.slice(1));
      u.searchParams.set("g", cur.g ? "1" : "0");
      u.searchParams.set("theme", root.getAttribute("data-theme") === "dark" ? "dark" : "light");
      var link = u.toString();
      var done = function () { showToast("Link copied: your palette + theme are in it"); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(done, function () { window.prompt("Copy this link", link); });
      } else {
        window.prompt("Copy this link", link);
      }
    });

    function setOpen(on) {
      pop.classList.toggle("is-open", on);
      pop.setAttribute("aria-hidden", on ? "false" : "true");
      btn.setAttribute("aria-expanded", on ? "true" : "false");
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(!pop.classList.contains("is-open"));
    });
    document.addEventListener("click", function (e) {
      if (pop.classList.contains("is-open") && !pop.contains(e.target) && !btn.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && pop.classList.contains("is-open")) { setOpen(false); btn.focus(); }
    });
  })();

})();
