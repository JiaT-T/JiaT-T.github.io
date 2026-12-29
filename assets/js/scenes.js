(() => {
  const hero = document.querySelector('[data-scenes]');
  if (!hero) return;

  const visuals = hero.querySelector('.hero-visuals');
  const scenes = [...visuals.querySelectorAll('[data-scene-image], [data-scene-template]')].map(source => ({
    source,
    frame: source.matches('template') ? null : source,
  }));
  if (scenes.length < 2) return;

  const link = hero.querySelector('.scene-link');
  const indexLabel = hero.querySelector('[data-scene-index]');
  const nameLabel = hero.querySelector('[data-scene-name]');
  const caption = hero.querySelector('[data-scene-caption]');
  const status = hero.querySelector('.scene-status');
  const error = hero.querySelector('.scene-error');
  const arrows = [...hero.querySelectorAll('.scene-arrow')];
  const playback = hero.querySelector('.scene-playback');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rotationDelay = 8000;
  const fadeDuration = 400;
  let currentIndex = 0;
  let busy = false;
  let paused = false;
  let heroVisible = false;
  let rotationTimer;

  // The first slide is a working link even before this script runs. Other
  // images stay in inert templates until selected or one slide ahead.
  function getFrame(index, priority) {
    const scene = scenes[index];
    if (!scene.frame) {
      const source = scene.source.content?.firstElementChild || scene.source;
      scene.frame = document.importNode(source, true);
      scene.frame.hidden = true;
      const image = scene.frame.querySelector('img');
      image.fetchPriority = priority;
      image.loading = 'eager';
      visuals.append(scene.frame);
    }
    return scene.frame;
  }

  function canRotate() {
    return !paused && !reducedMotion.matches && !document.hidden && heroVisible &&
      !hero.querySelector('.viewport-stage :focus-visible');
  }

  function scheduleRotation() {
    clearTimeout(rotationTimer);
    if (busy || !canRotate()) return;
    if (!navigator.connection?.saveData && scenes[currentIndex].frame.querySelector('img').complete) {
      getFrame((currentIndex + 1) % scenes.length, 'low');
    }
    rotationTimer = setTimeout(() => move(1, true), rotationDelay);
  }

  function updatePlayback() {
    playback.hidden = reducedMotion.matches;
    playback.setAttribute('aria-pressed', String(paused));
    playback.setAttribute('aria-label', paused ? '继续项目轮播' : '暂停项目轮播');
    playback.querySelector('span').textContent = paused ? '继续' : '暂停';
    scheduleRotation();
  }

  async function loadSlide(index) {
    const frame = getFrame(index, 'auto');
    const image = frame.querySelector('img');
    let timeout;
    try {
      await Promise.race([
        image.decode(),
        new Promise((_, reject) => { timeout = setTimeout(reject, 15000); }),
      ]);
      return image.naturalWidth > 0;
    } catch (_) {
      // Let a later visit retry the request. Keep the current project live.
      frame.remove();
      scenes[index].frame = null;
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }

  async function move(step, auto = false) {
    if (busy) return;
    busy = true;
    clearTimeout(rotationTimer);
    arrows.forEach(arrow => arrow.setAttribute('aria-disabled', 'true'));
    error.hidden = true;
    try {
      // Skip an unavailable slide in the requested direction.
      for (let offset = 1; offset < scenes.length; offset++) {
        const index = (currentIndex + step * offset + scenes.length) % scenes.length;
        if (!await loadSlide(index)) continue;
        const next = scenes[index].frame;
        const previous = scenes[currentIndex].frame;
        next.hidden = false;
        next.style.zIndex = '1';
        // Paint the decoded frame at zero opacity before starting its fade.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (auto && !canRotate()) {
          next.hidden = true;
          next.style.removeProperty('z-index');
          return;
        }

        currentIndex = index;
        const { name, url, caption: result } = next.dataset;
        next.classList.add('is-active');
        indexLabel.textContent = String(index + 1).padStart(2, '0');
        nameLabel.textContent = name;
        caption.textContent = result;
        link.href = url;
        if (!auto) status.textContent = name + '，' + result + '，第 ' + (index + 1) + ' 张，共 ' + scenes.length + ' 张。';

        // Leave the previous image opaque underneath until the fade finishes.
        if (!reducedMotion.matches) await new Promise(resolve => setTimeout(resolve, fadeDuration));
        previous.hidden = true;
        previous.classList.remove('is-active');
        next.style.removeProperty('z-index');
        return;
      }
      if (!auto) error.hidden = false;
    } finally {
      busy = false;
      arrows.forEach(arrow => arrow.removeAttribute('aria-disabled'));
      scheduleRotation();
    }
  }

  arrows.forEach(arrow => {
    arrow.hidden = false;
    arrow.addEventListener('click', () => move(Number(arrow.dataset.sceneStep)));
  });
  hero.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  hero.addEventListener('focusin', scheduleRotation);
  hero.addEventListener('focusout', () => queueMicrotask(scheduleRotation));
  playback.addEventListener('click', () => {
    paused = !paused;
    updatePlayback();
  });
  document.addEventListener('visibilitychange', scheduleRotation);
  reducedMotion.addEventListener('change', updatePlayback);
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    scheduleRotation();
  }, { threshold: 0.05 }).observe(hero);
  window.addEventListener('pagehide', () => clearTimeout(rotationTimer));
  window.addEventListener('pageshow', scheduleRotation);

  updatePlayback();
  const first = scenes[0].frame.querySelector('img');
  if (first.complete) {
    if (!first.naturalWidth) move(1);
  } else {
    first.addEventListener('load', scheduleRotation, { once: true });
    first.addEventListener('error', () => move(1), { once: true });
  }
})();
