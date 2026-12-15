function initTabs(tabList) {
  const tabs = Array.from(tabList.querySelectorAll("button"));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  const track = tabList.nextElementSibling;
  const mobile = window.matchMedia("(max-width: 740px)");
  let activeIndex = 0;
  let scrollTimer;

  const controls = document.createElement("div");
  controls.className = "swipe-controls";
  const previous = document.createElement("button");
  const next = document.createElement("button");
  const progress = document.createElement("span");
  const position = document.createElement("strong");
  const hint = document.createElement("small");
  progress.className = "swipe-progress";
  position.setAttribute("aria-live", "polite");
  position.setAttribute("aria-atomic", "true");
  hint.textContent = "Swipe left or right";
  progress.append(position, hint);
  [previous, next].forEach((button, index) => {
    button.type = "button";
    button.textContent = index ? "→" : "←";
    button.setAttribute("aria-label", `${index ? "Next" : "Previous"} ${tabList.dataset.swipeLabel}`);
    button.setAttribute("aria-controls", track.id);
  });
  controls.append(previous, progress, next);
  track.before(controls);
  track.classList.add("is-swipe-track");
  tabList.style.setProperty("--tab-count", tabs.length);

  function fitTrack() {
    if (!mobile.matches) return;
    const height = `${Math.ceil(panels[activeIndex].getBoundingClientRect().height)}px`;
    if (track.style.height !== height) track.style.height = height;
  }

  function panelPosition(index) {
    return track.scrollLeft + panels[index].getBoundingClientRect().left - track.getBoundingClientRect().left;
  }

  function selectTab(index, focus = false, scroll = true) {
    activeIndex = index;
    tabs.forEach((tab, position) => {
      const selected = position === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[position].hidden = !mobile.matches && !selected;
      panels[position].toggleAttribute("inert", mobile.matches && !selected);
      if (mobile.matches) panels[position].setAttribute("aria-hidden", String(!selected));
      else panels[position].removeAttribute("aria-hidden");
    });
    controls.hidden = !mobile.matches;
    previous.disabled = index === 0;
    next.disabled = index === tabs.length - 1;
    position.textContent = `${tabs[index].firstChild.textContent.trim()} · ${index + 1} / ${tabs.length}`;
    fitTrack();

    if (mobile.matches && scroll) {
      track.scrollTo({ left: panelPosition(index), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }

    if (focus) tabs[index].focus();
  }

  previous.addEventListener("click", () => selectTab(Math.max(0, activeIndex - 1)));
  next.addEventListener("click", () => selectTab(Math.min(tabs.length - 1, activeIndex + 1)));
  track.addEventListener("scroll", () => {
    clearTimeout(scrollTimer);
    if (!mobile.matches) return;
    scrollTimer = setTimeout(() => {
      const left = track.getBoundingClientRect().left;
      const distances = panels.map(panel => Math.abs(panel.getBoundingClientRect().left - left));
      selectTab(distances.indexOf(Math.min(...distances)), false, false);
    }, 120);
  }, { passive: true });
  new ResizeObserver(fitTrack).observe(track);
  const panelResize = new ResizeObserver(fitTrack);
  panels.forEach(panel => panelResize.observe(panel));
  mobile.addEventListener("change", () => {
    clearTimeout(scrollTimer);
    track.style.removeProperty("height");
    selectTab(activeIndex, false, false);
    if (mobile.matches) track.scrollTo({ left: panelPosition(activeIndex), behavior: "instant" });
    else track.scrollTo({ left: 0, behavior: "instant" });
  });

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
