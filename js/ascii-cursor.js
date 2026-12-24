(() => {
  const cursor = document.getElementById('ascii-cursor') || document.createElement('pre');
  cursor.id = 'ascii-cursor';
  cursor.classList.add('ascii-cursor');
  cursor.setAttribute('aria-hidden', 'true');
  if (!cursor.isConnected) document.body.append(cursor);
  const slow = cursor.hasAttribute('data-slow-blink');
  const open = ["(\\___/)", " \\* */", "  \\ /", "   ¤    "].join("\n");
  const closed = ["(\\___/)", " \\^ ^/", "  \\ /", "   *    "].join("\n");
  const face = document.createTextNode(open);
  cursor.replaceChildren(face);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  for (const [x, y] of [[-13, -9], [13, -7], [10, 12]]) {
    const star = document.createElement('span');
    star.className = 'blink-star';
    star.textContent = '✧';
    star.style.setProperty('--dx', x + 'px');
    star.style.setProperty('--dy', y + 'px');
    cursor.append(star);
  }
  let timer;
  let frame = 0;
  let x = 0, y = 0;
  const assetRoot = new URL('../assets/shared/cursors/', document.currentScript.src);
  const arrows = new Map();
  let direction = -1; // Right and up at rest.
  let lastPoint;
  let restTimer;
  let preparing = false;
  function prepareArrows() {
    if (preparing || reducedMotion.matches) return;
    preparing = true;
    const tones = document.body.matches('.mobile-home') ? ['steel', 'light']
      : document.body.matches('.cursor-blue') ? ['dark', 'light'] : ['lilac'];
    for (const tone of tones) {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 32;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const rotations = [];
        try {
          for (let step = 0; step < 8; step++) {
            const angle = step * Math.PI / 4;
            ctx.clearRect(0, 0, 32, 32);
            ctx.save();
            ctx.translate(16, 16);
            ctx.rotate(angle + Math.PI / 4);
            ctx.drawImage(img, -16, -16);
            ctx.restore();
            const tipX = Math.round(16 + 14 * Math.cos(angle));
            const tipY = Math.round(16 + 14 * Math.sin(angle));
            rotations.push('url("' + canvas.toDataURL() + '") ' + tipX + ' ' + tipY + ', pointer');
          }
        } catch { return; } // Local-file restrictions may require the static SVG.
        arrows.set(tone, rotations);
        if (direction !== -1) document.documentElement.style.setProperty('--arrow-' + tone, rotations[direction]);
      };
      const prefix = tone === 'dark' || tone === 'light' ? 'cursor-star-' : 'cursor-';
      img.src = new URL(prefix + tone + '.svg', assetRoot).href;
    }
  }
  function turn(step) {
    if (direction === step) return;
    direction = step;
    for (const [tone, rotations] of arrows) {
      const property = '--arrow-' + tone;
      if (step === -1) document.documentElement.style.removeProperty(property);
      else document.documentElement.style.setProperty(property, rotations[step]);
    }
  }
  function rest() {
    lastPoint = null;
    turn(-1);
  }
  function hide() {
    clearTimeout(timer);
    clearTimeout(restTimer);
    rest();
    cancelAnimationFrame(frame);
    frame = 0;
    document.documentElement.classList.remove('mouse-active');
    cursor.style.opacity = '0';
  }

  function blink() {
    face.data = closed;
    if (!reducedMotion.matches) {
      cursor.classList.add('blinking');
    }
    setTimeout(() => { face.data = open; }, 120);
  }
  cursor.addEventListener('animationend', event => {
    if (event.animationName === 'blink-spark') cursor.classList.remove('blinking');
  });
  function schedule() {
    const delay = slow ? 2000 + Math.random() * 5000 : 800 + Math.random() * 1800;
    timer = setTimeout(() => {
      blink();
      schedule();
    }, delay);
  }
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return hide();
    if (!document.documentElement.classList.contains('mouse-active')) {
      document.documentElement.classList.add('mouse-active');
      schedule();
    }
    x = event.clientX - 2;
    y = event.clientY - 1;
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      if (!reducedMotion.matches) {
        prepareArrows();
        if (lastPoint) {
          const dx = x - lastPoint.x, dy = y - lastPoint.y;
          if (Math.hypot(dx, dy) >= 4) {
            turn((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8);
            lastPoint = { x, y };
          }
        } else lastPoint = { x, y };
        clearTimeout(restTimer);
        restTimer = setTimeout(rest, 480);
      } else rest();
      cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      cursor.style.opacity = '.8';
    });
  });
  document.addEventListener('mouseleave', hide);
  window.addEventListener('blur', hide);
})();
