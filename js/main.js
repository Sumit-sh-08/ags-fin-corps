/* ==========================================================================
   AGS Fin Corp — main.js
   Navigation, sticky header, FAQ behaviour and scroll reveals, plus the
   premium motion layer: progress rail, kinetic headline, ambient hero
   canvas, pointer light, tilt/spotlight cards, magnetic buttons and
   animated counters.
   No dependencies. Loaded with "defer".
   ========================================================================== */

(function () {
  "use strict";

  var doc = document;

  var reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  var finePointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches;
  var hasObserver = "IntersectionObserver" in window;

  /* Sticky header + scroll progress -------------------------------------- */
  var header = doc.querySelector("[data-header]");

  var progressBar = null;
  var progressFill = null;

  var makeProgressRail = function () {
    var rail = doc.createElement("div");
    rail.className = "scroll-progress";
    rail.setAttribute("aria-hidden", "true");

    var fill = doc.createElement("div");
    fill.className = "scroll-progress__bar";

    rail.appendChild(fill);
    doc.body.appendChild(rail);

    progressBar = rail;
    progressFill = fill;
  };

  var syncScrollState = function () {
    if (header) {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    }

    if (progressFill) {
      var el = doc.documentElement;
      var max = el.scrollHeight - el.clientHeight;
      var ratio = max > 0 ? window.scrollY / max : 0;
      progressFill.style.setProperty(
        "--p",
        String(ratio < 0 ? 0 : ratio > 1 ? 1 : ratio)
      );
    }
  };

  if (doc.body) makeProgressRail();

  if (header || progressFill) {
    var scrollQueued = false;

    var onScroll = function () {
      if (scrollQueued) return;
      scrollQueued = true;
      window.requestAnimationFrame(function () {
        syncScrollState();
        scrollQueued = false;
      });
    };

    syncScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  /* Mobile navigation ----------------------------------------------------- */
  var menu = doc.getElementById("mobile-menu");
  var menuOpen = doc.querySelector("[data-menu-open]");

  if (menu && menuOpen) {
    var canUseDialog = typeof menu.showModal === "function";

    if (!canUseDialog) {
      menuOpen.hidden = true;
    } else {
      var openMenu = function () {
        if (!menu.open) menu.showModal();
        menuOpen.setAttribute("aria-expanded", "true");
        doc.documentElement.classList.add("menu-open");
      };

      var closeMenu = function () {
        if (menu.open) menu.close();
      };

      menuOpen.addEventListener("click", openMenu);

      menu.querySelectorAll("[data-menu-close]").forEach(function (button) {
        button.addEventListener("click", closeMenu);
      });

      menu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", closeMenu);
      });

      /* Clicking the dimmed backdrop closes the panel */
      menu.addEventListener("click", function (event) {
        if (event.target === menu) closeMenu();
      });

      menu.addEventListener("close", function () {
        menuOpen.setAttribute("aria-expanded", "false");
        doc.documentElement.classList.remove("menu-open");
        menuOpen.focus({ preventScroll: true });
      });

      menuOpen.setAttribute("aria-expanded", "false");
    }
  }

  /* FAQ: keep one answer open at a time ----------------------------------- */
  doc.querySelectorAll("[data-faq]").forEach(function (faq) {
    faq.querySelectorAll("details").forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (!item.open) return;
        faq.querySelectorAll("details[open]").forEach(function (other) {
          if (other !== item) other.open = false;
        });
      });
    });
  });

  /* Current year in footer ------------------------------------------------ */
  doc.querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = String(new Date().getFullYear());
  });

  /* Reveal sections as they enter the viewport ---------------------------- */
  var revealItems = doc.querySelectorAll("[data-reveal], [data-reveal-group]");

  if (revealItems.length && !reducedMotion && hasObserver) {
    try {
      revealItems.forEach(function (item) {
        item.classList.add("reveal-ready");
        if (item.hasAttribute("data-reveal-group")) {
          item.classList.add("reveal-group");
        }
      });

      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          });
        },
        { rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
      );

      revealItems.forEach(function (item) {
        revealObserver.observe(item);
      });
    } catch (error) {
      /* Never leave content hidden if anything goes wrong. */
      revealItems.forEach(function (item) {
        item.classList.remove("reveal-ready", "reveal-group", "is-visible");
      });
    }
  }

  /* ==========================================================================
     Motion layer
     ========================================================================== */

  /* Ambient hero canvas: slow-rising wealth motes -------------------------- */
  var initHeroCanvas = function () {
    if (reducedMotion) return;

    var hero = doc.querySelector(".hero");
    if (!hero) return;

    var canvas = doc.createElement("canvas");
    canvas.className = "hero__canvas";
    canvas.setAttribute("aria-hidden", "true");
    hero.insertBefore(canvas, hero.firstChild);

    var ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.remove();
      return;
    }

    var palette = [
      [198, 160, 71],
      [198, 160, 71],
      [166, 124, 44],
      [23, 70, 44]
    ];

    var width = 0;
    var height = 0;
    var motes = [];
    var frameId = null;
    var visible = true;
    var queuedResize = false;

    var makeMote = function (anywhere) {
      var color = palette[Math.floor(Math.random() * palette.length)];
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : height + 12,
        r: 0.7 + Math.random() * 1.7,
        vy: 0.1 + Math.random() * 0.34,
        drift: (Math.random() - 0.5) * 0.16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.1 + Math.random() * 0.2,
        color: color
      };
    };

    var seed = function () {
      var count = Math.min(60, Math.max(24, Math.round((width * height) / 27000)));
      motes = [];
      for (var i = 0; i < count; i += 1) motes.push(makeMote(true));
    };

    var resize = function () {
      var rect = hero.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);

      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      seed();
    };

    var draw = function () {
      ctx.clearRect(0, 0, width, height);

      for (var i = 0; i < motes.length; i += 1) {
        var mote = motes[i];

        mote.y -= mote.vy;
        mote.phase += 0.007;
        mote.x += mote.drift + Math.sin(mote.phase) * 0.13;

        if (mote.y < -14 || mote.x < -16 || mote.x > width + 16) {
          motes[i] = makeMote(false);
          continue;
        }

        var alpha =
          mote.alpha * (0.6 + 0.4 * Math.sin(mote.phase * 1.7));
        var rgb =
          mote.color[0] + "," + mote.color[1] + "," + mote.color[2];

        if (mote.r > 1.7) {
          ctx.beginPath();
          ctx.fillStyle = "rgba(" + rgb + "," + (alpha * 0.22).toFixed(3) + ")";
          ctx.arc(mote.x, mote.y, mote.r * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.fillStyle = "rgba(" + rgb + "," + alpha.toFixed(3) + ")";
        ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
        ctx.fill();
      }

      frameId = window.requestAnimationFrame(draw);
    };

    var start = function () {
      if (frameId === null && visible && !doc.hidden) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    var stop = function () {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
    };

    resize();
    start();

    window.addEventListener(
      "resize",
      function () {
        if (queuedResize) return;
        queuedResize = true;
        window.requestAnimationFrame(function () {
          resize();
          queuedResize = false;
        });
      },
      { passive: true }
    );

    doc.addEventListener("visibilitychange", function () {
      if (doc.hidden) stop();
      else start();
    });

    if (hasObserver) {
      var heroObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          visible = entry.isIntersecting;
          if (visible) start();
          else stop();
        });
      });
      heroObserver.observe(hero);
    }
  };

  /* Tilt + spotlight cards ------------------------------------------------- */
  var initTiltCards = function () {
    if (!finePointer || reducedMotion) return;

    var cards = doc.querySelectorAll(
      ".service-card, .value-card, .fee-card, .audience-card"
    );

    cards.forEach(function (card) {
      card.addEventListener(
        "pointermove",
        function (event) {
          var rect = card.getBoundingClientRect();
          var px = (event.clientX - rect.left) / rect.width;
          var py = (event.clientY - rect.top) / rect.height;

          card.style.setProperty("--rx", ((0.5 - py) * 6).toFixed(2) + "deg");
          card.style.setProperty("--ry", ((px - 0.5) * 6).toFixed(2) + "deg");
          card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
          card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        },
        { passive: true }
      );

      card.addEventListener("pointerleave", function () {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--mx", "50%");
        card.style.setProperty("--my", "50%");
      });
    });
  };

  /* Magnetic buttons ------------------------------------------------------- */
  var initMagneticButtons = function () {
    if (!finePointer || reducedMotion) return;

    var buttons = doc.querySelectorAll(
      ".hero__actions .btn, .cta-card__actions .btn"
    );

    buttons.forEach(function (button) {
      button.classList.add("is-magnetic");

      button.addEventListener(
        "pointermove",
        function (event) {
          var rect = button.getBoundingClientRect();
          var px = (event.clientX - rect.left) / rect.width - 0.5;
          var py = (event.clientY - rect.top) / rect.height - 0.5;

          button.style.transform =
            "translate(" +
            (px * 14).toFixed(1) +
            "px, " +
            (py * 10 - 2).toFixed(1) +
            "px)";
        },
        { passive: true }
      );

      button.addEventListener("pointerleave", function () {
        button.style.transform = "";
      });
    });
  };

  /* Hero depth: panel tilt from the pointer, parallax on scroll ------------ */
  var initHeroDepth = function () {
    var panel = doc.querySelector(".hero-panel");
    if (!panel) return;

    if (finePointer && !reducedMotion) {
      var visual = doc.querySelector(".hero__visual");

      if (visual) {
        visual.addEventListener(
          "pointermove",
          function (event) {
            var rect = visual.getBoundingClientRect();
            var px = (event.clientX - rect.left) / rect.width;
            var py = (event.clientY - rect.top) / rect.height;

            panel.style.setProperty("--rx", ((0.5 - py) * 4.5).toFixed(2) + "deg");
            panel.style.setProperty("--ry", ((px - 0.5) * 5.5).toFixed(2) + "deg");
          },
          { passive: true }
        );

        visual.addEventListener("pointerleave", function () {
          panel.style.setProperty("--rx", "0deg");
          panel.style.setProperty("--ry", "0deg");
        });
      }
    }

    if (reducedMotion) return;

    var parallaxQueued = false;

    var applyParallax = function () {
      var offset = Math.min(72, window.scrollY * 0.07);
      panel.style.setProperty("--py", offset.toFixed(1) + "px");
      parallaxQueued = false;
    };

    window.addEventListener(
      "scroll",
      function () {
        if (parallaxQueued) return;
        parallaxQueued = true;
        window.requestAnimationFrame(applyParallax);
      },
      { passive: true }
    );

    applyParallax();
  };

  /* Animated counters ------------------------------------------------------ */
  var initCounters = function () {
    var nodes = doc.querySelectorAll("[data-count]");
    if (!nodes.length || !hasObserver) return;

    var format = function (value, decimals) {
      return value.toLocaleString("en-IN", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    };

    var animate = function (node) {
      var target = parseFloat(node.getAttribute("data-count"));
      if (isNaN(target)) return;

      var decimals = parseInt(node.getAttribute("data-decimals") || "0", 10);
      var prefix = node.getAttribute("data-prefix") || "";

      if (reducedMotion) {
        node.textContent = prefix + format(target, decimals);
        return;
      }

      var startTime = null;
      var duration = 1700;

      var tick = function (now) {
        if (startTime === null) startTime = now;
        var progress = Math.min(1, (now - startTime) / duration);
        var eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);

        node.textContent = prefix + format(target * eased, decimals);

        if (progress < 1) window.requestAnimationFrame(tick);
      };

      window.requestAnimationFrame(tick);
    };

    var counterObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animate(entry.target);
          counterObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );

    nodes.forEach(function (node) {
      counterObserver.observe(node);
    });
  };

  initHeroCanvas();
  initTiltCards();
  initMagneticButtons();
  initHeroDepth();
  initCounters();
})();
