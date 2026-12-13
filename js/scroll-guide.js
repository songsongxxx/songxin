(() => {
    const projectGuide = document.querySelector('.project-guide');
    (projectGuide || document.body).insertAdjacentHTML('afterbegin', `<div class="scroll-guide" aria-hidden="true">
        <i></i>
        <svg viewBox="0 0 20 36" focusable="false">
            <ellipse cx="10" cy="12" rx="8" ry="2.7" transform="rotate(-12 10 12)" fill="none" stroke="#97b2c8" opacity=".65"/>
            <path d="M3 15l7 4 7-4-7 19Z" fill="#9eb6ca"/>
            <path d="M10 19l5-2-5 14Z" fill="#d2e2ed"/>
        </svg>
    </div>`);
    // The contributions carousel drives its own horizontal progress.
    if (projectGuide) return;
    const guide = document.querySelector('.scroll-guide');
    const title = document.querySelector('.mobile-work h1, .mobile-contribution h1');
    if (title) {
        title.classList.add('project-orbit-title');
        const ring = document.createElement('span');
        ring.className = 'name-orbit';
        ring.setAttribute('aria-hidden', 'true');
        title.append(ring);
    }
    const orbit = document.querySelector('.home-signature .name-orbit');

    let pending = false;

    function updateGuide() {

        pending = false;

        const body = document.body;
        const page = body.matches('.mobile-work') && body.scrollHeight > body.clientHeight + 1
            && getComputedStyle(body).overflowY === 'auto' ? body : document.scrollingElement;

        const range = page.scrollHeight - page.clientHeight;

        const progress = range > 0 ? Math.max(0, Math.min(1, page.scrollTop / range)) : 0;

        guide.style.setProperty('--position', (progress * 100) + '%');
        if (orbit) {
            const angle = Math.PI * (1 + 2 * progress);
            orbit.style.setProperty('--orbit-x', (50 + 50 * Math.cos(angle)) + '%');
            orbit.style.setProperty('--orbit-y', (50 + 50 * Math.sin(angle)) + '%');
        }

        guide.classList.toggle('visible', range > 1 && page.scrollTop < range - 2);

    }

    function queueGuide() {

        if (!pending) {

            pending = true;

            requestAnimationFrame(updateGuide);

        }

    }

    window.addEventListener('scroll', queueGuide, { passive: true });
    document.body.addEventListener('scroll', queueGuide, { passive: true });

    window.addEventListener('resize', queueGuide);

    window.addEventListener('pageshow', queueGuide);

    new ResizeObserver(queueGuide).observe(document.body);

    window.addEventListener('load', queueGuide);
    updateGuide();
})();
