import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getPerfProfile } from './perfProfile.js';

export function createRendererBundle(container) {
  const perf = getPerfProfile();
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false
  });
  const dpr = Math.min(window.devicePixelRatio || 1, perf.maxDpr);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = perf.useSoftShadows ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  // Static room shadows refresh on demand so animation loops stay smooth.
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

  const lights = setupLights(scene, perf);

  let composer = null;
  let bloomPass = null;
  let activeTimeMode = 'day';

  // Lazy-load desktop LED bloom only on non-mobile GPUs so phones download and run zero post-FX passes.
  if (perf.useBloom) {
    Promise.all([
      import('three/examples/jsm/postprocessing/EffectComposer.js'),
      import('three/examples/jsm/postprocessing/RenderPass.js'),
      import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
      import('three/examples/jsm/postprocessing/OutputPass.js')
    ])
      .then(([{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }]) => {
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        const nextDpr = Math.min(window.devicePixelRatio || 1, perf.maxDpr);
        const renderTarget = new THREE.WebGLRenderTarget(w, h, {
          type: THREE.HalfFloatType,
          samples: 2
        });
        composer = new EffectComposer(renderer, renderTarget);
        composer.setPixelRatio(nextDpr);
        composer.setSize(w, h);
        composer.addPass(new RenderPass(scene, camera));

        const isNight = activeTimeMode === 'night';
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(Math.floor(w * 0.5), Math.floor(h * 0.5)),
          isNight ? 0.4 : 0.24,
          0.24,
          isNight ? 1.15 : 1.25
        );
        composer.addPass(bloomPass);
        composer.addPass(new OutputPass());
      })
      .catch((err) => {
        console.error('Post-processing fallback to direct render:', err);
      });
  }

  function setTimeMode(mode, roomRefs = null) {
    activeTimeMode = mode;
    const isNight = mode === 'night';

    if (isNight) {
      scene.background.setHex(0x0b1322);
      scene.environmentIntensity = 0.24;
      renderer.toneMappingExposure = 0.96;

      lights.hemi.color.setHex(0x284060);
      lights.hemi.groundColor.setHex(0x0e141e);
      lights.hemi.intensity = perf.useMultiPointLights ? 0.45 : 0.58;

      lights.sun.color.setHex(0x7ca2d6);
      lights.sun.intensity = 0.22;

      lights.rackLight.color.setHex(0xdbeafe);
      lights.rackLight.intensity = perf.useMultiPointLights ? 1.25 : 1.55;

      if (lights.ftthLight) {
        lights.ftthLight.color.setHex(0xfef3c7);
        lights.ftthLight.intensity = 1.1;
      }
      if (lights.branchLight) {
        lights.branchLight.color.setHex(0xe0f2fe);
        lights.branchLight.intensity = 1.05;
      }

      if (bloomPass) {
        bloomPass.strength = 0.4;
        bloomPass.threshold = 1.15;
      }
    } else {
      scene.background.setHex(0xd2dde8);
      scene.environmentIntensity = 0.72;
      renderer.toneMappingExposure = 1.0;

      lights.hemi.color.setHex(0xf6f9fd);
      lights.hemi.groundColor.setHex(0x7a848f);
      lights.hemi.intensity = perf.useMultiPointLights ? 0.62 : 0.76;

      lights.sun.color.setHex(0xfff6e8);
      lights.sun.intensity = 0.95;

      lights.rackLight.color.setHex(0xffffff);
      lights.rackLight.intensity = perf.useMultiPointLights ? 0.55 : 0.7;

      if (lights.ftthLight) {
        lights.ftthLight.color.setHex(0xfffaf0);
        lights.ftthLight.intensity = 0.55;
      }
      if (lights.branchLight) {
        lights.branchLight.color.setHex(0xf7fbff);
        lights.branchLight.intensity = 0.55;
      }

      if (bloomPass) {
        bloomPass.strength = 0.24;
        bloomPass.threshold = 1.25;
      }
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
    const nextDpr = Math.min(window.devicePixelRatio || 1, perf.maxDpr);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(nextDpr);
    renderer.setSize(w, h);
    if (composer && bloomPass) {
      composer.setPixelRatio(nextDpr);
      composer.setSize(w, h);
      bloomPass.setSize(Math.floor(w * 0.5), Math.floor(h * 0.5));
    }
  }

  function renderFrame() {
    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  return {
    renderer,
    scene,
    camera,
    renderFrame,
    setTimeMode,
    refreshShadows: () => {
      renderer.shadowMap.needsUpdate = true;
    },
    resize
  };
}

function setupLights(scene, perf) {
  const hemi = new THREE.HemisphereLight(0xf6f9fd, 0x7a848f, perf.useMultiPointLights ? 0.62 : 0.76);
  hemi.position.set(0, 3.0, 0);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff6e8, 0.95);
  sun.position.set(4.5, 5.5, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(perf.shadowMapSize, perf.shadowMapSize);
  sun.shadow.camera.left = -6.8;
  sun.shadow.camera.right = 6.8;
  sun.shadow.camera.top = 4.2;
  sun.shadow.camera.bottom = -4.2;
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 18;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // Desktop uses 3 localized ceiling zone lights; mobile merges into 1 wide fill light to halve PBR shader cost.
  const rackLight = new THREE.PointLight(
    0xffffff,
    perf.useMultiPointLights ? 0.55 : 0.7,
    perf.useMultiPointLights ? 7.0 : 14.0,
    perf.useMultiPointLights ? 1.5 : 1.0
  );
  rackLight.position.set(0.0, 2.75, -0.8);
  scene.add(rackLight);

  let ftthLight = null;
  let branchLight = null;
  if (perf.useMultiPointLights) {
    ftthLight = new THREE.PointLight(0xfffaf0, 0.55, 7.0, 1.5);
    ftthLight.position.set(-3.8, 2.75, -1.1);
    scene.add(ftthLight);

    branchLight = new THREE.PointLight(0xf7fbff, 0.55, 7.0, 1.5);
    branchLight.position.set(3.8, 2.75, -0.7);
    scene.add(branchLight);
  }

  return { hemi, sun, ftthLight, rackLight, branchLight };
}
