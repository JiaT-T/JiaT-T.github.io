(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('theme-toggle');
  const updateThemeLabel = () => {
    const label = root.dataset.theme === 'dark' ? '切换到浅色主题' : '切换到深色主题';
    toggle?.setAttribute('aria-label', label);
    toggle?.setAttribute('title', `${label} (Alt + T)`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', root.dataset.theme === 'dark' ? '#0a0b0d' : '#fafafa');
  };
  updateThemeLabel();
  toggle?.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('pref-theme', root.dataset.theme); } catch (_) { /* Theme still works when storage is unavailable. */ }
    updateThemeLabel();
  });

  const menu = document.querySelector('.mobile-menu');
  menu?.addEventListener('click', (event) => {
    if (event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('click', (event) => {
    if (menu?.open && !menu.contains(event.target)) menu.open = false;
  });

  // "/" focuses search on the search page, otherwise opens it.
  const searchLink = document.querySelector('[data-search-link]');
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu?.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
      return;
    }
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    const input = document.getElementById('searchInput');
    if (!input && !searchLink) return;
    event.preventDefault();
    if (input) input.focus();
    else window.location.href = searchLink.href;
  });

  // Header elevation and back-to-top share one rAF-throttled scroll handler.
  const header = document.querySelector('.header');
  const topLink = document.getElementById('top-link');
  let scrollQueued = false;
  const syncScroll = () => {
    scrollQueued = false;
    header?.classList.toggle('is-scrolled', window.scrollY > 8);
    topLink?.classList.toggle('hidden', window.scrollY < window.innerHeight);
  };
  window.addEventListener('scroll', () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(syncScroll);
  }, { passive: true });
  syncScroll();

  // Reveal only sections that start below the fold, so nothing visible ever blinks.
  const revealTargets = [...document.querySelectorAll('[data-reveal]')];
  if (revealTargets.length && 'IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('reveal-in');
        entry.target.classList.remove('reveal-pending');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealTargets.forEach((target) => {
      if (target.getBoundingClientRect().top < window.innerHeight) return;
      target.classList.add('reveal-pending');
      observer.observe(target);
    });
  }

  // Cards follow the pointer with a soft highlight (fine pointers only).
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', (event) => {
      const card = event.target.closest?.('[data-spotlight]');
      if (!card) return;
      const bounds = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${event.clientX - bounds.left}px`);
      card.style.setProperty('--my', `${event.clientY - bounds.top}px`);
    }, { passive: true });
  }

  document.querySelectorAll('pre > code').forEach((code) => {
    const pre = code.parentElement;
    const container = pre.closest('.highlight') || pre;
    if (container.querySelector('.copy-code')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = '复制';
    button.setAttribute('aria-label', '复制代码');
    button.setAttribute('aria-live', 'polite');
    button.addEventListener('click', async () => {
      const copy = code.cloneNode(true);
      copy.querySelectorAll('.ln, .lnt, .lntd:first-child').forEach((number) => number.remove());
      try {
        await navigator.clipboard.writeText(copy.textContent);
        button.textContent = '已复制';
        button.classList.add('is-copied');
      } catch (_) {
        button.textContent = '请选中代码复制';
      }
      window.setTimeout(() => {
        button.textContent = '复制';
        button.classList.remove('is-copied');
      }, 2000);
    });
    container.appendChild(button);
  });
})();
