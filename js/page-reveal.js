document.addEventListener('DOMContentLoaded', () => {
  const mobile = matchMedia('(max-width: 760px)');
  const panelSelector = '.mobile-work .description_container .scroll_container, .mobile-work .credit_container';
  let activePanel;
  function focusReadingPanel(event) {
    if (!mobile.matches) return;
    const slider = event.target.closest('.intro-slider');
    const panel = slider ? slider.previousElementSibling : event.target.closest(panelSelector);
    if (panel === activePanel) return;
    activePanel?.classList.remove('reading-active');
    activePanel = panel;
    activePanel?.classList.add('reading-active');
  }
  if (document.querySelector(panelSelector)) {
    document.addEventListener('pointerdown', focusReadingPanel, { passive: true });
    document.addEventListener('focusin', focusReadingPanel);
    document.addEventListener('wheel', focusReadingPanel, { passive: true });
    document.addEventListener('pointerover', event => {
      if (event.pointerType === 'mouse') focusReadingPanel(event);
    });
  }
  for (const introduction of document.querySelectorAll(panelSelector)) {
    function mount() {
      // Scale the text alone so line breaks and the slider range stay fixed.
      const copy = document.createElement('div');
      copy.className = 'reading-copy';
      copy.append(...introduction.childNodes);
      introduction.append(copy);
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'intro-slider';
      slider.setAttribute('aria-label', introduction.matches('.credit_container')
        ? 'Scroll exhibition details' : 'Scroll project description');
      slider.setAttribute('aria-orientation', 'vertical');
      introduction.after(slider);
      slider.addEventListener('input', event => {
        focusReadingPanel(event);
        introduction.scrollTop = slider.valueAsNumber;
      });
      const updateEdge = () => {
        slider.value = introduction.scrollTop;
        const range = introduction.scrollHeight - introduction.clientHeight;
        // Keep the first and last lines anchored at their respective edges.
        const progress = range > 0 ? Math.max(0, Math.min(1, introduction.scrollTop / range)) : 0;
        copy.style.transformOrigin = 'left ' + progress * 100 + '%';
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
      observer.observe(copy);
      observer.observe(introduction.parentElement);
      introduction.addEventListener('toggle', updateSlider, true);
      let mounted = true;
      document.fonts.ready.then(() => { if (mounted) updateSlider(); });
      updateSlider();
      return () => {
        mounted = false;
        observer.disconnect();
        introduction.removeEventListener('toggle', updateSlider, true);
        introduction.removeEventListener('scroll', updateEdge);
        if (activePanel === introduction) activePanel = null;
        introduction.classList.remove('soft-top-edge', 'soft-bottom-edge', 'reading-active');
        copy.replaceWith(...copy.childNodes);
        slider.remove();
      };
    }
    let cleanup;
    function syncLayout() {
      cleanup?.();
      cleanup = mobile.matches ? mount() : null;
    }
    mobile.addEventListener('change', syncLayout);
    syncLayout();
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
