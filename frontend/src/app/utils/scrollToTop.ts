/**
 * Forces an instant cross-browser scroll to the top of the page when entering
 * a new route, bypassing CSS `scroll-behavior: smooth` so all browsers
 * (Chrome, Safari iOS, Firefox, Opera Mini, UC, Samsung Internet, etc.)
 * start cleanly at the top without staying at the previous page's scroll offset.
 */
export function scrollToTopInstant(extraContainer?: HTMLElement | null) {
  if (typeof window === "undefined") return;

  try {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  } catch {
    // Ignore restricted history API in hardened privacy browsers
  }

  const root = document.documentElement;
  const prevBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";

  const applyReset = () => {
    window.scrollTo(0, 0);
    root.scrollTop = 0;
    document.body.scrollTop = 0;
    if (extraContainer) {
      extraContainer.scrollTop = 0;
    }
  };

  applyReset();
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => {
      applyReset();
      root.style.scrollBehavior = prevBehavior;
    });
  } else {
    root.style.scrollBehavior = prevBehavior;
  }
}
