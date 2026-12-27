/** Whether the user turned motion off in the settings, or asked the system for less. */
export const isStill = () =>
  "still" in document.documentElement.dataset || matchMedia("(prefers-reduced-motion: reduce)").matches;

export const EASING = "cubic-bezier(.33,1,.68,1)";
