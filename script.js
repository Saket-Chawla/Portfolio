/* ==========================================================================
   Saket Chawla — Portfolio Interactive Runtime
   Replicates reference interactions: theme switcher, floating shrinking pill
   nav with sliding indicator, intro curtain, IntersectionObserver reveals,
   accordion panels, scroll-words highlight, 3D tilt card, and Lenis scroll.
   ========================================================================== */

(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. Theme Management
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const themeBtn = document.querySelector("[data-theme-toggle]");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    root.style.colorScheme = theme;
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", theme === "dark" ? "#0b0b0d" : "#f7f8fa");
    }
    if (themeBtn) {
      const isDark = theme === "dark";
      themeBtn.setAttribute("aria-pressed", String(isDark));
      themeBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to light theme" : "Switch to dark theme"
      );
    }
  }

  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    applyTheme(savedTheme);
  } else {
    applyTheme(root.getAttribute("data-theme") || "light");
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("theme", next);
    });
  }

  /* ------------------------------------------------------------------------
     2. Intro Curtain Cleanup (Home)
     ------------------------------------------------------------------------ */
  const introEl = document.querySelector(".site-intro");
  if (introEl) {
    if (prefersReducedMotion) {
      introEl.remove();
    } else {
      introEl.addEventListener("animationend", (e) => {
        if (e.animationName === "site-intro-exit") {
          introEl.remove();
        }
      });
      setTimeout(() => {
        if (introEl.parentNode) introEl.remove();
      }, 1100);
    }
  }

  /* ------------------------------------------------------------------------
     3. Floating Scroll-Shrinking Pill Navbar & Sliding Active Indicator
     ------------------------------------------------------------------------ */
  const navPill = document.querySelector("[data-nav-pill]");
  const navList = document.querySelector(".nav-links");
  const navIndicator = document.querySelector("[data-nav-indicator]");
  const navLinks = document.querySelectorAll(".nav-link");
  const activeNavLink = document.querySelector('.nav-link[aria-current="page"]');

  let isSlidingFromPrev = false;

  function getNavLinkRect(linkEl) {
    if (!linkEl || !navList) return { left: 0, width: 0 };
    const listRect = navList.getBoundingClientRect();
    const linkRect = linkEl.getBoundingClientRect();
    return {
      left: linkRect.left - listRect.left,
      width: linkRect.width,
    };
  }

  function setIndicatorRect(left, width) {
    if (!navIndicator) return;
    navIndicator.style.width = `${width}px`;
    navIndicator.style.transform = `translateX(${left}px)`;
  }

  function readPrevNavRect() {
    try {
      const raw = sessionStorage.getItem("prevNavRect");
      sessionStorage.removeItem("prevNavRect");
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    try {
      if (typeof window.name === "string" && window.name.startsWith("SC_NAV:")) {
        const raw = window.name.slice("SC_NAV:".length);
        window.name = "";
        return JSON.parse(raw);
      }
    } catch (e) {}
    return null;
  }

  function writePrevNavRect(rect) {
    const serialized = JSON.stringify(rect);
    try {
      sessionStorage.setItem("prevNavRect", serialized);
    } catch (e) {}
    try {
      window.name = `SC_NAV:${serialized}`;
    } catch (e) {}
  }

  function updateNavIndicator(animateFromPrev = false) {
    if (!navIndicator || !activeNavLink) return;
    const { left, width } = getNavLinkRect(activeNavLink);

    if (animateFromPrev && !prefersReducedMotion) {
      const prev = readPrevNavRect();
      if (prev && typeof prev.left === "number" && typeof prev.width === "number") {
        isSlidingFromPrev = true;
        navIndicator.style.transition = "none";
        setIndicatorRect(prev.left, prev.width);
        void navIndicator.offsetWidth;
        navIndicator.style.transition = "";
        requestAnimationFrame(() => {
          setIndicatorRect(left, width);
          setTimeout(() => {
            isSlidingFromPrev = false;
          }, 520);
        });
        return;
      }
    }

    setIndicatorRect(left, width);
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (!activeNavLink || prefersReducedMotion) return;
      const rect = getNavLinkRect(activeNavLink);
      writePrevNavRect(rect);
      const targetRect = getNavLinkRect(link);
      setIndicatorRect(targetRect.left, targetRect.width);
    });
  });

  function updateScrolledNav(scrollPos) {
    if (!navPill) return;
    const y = typeof scrollPos === "number"
      ? scrollPos
      : window.scrollY || document.documentElement.scrollTop || 0;
    if (y > 24) {
      navPill.classList.add("is-scrolled");
    } else {
      navPill.classList.remove("is-scrolled");
    }
  }

  updateNavIndicator(true);
  updateScrolledNav();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!isSlidingFromPrev) {
        updateNavIndicator(false);
      } else {
        setTimeout(() => updateNavIndicator(false), 540);
      }
    });
  }
  window.addEventListener("resize", () => updateNavIndicator(false));
  window.addEventListener("scroll", () => updateScrolledNav(), { passive: true });

  /* ------------------------------------------------------------------------
     4. Smooth Scrolling (Lenis with native fallback) & Back to Top
     ------------------------------------------------------------------------ */
  let lenis = null;
  if (!prefersReducedMotion && typeof window.Lenis === "function") {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    lenis.on("scroll", ({ scroll }) => {
      updateScrolledNav(scroll);
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  const backToTopBtn = document.querySelector("[data-back-to-top]");
  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      if (lenis) {
        lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const targetId = anchor.getAttribute("href");
      if (!targetId || targetId === "#") return;
      const targetEl = document.querySelector(targetId);
      if (!targetEl) return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(targetEl, { offset: -80 });
      } else {
        targetEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
      }
    });
  });

  /* ------------------------------------------------------------------------
     5. IntersectionObserver Scroll Reveals & Viewport Spin
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-in"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  const spinEls = document.querySelectorAll(".viewport-spin");
  if ("IntersectionObserver" in window) {
    const spinObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("animation-visible", entry.isIntersecting);
        });
      },
      { threshold: 0.05 }
    );
    spinEls.forEach((el) => spinObserver.observe(el));
  } else {
    spinEls.forEach((el) => el.classList.add("animation-visible"));
  }

  /* ------------------------------------------------------------------------
     6. Interests Interactive Accordion (Home)
     ------------------------------------------------------------------------ */
  const accordionButtons = document.querySelectorAll(".interest-btn");
  accordionButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const isExpanded = btn.getAttribute("aria-expanded") === "true";
      const panelId = btn.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;

      // Collapse all other rows for a clean single-open accordion
      accordionButtons.forEach((otherBtn) => {
        if (otherBtn !== btn) {
          otherBtn.setAttribute("aria-expanded", "false");
          const otherPanelId = otherBtn.getAttribute("aria-controls");
          const otherPanel = otherPanelId ? document.getElementById(otherPanelId) : null;
          if (otherPanel) otherPanel.setAttribute("data-open", "false");
        }
      });

      const nextState = !isExpanded;
      btn.setAttribute("aria-expanded", String(nextState));
      if (panel) {
        panel.setAttribute("data-open", String(nextState));
      }
    });
  });

  /* ------------------------------------------------------------------------
     7. Scroll-Words Progress & Highlight Underlines (About)
     ------------------------------------------------------------------------ */
  const scrollWordsEl = document.querySelector(".scroll-words");
  if (scrollWordsEl) {
    const hlSpans = scrollWordsEl.querySelectorAll(".hl[data-hl]");

    function updateScrollWords() {
      if (prefersReducedMotion) {
        scrollWordsEl.style.setProperty("--word-progress", "1");
        hlSpans.forEach((s) => s.classList.add("lit"));
        return;
      }

      const rect = scrollWordsEl.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const start = vh * 0.85;
      const end = vh * 0.25;
      const raw = (start - rect.top) / Math.max(1, start - end + rect.height * 0.35);
      const progress = Math.max(0, Math.min(1, raw));

      scrollWordsEl.style.setProperty("--word-progress", progress.toFixed(3));

      hlSpans.forEach((span) => {
        const wordStart = parseFloat(span.style.getPropertyValue("--word-start") || "0");
        if (progress >= wordStart + 0.08) {
          span.classList.add("lit");
        }
      });
    }

    updateScrollWords();
    window.addEventListener("scroll", updateScrollWords, { passive: true });
    window.addEventListener("resize", updateScrollWords, { passive: true });
  }

  /* ------------------------------------------------------------------------
     8. 3D Perspective Tilt Card (Contact)
     ------------------------------------------------------------------------ */
  const tiltCard = document.querySelector("[data-tilt-card]");
  if (tiltCard && !prefersReducedMotion && window.matchMedia("(hover: hover)").matches) {
    tiltCard.addEventListener("pointermove", (e) => {
      const rect = tiltCard.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      const rx = (-y * 12).toFixed(2);
      const ry = (x * 12).toFixed(2);
      tiltCard.style.setProperty("--rx", `${rx}deg`);
      tiltCard.style.setProperty("--ry", `${ry}deg`);
    });

    tiltCard.addEventListener("pointerleave", () => {
      tiltCard.style.setProperty("--rx", "0deg");
      tiltCard.style.setProperty("--ry", "0deg");
    });
  }
})();
