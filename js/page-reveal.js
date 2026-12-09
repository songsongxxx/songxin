document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('body-content').classList.add('show-content');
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
