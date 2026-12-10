document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('body-content').classList.add('show-content');
  const introduction = document.querySelector('.poem-half')?.closest('.scroll_container');
  if (introduction) {
    const updateEdge = () => introduction.classList.toggle('soft-top-edge', introduction.scrollTop > 0);
    introduction.addEventListener('scroll', updateEdge, { passive: true });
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
