(() => {
  const selector = 'img.clickable-image, .mobile-contribution main a > img';
  const thumbnails = Array.from(document.querySelectorAll(selector));
  if (!thumbnails.length) return;

  const viewer = document.createElement('dialog');
  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-label', 'Project gallery');
  viewer.innerHTML = `
    <button type="button" class="viewer-close" aria-label="Close image viewer" autofocus>×</button>
    <button type="button" class="viewer-prev" aria-label="Previous item">←</button>
    <div class="viewer-stage"><img alt=""></div>
    <button type="button" class="viewer-next" aria-label="Next item">→</button>`;
  document.body.append(viewer);
  const photo = viewer.querySelector('img');
  const stage = photo.parentElement;
  const prev = viewer.querySelector('.viewer-prev');
  const next = viewer.querySelector('.viewer-next');
  let group = [];
  let index = 0;

  function display(i) {
    if (!group.length) return;
    index = (i + group.length) % group.length;
    const thumb = group[index];
    stage.querySelector('video')?.pause();
    if (thumb.matches('template[data-album-video]')) {
      stage.replaceChildren(thumb.content.cloneNode(true));
    } else {
      if (!stage.contains(photo)) stage.replaceChildren(photo);
      photo.classList.toggle('scene-frame', thumb.closest('[data-album]')?.id === 'scenes');
      photo.toggleAttribute('data-zoom', thumb.hasAttribute('data-zoom'));
      photo.src = thumb.closest('a')?.href || thumb.dataset.full || thumb.currentSrc || thumb.src;
      photo.alt = thumb.alt;
    }
    prev.hidden = next.hidden = group.length === 1;
  }

  thumbnails.forEach(thumb => {
    const trigger = thumb.closest('a') || thumb;
    if (trigger === thumb) {
      thumb.tabIndex = 0;
      thumb.setAttribute('role', 'button');
      thumb.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          thumb.click();
        }
      });
    }
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const albumId = thumb.closest('[data-open-album]')?.dataset.openAlbum;
      const section = document.getElementById(albumId) ||
        thumb.closest('[data-album], .image_container, .mobile-contribution main') || thumb.parentElement;
      group = Array.from(section.querySelectorAll(selector + ', template[data-album-video]'));
      const selected = albumId
        ? group.findIndex(item => item.closest('a')?.href === trigger.href)
        : group.indexOf(thumb);
      display(Math.max(0, selected));
      viewer.showModal();
      document.documentElement.classList.add('viewing-images');
    });
  });

  prev.onclick = () => display(index - 1);
  next.onclick = () => display(index + 1);
  viewer.querySelector('.viewer-close').onclick = () => viewer.close();
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      display(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  let touchStart;
  let swiped = false;
  viewer.addEventListener('touchstart', event => {
    swiped = false;
    touchStart = event.touches.length === 1 && !event.target.closest('video') ? event.touches[0] : null;
  }, { passive: true });
  viewer.addEventListener('touchcancel', () => { touchStart = null; });
  viewer.addEventListener('touchend', event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.clientX;
    const dy = event.changedTouches[0].clientY - touchStart.clientY;
    touchStart = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped = true;
      display(index + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });
  viewer.addEventListener('click', event => {
    if (!swiped && !event.target.closest('button, video')) viewer.close();
    swiped = false;
  });
  viewer.addEventListener('close', () => {
    stage.querySelector('video')?.pause();
    photo.removeAttribute('src');
    stage.replaceChildren(photo);
    document.documentElement.classList.remove('viewing-images');
  });
})();
