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

const gallery = document.getElementById("facility-photos");
const galleryControls = document.querySelector(".gallery-controls");
const [previousPhoto, nextPhoto] = galleryControls.querySelectorAll("button");

function updateGalleryControls() {
  const remaining = gallery.scrollWidth - gallery.clientWidth;
  galleryControls.hidden = remaining <= 1;
  previousPhoto.disabled = gallery.scrollLeft <= 1;
  nextPhoto.disabled = gallery.scrollLeft >= remaining - 1;
}

function moveGallery(direction) {
  const [first, second] = gallery.children;
  const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  gallery.scrollBy({ left: direction * step, behavior: reduceMotion ? "auto" : "smooth" });
}

previousPhoto.addEventListener("click", () => moveGallery(-1));
nextPhoto.addEventListener("click", () => moveGallery(1));
gallery.addEventListener("scroll", updateGalleryControls, { passive: true });
new ResizeObserver(updateGalleryControls).observe(gallery);
updateGalleryControls();

const floatingEnquiry = document.querySelector(".floating-enquiry");
const hero = document.querySelector(".hero");
const enquiry = document.getElementById("enquire");

function updateFloatingEnquiry() {
  const pastHero = hero.getBoundingClientRect().bottom <= 0;
  const beforeEnquiry = enquiry.getBoundingClientRect().top >= window.innerHeight;
  floatingEnquiry.hidden = !(pastHero && beforeEnquiry);
}

const enquiryObserver = new IntersectionObserver(updateFloatingEnquiry);
enquiryObserver.observe(hero);
enquiryObserver.observe(enquiry);
window.addEventListener("resize", updateFloatingEnquiry);
updateFloatingEnquiry();
