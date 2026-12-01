// Runs `fn` once the page has fully loaded and the preloader has finished, when the browser is idle: the moment to get
// everything below the fold ready (src/components/Preload.tsx, PackStage.tsx), so nothing waits for the visitor to
// scroll to it, and nothing competes with the first paint or the preloader.
export function whenSettled(fn: () => void) {
  let done = false;
  const idle = () => { if (done) return; done = true; ('requestIdleCallback' in window ? window.requestIdleCallback(() => fn(), { timeout: 1200 }) : setTimeout(fn, 200)); };
  const afterIntro = () => {
    const html = document.documentElement;
    if (!html.classList.contains('intro-on')) return idle();
    const mo = new MutationObserver(() => { if (!html.classList.contains('intro-on')) { mo.disconnect(); idle(); } });
    mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  };
  if (document.readyState === 'complete') afterIntro(); else window.addEventListener('load', afterIntro, { once: true });
}
