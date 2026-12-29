// Runs `fn` once the page has fully loaded, when the browser is idle: the moment to get everything below the fold ready
// (src/components/Preload.tsx), so nothing waits for the visitor to scroll to it.
export function whenSettled(fn: () => void) {
  const idle = () => { ('requestIdleCallback' in window ? window.requestIdleCallback(() => fn(), { timeout: 1200 }) : setTimeout(fn, 200)); };
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });
}
