/* The menu of the header on narrow screens. */
import { $ } from "./dom.js";
import { L } from "./language.js";

export const startMenu = () => {
  const menu = $("#menu"),
    nav = menu.closest(".nav");
  const open = (on) => {
    nav.classList.toggle("menu-open", on);
    menu.setAttribute("aria-expanded", on);
    menu.setAttribute("aria-label", L(on ? "Close the menu" : "Open the menu"));
  };
  menu.onclick = () => open(!nav.classList.contains("menu-open"));
  nav.addEventListener("click", (e) => e.target.closest("a") && open(false));
  document.addEventListener("pointerdown", (e) => nav.contains(e.target) || open(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("menu-open")) {
      open(false);
      menu.focus();
    }
  });
};
