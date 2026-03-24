(() => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = !!reduceMotion?.matches;
  if (prefersReducedMotion) {
    document.documentElement.style.scrollBehavior = "auto";
  }

  /* Desktop: soft fade vs intersection. Mobile: one focused section (sharp), rest faded + blurred */
  const scrollSections = Array.from(document.querySelectorAll("main > .section"));
  const mqMobile = window.matchMedia?.("(max-width: 719px)");
  let desktopFadeObserver = null;
  let mobileScrollRaf = 0;

  const resetSectionPresentation = () => {
    desktopFadeObserver?.disconnect();
    desktopFadeObserver = null;
    window.removeEventListener("scroll", onMobileScroll);
    window.removeEventListener("resize", pickFocusedSection);
    for (const el of scrollSections) {
      el.style.removeProperty("opacity");
      el.classList.remove("section-is-focused");
    }
  };

  const pickFocusedSection = () => {
    if (!scrollSections.length) return;
    const mid = window.innerHeight * 0.42;
    let best = null;
    let bestScore = Number.NEGATIVE_INFINITY;
    for (const el of scrollSections) {
      const r = el.getBoundingClientRect();
      const center = r.top + r.height / 2;
      const visibleH = Math.max(0, Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0));
      const ratio = visibleH / Math.max(1, r.height);
      const dist = Math.abs(center - mid);
      const score = ratio * 140 - dist * 0.12;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    const chosen = best ?? scrollSections[0];
    for (const el of scrollSections) {
      el.classList.toggle("section-is-focused", el === chosen);
    }
  };

  const onMobileScroll = () => {
    if (mobileScrollRaf) return;
    mobileScrollRaf = window.requestAnimationFrame(() => {
      mobileScrollRaf = 0;
      pickFocusedSection();
    });
  };

  const setupSectionPresentation = () => {
    resetSectionPresentation();

    if (prefersReducedMotion || !scrollSections.length) return;

    const isMobile = !!mqMobile?.matches;

    if (isMobile) {
      pickFocusedSection();
      window.addEventListener("scroll", onMobileScroll, { passive: true });
      window.addEventListener("resize", pickFocusedSection, { passive: true });
      return;
    }

    if (!("IntersectionObserver" in window)) return;

    const thresholds = Array.from({ length: 33 }, (_, i) => i / 32);
    desktopFadeObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const t = entry.intersectionRatio;
          const opacity = 0.38 + 0.62 * t;
          entry.target.style.opacity = String(opacity);
        }
      },
      { root: null, threshold: thresholds, rootMargin: "-10% 0px -10% 0px" },
    );
    for (const el of scrollSections) desktopFadeObserver.observe(el);
  };

  setupSectionPresentation();
  mqMobile?.addEventListener?.("change", setupSectionPresentation);

  // Soft scroll reveals
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      },
      { root: null, threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );

    for (const el of revealEls) io.observe(el);
  } else {
    for (const el of revealEls) el.classList.add("is-visible");
  }

  const envelope = document.getElementById("envelope");
  const startBtn = document.getElementById("startBtn");
  const nextSection = document.getElementById("beginning");

  let envelopeOpened = false;
  const openEnvelope = () => {
    if (!envelope || envelopeOpened) return;
    envelopeOpened = true;

    envelope.classList.add("is-open");
    envelope.setAttribute("aria-label", "Letter opened");

    if (startBtn) {
      startBtn.hidden = false;
      const revealDelayMs = prefersReducedMotion ? 0 : 2850;
      window.setTimeout(() => {
        startBtn.animate?.(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 700, easing: "ease", fill: "forwards" },
        );
      }, revealDelayMs);
    }
  };

  envelope?.addEventListener("click", openEnvelope);
  envelope?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openEnvelope();
    }
  });

  startBtn?.addEventListener("click", () => {
    nextSection?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  // Memory box + greeting card flips
  const memoryBox = document.getElementById("memoryBox");
  const memoryCards = document.getElementById("memoryCards");

  memoryBox?.addEventListener("click", () => {
    if (!memoryBox || !memoryCards) return;
    const isOpen = memoryBox.getAttribute("aria-expanded") === "true";
    memoryBox.setAttribute("aria-expanded", String(!isOpen));
    memoryCards.hidden = isOpen;

    if (!isOpen) {
      // Reset cards when opening for a clean first impression
      for (const c of memoryCards.querySelectorAll(".gcard.is-open")) {
        c.classList.remove("is-open");
      }
      memoryCards.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "nearest" });
    }
  });

  if (memoryCards) {
    memoryCards.addEventListener("click", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const card = target.closest(".gcard");
      if (!(card instanceof HTMLButtonElement)) return;
      card.classList.toggle("is-open");
    });

    memoryCards.addEventListener("keydown", (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return;
      const card = target.closest(".gcard");
      if (!(card instanceof HTMLButtonElement)) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        card.classList.toggle("is-open");
      }
    });
  }

  const form = document.getElementById("noteForm");
  const input = document.getElementById("noteInput");
  const output = document.getElementById("noteOutput");

  const saved = localStorage.getItem("forher_note");
  if (saved && output) {
    output.textContent = `Saved note: “${saved}”`;
  }

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!input || !output) return;

    const value = input.value.trim();
    if (!value) {
      output.textContent = "Write a short note first.";
      return;
    }

    localStorage.setItem("forher_note", value);
    output.textContent = `Saved note: “${value}”`;
    input.value = "";
  });

  document.getElementById("scrollTopBtn")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
  });
})();

