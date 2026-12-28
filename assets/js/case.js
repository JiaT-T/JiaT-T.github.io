(() => {
  const article = document.querySelector('.case');
  const nav = article.querySelector('.case-nav');
  const chapters = Array.from(nav.querySelectorAll('a'), a => ({
    a, target: document.getElementById(a.hash.slice(1))
  }));
  let queued = false;
  function markChapter() {
    queued = false;
    const y = nav.getBoundingClientRect().bottom + 64;
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
    let current = 0;
    chapters.forEach(({ target }, i) => {
      if (atEnd || target.getBoundingClientRect().top <= y) current = i;
    });
    chapters.forEach(({ a }, i) => {
      if (current === i) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function requestMark() {
    if (!queued) requestAnimationFrame(markChapter);
    queued = true;
  }
  window.addEventListener('scroll', requestMark, { passive: true });
  window.addEventListener('resize', requestMark);
  markChapter();

  // Keep a direct file link as the no-JS player. No media request before a click.
  article.querySelectorAll('[data-film]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.poster = link.querySelector('img').currentSrc;
      video.setAttribute('aria-label', link.querySelector('img').alt + '，无声');
      video.src = link.href;
      video.addEventListener('error', () => {
        link.removeAttribute('data-film');
        const fallback = link.cloneNode(true);
        fallback.querySelector('.play-film').textContent = '打开视频文件 ↗';
        video.replaceWith(fallback);
      }, { once: true });
      link.replaceWith(video);
      video.focus({ preventScroll: true });
      video.play().catch(() => {}); // Native controls remain available.
    });
  });
  const reel = article.querySelector('.reel-buttons');
  if (reel) {
    const buttons = [...reel.querySelectorAll('button')];
    const select = selected => {
      buttons.forEach(button => {
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        button.setAttribute('aria-pressed', String(button === selected));
        if (button !== selected) panel.querySelector('video')?.pause();
        panel.hidden = button !== selected;
      });
      requestMark();
    };
    buttons.forEach(b => b.addEventListener('click', () => select(b)));
    select(buttons[0]);
    reel.hidden = false;
  }

  const viewer = document.querySelector('.case-viewer');
  if (!viewer?.showModal) return;
  const canvas = viewer.querySelector('.viewer-canvas');
  const zoom = viewer.querySelector('[data-zoom]');
  const size = expanded => {
    canvas.classList.toggle('expanded', expanded);
    zoom.textContent = expanded ? '适应窗口' : '放大';
    zoom.setAttribute('aria-pressed', String(expanded));
  };
  const open = (media, label) => {
    canvas.replaceChildren(media);
    viewer.querySelector('.viewer-tools span').textContent = label;
    viewer.showModal();
    size(media.tagName === 'svg' && window.innerWidth < 800);
    canvas.scrollTo(0, 0);
  };
  article.querySelectorAll('[data-expand]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      const image = new Image();
      image.alt = link.querySelector('img').alt;
      image.src = link.href;
      open(image, link.closest('figure').querySelector('figcaption')?.textContent || image.alt);
    });
  });
  article.querySelectorAll('[data-diagram]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      const figure = button.closest('figure');
      const svg = figure.querySelector('svg').cloneNode(true);
      // Isolate SVG marker references while both copies are in the document.
      svg.querySelectorAll('marker').forEach(marker => {
        const id = marker.id;
        marker.id = id + '-large';
        svg.querySelectorAll('[marker-end]').forEach(path => {
          if (path.getAttribute('marker-end') === 'url(#' + id + ')')
            path.setAttribute('marker-end', 'url(#' + marker.id + ')');
        });
      });
      open(svg, figure.querySelector('figcaption').textContent);
    });
  });
  zoom.addEventListener('click', () => size(!canvas.classList.contains('expanded')));
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target === canvas) viewer.close();
  });
  viewer.addEventListener('close', () => canvas.replaceChildren());
})();
