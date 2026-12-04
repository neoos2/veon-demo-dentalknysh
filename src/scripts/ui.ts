// Small interactions: mobile menu, compact header, mobile bottom bar, results tabs.
// Everything works (or stays readable) without this script.

const root = document.documentElement;

// Mobile menu: native <details>; close after choosing an item or on Escape.
const menu = document.querySelector<HTMLDetailsElement>("[data-menu]");
if (menu) {
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => { menu.open = false; }));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary")?.focus(); }
  });
  menu.addEventListener("toggle", () => root.classList.toggle("menu-open", menu.open));
}

// Header: 80 → 64 px after the first scroll (transform only, the header is fixed).
const onScroll = () => root.classList.toggle("is-scrolled", window.scrollY > 24);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// Mobile bottom bar: shown while the hero plate is out of view.
const bar = document.querySelector<HTMLElement>("[data-mbar]");
const plate = document.querySelector<HTMLElement>("[data-plate]");
const toggle = document.querySelector<HTMLButtonElement>("[data-mbar-toggle]");
const msg = document.querySelector<HTMLElement>("[data-mbar-msg]");
if (bar && plate && "IntersectionObserver" in window) {
  root.classList.add("has-mbar");
  const io = new IntersectionObserver(([entry]) => {
    const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
    bar.classList.toggle("is-shown", show);
    if (!show && toggle && msg) { msg.hidden = true; toggle.setAttribute("aria-expanded", "false"); }
  });
  io.observe(plate);
}
if (toggle && msg) {
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    msg.hidden = !open;
  });
}

// Results tabs (WAI-ARIA tabs with arrow keys). Without JS both panels are shown one after another.
const tablist = document.querySelector<HTMLElement>("[data-tabs]");
if (tablist) {
  const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>("[role=tab]"));
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls") || "")!);
  tablist.hidden = false;
  tablist.closest(".res")?.classList.add("has-tabs");
  const select = (i: number, focus = false, reveal = true) => {
    tabs.forEach((t, j) => {
      const on = i === j;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      panels[j].classList.toggle("is-active", on);
      panels[j].hidden = !on;
    });
    tablist.style.setProperty("--tab", String(i));
    if (focus) tabs[i].focus();
    // photos in the newly shown panel are already in view: reveal them
    // a panel opened by the user shows its photos at once, no clip animation, no lazy wait
    if (reveal) {
      panels[i].querySelectorAll("img").forEach((img) => { img.loading = "eager"; });
      panels[i].querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-visible", "is-instant"));
    }
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(i));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        select((i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length, true);
      }
    });
  });
  select(0, false, false);
  // load the hidden set early, before the visitor reaches the tabs
  if ("IntersectionObserver" in window) {
    const pre = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      panels.forEach((p) => p.querySelectorAll("img").forEach((img) => { img.loading = "eager"; }));
      pre.disconnect();
    }, { rootMargin: "800px 0px" });
    pre.observe(tablist);
  }
}

// FutureLink on touch: a tap shows «Розділ у розробці» for a moment (hover does not exist there).
document.querySelectorAll<HTMLElement>(".future-link").forEach((el) => {
  let t: number | undefined;
  el.addEventListener("click", () => {
    el.classList.add("is-tapped");
    window.clearTimeout(t);
    t = window.setTimeout(() => el.classList.remove("is-tapped"), 1800);
  });
});
