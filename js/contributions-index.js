const track = document.querySelector('.projects');
const floor = track.closest('.floor-scene');
const orbit = document.querySelector('.title-orbit');

function updateScene() {
  const range = track.scrollWidth - track.clientWidth;
  const progress = range > 0 ? Math.max(0, Math.min(1, track.scrollLeft / range)) : 0;
  const angle = Math.PI * (1 + progress);
  orbit.style.setProperty('--orbit-x', (50 + 50 * Math.cos(angle)) + '%');
  orbit.style.setProperty('--orbit-y', (50 + 50 * Math.sin(angle)) + '%');

  const card = track.querySelector('.project:hover') || track.querySelector('.project:focus-visible');
  floor.toggleAttribute('data-tracing', Boolean(card));
  if (card) {
    const bounds = card.querySelector('img').getBoundingClientRect();
    const scene = floor.getBoundingClientRect();
    floor.style.setProperty('--trace-x', (bounds.left - scene.left + bounds.width / 2) + 'px');
    floor.style.setProperty('--trace-y', (bounds.top - scene.top + bounds.height / 2) + 'px');
    // An ellipse scaled by sqrt(2) passes through all four image corners.
    floor.style.setProperty('--trace-width', bounds.width * Math.SQRT2 + 'px');
    floor.style.setProperty('--trace-height', bounds.height * Math.SQRT2 + 'px');
  }
}

for (const event of ['pointerover', 'pointerleave', 'focusin', 'focusout', 'scroll']) {
  track.addEventListener(event, () => requestAnimationFrame(updateScene), { passive: true });
}
new ResizeObserver(updateScene).observe(track);
updateScene();
