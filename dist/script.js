function initTabs(tabList) {
  const tabs = Array.from(tabList.querySelectorAll("button"));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));

  function selectTab(index, focus = false) {
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !selected;
    });

    if (focus) tabs[index].focus();
  }

  tabList.setAttribute("role", "tablist");
  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    panels[index].setAttribute("role", "tabpanel");
    panels[index].setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => selectTab(index));
  });

  tabList.addEventListener("keydown", (event) => {
    const current = tabs.indexOf(event.target);
    if (current < 0) return;

    let next;
    switch (event.key) {
      case "ArrowRight": next = (current + 1) % tabs.length; break;
      case "ArrowLeft": next = (current - 1 + tabs.length) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }

    event.preventDefault();
    selectTab(next, true);
  });

  selectTab(0);
  tabList.hidden = false;
}

document.querySelectorAll(".tabs").forEach(initTabs);

const podium = document.getElementById("level-7");
const podiumToggle = podium.querySelector(".podium-toggle");
podium.dataset.podiumExpanded = "false";
podiumToggle.hidden = false;
podiumToggle.addEventListener("click", () => {
  const expanded = podiumToggle.getAttribute("aria-expanded") !== "true";
  podiumToggle.setAttribute("aria-expanded", String(expanded));
  podium.dataset.podiumExpanded = String(expanded);
  podiumToggle.textContent = expanded ? "Show less" : "Show more";
});

const gallery = document.getElementById("facility-photos");
const galleryControls = document.querySelector(".gallery-controls");
const [previousPhoto, nextPhoto] = galleryControls.querySelectorAll("button");
const galleryCount = document.querySelector(".gallery-count");
const galleryFilters = document.querySelector(".gallery-filters");
const galleryCards = Array.from(gallery.children);

function visibleGalleryCards() {
  return galleryCards.filter(card => !card.hidden);
}

function updateGalleryControls() {
  const remaining = gallery.scrollWidth - gallery.clientWidth;
  galleryControls.hidden = remaining <= 1;
  previousPhoto.disabled = gallery.scrollLeft <= 1;
  nextPhoto.disabled = gallery.scrollLeft >= remaining - 1;
  const cards = visibleGalleryCards();
  const frame = gallery.getBoundingClientRect();
  const shown = cards.filter(card => {
    const bounds = card.getBoundingClientRect();
    return bounds.right > frame.left + 1 && bounds.left < frame.right - 1;
  });
  const first = cards.indexOf(shown[0] || cards[0]) + 1;
  const last = cards.indexOf(shown[shown.length - 1] || cards[0]) + 1;
  galleryCount.textContent = `${first === last ? first : `${first}–${last}`} / ${cards.length}`;
}

function moveGallery(direction) {
  const maximum = gallery.scrollWidth - gallery.clientWidth;
  const left = gallery.getBoundingClientRect().left;
  const padding = parseFloat(getComputedStyle(gallery).scrollPaddingLeft) || 0;
  const targets = [0, ...visibleGalleryCards().map(card => Math.max(0, Math.min(maximum,
    gallery.scrollLeft + card.getBoundingClientRect().left - left - padding))), maximum];
  const target = direction > 0
    ? targets.find(position => position > gallery.scrollLeft + 1)
    : targets.reverse().find(position => position < gallery.scrollLeft - 1);
  if (target === undefined) return;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gallery.scrollTo({ left: target, behavior: reduceMotion ? "auto" : "smooth" });
}

previousPhoto.addEventListener("click", () => moveGallery(-1));
nextPhoto.addEventListener("click", () => moveGallery(1));

galleryFilters.querySelectorAll("button").forEach(button => {
  button.addEventListener("click", () => {
    const filter = button.dataset.photoFilter;
    galleryFilters.querySelectorAll("button").forEach(option => option.setAttribute("aria-pressed", String(option === button)));
    galleryCards.forEach(card => { card.hidden = filter !== "all" && card.dataset.photoGroup !== filter; });
    gallery.scrollTo({ left: 0, behavior: "instant" });
    updateGalleryControls();
  });
});
galleryFilters.hidden = false;

gallery.addEventListener("keydown", event => {
  if (event.target !== gallery || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  if (event.key === "Home" || event.key === "End") {
    gallery.scrollTo({ left: event.key === "Home" ? 0 : gallery.scrollWidth, behavior: "instant" });
  } else {
    moveGallery(event.key === "ArrowLeft" ? -1 : 1);
  }
});
gallery.addEventListener("scroll", updateGalleryControls, { passive: true });
new ResizeObserver(updateGalleryControls).observe(gallery);
updateGalleryControls();
