(() => {
  const browser = document.querySelector(".nearby-browser");
  const track = browser.querySelector(".nearby-track");
  const categories = browser.querySelector(".nearby-categories");
  const controls = browser.querySelector(".nearby-controls");
  const count = browser.querySelector(".nearby-count");
  const buttons = Array.from(categories.querySelectorAll("button"));
  const panels = Array.from(track.children);
  let selected = -1;

  function currentIndex() {
    const index = Math.round(track.scrollLeft / track.clientWidth);
    return Math.min(panels.length - 1, Math.max(0, index));
  }

  function updateCategory() {
    const index = currentIndex();
    if (index === selected) return;

    selected = index;
    buttons.forEach((button, position) => {
      const active = position === index;
      button.setAttribute("aria-pressed", String(active));
      panels[position].setAttribute("aria-hidden", String(!active));
      panels[position].tabIndex = active ? 0 : -1;
    });
    count.textContent = `${index + 1} / ${panels.length}`;

    const railBounds = categories.getBoundingClientRect();
    const buttonBounds = buttons[index].getBoundingClientRect();
    const leftOverflow = Math.min(0, buttonBounds.left - railBounds.left);
    const rightOverflow = Math.max(0, buttonBounds.right - railBounds.right);
    categories.scrollBy({ left: leftOverflow + rightOverflow });
  }

  function showCategory(index) {
    const next = (index + panels.length) % panels.length;
    track.scrollTo({ left: next * track.clientWidth, behavior: "instant" });
    updateCategory();
  }

  buttons.forEach((button, index) => button.addEventListener("click", () => showCategory(index)));
  controls.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => showCategory(currentIndex() + Number(button.dataset.nearbyStep)));
  });
  track.addEventListener("scroll", updateCategory, { passive: true });
  track.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    showCategory(currentIndex() + (event.key === "ArrowRight" ? 1 : -1));
  });

  browser.classList.add("is-interactive");
  categories.hidden = false;
  controls.hidden = false;
  updateCategory();
})();
