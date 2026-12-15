(() => {
  // CSS backgrounds bypass native image lazy loading.
  const backdrops = new WeakMap();
  function paintBackdrop(figure) {
    figure.style.setProperty('--next-photo', 'url(' + JSON.stringify(backdrops.get(figure)) + ')');
    backdrops.delete(figure);
  }
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      paintBackdrop(entry.target);
    }
  }, { rootMargin: '400px' });

  function collection(items, label) {
    const figure = document.createElement('figure');
    figure.className = 'exhibition-collection';
    figure.dataset.album = '';
    const caption = document.createElement('figcaption');
    const total = document.createElement('small');
    const unit = label === 'Photo' ? 'image' : 'video';
    total.textContent = items.length + ' ' + unit + (items.length === 1 ? '' : 's');
    total.setAttribute('aria-live', 'polite');
    const staticPhoto = label === 'Photo' && items.length === 1 && items[0].hasAttribute('data-static');
    let active = 0;

    function show(index) {
      items[active].hidden = true;
      if (items[active] instanceof HTMLVideoElement) items[active].pause();
      active = index;
      const item = items[active];
      if (!item.src) item.src = item.dataset.src || item.dataset.full;
      item.hidden = false;
      total.setAttribute('aria-label', unit + ' ' + (index + 1) + ' of ' + items.length);
    }

    for (const item of items) {
      item.hidden = true;
      if (item instanceof HTMLImageElement && !staticPhoto) item.classList.add('clickable-image');
      figure.append(item);
    }
    if (label === 'Video') {
      const fullFrame = document.createElement('button');
      fullFrame.type = 'button';
      fullFrame.className = 'view-full-frame';
      fullFrame.textContent = 'View full frame';
      fullFrame.setAttribute('aria-label', 'View current video in full screen');
      const exitFrame = document.createElement('button');
      exitFrame.type = 'button';
      exitFrame.className = 'exit-full-frame';
      exitFrame.title = 'Exit full screen';
      exitFrame.setAttribute('aria-label', 'Exit full screen');
      exitFrame.onclick = () => document.exitFullscreen();
      figure.append(exitFrame);
      figure.addEventListener('fullscreenchange', event => {
        if (event.target !== figure) return;
        (document.fullscreenElement === figure ? exitFrame : fullFrame).focus({ preventScroll: true });
      });
      fullFrame.onclick = () => {
        const video = items[active];
        video.controls = true;
        if (figure.requestFullscreen && document.fullscreenEnabled) {
          figure.requestFullscreen().catch(() => window.open(video.currentSrc || video.src, '_blank', 'noopener'));
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        } else {
          window.open(video.currentSrc || video.src, '_blank', 'noopener');
        }
      };
      caption.append(fullFrame);
    }
    if (label === 'Video' && items.length > 1) {
      for (const step of [-1, 1]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = step < 0 ? '←' : '→';
        button.setAttribute('aria-label', (step < 0 ? 'Previous ' : 'Next ') + label.toLowerCase());
        button.onclick = () => show((active + step + items.length) % items.length);
        caption.append(button);
      }
    }
    if (label === 'Photo' && !staticPhoto) {
      const openAlbum = document.createElement('button');
      openAlbum.type = 'button';
      openAlbum.className = 'open-photo-album';
      openAlbum.textContent = items.length > 1 ? 'View all ' + items.length + ' images ↗' : 'View full image ↗';
      openAlbum.setAttribute('aria-haspopup', 'dialog');
      openAlbum.onclick = () => items[active].click();
      caption.append(openAlbum);
    } else if (label === 'Video') {
      caption.append(total);
    }
    figure.append(caption);
    // Use the landscape frame closest to the 2:1 preview without reordering the album.
    let cover = 0;
    let bestCrop = Infinity;
    if (label === 'Photo') {
      items.forEach((item, index) => {
        const width = Number(item.getAttribute('width'));
        const height = Number(item.getAttribute('height'));
        if (!height || width <= height) return;
        const crop = Math.abs(Math.log(width / height / 2));
        if (crop < bestCrop) {
          cover = index;
          bestCrop = crop;
        }
      });
    }
    show(cover);
    if (label === 'Photo' && items.length > 1) {
      figure.classList.add('stacked-album');
      const nextPhoto = items[(cover + 1) % items.length];
      const backdrop = nextPhoto.src || nextPhoto.dataset.src || nextPhoto.dataset.full;
      backdrops.set(figure, backdrop);
      if (observer) observer.observe(figure);
      else paintBackdrop(figure);
    }
    return figure;
  }

  const containers = '.image_container, .video_container';
  for (const first of document.querySelectorAll(containers)) {
    if (!first.isConnected) continue;
    const blocks = [first];
    let next = first.nextElementSibling;
    while (next?.matches(containers)) {
      blocks.push(next);
      next = next.nextElementSibling;
    }
    const row = document.createElement('div');
    row.className = 'exhibition-collections';
    first.before(row);
    for (const [selector, label] of [['img', 'Photo'], ['video', 'Video']]) {
      const items = blocks.flatMap(block => Array.from(block.querySelectorAll(selector)));
      if (items.length) row.append(collection(items, label));
    }
    const caption = row.querySelector('figcaption');
    if (caption && next?.matches('.others_text')) {
      // Legacy captions use trailing line breaks as spacers between albums.
      const tail = document.createRange();
      tail.selectNodeContents(next);
      for (const br of Array.from(next.querySelectorAll('br')).reverse()) {
        tail.setStartAfter(br);
        if (tail.toString().trim()) break;
        br.remove();
      }
      if (document.body.hasAttribute('data-wide-captions')) {
        const mobile = window.matchMedia('(max-width: 760px)');
        const placeDescription = () => {
          if (mobile.matches) row.append(next);
          else caption.prepend(next);
        };
        placeDescription();
        mobile.addEventListener('change', placeDescription);
      } else {
        caption.prepend(next);
      }
    }
    blocks.forEach(block => block.remove());
  }
})();
