"use strict";

const tabs = document.querySelector(".program-tabs");
const dateLinks = [...tabs.querySelectorAll(".day-link")];
const days = dateLinks.map(link => document.getElementById(link.hash.slice(1)));
let selectedDay = 0;

function showDay(index) {
  selectedDay = index;
  dateLinks.forEach((link, position) => {
    const active = position === index;
    link.setAttribute("aria-selected", String(active));
    link.tabIndex = active ? 0 : -1;
    days[position].hidden = !active;
  });
}

function dayIndex(hash) {
  return dateLinks.findIndex(link => link.hash === hash);
}

function selectDate(index, focus = false, scroll = false) {
  const link = dateLinks[index];
  if (location.hash !== link.hash) history.pushState(null, "", link.hash);
  showDay(index);
  if (focus) link.focus({ preventScroll: true });
  if (scroll) document.getElementById("schedule").scrollIntoView();
}

function modifiedClick(event) {
  return event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
}

tabs.setAttribute("role", "tablist");
dateLinks.forEach((link, index) => {
  link.setAttribute("role", "tab");
  link.setAttribute("aria-controls", days[index].id);
  days[index].setAttribute("role", "tabpanel");
  days[index].setAttribute("aria-labelledby", link.id);
  days[index].tabIndex = 0;

  link.addEventListener("click", event => {
    if (modifiedClick(event)) return;
    event.preventDefault();
    selectDate(index);
  });
});

tabs.addEventListener("keydown", event => {
  let index;
  switch (event.key) {
    case "ArrowRight": index = (selectedDay + 1) % dateLinks.length; break;
    case "ArrowLeft": index = (selectedDay + dateLinks.length - 1) % dateLinks.length; break;
    case "Home": index = 0; break;
    case "End": index = dateLinks.length - 1; break;
    default: return;
  }
  event.preventDefault();
  selectDate(index, true);
});

document.querySelectorAll(".next-day").forEach(link => {
  link.addEventListener("click", event => {
    if (modifiedClick(event)) return;
    event.preventDefault();
    selectDate(dayIndex(link.hash), true, true);
  });
});

showDay(Math.max(0, dayIndex(location.hash)));
window.addEventListener("hashchange", () => {
  const index = dayIndex(location.hash);
  if (index >= 0) showDay(index);
  else if (!location.hash) showDay(0);
});

function setUpPresentation() {
  const dialog = document.getElementById("presentation");
  if (typeof dialog.showModal !== "function") return;

  const desktop = matchMedia("(min-width: 980px)");
  const launch = document.getElementById("launch");
  const body = document.getElementById("slide-body");
  const status = document.getElementById("slide-status");
  const previous = document.getElementById("previous-slide");
  const next = document.getElementById("next-slide");
  const close = document.getElementById("close-slides");

  function coverSlide() {
    const cover = document.querySelector(".program-cover").cloneNode(true);
    cover.removeAttribute("aria-labelledby");
    cover.querySelector("h1").removeAttribute("id");
    const scheduleLink = cover.querySelector('a[href="#schedule"]');
    scheduleLink.addEventListener("click", event => {
      if (modifiedClick(event)) return;
      event.preventDefault();
      showSlide(1);
      next.focus();
    });
    return cover;
  }

  function daySlides(day, dayPosition) {
    const events = [...day.querySelectorAll(".event")];
    const pageCount = Math.ceil(events.length / 8);
    const perPage = Math.ceil(events.length / pageCount);
    const title = day.querySelector("h3").lastChild.textContent.trim();

    return Array.from({ length: pageCount }, (_, page) => () => {
      const section = document.createElement("section");
      section.className = "shell show-slide";

      const caption = document.createElement("p");
      caption.className = "show-date";
      caption.textContent = day.dataset.date;
      if (pageCount > 1) caption.textContent += ` · часть ${page + 1} из ${pageCount}`;

      const heading = document.createElement("h2");
      heading.textContent = title;

      const list = document.createElement("ol");
      list.className = "events show-events";
      const firstEvent = page * perPage;
      for (const event of events.slice(firstEvent, firstEvent + perPage)) {
        list.append(event.cloneNode(true));
      }

      const link = document.createElement("a");
      link.className = "text-link show-date-link";
      link.href = `#${day.id}`;
      link.textContent = "Открыть этот день на сайте";
      link.addEventListener("click", event => {
        if (modifiedClick(event)) return;
        event.preventDefault();
        dialog.close();
        selectDate(dayPosition, true, true);
      });

      section.append(caption, heading, list, link);
      return section;
    });
  }

  const slides = [coverSlide, ...days.flatMap(daySlides)];
  let index = 0;

  function showSlide(position) {
    if (position < 0 || position >= slides.length) return;
    index = position;

    const active = document.activeElement;
    const slide = slides[index]();
    body.replaceChildren(slide);
    body.scrollTop = 0;
    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    if (active === previous && previous.disabled) next.focus();
    if (active === next && next.disabled) previous.focus();

    const title = slide.querySelector("h1, h2").textContent;
    status.textContent = `Экран ${index + 1} из ${slides.length}. ${title}`;
  }

  launch.hidden = false;
  launch.addEventListener("click", () => {
    if (!desktop.matches) return;
    dialog.showModal();
    document.body.classList.add("presenting");
    showSlide(0);
    close.focus();
  });
  close.addEventListener("click", () => dialog.close());
  previous.addEventListener("click", () => showSlide(index - 1));
  next.addEventListener("click", () => showSlide(index + 1));
  desktop.addEventListener("change", event => {
    if (!event.matches && dialog.open) dialog.close();
  });
  dialog.addEventListener("close", () => document.body.classList.remove("presenting"));
  dialog.addEventListener("keydown", event => {
    const positions = {
      ArrowLeft: index - 1, PageUp: index - 1,
      ArrowRight: index + 1, PageDown: index + 1,
      Home: 0, End: slides.length - 1,
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    showSlide(positions[event.key]);
  });
}

setUpPresentation();
