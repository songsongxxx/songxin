const player = document.querySelector('figure');
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const src = player.dataset.hostedSrc || (local && './Familiars(2024) 2.mp4');

if (src) {
    const video = player.querySelector('video');
    const button = player.querySelector('button');
    const status = player.querySelector('[role=status]');
    player.hidden = false;
    video.src = src;
    video.addEventListener('error', () => { status.textContent = 'The film could not be loaded.'; });

    try {
        const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.module.js');
        const { OrbitControls } = await import('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/jsm/controls/OrbitControls.js');
        const renderer = new THREE.WebGLRenderer();
        const canvas = renderer.domElement;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.01, 100);
        const geometry = new THREE.SphereGeometry(10, 64, 40);
        geometry.scale(-1, 1, 1);
        scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: new THREE.VideoTexture(video) })));
        camera.position.z = 0.01;
        const controls = new OrbitControls(camera, canvas);
        controls.enableZoom = false;
        controls.enablePan = false;
        const draw = () => renderer.render(scene, camera);
        controls.addEventListener('change', draw);
        video.before(canvas);
        video.hidden = true;
        button.hidden = false;
        status.textContent = 'Drag to look around.';
        new ResizeObserver(() => {
            renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
            camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
            camera.updateProjectionMatrix();
            draw();
        }).observe(canvas);
        button.onclick = async () => {
            if (!video.paused) return video.pause();
            try { await video.play(); }
            catch { status.textContent = 'Playback unavailable. Check the video connection and try again.'; }
        };
        video.onplay = () => {
            status.textContent = 'Drag to look around.';
            button.textContent = 'Pause';
            renderer.setAnimationLoop(draw);
        };
        video.onpause = () => {
            button.textContent = 'Play';
            renderer.setAnimationLoop(null);
        };
    } catch {
        status.textContent = 'Panoramic video in flat view.';
    }
}
