/* 360 SOCCER TRAINING shared behavior */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* ---------- mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.getElementById("nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.classList.toggle("menu-open", open);
    });
    // close menu when a link is chosen
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        document.body.classList.remove("menu-open");
      }
    });
  }

  /* ---------- footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- reveal on scroll ---------- */
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealEls = document.querySelectorAll(".reveal");
  if (!reduced && "IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- training page background clips ---------- */
  var trainingHero = document.querySelector("[data-training-hero]");
  if (trainingHero) {
    var players = trainingHero.querySelectorAll("video.training-hero-video");
    var mobileVideo = window.matchMedia("(max-width: 700px)");
    var playlist = [
      { desktop: "videos/training-reel.mp4?v=9", mobile: "videos/training-reel-mobile.mp4?v=12" },
      { desktop: "videos/training-added-5343.mp4?v=1", mobile: "videos/training-added-5343.mp4?v=1" },
      { desktop: "videos/training-added-5344.mp4?v=1", mobile: "videos/training-added-5344.mp4?v=1" },
      { desktop: "videos/training-added-5346.mp4?v=1", mobile: "videos/training-added-5346.mp4?v=1" }
    ];

    if (players.length === 2) {
      var currentPlayer = players[0];
      var nextPlayer = players[1];
      var currentClip = 0;
      var changingClip = false;

      // The old reel has its own mobile-framed version; newer clips pan in portrait.
      // viewport. Follow the action rather than freezing a crop as players run.
      // Mobile-only ball/possession tracking, aligned to each source clip.
      // Clip 0 has an editor-framed vertical version, so it is never panned.
      var mobileFocusPaths = [
        [[0, 50]],
        [[0, 58], [0.7, 48], [1.2, 32], [2.0, 26], [2.6, 35],
         [3.2, 52], [3.9, 70], [4.45, 65], [4.9, 55]],
        [[0, 54], [0.8, 62], [1.5, 67], [2.2, 61], [2.9, 53],
         [3.5, 44], [4.3, 40], [5.0, 43], [5.7, 51], [6.5, 50], [7.0, 49]],
        [[0, 18], [0.5, 23], [1.5, 41], [2.8, 83], [3.4, 88],
         [4.5, 69], [5.6, 38], [6.5, 32], [7.5, 38],
         [9.0, 50], [10.5, 64], [11.5, 76], [13.0, 78],
         [13.7, 74], [14.5, 45], [15.4, 24], [17.0, 22],
         [18.6, 25], [19.6, 28], [21.4, 32]]
      ];
      var mobileStyle = document.createElement("style");
      mobileStyle.textContent = "@media (max-width: 700px) {" +
        ".training-hero .training-hero-video {" +
        "transform: none; transform-origin: center center;" +
        "object-fit: cover; }" +
        "}";
      document.head.appendChild(mobileStyle);

      function focusAt(index, seconds) {
        var points = mobileFocusPaths[index] || mobileFocusPaths[0];
        if (points.length === 1 || seconds <= points[0][0]) return points[0][1];
        var last = points.length - 1;
        if (seconds >= points[last][0]) return points[last][1];

        // Monotone cubic interpolation smooths the pan velocity between
        // keyframes without overshooting the tracked player/ball position.
        function slope(k) {
          if (k <= 0) return (points[1][1] - points[0][1]) /
            (points[1][0] - points[0][0]);
          if (k >= last) return (points[last][1] - points[last-1][1]) /
            (points[last][0] - points[last-1][0]);
          var before = (points[k][1] - points[k-1][1]) /
            (points[k][0] - points[k-1][0]);
          var after = (points[k+1][1] - points[k][1]) /
            (points[k+1][0] - points[k][0]);
          if (before * after <= 0) return 0;
          return 2 * before * after / (before + after);
        }
        for (var k = 1; k < points.length; k++) {
          if (seconds <= points[k][0]) {
            var a = points[k - 1];
            var b = points[k];
            var span = b[0] - a[0];
            var u = Math.max(0, Math.min(1, (seconds - a[0]) / span));
            var u2 = u * u, u3 = u2 * u;
            var value = (2*u3 - 3*u2 + 1)*a[1] +
              (u3 - 2*u2 + u)*span*slope(k - 1) +
              (-2*u3 + 3*u2)*b[1] +
              (u3 - u2)*span*slope(k);
            return Math.max(Math.min(a[1], b[1]), Math.min(Math.max(a[1], b[1]), value));
          }
        }
        return points[last][1];
      }

      function applyMobileFocus() {
        if (!mobileVideo.matches) return;
        var area = trainingHero.getBoundingClientRect();
        if (!area.width || !area.height) return;
        players.forEach(function (video) {
          if (!video.videoWidth || !video.videoHeight) return;
          var index = Number(video.dataset.focusClip || 0);
          if (index === 0) {
            // Original mobile edit already follows the players. No widescreen crop.
            video.style.setProperty("--mobile-focus-x", "50%");
            video.style.setProperty("--mobile-focus-y", "50%");
            return;
          }
          var targetX = focusAt(index, video.currentTime || 0) / 100;
          // Translate the subject's position in the source into the
          // CSS object-position of the portrait crop.
          var fullWidth = area.height * video.videoWidth / video.videoHeight;
          var overflow = fullWidth - area.width;
          var position = overflow > 0 ?
            (targetX * fullWidth - area.width / 2) / overflow * 100 : 50;
          position = Math.max(0, Math.min(100, position));
          video.style.setProperty("--mobile-focus-x", position.toFixed(2) + "%");
          video.style.setProperty("--mobile-focus-y", "50%");
        });
      }
      var lastFocusFrame = 0;
      function refreshMobileFocus(now) {
        if (now - lastFocusFrame > 65) {
          lastFocusFrame = now;
          applyMobileFocus();
        }
        window.requestAnimationFrame(refreshMobileFocus);
      }
      if (!reduced && window.requestAnimationFrame) {
        window.requestAnimationFrame(refreshMobileFocus);
      }

      // Override the HTML's old portrait source immediately on phones.
      // Other screen sizes continue to use the existing desktop originals.
      currentPlayer.dataset.focusClip = "0";
      if (mobileVideo.matches) {
        currentPlayer.pause();
        currentPlayer.src = clipSource(0);
        currentPlayer.load();
      }

      function clipSource(index) {
        return mobileVideo.matches ? playlist[index].mobile : playlist[index].desktop;
      }

      function playClip(video) {
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        try {
          return Promise.resolve(video.play());
        } catch (err) {
          return Promise.reject(err);
        }
      }

      function prepareNextClip() {
        if (reduced) return;
        var nextIndex = (currentClip + 1) % playlist.length;
        var url = clipSource(nextIndex);
        nextPlayer.dataset.focusClip = String(nextIndex);
        if (nextPlayer.getAttribute("src") !== url) {
          nextPlayer.src = url;
          nextPlayer.preload = "auto";
          nextPlayer.load();
        }
      }

      function advanceClip(force) {
        if (reduced || document.hidden || changingClip) return;
        if (!force && (!Number.isFinite(currentPlayer.duration) ||
          currentPlayer.duration - currentPlayer.currentTime > 0.48)) return;

        if (nextPlayer.readyState < 2) {
          if (force) {
            nextPlayer.addEventListener("canplay", function onReady() {
              advanceClip(true);
            }, { once: true });
          }
          return;
        }

        changingClip = true;
        try { nextPlayer.currentTime = 0; } catch (err) {}
        playClip(nextPlayer).then(function () {
          nextPlayer.classList.add("is-active");
          currentPlayer.classList.remove("is-active");

          var previous = currentPlayer;
          currentPlayer = nextPlayer;
          nextPlayer = previous;
          currentClip = (currentClip + 1) % playlist.length;

          window.setTimeout(function () {
            nextPlayer.pause();
            prepareNextClip();
            changingClip = false;
          }, 410);
        }).catch(function () {
          changingClip = false;
          if (force) playClip(currentPlayer).catch(function () {});
        });
      }

      players.forEach(function (video) {
        video.loop = false;
        // Do not cut away before the ball finishes its shot.
        video.addEventListener("ended", function () {
          if (video === currentPlayer) advanceClip(true);
        });
      });

      if (reduced) {
        players.forEach(function (video) {
          video.removeAttribute("autoplay");
          video.pause();
        });
      } else {
        prepareNextClip();
        playClip(currentPlayer).catch(function () {});
      }

      document.addEventListener("visibilitychange", function () {
        if (document.hidden) {
          players.forEach(function (video) { video.pause(); });
        } else if (!reduced) {
          playClip(currentPlayer).catch(function () {});
        }
      });

      window.addEventListener("pageshow", function () {
        if (!reduced && !document.hidden) playClip(currentPlayer).catch(function () {});
      });

      var updateVideoWidth = function () {
        if (reduced) return;
        players.forEach(function (video) { video.pause(); });
        currentPlayer.src = clipSource(currentClip);
        currentPlayer.load();
        prepareNextClip();
        playClip(currentPlayer).catch(function () {});
      };
      if (mobileVideo.addEventListener) {
        mobileVideo.addEventListener("change", updateVideoWidth);
      } else if (mobileVideo.addListener) {
        mobileVideo.addListener(updateVideoWidth);
      }
    }
  }

  /* ---------- game review: sync notes with frame annotations ---------- */
  var notes = document.querySelectorAll(".film-note");
  var frame = document.querySelector(".film-frame");
  if (notes.length && frame) {
    var clock = frame.querySelector(".frame-clock");
    var wrap = document.querySelector(".film-notes");
    var dotsBox = document.querySelector(".film-dots");
    var prevBtn = document.querySelector(".car-btn.prev");
    var nextBtn = document.querySelector(".car-btn.next");
    var currentIdx = "1";
    var dots = [];

    var setActive = function (idx) {
      currentIdx = idx;
      notes.forEach(function (n) {
        n.setAttribute("aria-pressed", n.dataset.anno === idx ? "true" : "false");
        n.classList.toggle("current", n.dataset.anno === idx);
      });
      frame.querySelectorAll(".anno").forEach(function (a) {
        a.classList.toggle("active", a.dataset.anno === idx);
      });
      var current = document.querySelector('.film-note[data-anno="' + idx + '"] .stamp');
      if (clock && current) clock.textContent = current.textContent;
      dots.forEach(function (d, i) {
        d.classList.toggle("active", String(i + 1) === idx);
      });
      if (typeof restartAutoplay === "function") restartAutoplay();
    };

    var scrollToNote = function (i) {
      var card = notes[i];
      if (!card || !wrap) return;
      var wr = wrap.getBoundingClientRect();
      var cr = card.getBoundingClientRect();
      var target = wrap.scrollLeft + (cr.left - wr.left) - (wr.width - cr.width) / 2;
      wrap.scrollTo({ left: target, behavior: reduced ? "auto" : "smooth" });
      setActive(String(i + 1));
    };

    // carousel dots (visible on mobile only, via CSS)
    if (dotsBox) {
      notes.forEach(function (n, i) {
        var d = document.createElement("button");
        d.type = "button";
        d.className = "film-dot";
        d.setAttribute("aria-label", "Show note " + (i + 1) + " of " + notes.length);
        d.addEventListener("click", function () { scrollToNote(i); });
        dotsBox.appendChild(d);
        dots.push(d);
      });
    }
    if (prevBtn) prevBtn.addEventListener("click", function () {
      scrollToNote(Math.max(0, parseInt(currentIdx, 10) - 2));
    });
    if (nextBtn) nextBtn.addEventListener("click", function () {
      scrollToNote(Math.min(notes.length - 1, parseInt(currentIdx, 10)));
    });

    // swipe sync: highlight whichever card is centered
    if (wrap) {
      var ticking = false;
      wrap.addEventListener("scroll", function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          if (wrap.scrollWidth <= wrap.clientWidth + 4) return; // not a carousel (desktop)
          var wr = wrap.getBoundingClientRect();
          var center = wr.left + wr.width / 2;
          var best = 0, bd = Infinity;
          notes.forEach(function (n, i) {
            var r = n.getBoundingClientRect();
            var d = Math.abs(r.left + r.width / 2 - center);
            if (d < bd) { bd = d; best = i; }
          });
          var idx = String(best + 1);
          if (idx !== currentIdx) setActive(idx);
        });
      }, { passive: true });
    }

    notes.forEach(function (n) {
      n.addEventListener("click", function () { setActive(n.dataset.anno); });
    });

    /* autoplay: advance every 10s, loop, pause when off-screen or tab hidden.
       Any manual change (click, arrow, dot, swipe) resets the timer via setActive. */
    var AUTOPLAY_MS = 10000;
    var autoTimer = null;
    var sectionVisible = true;
    var sampleSection = document.getElementById("sample") || frame;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        sectionVisible = entries[0].isIntersecting;
      }, { threshold: 0.15 }).observe(sampleSection);
    }
    var restartAutoplay = function () {
      if (reduced) return;
      if (autoTimer) clearInterval(autoTimer);
      autoTimer = setInterval(function () {
        if (!sectionVisible || document.hidden) return;
        var next = parseInt(currentIdx, 10) % notes.length; // 1-based idx -> next 0-based, wraps 4 -> 0
        scrollToNote(next);
      }, AUTOPLAY_MS);
    };

    setActive("1");
  }

  /* ---------- forms ---------- */
  var PLACEHOLDER = "YOUR_FORM_ID";
  document.querySelectorAll("form[data-dsl-form]").forEach(function (form) {
    var status = form.querySelector(".form-status");
    var btn = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", function (e) {
      // honeypot: silently drop bot submissions
      var hp = form.querySelector('input[name="_gotcha"]');
      if ((btn && btn.disabled) || (hp && hp.value)) { e.preventDefault(); return; }

      // Show a helpful fallback when the form is not connected.
      if (form.action.indexOf(PLACEHOLDER) !== -1) {
        e.preventDefault();
        if (status) {
          status.textContent =
            "This form isn’t connected yet. Please email me directly using the address in the footer below.";
          status.className = "form-status err show";
        }
        return;
      }

      e.preventDefault();
      var data = new FormData(form);
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }

      fetch(form.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" }
      })
        .then(function (res) {
          if (res.ok) {
            window.dispatchEvent(new Event("360:lead"));
            form.reset();
            if (status) {
              status.textContent = form.querySelector('select[name="interested_in"]')
                ? "Thanks for reaching out. I’ll reply within 48 hours."
                : "Got it. Your message is in, and I’ll get back to you within 48 hours.";
              status.className = "form-status ok show";
            }
          } else {
            throw new Error("Request failed");
          }
        })
        .catch(function () {
          if (status) {
            status.textContent =
              "Something went wrong while sending the form. Please try again or email me directly using the address in the footer.";
            status.className = "form-status err show";
          }
        })
        .then(function () {
          if (btn) { btn.disabled = false; btn.textContent = btn.dataset.label || "Send"; }
        });
    });
  });
})();

