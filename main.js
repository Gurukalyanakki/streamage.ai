/**
 * Streamage / Intelligence Designed To Evolve — Main Script
 */

document.addEventListener("DOMContentLoaded", () => {
  initStatsCountUp();
  initMobileMenu();
});

/**
 * 1. Count-Up Animation for Stats Footer
 * Ease: easeOutCubic
 * Duration: 1500 + i * 80 ms
 * Start offset: 480 + i * 90 ms
 * IntersectionObserver threshold: 0.25 (run once)
 */
function initStatsCountUp() {
  const statItems = document.querySelectorAll(".stat-item");
  if (!statItems.length) return;

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function animateValue(item, index) {
    const target = parseFloat(item.getAttribute("data-target") || "0");
    const decimals = parseInt(item.getAttribute("data-decimals") || "0", 10);
    const numEl = item.querySelector(".num");
    if (!numEl) return;

    const duration = 1500 + index * 80;
    const startDelay = 480 + index * 90;

    setTimeout(() => {
      let startTime = null;

      function step(currentTime) {
        if (!startTime) startTime = currentTime;
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = easeOutCubic(progress);
        const currentVal = target * easedProgress;

        numEl.textContent = currentVal.toFixed(decimals);

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          numEl.textContent = target.toFixed(decimals);
        }
      }

      requestAnimationFrame(step);
    }, startDelay);
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          statItems.forEach((item, idx) => {
            animateValue(item, idx);
          });
          obs.disconnect();
        }
      });
    },
    { threshold: 0.25 }
  );

  const statsFooter = document.querySelector(".stats-footer");
  if (statsFooter) {
    observer.observe(statsFooter);
  }
}

/**
 * 2. Mobile Menu Management (<= 720px)
 */
function initMobileMenu() {
  const burgerBtn = document.getElementById("burgerBtn");
  const mobileMenuSheet = document.getElementById("mobileMenuSheet");
  const mobileOverlay = document.getElementById("mobileOverlay");
  const mobileLinks = document.querySelectorAll(".mobile-nav-link, .mobile-sign-in");

  if (!burgerBtn || !mobileMenuSheet || !mobileOverlay) return;

  function openMenu() {
    burgerBtn.classList.add("open");
    burgerBtn.setAttribute("aria-expanded", "true");
    mobileMenuSheet.removeAttribute("hidden");
    mobileOverlay.removeAttribute("hidden");
    document.body.classList.add("menu-open");
  }

  function closeMenu() {
    burgerBtn.classList.remove("open");
    burgerBtn.setAttribute("aria-expanded", "false");
    mobileMenuSheet.setAttribute("hidden", "");
    mobileOverlay.setAttribute("hidden", "");
    document.body.classList.remove("menu-open");
  }

  burgerBtn.addEventListener("click", () => {
    const isOpen = burgerBtn.classList.contains("open");
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  mobileOverlay.addEventListener("click", closeMenu);

  mobileLinks.forEach((link) => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && burgerBtn.classList.contains("open")) {
      closeMenu();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 720 && burgerBtn.classList.contains("open")) {
      closeMenu();
    }
  });
}
