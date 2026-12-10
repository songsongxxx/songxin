(() => {
    const guide = document.querySelector('.scroll-guide');
    let pending = false;
    function updateGuide() {
        pending = false;
        const page = document.scrollingElement;
        const range = page.scrollHeight - page.clientHeight;
        const progress = range > 0 ? Math.max(0, Math.min(1, page.scrollTop / range)) : 0;
        guide.style.setProperty('--position', (progress * 100) + '%');
        guide.classList.toggle('visible', range > 1 && page.scrollTop < range - 2);
    }
    function queueGuide() {
        if (!pending) {
            pending = true;
            requestAnimationFrame(updateGuide);
        }
    }
    window.addEventListener('scroll', queueGuide, { passive: true });
    window.addEventListener('resize', queueGuide);
    window.addEventListener('pageshow', queueGuide);
    new ResizeObserver(queueGuide).observe(document.body);
    updateGuide();
})();
