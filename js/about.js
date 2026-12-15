import * as THREE from './vendor/scene.js';

let mixer;

const scene = new THREE.Scene();
const mousePivot = new THREE.Group();
scene.add(mousePivot);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
const stage = document.getElementById('about-stage');
const mobileLayout = window.matchMedia('(max-width: 760px)');
let pinchScale = 1;
function mobileZoom() {
    return 2 * Math.min(camera.aspect / 1.5, 0.52) * pinchScale;
}
stage.appendChild(renderer.domElement);
function resizeScene() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileLayout.matches ? 1.5 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    if (mobileLayout.matches && width && height) {
        camera.zoom = mobileZoom();
        camera.setViewOffset(width, height, 0, height * 0.17, width, height);
    } else {
        mousePivot.rotation.y = 0;
        pinchScale = 1;
        camera.zoom = 1;
        camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
}
resizeScene();
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

const ambientLight = new THREE.AmbientLight(0xffffff, 1);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 7);
scene.add(directionalLight);

const dracoLoader = new THREE.DRACOLoader();
dracoLoader.setDecoderPath({
    js: 'js/vendor/draco/draco_wasm_wrapper.js',
    wasm: 'js/vendor/draco/draco_decoder.wasm'
});
dracoLoader.setWorkerLimit(2);
const loader = new THREE.GLTFLoader();
loader.setDRACOLoader(dracoLoader);

const controls = new THREE.OrbitControls(camera, stage);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enableZoom = true;
controls.enablePan = true;
controls.enableRotate = true;

controls.minDistance = 0.11;
controls.maxDistance = 100;

// The bio overlays the canvas. Keep one-finger scrolling native on the text.
const bio = document.querySelector('.about-column');
let pinchStart = 0;
function fingerDistance([first, second]) {
    return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
}
bio.addEventListener('touchstart', event => {
    if (mobileLayout.matches && event.touches.length === 2) {
        pinchStart = fingerDistance(event.touches) / pinchScale;
    }
}, { passive: true });
bio.addEventListener('touchmove', event => {
    if (!mobileLayout.matches || event.touches.length !== 2 || !pinchStart) return;
    pinchScale = THREE.MathUtils.clamp(fingerDistance(event.touches) / pinchStart, 0.5, 3);
    camera.zoom = mobileZoom();
    camera.updateProjectionMatrix();
    scheduleFrame();
}, { passive: true });

loader.load('3d/hurtmice-web.glb', function (gltf) {
    dracoLoader.dispose();
    const model = gltf.scene;
    model.traverse((child) => {
        if (child.isMesh) {
            child.material.transparent = false;
            child.material.opacity = 1;
            if (child.material.map) {
                child.material.map.minFilter = THREE.NearestFilter;
                child.material.map.magFilter = THREE.NearestFilter;
                child.material.map.generateMipmaps = false;
                child.material.map.needsUpdate = true;
            }
        }
    });
    const pointLight = new THREE.PointLight(0xffffff, 10);
    pointLight.position.set(0, 5, 0);
    scene.add(pointLight);

    model.position.set(0, 0, 0);
    model.scale.set(0.03, 0.03, 0.03);
    mousePivot.add(model);

    mixer = new THREE.AnimationMixer(model);
    gltf.animations.forEach((clip) => {
        mixer.clipAction(clip).play();
    });

    document.getElementById('loading').hidden = true;
    document.body.classList.add('scene-ready');
    scheduleFrame();
}, undefined, function (error) {
    dracoLoader.dispose();
    document.getElementById('loading').hidden = true;
    console.warn('Could not load the 3D model', error);
});

const grid = new THREE.GridHelper(12, 24, 0xff2222, 0x888888);
grid.position.y = -0.1;
// The grid already draws X and Z. Anchor the vertical axis at their intersection.
const verticalAxis = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 100, 0),
]);
grid.add(new THREE.Line(verticalAxis, new THREE.LineBasicMaterial({ color: 0xff2222 })));
scene.add(grid);

const titleCanvas = document.createElement('canvas');
titleCanvas.width = 2048;
titleCanvas.height = 512;
const titleContext = titleCanvas.getContext('2d');
titleContext.scale(2, 2);
const titleTexture = new THREE.CanvasTexture(titleCanvas);
titleTexture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function drawFloorTitle() {
    titleContext.clearRect(0, 0, 1024, 256);
    titleContext.font = '180px HIDESerif, Georgia, serif';
    titleContext.textAlign = 'center';
    titleContext.textBaseline = 'middle';
    titleContext.fillStyle = '#353239';
    titleContext.fillText(document.getElementById('floor-title').textContent, 512, 128);
    titleTexture.needsUpdate = true;
}
drawFloorTitle();
document.fonts.load('180px HIDESerif').then(drawFloorTitle);
const floorTitle = new THREE.Mesh(
    new THREE.PlaneGeometry(0.19, 0.0475),
    new THREE.MeshBasicMaterial({ map: titleTexture, transparent: true, depthWrite: false })
);
floorTitle.rotation.x = -Math.PI / 2;
floorTitle.position.set(0.245, 0.0002, 0.018);
grid.add(floorTitle);

camera.position.set(0, 0.16, 0.464);
controls.update();

const xinMsg = document.getElementById('xin-message');
let closeUp;
let frame = 0;
let previousTime;
function scheduleFrame() {
    if (mixer && !document.hidden && !frame) frame = requestAnimationFrame(animate);
}
function animate(time) {
    frame = 0;
    const elapsed = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    const interval = 1000 / (mobileLayout.matches ? 30 : 60);
    if (!reducedMotion.matches && previousTime !== undefined && time - previousTime < interval - 1) {
        scheduleFrame();
        return;
    }
    previousTime = time;
    controls.update(elapsed);

    const near = camera.position.length() < 0.15;
    if (near !== closeUp) {
        closeUp = near;
        const color = near ? 0xff2222 : 0xffffff;
        ambientLight.color.set(color);
        directionalLight.color.set(color);
        renderer.setClearColor(0x000000, near ? 1 : 0);
        if (xinMsg) xinMsg.style.display = near ? 'block' : 'none';
        document.body.classList.toggle('red-glow-all', near);
    }

    if (!reducedMotion.matches && mobileLayout.matches) {
        mousePivot.rotation.y += elapsed * (2 * Math.PI / 60);
    }
    if (!reducedMotion.matches) mixer.update(elapsed);

    renderer.render(scene, camera);
    if (!reducedMotion.matches) scheduleFrame();
}

controls.addEventListener('change', scheduleFrame);
document.fonts.ready.then(scheduleFrame);
reducedMotion.addEventListener('change', scheduleFrame);
document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    previousTime = undefined;
    scheduleFrame();
});

new ResizeObserver(() => { resizeScene(); scheduleFrame(); }).observe(stage);
mobileLayout.addEventListener('change', resizeScene);
