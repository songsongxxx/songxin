document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('body-content').classList.add('show-content');
  if (window.matchMedia('(max-width: 760px)').matches) for (const introduction of document.querySelectorAll(
    '.mobile-work .description_container .scroll_container, .mobile-work .credit_container'
  )) {
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'intro-slider';
    slider.setAttribute('aria-label', 'Scroll project description');
    slider.setAttribute('aria-orientation', 'vertical');
    introduction.after(slider);
    slider.addEventListener('input', () => {
      introduction.scrollTop = slider.valueAsNumber;
    });
    const updateEdge = () => {
      slider.value = introduction.scrollTop;
      introduction.classList.toggle('soft-top-edge', introduction.scrollTop > 0);
      const remaining = introduction.scrollHeight - introduction.clientHeight - introduction.scrollTop;
      introduction.classList.toggle('soft-bottom-edge', remaining > 2);
    };
    const updateSlider = () => {
      const range = introduction.scrollHeight - introduction.clientHeight;
      slider.hidden = range <= 1;
      slider.max = range;
      slider.style.top = introduction.offsetTop + 'px';
      slider.style.height = introduction.clientHeight + 'px';
      updateEdge();
    };
    introduction.addEventListener('scroll', updateEdge, { passive: true });
    const observer = new ResizeObserver(updateSlider);
    observer.observe(introduction);
    observer.observe(introduction.parentElement);
    document.fonts.ready.then(updateSlider);
    updateSlider();
  }
  const videos = document.querySelectorAll('video[data-autoplay]');
  if (!videos.length) return;
  if (!('IntersectionObserver' in window)) {
    videos.forEach(video => { video.autoplay = true; video.load(); });
    return;
  }
  const pendingPlayback = new Set(videos);
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const video = entry.target;
      if (!entry.isIntersecting) {
        if (!video.paused && video.muted && !document.fullscreenElement && document.pictureInPictureElement !== video) {
          pendingPlayback.add(video);
          video.pause();
        }
        continue;
      }
      if (!pendingPlayback.delete(video)) continue;
      video.play().catch(() => {
        // Keep native playback available when the browser blocks autoplay.
        video.controls = true;
      });
    }
  });
  videos.forEach(video => observer.observe(video));
});
