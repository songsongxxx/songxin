let mixer;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setClearColor(0xffffff, 1);
const stage = document.getElementById('about-stage');
stage.appendChild(renderer.domElement);
function resizeScene() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
}
resizeScene();
renderer.physicallyCorrectLights = true;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const ambientLight = new THREE.AmbientLight(0xffffff, 1);
scene.add(ambientLight);
const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
directionalLight.position.set(5, 10, 7);
scene.add(directionalLight);

const dracoLoader = new THREE.DRACOLoader();
dracoLoader.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');
const loader = new THREE.GLTFLoader();
loader.setDRACOLoader(dracoLoader);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enableZoom = true;
controls.enablePan = true;
controls.enableRotate = true;

controls.maxDistance = 100;

// 红色坐标轴
const axisLength = 100;
const redMaterial = new THREE.LineBasicMaterial({ color: 0xff0000 });
function createRedAxis(start, end) {
    const points = [start, end];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return new THREE.Line(geometry, redMaterial);
}
scene.add(createRedAxis(new THREE.Vector3(0, 0, 0), new THREE.Vector3(axisLength, 0, 0)));
scene.add(createRedAxis(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, axisLength, 0)));
scene.add(createRedAxis(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, axisLength)));

loader.load('3d/hurtmice.glb', function (gltf) {
    const model = gltf.scene;
    model.traverse((child) => {
        if (child.isMesh) {
            child.material.transparent = false;
            child.material.opacity = 1;
            child.castShadow = true;
            child.receiveShadow = true;
            if (child.material.map) {
                child.material.map.minFilter = THREE.NearestFilter;
                child.material.map.magFilter = THREE.NearestFilter;
                child.material.map.generateMipmaps = false;
                child.material.map.needsUpdate = true;
            }
        }
    });
    const box = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    box.getCenter(center);
    model.position.sub(center);

    const pointLight = new THREE.PointLight(0xffffff, 10);
    pointLight.position.set(0, 5, 0);
    scene.add(pointLight);

    model.position.set(0, 0, 0);
    model.scale.set(0.03, 0.03, 0.03);
    scene.add(model);

    mixer = new THREE.AnimationMixer(model);
    gltf.animations.forEach((clip) => {
        mixer.clipAction(clip).play();
    });

    document.getElementById('loading').style.display = 'none';
    animate();
}, undefined, function (error) {
    console.error("❌ GLB 加载失败:", error);
});

const grid = new THREE.GridHelper(12, 24, 0xff2222, 0x888888);
grid.position.y = -0.1;
scene.add(grid);

camera.position.set(0, 0.1, 0.29); // 例如设置初始距离为2
controls.update();

function animate() {
    requestAnimationFrame(animate);
    controls.update();

    let distance = camera.position.length();
    const xinMsg = document.getElementById('xin-message');
    const body = document.body;
    if (distance < 0.15) { // 距离更近才触发
        ambientLight.color.set(0xff2222);
        directionalLight.color.set(0xff2222);
        renderer.setClearColor(0x000000, 1);
        if (xinMsg) xinMsg.style.display = 'block';
        body.classList.add('red-glow-all');
    } else {
        ambientLight.color.set(0xffffff);
        directionalLight.color.set(0xffffff);
        renderer.setClearColor(0xffffff, 1);
        if (xinMsg) xinMsg.style.display = 'none';
        body.classList.remove('red-glow-all');
    }

    if (mixer) mixer.update(0.016);

    renderer.render(scene, camera);
}

new ResizeObserver(resizeScene).observe(stage);
