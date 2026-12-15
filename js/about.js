import * as THREE from './vendor/scene.js';

let mixer;

const scene = new THREE.Scene();
const mousePivot = new THREE.Group();
scene.add(mousePivot);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.075, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
const stage = document.getElementById('about-stage');
const mobileLayout = window.matchMedia('(max-width: 760px)');
stage.appendChild(renderer.domElement);
function resizeScene() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileLayout.matches ? 1.5 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    if (mobileLayout.matches && width && height) {
        camera.zoom = 2 * Math.min(camera.aspect / 1.5, 0.52);
        camera.setViewOffset(width, height, 0, height * 0.17, width, height);
    } else {
        mousePivot.rotation.y = 0;
        camera.zoom = 1;
        camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
}
resizeScene();
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;

// Keep the moving cut just beyond the camera's hard clipping plane.
const flowTime = { value: 0 };
const viewport = { value: new THREE.Vector2() };
const flow = `
    uniform float flowTime;
    uniform vec2 viewport;
    vec2 current(vec2 uv) {
        vec2 p = (uv - 0.5) * vec2(viewport.x / viewport.y, 1.0);
        p.y += flowTime * 0.085;
        float wave = sin(9.0*p.x + 3.0*sin(4.0*p.y) + flowTime*0.31);
        float ripple = sin(19.0*p.x + 7.0*p.y + 1.8*wave);
        return vec2(wave, ripple);
    }
`;
function softenCut(shader) {
    Object.assign(shader.uniforms, { flowTime, viewport });
    shader.fragmentShader = flow + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
        #include <clipping_planes_fragment>
        float distanceToEye = 1.0 / gl_FragCoord.w;
        if (distanceToEye < 0.116) {
            vec2 waves = current(gl_FragCoord.xy / viewport);
            if (distanceToEye < 0.100 + dot(waves, vec2(0.010, 0.005))) discard;
        }
    `);
}

// A depth-aware lens pass softens both sides of the cut, including the
// background revealed behind it. The HTML and distant surfaces stay sharp.
const lens = new THREE.Scene();
const lensCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const target = new THREE.WebGLRenderTarget(1, 1, {
    depthTexture: new THREE.DepthTexture(1, 1),
    samples: 2
});
const lensMaterial = new THREE.ShaderMaterial({
    uniforms: {
        flowTime, viewport,
        surface: { value: target.texture },
        depthMap: { value: target.depthTexture },
        planes: { value: new THREE.Vector2(camera.near, camera.far) }
    },
    vertexShader: `
        varying vec2 coord;
        void main() {
            coord = uv;
            gl_Position = vec4(position.xy, 0.0, 1.0);
        }
    `,
    fragmentShader: flow + `
        varying vec2 coord;
        uniform sampler2D surface;
        uniform sampler2D depthMap;
        uniform vec2 planes;
        float proximity(vec2 uv) {
            float z = texture2D(depthMap, uv).r;
            float depth = planes.x * planes.y / mix(planes.y, planes.x, z);
            return 1.0 - smoothstep(0.105, 0.151, depth);
        }
        void main() {
            vec4 base = texture2D(surface, coord);
            vec2 scale = viewport.y / viewport;
            float center = proximity(coord);
            vec2 waves = current(coord);
            vec2 drift = vec2(0.008*waves.y, 0.026 + 0.016*waves.x + 0.008*waves.y);
            vec4 sum = vec4(0.0);
            // Fixed screen-space grain breaks up repeated outlines without flicker.
            float angle = 6.283185 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
            vec2 dir = vec2(cos(angle), sin(angle));
            // Gather from above. Each sample can carry the near surface
            // over the cut without blurring the whole layer behind it.
            for (int i = 0; i < 20; i++) {
                float t = (float(i) + 0.5) / 20.0;
                vec2 offset = dir * vec2(0.014, 0.025) * sqrt(t) + drift * t;
                vec2 uv = coord + offset * scale;
                float weight = max(center, proximity(uv));
                sum += mix(base, texture2D(surface, uv), weight);
                dir = mat2(-0.73737, 0.67549, -0.67549, -0.73737) * dir;
            }
            base = sum / 20.0;
            gl_FragColor = vec4(base.rgb / max(base.a, 0.001), base.a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb *= base.a;
        }
    `
});
lens.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lensMaterial));

function renderScene() {
    renderer.getDrawingBufferSize(viewport.value);
    if (camera.position.length() > 0.38) {
        renderer.render(scene, camera);
        return;
    }
    // Limit offscreen color and multisampled depth storage on high-DPI screens.
    const ratio = Math.min(1, 1920 / Math.max(viewport.value.x, viewport.value.y));
    viewport.value.multiplyScalar(ratio).floor();
    target.setSize(viewport.value.x, viewport.value.y);
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(lens, lensCamera);
}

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

// A pinch can start on the bio and end on the canvas. Handle both together
// so changing the overlay's hit area never interrupts the same gesture.
const bio = document.querySelector('.about-column');
let gesture;
let returnTimer;
let positioned = false;
function showBio() {
    document.body.classList.remove('exploring-mouse');
}
bio.addEventListener('transitionend', event => {
    if (event.target === bio && event.propertyName === 'opacity' &&
        !document.body.classList.contains('exploring-mouse')) bio.inert = false;
});
function trackTouches(touches) {
    const [a, b] = touches;
    return b
        ? { span: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) }
        : { x: a.clientX, y: a.clientY };
}
function startTouch(event) {
    if (!mixer || event.target.closest('.about-nav, dialog') || document.querySelector('dialog[open]')) return;
    if (event.touches.length === 1 && !bio.inert && !stage.contains(event.target)) return;
    if (event.touches.length > 1 && event.cancelable) event.preventDefault();
    clearTimeout(returnTimer);
    gesture = trackTouches(event.touches);
}
function moveTouch(event) {
    if (!gesture) return;
    if (event.cancelable) event.preventDefault();
    const next = trackTouches(event.touches);
    if (next.span && gesture.span) {
        const distance = controls.getDistance() * gesture.span / next.span;
        camera.position.sub(controls.target)
            .setLength(THREE.MathUtils.clamp(distance, controls.minDistance, 1.2))
            .add(controls.target);
    } else if (!next.span && !gesture.span) {
        const speed = Math.PI / stage.clientWidth;
        const azimuth = controls.getAzimuthalAngle() - (next.x - gesture.x) * speed;
        const polar = controls.getPolarAngle() - (next.y - gesture.y) * speed;
        camera.position.setFromSphericalCoords(controls.getDistance(),
            THREE.MathUtils.clamp(polar, 0.05, Math.PI - 0.05), azimuth).add(controls.target);
    }
    gesture = next;
    positioned = true;
    document.body.classList.add('exploring-mouse');
    bio.inert = true;
    controls.update();
    scheduleFrame();
}
function endTouch(event) {
    if (!gesture) return;
    gesture = event.touches.length ? trackTouches(event.touches) : null;
    if (!gesture && bio.inert) returnTimer = setTimeout(showBio, 2000);
}
function syncTouchControls() {
    controls.enabled = !mobileLayout.matches;
    const method = mobileLayout.matches ? 'addEventListener' : 'removeEventListener';
    document[method]('touchstart', startTouch, { passive: false });
    document[method]('touchmove', moveTouch, { passive: false });
    document[method]('touchend', endTouch);
    document[method]('touchcancel', endTouch);
    clearTimeout(returnTimer);
    gesture = null;
    positioned = false;
    showBio();
    bio.inert = false;
}
syncTouchControls();
mobileLayout.addEventListener('change', syncTouchControls);

loader.load('3d/hurtmice-web.glb', function (gltf) {
    dracoLoader.dispose();
    const model = gltf.scene;
    model.traverse((child) => {
        if (child.isMesh) {
            child.material.onBeforeCompile = softenCut;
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
// Keep OrbitControls from capturing a press intended for the link.
xinMsg?.addEventListener('pointerdown', event => event.stopPropagation());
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

    if (!reducedMotion.matches && mobileLayout.matches && !positioned) {
        mousePivot.rotation.y += elapsed * (2 * Math.PI / 60);
    }
    if (!reducedMotion.matches) mixer.update(elapsed);

    if (!reducedMotion.matches) flowTime.value += elapsed;
    renderScene();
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
