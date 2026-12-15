// Match the text edges to the ellipse painted by .about-column::before.
const panel = document.querySelector('.about-column');
const bio = panel.querySelector('.artist-bio');
const phoneLayout = matchMedia('(max-width: 760px)');

// Reveal the expanded entry inside the egg without moving the 3D stage.
panel.addEventListener('toggle', event => {
  if (!phoneLayout.matches || !event.target.matches('details')) return;
  if (event.target.open) {
    const entry = event.target.getBoundingClientRect();
    const bounds = panel.getBoundingClientRect();
    panel.scrollTop += Math.min(entry.top - bounds.top, Math.max(0, entry.bottom - bounds.bottom + 48));
  } else if (!panel.querySelector('details[open]')) {
    panel.scrollTop = 0;
    fitEllipse();
  }
}, true);

function fitEllipse() {
  if (phoneLayout.matches && panel.querySelector('details[open]')) return;
  const box = panel.getBoundingClientRect();
  if (!box.width || !box.height) return;
  const rx = box.width / 2 + 8;
  const ry = box.height / 2 + 16;
  const padding = parseFloat(getComputedStyle(panel).paddingLeft);
  function inset(y) {
    const v = (y - box.height / 2) / ry;
    const halfChord = rx * Math.sqrt(Math.max(0, 1 - v * v));
    return Math.max(0, box.width / 2 - halfChord + 12 - padding);
  }

  const top = bio.getBoundingClientRect().top - box.top;
  const width = Math.ceil(inset(top));
  const left = ['0px 0px'];
  const right = [width + 'px 0px'];
  let height = 0;
  while (height < box.height / 2 - top && width > 0) {
    const x = Math.min(width, inset(top + height));
    left.push(x.toFixed(2) + 'px ' + height + 'px');
    right.push((width - x).toFixed(2) + 'px ' + height + 'px');
    if (x === 0) break;
    height += 4;
  }
  bio.style.setProperty('--wrap-width', width + 'px');
  bio.style.setProperty('--wrap-height', height + 'px');
  bio.style.setProperty('--left-curve', 'polygon(' + [...left, '0px 100%'].join(',') + ')');
  bio.style.setProperty('--right-curve', 'polygon(' + [...right, '100% 100%'].join(',') + ')');

  for (const block of [...panel.children].slice(1)) {
    const rect = block.getBoundingClientRect();
    const gap = Math.ceil(Math.max(inset(rect.top - box.top), inset(rect.bottom - box.top)));
    block.style.setProperty('--curve-inset', gap + 'px');
  }
}

let frame;
const observer = new ResizeObserver(() => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(fitEllipse);
});
observer.observe(panel);
observer.observe(bio);
fitEllipse();