/* Optional audience measurement. Isolated from training, video and form behavior. */
(function () {
  "use strict";
  try {
    var id = "G-J25Z06EG90", key = "360-analytics-consent-v1", enabled = false;
    var choice = "";
    try { choice = localStorage.getItem(key) || ""; } catch (_) {}
    window.dataLayer = window.dataLayer || [];
    function tag() { window.dataLayer.push(arguments); }
    function locationForAnalytics() {
      var u = new URL(window.location.href), clean = new URL(u.origin + u.pathname);
      ["utm_source","utm_medium","utm_campaign"].forEach(function(k) {
        var v = u.searchParams.get(k);
        if (v && /^(instagram|google|gbp|organic|social|qr|magnet|car_magnet|referral|google_business_profile|website|print|bio|training)$/i.test(v)) clean.searchParams.set(k,v);
      });
      return clean.href;
    }
    function event(name, params) { if (enabled) tag("event", name, params || {}); }
    function start() {
      if (enabled || !["360soccertraining.com","www.360soccertraining.com"].includes(location.hostname)) return;
      enabled = true;
      window["ga-disable-" + id] = false;
      tag("consent","default",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      tag("consent","update",{analytics_storage:"granted"});
      tag("js",new Date());
      tag("config",id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:locationForAnalytics(),page_referrer:document.referrer ? new URL(document.referrer).origin : ""});
      tag("event","page_view",{page_location:locationForAnalytics(),page_title:document.title});
      if (bookingPage) event("booking_page_view");
      var script = document.createElement("script");
      script.async = true; script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      document.head.appendChild(script);
    }
    var bookingPage = !!document.querySelector(".schedule #calendar");
    var bookingEvents = ["booking_started","booking_widget_loaded","booking_requested","booking_error"];
    window.addEventListener("360:booking", function(e) {
      if (bookingPage && bookingEvents.includes(e.detail)) event(e.detail);
    });
    var panel = document.createElement("section");
    panel.setAttribute("aria-label","Analytics preference");
    panel.style.cssText="position:fixed;bottom:16px;left:16px;right:16px;margin:auto;max-width:620px;padding:16px;background:#fff;color:#171717;border:1px solid #bdbdbd;border-radius:8px;box-shadow:0 3px 18px #0002;z-index:10000;font:14px/1.5 system-ui,sans-serif";
    panel.innerHTML='<p style="margin:0 0 12px">Allow optional analytics cookies to help us understand visits and session requests? Your choice will not affect booking. <a href="/privacy.html" style="color:#8c1018;text-decoration:underline">Privacy</a></p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-choice="no">Decline</button><button type="button" data-choice="yes">Allow analytics</button></div>';
    panel.querySelectorAll("button").forEach(function(button){
      button.style.cssText="font:inherit;padding:8px 14px;min-height:44px;cursor:pointer;border:1px solid #333;border-radius:4px;background:#fff;color:#171717";
      button.addEventListener("click",function(){
        choice = button.getAttribute("data-choice");
        try { localStorage.setItem(key,choice); } catch (_) {}
        panel.remove();
        if (choice === "yes") start();
        else if (enabled) {
          enabled = false;
          window["ga-disable-" + id] = true;
          tag("consent","update",{analytics_storage:"denied"});
        }
      });
    });
    var footer = document.querySelector(".footer-bottom") || document.querySelector("footer");
    if (footer) {
      var preferences = document.createElement("button");
      preferences.type="button"; preferences.textContent="Cookie preferences";
      preferences.style.cssText="font:inherit;color:inherit;background:none;border:0;text-decoration:underline;cursor:pointer;padding:8px";
      preferences.addEventListener("click",function(){ document.body.appendChild(panel); panel.querySelector("button").focus(); });
      footer.appendChild(preferences);
    }
    if (choice === "yes") start();
    else if (choice !== "no") document.body.appendChild(panel);
    document.addEventListener("click",function(e){
      var a = e.target.closest && e.target.closest("a");
      if (!a) return;
      var href=a.getAttribute("href") || "";
      if (/^(mailto:|tel:)/i.test(href)) event("contact_click",{contact_method:/^tel:/i.test(href)?"phone":"email"});
      else if (href === "/book") event("book_sessions_click");
    });
    window.addEventListener("360:lead",function(){ event("generate_lead"); });
  } catch (_) {}
})();