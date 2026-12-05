(() => {
  const root = document.documentElement;
  const body = document.body;
  root.classList.add('motion-enabled');

  const loader = document.createElement('div');
  loader.className = 'page-loader';
  loader.setAttribute('role', 'status');
  loader.setAttribute('aria-label', 'Loading AR Market');
  loader.innerHTML = '<span class="page-loader-mark" aria-hidden="true">AR</span><span class="page-loader-label">AR Market</span><span class="page-loader-track" aria-hidden="true"></span>';
  body.prepend(loader);

  const loadStartedAt = performance.now();
  let loaderDismissed = false;
  function dismissLoader() {
    if (loaderDismissed) return;
    loaderDismissed = true;
    const minimumDuration = 320;
    const remaining = Math.max(0, minimumDuration - (performance.now() - loadStartedAt));
    window.setTimeout(() => {
      loader.classList.add('is-hidden');
      root.classList.add('page-ready');
      window.setTimeout(() => loader.remove(), 480);
    }, remaining);
  }

  window.addEventListener('load', dismissLoader, { once: true });
  if (document.readyState === 'complete') dismissLoader();
  window.setTimeout(dismissLoader, 2600);

  const revealSelector = [
    '.hero', '.editorial-card', '.category-section', '.product-section', '.style-banner',
    '.newsletter', '.login-layout', '.orders-main', '.product-detail-layout',
    '.product-reviews', '.related-products', '.product-card', '.order-card'
  ].join(',');

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' })
    : null;

  function observeRevealTargets(node) {
    if (!(node instanceof Element)) return;
    const targets = [];
    if (node.matches(revealSelector)) targets.push(node);
    targets.push(...node.querySelectorAll(revealSelector));
    targets.forEach((target, index) => {
      if (target.classList.contains('motion-reveal')) return;
      target.classList.add('motion-reveal');
      if (target.matches('.product-card, .editorial-card')) {
        target.style.setProperty('--reveal-delay', `${(index % 6) * 35}ms`);
      }
      if (observer) observer.observe(target);
      else target.classList.add('is-revealed');
    });
  }

  observeRevealTargets(body);
  new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach(observeRevealTargets));
  }).observe(body, { childList: true, subtree: true });

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    let destination;
    try {
      destination = new URL(link.href, window.location.href);
    } catch {
      return;
    }
    if (destination.origin !== window.location.origin) return;
    if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;
    if (!loader.isConnected) body.prepend(loader);
    loader.classList.remove('is-hidden');
    root.classList.add('is-leaving');
  });
})();
