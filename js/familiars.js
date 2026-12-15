const cover = document.querySelector('.film-cover');
cover.addEventListener('click', function loadFilm(event) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    cover.removeEventListener('click', loadFilm);
    const player = document.createElement('iframe');
    player.title = 'Familiars (2024) on YouTube';
    player.allow = 'autoplay; encrypted-media; gyroscope; accelerometer; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    player.src = 'https://www.youtube.com/embed/qaT8RyUC2Y4?autoplay=1&playsinline=1';
    cover.querySelector('span').textContent = 'Loading…';
    cover.setAttribute('aria-label', 'Loading Familiars. Open on YouTube');
    const fallback = document.createElement('a');
    fallback.className = 'film-fallback';
    fallback.href = cover.href;
    fallback.textContent = 'Watch on YouTube ↗';
    cover.parentElement.after(fallback);
    player.addEventListener('load', () => {
        if (document.activeElement === cover) player.focus();
        cover.remove();
    }, { once: true });
    cover.before(player);
});
