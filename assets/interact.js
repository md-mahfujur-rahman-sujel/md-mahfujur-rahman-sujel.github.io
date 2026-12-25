/* interact.js — SUJEL.OS interaction layer.
   1) Project cards: click opens a detail dialog (live repo facts from data/stats.json), hover shows a quick peek.
      Cards stay normal links: ctrl/cmd/middle-click, no JavaScript, or no dialog support open GitHub directly.
   2) Draggable 3D: spin the home globe, the contact globe and the arc reactor with a mouse or finger; they keep
      momentum and settle back. Clicking a globe gives it a spin kick and a ripple.
   Nothing here runs until the first pointer, scroll or key event, so first paint and the Lighthouse budgets are untouched.
   Spinning is skipped under reduced motion. No dependencies, no third-party requests. */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fineMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  var EVENTS = ["pointermove", "pointerdown", "touchstart", "scroll", "wheel", "keydown"];
  var started = false;

  function go() {
    if (started) return;
    started = true;
    EVENTS.forEach(function (n) { window.removeEventListener(n, go); });
    init();
  }
  EVENTS.forEach(function (n) { window.addEventListener(n, go, { passive: true }); });
  /* the early start for a restored scroll position is at the very end of this file, after CSS, SHOTS and the rest are assigned */

  var CSS = [
    ".o-orb,.cc>.gem.g-globe{cursor:grab;pointer-events:auto}",
    ".o-orb,.cc>.gem.g-globe,.rx-hit{touch-action:pan-y;-webkit-user-select:none;user-select:none}",
    ".is-grab,.is-grab *{cursor:grabbing!important}",
    ".rip{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border:2px solid var(--cyan);border-radius:50%;pointer-events:none;animation:rip .8s ease-out forwards}",
    "@keyframes rip{to{transform:scale(9);opacity:0}}",
    ".peek{position:fixed;left:0;top:0;z-index:90;pointer-events:none;padding:9px 13px;border-radius:12px;font:500 12.5px/1.3 var(--sans);white-space:nowrap;color:#fff;background:rgba(10,16,40,.94);box-shadow:0 12px 30px -10px rgba(0,0,40,.6),inset 0 0 0 1px rgba(255,255,255,.14);opacity:0;transition:opacity .15s}",
    ".peek.on{opacity:1}",
    ".card .go{font-size:24px}",
    /* project dialog: tinted glass that picks up the card's two accent colours (--c1/--c2 are copied onto it), never flat black or white */
    ".pj{--pj-a:#16286E;--pj-b:#070D2E;width:min(780px,94vw);max-width:none;max-height:90vh;padding:0;border:0;border-radius:32px;color:var(--ink);overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;background:linear-gradient(150deg,var(--pj-a),var(--pj-b));background:radial-gradient(120% 90% at 0% 0%,color-mix(in srgb,var(--c1,#4FD8FF) 36%,transparent),transparent 58%),radial-gradient(100% 80% at 100% 100%,color-mix(in srgb,var(--c2,#8B6CFF) 32%,transparent),transparent 60%),linear-gradient(150deg,var(--pj-a),var(--pj-b));-webkit-backdrop-filter:blur(30px) saturate(170%);backdrop-filter:blur(30px) saturate(170%);box-shadow:inset 1.5px 1.5px 1px var(--glass-hi),inset -1px -1px 1px var(--glass-lo),0 40px 90px -24px rgba(0,0,40,.7)}",
    "[data-theme=\"light\"] .pj{--pj-a:#F6F9FF;--pj-b:#D2E0FB;box-shadow:inset 1.5px 1.5px 1px #fff,inset -1px -1px 1px rgba(68,93,146,.22),0 40px 90px -24px rgba(40,60,120,.45)}",
    ".pj::backdrop{background:rgba(3,6,15,.66);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}",
    "[data-theme=\"light\"] .pj::backdrop{background:rgba(32,46,92,.4)}",
    ".pj [hidden]{display:none!important}",
    ".pj[open]{animation:pj-in .35s var(--ease)}",
    "@keyframes pj-in{from{opacity:0;transform:translateY(18px) scale(.96)}}",
    ".pj-in{padding:30px}",
    ".pj-top{display:flex;align-items:center;gap:24px}",
    ".pj-art{position:relative;flex:none;width:112px;height:112px}",
    ".pj-art .gem.t{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}",
    ".pj-head{display:flex;flex-direction:column;gap:8px;min-width:0}",
    ".pj h2{font-size:clamp(30px,4.4vw,42px);outline:0}",
    ".pj-desc{margin:4px 0 0;font-size:16.5px;line-height:1.55;color:var(--ink-2);max-width:58ch}",
    ".pj-shot{margin:24px 0 0;aspect-ratio:16/9;overflow:hidden;border:1px solid var(--line);border-radius:20px;background:#0a1028;box-shadow:0 18px 40px -20px rgba(0,0,40,.55)}",
    ".pj-shot img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}",
    ".pj-shot.logo img{object-fit:cover;object-position:center}",
    ".pj-lab{margin:26px 0 0}",
    ".pj-pts{display:grid;gap:10px;margin:12px 0 0}",
    ".pj-pts li{position:relative;padding-left:26px;font-size:15.5px;line-height:1.5;color:var(--ink-2)}",
    ".pj-pts li::before{content:\"\";position:absolute;left:2px;top:.5em;width:10px;height:10px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,var(--c1,#4FD8FF));box-shadow:0 0 10px var(--c1,#4FD8FF)}",
    ".pj-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(138px,1fr));gap:10px;margin:24px 0 0}",
    ".pj-meta li{display:flex;flex-direction:column;gap:5px;padding:12px 14px;border-radius:16px;font:600 15px/1.25 var(--sans);color:var(--ink);background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}",
    "[data-theme=\"light\"] .pj-meta li{background:rgba(255,255,255,.62);box-shadow:inset 0 0 0 1px rgba(68,93,146,.2)}",
    ".pj-meta b{font:500 10.5px/1.3 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3)}",
    ".pj-chips{margin-top:20px}",
    ".pj-act{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:26px}",
    ".pj-act .sp{flex:1}",
    "@media(max-width:560px){.pj{border-radius:26px}.pj-in{padding:24px 20px}.pj-top{flex-direction:column;align-items:flex-start;gap:14px}.pj-art{width:96px;height:96px}.pj-act .sp{display:none}}",
    "@media(prefers-reduced-motion:reduce){.pj[open],.rip{animation:none}}"
  ].join("");

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function init() {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);
    initProjects();
    if (!reduceMQ.matches) initDrag();
  }

  /* ================= project cards ================= */
  var statsPromise = null;
  function stats() {
    if (!statsPromise) {
      statsPromise = (window.fetch ? fetch("data/stats.json").then(function (r) { return r.ok ? r.json() : null; }) : Promise.resolve(null))
        .catch(function () { return null; });
    }
    return statsPromise;
  }
  function repoFor(href) {
    var slug = String(href).replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "").toLowerCase();
    return stats().then(function (d) {
      var list = (d && d.repos) || [];
      for (var i = 0; i < list.length; i++) if (String(list[i].slug).toLowerCase() === slug) return list[i];
      return null;
    });
  }
  function fmt(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
  }
  function roleLabel(r) { return r === "collaborator" ? "Collaborator" : r === "owner" ? "Owner" : ""; }
  function text(card, sel) { var n = card.querySelector(sel); return n ? n.textContent.trim() : ""; }

  /* Screenshots shown in the dialog, keyed by repo name (lower case). Files live in assets/projects/ and load only when a dialog opens.
     Add a line here after dropping a new image into that folder. Projects without an entry just show their 3D object. */
  var SHOTS = {
    "apex-arcade": { src: "assets/projects/apex-arcade.webp", alt: "Apex Arcade logo: a cyan triangle app icon beside the wordmark", fit: "contain", bg: "#0B1226" },
    "telelink": { src: "assets/projects/telelink.webp", alt: "TeleLink logo", fit: "contain", bg: "#0B1226" },
    "unrot": { src: "assets/projects/unrot.webp", alt: "Unrot logo with the tagline Take back your time", fit: "contain", bg: "#0B1226" },
    "oppzy": { src: "assets/projects/oppzy.webp", alt: "Oppzy logo with the tagline Where talent meets opportunity", fit: "contain", bg: "#0B1226" }
  };
  function repoName(href) { return String(href).replace(/\/+$/, "").split("/").pop().toLowerCase(); }
  function shotFor(href) { return SHOTS[repoName(href)] || null; }

  /* Extra detail for the dialog, written from each repository's README / architecture doc (keyed by repo name, lower case).
     summary replaces the short card text, points are the highlights, stack becomes the chips, facts are extra tiles, demo adds a live link. */
  var INFO = {
    "telelink": {
      summary: "Two native Android apps that turn your phone into a remote for Android TV over the local network, with no cloud account needed.",
      points: [
        "TeleLink TV runs on the television as the receiver, pairing screen and built-in browser. TeleLink Remote runs on the phone.",
        "Pair by scanning a QR code and confirming a short-lived PIN, then reconnect to saved TVs with protected credentials.",
        "D-pad, touchpad, keyboard, media and volume controls, plus sharing text or links and launching TV apps.",
        "On supported phones it can also act as a Bluetooth keyboard, mouse and media remote."
      ],
      stack: ["Android", "Kotlin", "Android TV", "QR pairing", "Bluetooth HID"],
      facts: [["Apps", "TV + phone remote"], ["Needs", "Android 8.0+"]]
    },
    "apex-arcade": {
      summary: "A browser arcade with 50 games across arcade, board, sports, cards and puzzle categories.",
      points: [
        "A React launcher with game previews, a playable theater, and a deep link to every game.",
        "Favorites, profile details and play history are saved locally in your browser.",
        "Share a PNG score card straight from the theater, or download it.",
        "Installable as a web app, with the game pages cached so they can play offline after the first visit."
      ],
      stack: ["React", "TypeScript", "Vite", "PWA", "Canvas"],
      facts: [["Games", "50"], ["Offline", "After first visit"]],
      demo: "https://md-mahfujur-rahman-sujel.github.io/Apex-Arcade/"
    },
    "unrot": {
      summary: "A digital-wellbeing Android app that limits your daily time on social media apps.",
      points: [
        "When a limit is reached, a full-screen block appears. Solve arithmetic problems to earn extra minutes.",
        "It gets harder each time: 5 problems for the first unlock of the day, then 8, 12 and more.",
        "A background monitor checks the foreground app every 2 seconds and shows the time left in a notification.",
        "Daily limits reset automatically, the monitor restarts after a reboot, and weekly stats show your usage."
      ],
      stack: ["Kotlin", "Jetpack Compose", "Room", "Hilt", "WorkManager"],
      facts: [["Unlock", "Math problems"], ["Checks", "Every 2 s"]]
    },
    "oppzy": {
      summary: "A university platform that connects students with internships and research, built as a team project.",
      points: [
        "Four roles, each with its own dashboard: students, companies, faculty and admins.",
        "Opportunities are ranked for each student by skills, CGPA and department fit.",
        "Spring Security with JWT access and refresh tokens, and role-based authorization.",
        "Runs as a full stack with Docker Compose: React frontend, Spring Boot API and MySQL."
      ],
      stack: ["React", "Spring Boot", "MySQL", "Docker", "JWT"],
      facts: [["Roles", "4"], ["Database", "MySQL 8"]]
    }
  };

  function initProjects() {
    var cards = [].slice.call(document.querySelectorAll(".cards a.card"));
    if (!cards.length) return;
    var dlg = el("dialog", "pj");
    if (typeof dlg.showModal !== "function") return;
    dlg.setAttribute("aria-labelledby", "pj-t");
    var inner = el("div", "pj-in");
    var top = el("div", "pj-top");
    var art = el("div", "pj-art"); art.setAttribute("aria-hidden", "true");
    var head = el("div", "pj-head");
    var tag = el("p", "label");
    var title = el("h2"); title.id = "pj-t"; title.tabIndex = -1;
    var desc = el("p", "pj-desc");
    head.appendChild(tag); head.appendChild(title); head.appendChild(desc);
    top.appendChild(art); top.appendChild(head);
    var shot = el("figure", "pj-shot"); shot.hidden = true;
    var shotImg = el("img"); shotImg.decoding = "async"; shotImg.alt = "";
    shotImg.addEventListener("error", function () { shot.hidden = true; });
    shot.appendChild(shotImg);
    var ptsLab = el("p", "label pj-lab", "Highlights");
    var pts = el("ul", "pj-pts");
    var meta = el("ul", "pj-meta");
    var chips = el("div", "chips pj-chips");
    var act = el("div", "pj-act");
    var link = el("a", "btn white", "Open on GitHub ");
    link.target = "_blank"; link.rel = "noopener noreferrer";
    var arrow = el("span", null, "\u2197"); arrow.setAttribute("aria-hidden", "true");
    link.appendChild(arrow);
    var demo = el("a", "btn glass sm", "Live demo ");
    demo.target = "_blank"; demo.rel = "noopener noreferrer"; demo.hidden = true;
    demo.appendChild(arrow.cloneNode(true));
    var close = el("button", "btn glass sm", "Close"); close.type = "button";
    act.appendChild(link); act.appendChild(demo); act.appendChild(el("span", "sp")); act.appendChild(close);
    [top, shot, ptsLab, pts, meta, chips, act].forEach(function (n) { inner.appendChild(n); });
    dlg.appendChild(inner);
    document.body.appendChild(dlg);

    var idx = 0;
    function fill(i) {
      idx = (i + cards.length) % cards.length;
      var c = cards[idx];
      tag.textContent = text(c, ".tag");
      title.textContent = text(c, "h3");
      var info = INFO[repoName(c.href)] || {};
      /* one accent pair for every project, from the theme tokens (no per-project colours) */
      dlg.style.setProperty("--c1", "var(--cyan)");
      dlg.style.setProperty("--c2", "var(--violet)");
      desc.textContent = info.summary || text(c, "p");
      pts.textContent = "";
      (info.points || []).forEach(function (t) { pts.appendChild(el("li", null, t)); });
      ptsLab.hidden = pts.hidden = !(info.points && info.points.length);
      demo.hidden = !info.demo;
      if (info.demo) demo.href = info.demo;
      var sh = shotFor(c.href);
      if (sh) { shotImg.alt = sh.alt; shotImg.src = sh.src; shot.style.background = sh.bg || ""; shot.className = "pj-shot" + (sh.fit === "contain" ? " logo" : ""); shot.hidden = false; }
      else { shot.hidden = true; shotImg.removeAttribute("src"); shotImg.alt = ""; }
      art.textContent = "";
      var g = c.querySelector(".gem");
      if (g) { var cl = g.cloneNode(true); cl.removeAttribute("style"); art.appendChild(cl); }
      art.hidden = !g; /* the cards now show a project image instead of a 3D object, so the popup header has no art box */
      chips.textContent = "";
      if (info.stack) info.stack.forEach(function (t) { chips.appendChild(el("span", "chip glass", t)); });
      else [].forEach.call(c.querySelectorAll(".chips .chip"), function (ch) { chips.appendChild(ch.cloneNode(true)); });
      link.href = c.href;
      meta.textContent = "";
      function addMeta(p) {
        if (!p[1]) return;
        var li = el("li"); li.appendChild(el("b", null, p[0])); li.appendChild(el("span", null, p[1])); meta.appendChild(li);
      }
      (info.facts || []).forEach(addMeta);
      repoFor(c.href).then(function (r) {
        if (!r || cards[idx] !== c) return;
        meta.textContent = "";
        [["Language", r.language], ["Role", roleLabel(r.role)], ["Last updated", r.updatedAt ? fmt(r.updatedAt) : ""], ["Stars", r.stars > 0 ? String(r.stars) : ""]].concat(info.facts || []).forEach(addMeta);
      });
    }
    function openAt(i) {
      hidePeek();
      fill(i);
      dlg.showModal();
      /* the browser focuses the first link, which is at the bottom: on phones that opened the dialog scrolled past its title */
      title.focus({ preventScroll: true });
      dlg.scrollTop = 0;
      root.style.overflow = "hidden";
    }
    close.addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { root.style.overflow = ""; });

    cards.forEach(function (c) {
      c.setAttribute("aria-haspopup", "dialog");
      var go = c.querySelector(".go");
      if (go) go.textContent = "+";
    });
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest(".cards a.card");
      if (!a) return;
      e.preventDefault();
      openAt(cards.indexOf(a));
    });

    /* hover peek: one shared bubble, desktop pointers only */
    var peek = el("div", "peek"); peek.setAttribute("role", "tooltip"); peek.setAttribute("aria-hidden", "true");
    document.body.appendChild(peek);
    var hovered = null;
    function hidePeek() { hovered = null; peek.classList.remove("on"); }
    function showPeek(card) {
      hovered = card;
      repoFor(card.href).then(function (r) {
        if (hovered !== card) return;
        var bits = r ? [r.language, roleLabel(r.role), r.updatedAt ? "updated " + fmt(r.updatedAt) : ""].filter(Boolean) : [];
        bits.push("click for details");
        peek.textContent = bits.join(" \u00b7 ");
        var rect = card.getBoundingClientRect(), w = peek.offsetWidth, h = peek.offsetHeight;
        var left = Math.max(8, Math.min(window.innerWidth - w - 8, rect.right - w - 16));
        var topPx = rect.top - h - 8;
        if (topPx < 8) topPx = rect.top + 10;
        peek.style.left = left + "px";
        peek.style.top = topPx + "px";
        peek.classList.add("on");
      });
    }
    document.addEventListener("pointerover", function (e) {
      if (!fineMQ.matches || e.pointerType === "touch" || dlg.open) return;
      var c = e.target.closest && e.target.closest(".cards a.card");
      if (c && c !== hovered) showPeek(c);
      else if (!c) hidePeek();
    });
    window.addEventListener("scroll", hidePeek, { passive: true });
  }

  /* ================= draggable 3D ================= */
  function initDrag() {
    if (!("IntersectionObserver" in window)) return;
    var items = [], last = 0, raf = 0;

    function apply(s) {
      s.el.style.transform = "rotateX(" + s.rx.toFixed(2) + "deg) rotateY(" + s.ry.toFixed(2) + "deg)";
    }
    function ensure() {
      if (raf || document.hidden) return;
      if (!items.some(function (s) { return s.vis && s.active; })) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function frame(t) {
      raf = 0;
      var dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      items.forEach(function (s) {
        if (!s.vis || !s.active || s.drag) return;
        if (s.mode === "idle") {
          s.ry += s.vy * dt;
          s.vy += (s.idle - s.vy) * Math.min(1, dt * 1.2);
          s.rx += (s.baseX - s.rx) * Math.min(1, dt * 2.5);
        } else if (Math.abs(s.vy) > 10) {
          s.ry += s.vy * dt;
          s.vy *= Math.pow(0.08, dt);
          s.rx += (0 - s.rx) * Math.min(1, dt * 2);
        } else {
          var target = Math.round(s.ry / 360) * 360, k = Math.min(1, dt * 5);
          s.vy = 0;
          s.ry += (target - s.ry) * k;
          s.rx += (0 - s.rx) * k;
          if (Math.abs(target - s.ry) < 0.3 && Math.abs(s.rx) < 0.3) {
            s.el.style.transform = "";
            s.el.style.transition = "";
            s.active = false; s.ry = 0; s.rx = 0;
            return;
          }
        }
        apply(s);
      });
      ensure();
    }
    document.addEventListener("visibilitychange", ensure);

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        for (var i = 0; i < items.length; i++) if (items[i].host === en.target) items[i].vis = en.isIntersecting;
      });
      ensure();
    });

    function ripple(host, e) {
      var r = host.getBoundingClientRect(), i = el("i", "rip");
      i.style.left = (e.clientX - r.left) + "px";
      i.style.top = (e.clientY - r.top) + "px";
      host.appendChild(i);
      setTimeout(function () { if (i.parentNode) i.parentNode.removeChild(i); }, 900);
    }

    function add(host, spin, o) {
      if (!host || !spin) return null;
      var s = { host: host, el: spin, mode: o.mode, baseX: o.baseX || 0, rx: o.baseX || 0, ry: 0, vy: o.idle || 0, idle: o.idle || 0, vis: false, drag: false, moved: false, active: o.mode === "idle" };
      items.push(s);
      if (s.mode === "idle") { spin.style.animation = "none"; apply(s); }

      var sx = 0, sy = 0, lx = 0, ly = 0, lt = 0;
      host.addEventListener("pointerdown", function (e) {
        if (e.button) return;
        s.drag = true; s.moved = false; s.active = true;
        sx = lx = e.clientX; sy = ly = e.clientY; lt = e.timeStamp; s.vy = 0;
        if (s.mode === "return") {
          s.el.style.transition = "none";
          if (!s.el.style.transform) { s.rx = 0; s.ry = 0; }
        }
        try { host.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
        host.classList.add("is-grab");
      });
      host.addEventListener("pointermove", function (e) {
        if (!s.drag) return;
        if (!s.moved && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) s.moved = true;
        if (!s.moved) return;
        var dx = e.clientX - lx, dy = e.clientY - ly, dt = (e.timeStamp - lt) / 1000 || 0.016;
        lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
        s.ry += dx * 0.55;
        s.rx = Math.max(s.baseX - 55, Math.min(s.baseX + 55, s.rx - dy * 0.35));
        s.vy = Math.max(-900, Math.min(900, s.vy * 0.6 + (dx * 0.55 / dt) * 0.4));
        apply(s);
      });
      function end(e) {
        if (!s.drag) return;
        s.drag = false;
        host.classList.remove("is-grab");
        if (!s.moved) {
          /* pointercancel = the browser took the touch over to scroll the page, so it was not a tap */
          if (s.mode === "idle") { if (e.type === "pointerup") { s.vy += 360; ripple(host, e); } }
          else { s.el.style.transition = ""; s.active = false; }
        } else if (e.timeStamp - lt > 90) {
          s.vy = 0;
        }
        ensure();
      }
      host.addEventListener("pointerup", end);
      host.addEventListener("pointercancel", end);
      io.observe(host);
      return s;
    }

    add(document.querySelector(".o-orb"), document.querySelector(".o-orb .g-spin"), { mode: "idle", baseX: 18, idle: 13.8 });
    add(document.querySelector(".cc>.gem.g-globe"), document.querySelector(".cc>.gem.g-globe .w"), { mode: "idle", baseX: -16, idle: 13.8 });
    var rx = add(document.querySelector(".rx-hit"), document.querySelector(".rx-body"), { mode: "return" });

    /* a drag on the reactor must not also toggle its power: swallow the click that follows a drag */
    var stage = document.querySelector(".stage");
    if (rx && stage) {
      stage.addEventListener("click", function (e) {
        if (rx.moved && e.target === rx.host) { e.stopPropagation(); e.preventDefault(); rx.moved = false; }
      }, true);
    }
  }

  /* the browser restored a scroll position (refresh while scrolled): start now, once every variable above has its value */
  if ((window.scrollY || 0) > 0) go();
})();
