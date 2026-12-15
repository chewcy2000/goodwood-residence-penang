(() => {
  if (!("IntersectionObserver" in window) || typeof Element.prototype.animate !== "function") return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pending = new Set(document.querySelectorAll("[data-reveal]"));
  const running = new Set();
  const easing = "cubic-bezier(.22, 1, .36, 1)";

  function animate(element, keyframes, options) {
    const animation = element.animate(keyframes, options);
    running.add(animation);
    animation.finished.then(() => running.delete(animation), () => running.delete(animation));
  }

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting || !pending.has(entry.target)) return;
      const element = entry.target;
      pending.delete(element);
      observer.unobserve(element);
      element.dataset.revealPlayed = "true";
      if (reducedMotion.matches || element.matches(":focus-within")) return;

      const delay = Math.min(200, Math.max(0, Number(element.dataset.revealDelay) || 0));
      const distance = element.dataset.reveal === "text" ? 18 : 24;
      animate(element, [
        { opacity: 0, transform: `translate3d(0, ${distance}px, 0)` },
        { opacity: 1, transform: "translate3d(0, 0, 0)" }
      ], { duration: 650, delay, easing, fill: "backwards" });

      // Zoom only the three ordinary photos, leaving plan diagrams and gallery crops intact.
      if (element.dataset.reveal === "photo") {
        const photo = element.querySelector("img");
        if (photo) animate(photo, [
          { transform: "scale(1.045)" },
          { transform: "scale(1)" }
        ], { duration: 1100, delay, easing, fill: "backwards" });
      }
    });
  }, { threshold: .08, rootMargin: "0px 0px -32px 0px" });

  function syncMotionPreference() {
    if (reducedMotion.matches) {
      observer.disconnect();
      running.forEach(animation => animation.cancel());
      running.clear();
    } else {
      pending.forEach(element => observer.observe(element));
    }
  }

  reducedMotion.addEventListener("change", syncMotionPreference);
  syncMotionPreference();
})();
