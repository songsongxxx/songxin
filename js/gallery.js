(() => {
  const selector = 'img.clickable-image, .mobile-contribution main a > img';
  const thumbnails = Array.from(document.querySelectorAll(selector));
  if (!thumbnails.length) return;

  const viewer = document.createElement('dialog');
  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-label', 'Project images');
  viewer.innerHTML = `
    <button type="button" class="viewer-close" aria-label="Close image viewer" autofocus>×</button>
    <button type="button" class="viewer-prev" aria-label="Previous image">←</button>
    <div class="viewer-stage"><img alt=""></div>
    <button type="button" class="viewer-next" aria-label="Next image">→</button>`;
  document.body.append(viewer);
  const photo = viewer.querySelector('img');
  const prev = viewer.querySelector('.viewer-prev');
  const next = viewer.querySelector('.viewer-next');
  let group = [];
  let index = 0;

  function display(i) {
    if (i < 0 || i >= group.length) return;
    index = i;
    const thumb = group[i];
    photo.classList.toggle('scene-frame', thumb.closest('[data-album]')?.id === 'scenes');
    photo.toggleAttribute('data-zoom', thumb.hasAttribute('data-zoom'));
    photo.src = thumb.closest('a')?.href || thumb.currentSrc || thumb.src;
    photo.alt = thumb.alt;
    prev.disabled = i === 0;
    next.disabled = i === group.length - 1;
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
      group = Array.from(section.querySelectorAll(selector));
      display(albumId ? group.findIndex(item => item.src === thumb.src) : group.indexOf(thumb));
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
    touchStart = event.touches.length === 1 ? event.touches[0] : null;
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
    if (!swiped && !event.target.closest('button')) viewer.close();
    swiped = false;
  });
  viewer.addEventListener('close', () => document.documentElement.classList.remove('viewing-images'));
})();
