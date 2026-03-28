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

  const focusSectionForInteraction = (sectionEl) => {
    if (!sectionEl) return;
    if (!mqMobile?.matches) return;
    for (const el of scrollSections) {
      el.classList.remove("section-is-focused");
    }
    sectionEl.classList.add("section-is-focused");
  };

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

  // Songs carousel with play and skip controls
  const songsSection = document.getElementById("songs");
  const songCarousel = songsSection?.querySelector(".songs-carousel");
  const songItems = songCarousel ? Array.from(songCarousel.querySelectorAll(".song-item")) : [];
  const indicators = songsSection?.querySelectorAll(".indicator");
  let currentSongIndex = 0;
  let currentAudio = null;

  const showSong = (index) => {
    if (index < 0 || index >= songItems.length) return;
    
    // Stop current audio
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }

    // Hide all songs
    songItems.forEach((item) => {
      item.hidden = true;
    });

    // Show selected song
    songItems[index].hidden = false;
    currentSongIndex = index;
    currentAudio = songItems[index].querySelector("audio");

    // Update indicators
    indicators?.forEach((indicator, i) => {
      indicator.setAttribute("aria-pressed", i === index ? "true" : "false");
    });
  };

  // Setup play buttons
  songItems.forEach((item, index) => {
    const playBtn = item.querySelector(".btn-play");
    const skipBtn = item.querySelector(".btn-skip");
    const audio = item.querySelector("audio");

    playBtn?.addEventListener("click", () => {
      if (audio.paused) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        playBtn.classList.add("playing");
      } else {
        audio.pause();
        playBtn.classList.remove("playing");
      }
    });

    skipBtn?.addEventListener("click", () => {
      const nextIndex = (index + 1) % songItems.length;
      showSong(nextIndex);
    });

    audio?.addEventListener("ended", () => {
      playBtn.classList.remove("playing");
    });

    audio?.addEventListener("play", () => {
      playBtn.classList.add("playing");
    });

    audio?.addEventListener("pause", () => {
      playBtn.classList.remove("playing");
    });
  });

  // Setup indicator buttons
  indicators?.forEach((indicator) => {
    indicator.addEventListener("click", () => {
      const idx = parseInt(indicator.dataset.index, 10);
      showSong(idx);
    });
  });

  // Stop audio when leaving section
  if (!prefersReducedMotion && "IntersectionObserver" in window && songItems.length) {
    const songsObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            songItems.forEach((item) => {
              const audio = item.querySelector("audio");
              if (audio) {
                audio.pause();
                audio.currentTime = 0;
              }
            });
          }
        }
      },
      { root: null, threshold: 0.5, rootMargin: "0px 0px -10% 0px" },
    );
    songsObserver.observe(songsSection);
  }

  const envelope = document.getElementById("envelope");
  const startBtn = document.getElementById("startBtn");
  const nextSection = document.getElementById("beginning");

  let envelopeAnimating = false;
  let startRevealTimeout = null;

  const openEnvelope = () => {
    if (!envelope || envelopeAnimating) return;
    envelopeAnimating = true;
    focusSectionForInteraction(envelope.closest("section"));
    envelope.classList.remove("is-closing");
    envelope.classList.add("is-open");
    envelope.setAttribute("aria-label", "Letter opened");

    if (startBtn) {
      if (startRevealTimeout) window.clearTimeout(startRevealTimeout);
      startBtn.hidden = false;

      const revealDelayMs = prefersReducedMotion ? 0 : 2850;
      startRevealTimeout = window.setTimeout(() => {
        if (!startBtn) return;
        if (prefersReducedMotion) return;
        startBtn.animate?.(
          [
            { opacity: 0, transform: "translateY(6px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 700, easing: "ease", fill: "forwards" },
        );
      }, revealDelayMs);
    }

    const openLockMs = prefersReducedMotion ? 0 : 3200;
    window.setTimeout(() => {
      envelopeAnimating = false;
    }, openLockMs);
  };

  const closeEnvelope = () => {
    if (!envelope || envelopeAnimating) return;
    envelopeAnimating = true;

    envelope.classList.add("is-closing");
    // Keep .is-open during the close animation so the transforms start smoothly.
    envelope.setAttribute("aria-label", "Letter closed");

    if (startBtn) {
      if (startRevealTimeout) window.clearTimeout(startRevealTimeout);
      startBtn.hidden = true;
    }

    const closeLockMs = prefersReducedMotion ? 0 : 1050;
    window.setTimeout(() => {
      envelope.classList.remove("is-open");
      envelope.classList.remove("is-closing");
      envelopeAnimating = false;
    }, closeLockMs);
  };

  const toggleEnvelope = () => {
    const isOpen = envelope?.classList.contains("is-open") && !envelope.classList.contains("is-closing");
    if (isOpen) closeEnvelope();
    else openEnvelope();
  };

  envelope?.addEventListener("click", toggleEnvelope);
  envelope?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleEnvelope();
    }
  });

  startBtn?.addEventListener("click", () => {
    nextSection?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
  });

  // Memory box + greeting card flips
  const memoryBox = document.getElementById("memoryBox");
  const cardsStage = document.getElementById("cardsStage");
  const memoryCards = document.getElementById("cardsDesk");
  const memorySubtitle = memoryBox?.querySelector(".memory-box-caption-subtitle");

  // Build cards from your assets: card1.png ... card13.png
  const cardCount = 13;
  let memoryState = "closed"; // closed | opening | open | closing

  const ensureCards = () => {
    if (!memoryCards) return;
    if (memoryCards.children.length) return; // already built

    const frag = document.createDocumentFragment();
    for (let i = 1; i <= cardCount; i++) {
      const card = document.createElement("div");
      card.className = "drag-card";
      card.tabIndex = 0;
      card.setAttribute("role", "img");
      card.setAttribute("aria-label", `Memory card ${i}`);
      card.dataset.cardIndex = String(i);
      card.dataset.tx = "0";
      card.dataset.ty = "0";
      card.style.setProperty("--dx", "0px");
      card.style.setProperty("--dy", "0px");

      const img = document.createElement("img");
      img.src = `./assets/card${i}.png`;
      img.alt = "";
      img.loading = "eager";

      card.appendChild(img);
      frag.appendChild(card);
    }
    memoryCards.appendChild(frag);
  };

  ensureCards();

  // Drag the stacked cards freely using CSS transforms.
  let dragSetup = false;
  const dragState = {
    el: null,
    startX: 0,
    startY: 0,
    baseTx: 0,
    baseTy: 0,
    rafId: 0,
    nextTx: 0,
    nextTy: 0,
  };

  let zIndexTop = 10;

  const resetAllTransforms = () => {
    if (!memoryCards) return;
    const cards = Array.from(memoryCards.querySelectorAll(".drag-card"));
    for (const card of cards) {
      card.dataset.tx = "0";
      card.dataset.ty = "0";
      card.style.setProperty("--dx", "0px");
      card.style.setProperty("--dy", "0px");
      card.classList.remove("dragging");
      card.style.zIndex = "1";
    }
    zIndexTop = 10;
  };

  const applyDragTransform = () => {
    if (!dragState.el) return;
    dragState.el.dataset.tx = String(dragState.nextTx);
    dragState.el.dataset.ty = String(dragState.nextTy);
    dragState.el.style.setProperty("--dx", `${dragState.nextTx}px`);
    dragState.el.style.setProperty("--dy", `${dragState.nextTy}px`);
  };

  const setupDrag = () => {
    if (dragSetup) return;
    if (!memoryCards) return;

    memoryCards.addEventListener("pointerdown", (e) => {
      const target = e.target;
      const card = target instanceof Element ? target.closest(".drag-card") : null;
      if (!card) return;

      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      focusSectionForInteraction(memoryBox.closest("section"));

      dragState.el = card;
      dragState.startX = e.clientX;
      dragState.startY = e.clientY;
      dragState.baseTx = parseFloat(card.dataset.tx || "0");
      dragState.baseTy = parseFloat(card.dataset.ty || "0");
      dragState.nextTx = dragState.baseTx;
      dragState.nextTy = dragState.baseTy;

      card.setPointerCapture(e.pointerId);
      card.classList.add("dragging");
      zIndexTop += 1;
      card.style.zIndex = String(zIndexTop);
    });

    window.addEventListener("pointermove", (e) => {
      if (!dragState.el) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      dragState.nextTx = dragState.baseTx + dx;
      dragState.nextTy = dragState.baseTy + dy;
      if (dragState.rafId) return;
      dragState.rafId = window.requestAnimationFrame(() => {
        dragState.rafId = 0;
        applyDragTransform();
      });
    });

    const endDrag = () => {
      if (!dragState.el) return;
      dragState.el.classList.remove("dragging");
      dragState.el = null;
    };

    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);

    dragSetup = true;
  };

  // Reset cards to original stacked positions
  const resetBtn = document.getElementById("resetCardsBtn");
  resetBtn?.addEventListener("click", () => {
    focusSectionForInteraction(memoryBox.closest("section"));
    resetAllTransforms();
  });

  const openMemoryBox = () => {
    if (!memoryBox || !memoryCards) return;
    if (memoryBox.getAttribute("aria-expanded") === "true") return;

    if (cardsStage) cardsStage.hidden = false;

    memoryState = "opening";
    const section = memoryBox.closest("section");
    // Make sure the section is fully visible (override scroll fade/blur).
    if (section) {
      section.style.opacity = "1";
      section.style.filter = "none";
      section.style.pointerEvents = "auto";
      section.style.zIndex = "10";
    }
    memoryBox.setAttribute("aria-expanded", "true");
    if (memorySubtitle) memorySubtitle.textContent = "Drag the cards";
    setupDrag();
    memoryBox.classList.add("is-open");

    // Fresh z-index stacking order when re-opening
    zIndexTop = 10;
    for (const card of memoryCards?.querySelectorAll(".drag-card") || []) {
      card.style.zIndex = "1";
    }

    cardsStage?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    memoryState = "open";
    return;
  };

  const closeMemoryBox = () => {
    if (!memoryBox || !memoryCards) return;
    if (memoryBox.getAttribute("aria-expanded") !== "true") return;

    const section = memoryBox.closest("section");
    if (section) {
      section.style.opacity = "";
      section.style.filter = "";
      section.style.pointerEvents = "";
      section.style.zIndex = "";
    }

    if (cardsStage) cardsStage.hidden = true;
    resetAllTransforms();
    zIndexTop = 10;
    memoryBox.setAttribute("aria-expanded", "false");
    if (memorySubtitle) memorySubtitle.textContent = "Tap to open";
    memoryState = "closed";
    memoryBox.classList.remove("is-open");
    return;
  };

  const toggleMemoryBox = () => {
    const isExpanded = memoryBox?.getAttribute("aria-expanded") === "true";
    if (isExpanded) closeMemoryBox();
    else openMemoryBox();
  };

  // Ensure the section becomes interactable/visible on mobile
  memoryBox?.addEventListener("click", () => {
    focusSectionForInteraction(memoryBox.closest("section"));
  });

  memoryBox?.addEventListener("click", () => toggleMemoryBox());
  memoryBox?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      focusSectionForInteraction(memoryBox.closest("section"));
      toggleMemoryBox();
    }
  });

  // Note: old flip logic removed in favor of drag-and-drop cards.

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

