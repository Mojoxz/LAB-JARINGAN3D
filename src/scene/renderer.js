import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function createRendererBundle(container) {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  const dpr = Math.min(window.devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Static room shadows refresh on demand so animation loops stay locked at 60 FPS.
  renderer.shadowMap.autoUpdate = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd2dde8);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  scene.environmentIntensity = 0.72;
  envScene.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.05, 45);
  camera.position.set(0.4, 2.05, 2.85);

  const lights = setupLights(scene);

  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 4
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(dpr);
  composer.setSize(width, height);

  composer.addPass(new RenderPass(scene, camera));

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.floor(width * 0.5), Math.floor(height * 0.5)),
    0.24,
    0.24,
    1.25
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  function setTimeMode(mode, roomRefs = null) {
    const isNight = mode === 'night';

    if (isNight) {
      scene.background.setHex(0x0b1322);
      scene.environmentIntensity = 0.24;
      renderer.toneMappingExposure = 0.96;

      lights.hemi.color.setHex(0x284060);
      lights.hemi.groundColor.setHex(0x0e141e);
      lights.hemi.intensity = 0.45;

      lights.sun.color.setHex(0x7ca2d6);
      lights.sun.intensity = 0.22;

      lights.ftthLight.color.setHex(0xfef3c7);
      lights.ftthLight.intensity = 1.1;

      lights.rackLight.color.setHex(0xdbeafe);
      lights.rackLight.intensity = 1.25;

      lights.branchLight.color.setHex(0xe0f2fe);
      lights.branchLight.intensity = 1.05;

      bloomPass.strength = 0.4;
      bloomPass.threshold = 1.15;
    } else {
      scene.background.setHex(0xd2dde8);
      scene.environmentIntensity = 0.72;
      renderer.toneMappingExposure = 1.0;

      lights.hemi.color.setHex(0xf6f9fd);
      lights.hemi.groundColor.setHex(0x7a848f);
      lights.hemi.intensity = 0.62;

      lights.sun.color.setHex(0xfff6e8);
      lights.sun.intensity = 0.95;

      lights.ftthLight.color.setHex(0xfffaf0);
      lights.ftthLight.intensity = 0.55;

      lights.rackLight.color.setHex(0xffffff);
      lights.rackLight.intensity = 0.55;

      lights.branchLight.color.setHex(0xf7fbff);
      lights.branchLight.intensity = 0.55;

      bloomPass.strength = 0.24;
      bloomPass.threshold = 1.25;
    }

    if (roomRefs) {
      roomRefs.lampMat.emissiveIntensity = isNight ? 1.0 : 0.48;
      roomRefs.lampMat.emissive.setHex(isNight ? 0xdbeafe : 0xfff8eb);
      roomRefs.glassMat.color.setHex(isNight ? 0x162438 : 0xc2def5);
      roomRefs.glassMat.opacity = isNight ? 0.36 : 0.2;
      if (roomRefs.outsideSkyMat) {
        roomRefs.outsideSkyMat.color.setHex(isNight ? 0x0b1526 : 0xbdd5ea);
      }
      for (const sMat of roomRefs.screenMats) {
        sMat.emissiveIntensity = isNight ? 0.68 : 0.24;
      }
    }

    renderer.shadowMap.needsUpdate = true;
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const nextDpr = Math.min(window.devicePixelRatio, 2);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(w, h);
    composer.setPixelRatio(nextDpr);
    composer.setSize(w, h);
    bloomPass.setSize(Math.floor(w * 0.5), Math.floor(h * 0.5));
  }

  return {
    renderer,
    scene,
    camera,
    composer,
    bloomPass,
    setTimeMode,
    refreshShadows: () => {
      renderer.shadowMap.needsUpdate = true;
    },
    resize
  };
}

function setupLights(scene) {
  const hemi = new THREE.HemisphereLight(0xf6f9fd, 0x7a848f, 0.62);
  hemi.position.set(0, 3.0, 0);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff6e8, 0.95);
  sun.position.set(4.5, 5.5, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -6.8;
  sun.shadow.camera.right = 6.8;
  sun.shadow.camera.top = 4.2;
  sun.shadow.camera.bottom = -4.2;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 18;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // Three evenly spaced indoor ceiling zone lights illuminating the 12.2m enclosed lab.
  const ftthLight = new THREE.PointLight(0xfffaf0, 0.55, 7.0, 1.5);
  ftthLight.position.set(-3.8, 2.75, -1.1);
  scene.add(ftthLight);

  const rackLight = new THREE.PointLight(0xffffff, 0.55, 7.0, 1.5);
  rackLight.position.set(0.0, 2.75, -0.8);
  scene.add(rackLight);

  const branchLight = new THREE.PointLight(0xf7fbff, 0.55, 7.0, 1.5);
  branchLight.position.set(3.8, 2.75, -0.7);
  scene.add(branchLight);

  return { hemi, sun, ftthLight, rackLight, branchLight };
}
