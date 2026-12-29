(() => {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Safe progressive scroll reveal: only hide elements strictly below the viewport
  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const revealVisibleNow = () => {
      const vh = window.innerHeight || 900;
      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 1.02) {
          el.classList.remove("reveal-pending");
          el.classList.add("is-visible");
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        let batchIndex = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.style.transitionDelay = `${Math.min(batchIndex * 70, 210)}ms`;
            el.classList.remove("reveal-pending");
            el.classList.add("is-visible");
            observer.unobserve(el);
            batchIndex += 1;
          }
        });
      },
      { threshold: 0.02, rootMargin: "0px 0px -20px 0px" }
    );

    const vh = window.innerHeight || 900;
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top >= vh * 1.02) {
        el.classList.add("reveal-pending");
        observer.observe(el);
      } else {
        el.classList.add("is-visible");
      }
    });

    window.addEventListener("hashchange", () => requestAnimationFrame(revealVisibleNow));
    window.addEventListener("scroll", revealVisibleNow, { passive: true });
  }

  // 2. Subtle scroll-linked scale on hero photograph
  const heroImg = document.querySelector(".hero-media img");
  if (heroImg && !prefersReducedMotion) {
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const progress = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1);
          const scale = 1.06 - progress * 0.06;
          const shift = progress * 28;
          heroImg.style.transform = `scale(${scale.toFixed(4)}) translateY(${shift.toFixed(1)}px)`;
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  // 3. Interactive 6-day itinerary filter
  const tabs = Array.from(document.querySelectorAll(".day-tab"));
  const panels = Array.from(document.querySelectorAll("[data-day-panel]"));

  function selectDay(dayKey) {
    tabs.forEach((tab) => {
      const active = tab.dataset.day === dayKey;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    panels.forEach((panel) => {
      const visible = dayKey === "all" || panel.dataset.dayPanel === dayKey;
      panel.classList.toggle("is-hidden", !visible);
      if (visible) {
        panel.querySelectorAll("[data-reveal]").forEach((el) => {
          el.classList.add("is-visible");
        });
      }
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      selectDay(tab.dataset.day);
      tab.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      const itineraryEl = document.getElementById("itinerary");
      if (itineraryEl && window.scrollY > itineraryEl.offsetTop + 120) {
        itineraryEl.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      }
    });
  });

  // Back-to-top button visibility & action
  const backToTopBtn = document.getElementById("back-to-top");
  if (backToTopBtn) {
    const toggleBackToTop = () => {
      backToTopBtn.classList.toggle("is-shown", window.scrollY > 560);
    };
    window.addEventListener("scroll", toggleBackToTop, { passive: true });
    toggleBackToTop();
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  // If clicking a quick route overview link while filtered, restore all days first
  document.querySelectorAll(".route-strip a").forEach((link) => {
    link.addEventListener("click", () => {
      selectDay("all");
    });
  });

  // Allow direct ?day=1..6 deep links
  const initialDay = new URLSearchParams(window.location.search).get("day");
  if (initialDay && ["1", "2", "3", "4", "5", "6"].includes(initialDay)) {
    selectDay(initialDay);
  }

  // 4. Persistent packing checklist (localStorage)
  const CHECK_KEY = "kyushu_trip_checklist_v1";
  const checkboxes = Array.from(document.querySelectorAll("#packing-list input[type='checkbox']"));
  const statusEl = document.getElementById("checklist-status");

  function loadChecklist() {
    try {
      const saved = JSON.parse(localStorage.getItem(CHECK_KEY) || "{}");
      checkboxes.forEach((cb) => {
        if (saved[cb.dataset.item]) cb.checked = true;
      });
    } catch {
      // ignore storage errors
    }
    updateChecklistStatus();
  }

  function updateChecklistStatus() {
    const done = checkboxes.filter((cb) => cb.checked).length;
    if (statusEl) {
      statusEl.textContent = `已完成 ${done} / ${checkboxes.length} 項準備`;
    }
  }

  checkboxes.forEach((cb) => {
    cb.addEventListener("change", () => {
      const state = {};
      checkboxes.forEach((item) => {
        state[item.dataset.item] = item.checked;
      });
      try {
        localStorage.setItem(CHECK_KEY, JSON.stringify(state));
      } catch {
        // ignore storage errors
      }
      updateChecklistStatus();
    });
  });
  loadChecklist();

  // 5. Persistent trip memo inputs (localStorage)
  const MEMO_KEY = "kyushu_trip_memo_v1";
  const memoInputs = Array.from(document.querySelectorAll("#trip-memo input"));

  try {
    const savedMemo = JSON.parse(localStorage.getItem(MEMO_KEY) || "{}");
    memoInputs.forEach((input) => {
      if (savedMemo[input.name]) input.value = savedMemo[input.name];
    });
  } catch {
    // ignore storage errors
  }

  memoInputs.forEach((input) => {
    input.addEventListener("input", () => {
      const data = {};
      memoInputs.forEach((el) => {
        data[el.name] = el.value;
      });
      try {
        localStorage.setItem(MEMO_KEY, JSON.stringify(data));
      } catch {
        // ignore storage errors
      }
    });
  });
})();
