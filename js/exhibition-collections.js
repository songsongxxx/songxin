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
      if (label === 'Video' && items.length > 1) total.textContent = (index + 1) + ' / ' + items.length;
      total.setAttribute('aria-label', unit + ' ' + (index + 1) + ' of ' + items.length);
    }

    for (const item of items) {
      item.hidden = true;
      if (item instanceof HTMLImageElement && !staticPhoto) item.classList.add('clickable-image');
      figure.append(item);
    }
    if (label === 'Video') {
      const playlist = items.length > 1;
      const expanded = () => document.fullscreenElement === figure || figure.classList.contains('in-page-video');
      const shareMute = document.body.hasAttribute('data-share-mute');
      function playWithControls(video) {
        video.controls = true;
        video.play().catch(() => { video.controls = true; });
      }
      function changeVideo(step) {
        const previous = items[active];
        const continuePlaying = !previous.paused && !previous.muted;
        show((active + step + items.length) % items.length);
        const next = items[active];
        if (expanded() || shareMute) next.muted = previous.muted;
        if (expanded() || (shareMute && continuePlaying)) playWithControls(next);
      }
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
      function syncFrame() {
        (expanded() ? exitFrame : fullFrame).focus({ preventScroll: true });
      }
      // A native video-only player cannot display the gallery navigation.
      function expandInPage() {
        figure.classList.add('in-page-video');
        syncFrame();
      }
      exitFrame.onclick = () => {
        if (document.fullscreenElement === figure) return document.exitFullscreen();
        figure.classList.remove('in-page-video');
        syncFrame();
      };
      figure.append(exitFrame);
      figure.addEventListener('fullscreenchange', event => {
        if (event.target !== figure) return;
        syncFrame();
      });
      fullFrame.onclick = async () => {
        const video = items[active];
        video.controls = true;
        try {
          if (figure.requestFullscreen && document.fullscreenEnabled) {
            await figure.requestFullscreen();
            return;
          }
          if (!playlist && video.webkitEnterFullscreen && video.webkitSupportsFullscreen !== false) {
            video.webkitEnterFullscreen();
            return;
          }
        } catch {
          // Some embedded browsers deny fullscreen even when the API is present.
        }
        expandInPage();
      };
      caption.append(fullFrame);
      figure.addEventListener('keydown', event => {
        if (!expanded()) return;
        if (event.key === 'Escape' && figure.classList.contains('in-page-video')) exitFrame.click();
        if (!playlist || event.target instanceof HTMLVideoElement) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          changeVideo(event.key === 'ArrowLeft' ? -1 : 1);
        }
      });
      if (playlist) {
        figure.classList.add('video-playlist');
        for (const item of items) item.controlsList?.add('nofullscreen');
        for (const step of [-1, 1]) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = step < 0 ? '←' : '→';
          button.setAttribute('aria-label', step < 0 ? 'Previous video' : 'Next video');
          button.onclick = () => changeVideo(step);
          caption.append(button);
        }
        let start;
        figure.addEventListener('touchstart', event => {
          const touch = event.touches[0];
          // Leave the seek bar and playback controls to the browser.
          start = expanded() && event.touches.length === 1 && event.target instanceof HTMLVideoElement &&
            touch.clientY < figure.getBoundingClientRect().bottom - 80 ? touch : null;
        }, { passive: true });
        figure.addEventListener('touchcancel', () => { start = null; });
        figure.addEventListener('touchend', event => {
          if (!start || !expanded()) return;
          const dx = event.changedTouches[0].clientX - start.clientX;
          const dy = event.changedTouches[0].clientY - start.clientY;
          start = null;
          if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          if (event.cancelable) event.preventDefault();
          changeVideo(dx < 0 ? 1 : -1);
        }, { passive: false });
      }
    }
    if (label === 'Photo' && !staticPhoto) {
      const openAlbum = document.createElement('button');
      openAlbum.type = 'button';
      openAlbum.className = 'open-photo-album';
      openAlbum.textContent = items.length > 1 ? 'View all ' + items.length + ' images' : 'View full image';
      openAlbum.setAttribute('aria-haspopup', 'dialog');
      openAlbum.onclick = () => items[active].click();
      caption.append(openAlbum);
    } else if (label === 'Video' && (items.length > 1 || !items[0].hasAttribute('data-silent'))) {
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
