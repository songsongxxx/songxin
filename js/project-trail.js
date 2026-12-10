(() => {
  const prefix = 'songxin:project-visit:' + new URL('.', location.href).pathname;
  const home = document.querySelector('.mobile-home .svg__container');
  if (!home) {
    const key = prefix + location.pathname.split('/').pop();
    function record() {
      try {
        if (!sessionStorage.getItem(key)) sessionStorage.setItem(key, String(Date.now()));
      } catch { /* Storage can be disabled in private browsing. */ }
    }
    if (document.prerendering) document.addEventListener('prerenderingchange', record, { once: true });
    else record();
    return;
  }

  const titles = home.querySelectorAll('.project-title');
  const layer = document.createElementNS(home.namespaceURI, 'g');
  layer.setAttribute('aria-hidden', 'true');
  layer.classList.add('project-trail');
  home.prepend(layer);

  function draw() {
    const points = [];
    const seen = new Set();
    const matrix = layer.getScreenCTM();
    if (!matrix || !home.clientWidth) return;
    const inverse = matrix.inverse();
    for (const title of titles) {
      const anchor = title.closest('a');
      const file = new URL(anchor.getAttribute('href'), location.href).pathname.split('/').pop();
      let time;
      try { time = Number(sessionStorage.getItem(prefix + file)); } catch { return; }
      title.classList.toggle('visited-title', time > 0);
      if (!time || seen.has(file) || !title.getNumberOfChars()) continue;
      const origin = title.getStartPositionOfChar(0).matrixTransform(title.getScreenCTM()).matrixTransform(inverse);
      // Keep the thread just outside the leading star.
      points.push({ x: origin.x - 2, y: origin.y - 3, time });
      seen.add(file);
    }
    points.sort((a, b) => a.time - b.time);
    layer.replaceChildren();
    if (points.length < 2) return;
    let curve = 'M ' + points[0].x + ' ' + points[0].y;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const dx = b.x - a.x, dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      const before = points[i - 2], after = points[i + 1];
      // Share a tangent at each title and limit its reach on short segments.
      function handle(x, y) {
        const scale = Math.min(.22, length * .4 / (Math.hypot(x, y) || 1));
        return [x * scale, y * scale];
      }
      const [ux, uy] = before ? handle(b.x - before.x, b.y - before.y) : handle(dx + dy, dy - dx);
      const [vx, vy] = after ? handle(after.x - a.x, after.y - a.y) : handle(dx - dy, dy + dx);
      curve += ' C ' + (a.x + ux) + ' ' + (a.y + uy) + ', ' + (b.x - vx) + ' ' + (b.y - vy) + ', ' + b.x + ' ' + b.y;
    }
    const path = document.createElementNS(home.namespaceURI, 'path');
    path.setAttribute('d', curve);
    layer.append(path);
  }
  window.addEventListener('pageshow', draw);
  window.addEventListener('storage', draw);
  new ResizeObserver(draw).observe(home);
  document.fonts.ready.then(draw);
  draw();
})();
