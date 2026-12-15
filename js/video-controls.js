if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const video of document.querySelectorAll('video')) {
        const sync = () => {
            video.controls = video.paused || video.matches(':hover, :focus-within, :fullscreen');
        };
        for (const event of ['play', 'pause', 'mouseenter', 'mouseleave', 'focus', 'blur', 'fullscreenchange']) {
            video.addEventListener(event, sync);
        }
    }
}
