const track = document.querySelector('.projects');
const floor = track.closest('.floor-scene');
const orbit = document.querySelector('.title-orbit');
const guide = document.querySelector('.project-guide');
const slider = guide.querySelector('input');

slider.addEventListener('input', () => {
  track.scrollLeft = (track.scrollWidth - track.clientWidth) * slider.valueAsNumber / 100;
});

function updateScene() {
  const range = track.scrollWidth - track.clientWidth;
  const progress = range > 0 ? Math.max(0, Math.min(1, track.scrollLeft / range)) : 0;
  const angle = Math.PI * (1 + progress);
  guide.hidden = range <= 1;
  slider.value = progress * 100;
  guide.style.setProperty('--position', progress * 100 + '%');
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

let framePending = false;
function queueScene() {
  if (framePending) return;
  framePending = true;
  requestAnimationFrame(() => {
    framePending = false;
    updateScene();
  });
}

for (const event of ['pointerover', 'pointerleave', 'focusin', 'focusout', 'scroll']) {
  track.addEventListener(event, queueScene, { passive: true });
}
new ResizeObserver(updateScene).observe(track);
updateScene();
