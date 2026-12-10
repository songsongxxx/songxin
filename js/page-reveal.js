document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('body-content').classList.add('show-content');
  for (const introduction of document.querySelectorAll('.mobile-work .description_container .scroll_container')) {
    const updateEdge = () => {
      introduction.classList.toggle('soft-top-edge', introduction.scrollTop > 0);
      const remaining = introduction.scrollHeight - introduction.clientHeight - introduction.scrollTop;
      introduction.classList.toggle('soft-bottom-edge', remaining > 2);
    };
    introduction.addEventListener('scroll', updateEdge, { passive: true });
    new ResizeObserver(updateEdge).observe(introduction);
    document.fonts.ready.then(updateEdge);
    updateEdge();
  }
  const videos = document.querySelectorAll('video[data-autoplay]');
  if (!videos.length) return;
  if (!('IntersectionObserver' in window)) {
    videos.forEach(video => { video.autoplay = true; video.load(); });
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      entry.target.play().catch(() => {
        // Keep native playback available when the browser blocks autoplay.
        entry.target.controls = true;
      });
    }
  });
  videos.forEach(video => observer.observe(video));
});
