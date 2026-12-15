const playthrough = document.querySelector('video');
playthrough.closest('figure').querySelector('figcaption').append(document.getElementById('playthrough-caption'));
const speedButton = document.createElement('button');
speedButton.type = 'button';
speedButton.className = 'playback-speed';
function updateSpeedButton() {
    const doubled = playthrough.playbackRate === 2;
    speedButton.textContent = doubled ? '1×' : '2×';
    speedButton.title = doubled ? 'Return to normal speed' : 'Play at double speed';
    speedButton.setAttribute('aria-label', speedButton.title);
}
playthrough.addEventListener('ratechange', updateSpeedButton);
speedButton.addEventListener('click', () => {
    playthrough.playbackRate = playthrough.playbackRate === 2 ? 1 : 2;
    if (playthrough.paused && playthrough.playbackRate === 2) {
        playthrough.play().catch(() => playthrough.focus());
    }
});
updateSpeedButton();
document.querySelector('.view-full-frame').after(speedButton);
