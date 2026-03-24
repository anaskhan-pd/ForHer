(() => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const prefersReducedMotion = !!reduceMotion?.matches;
  if (prefersReducedMotion) {
    document.documentElement.style.scrollBehavior = "auto";
  }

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

