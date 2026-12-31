import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ComponentKind } from '../types/sim';

const loader = new GLTFLoader();
const cache = new Map<string, Promise<THREE.Group | null>>();

function loadGlb(url: string): Promise<THREE.Group | null> {
  if (!cache.has(url)) {
    cache.set(
      url,
      new Promise((resolve) => {
        loader.load(
          url,
          (gltf) => {
            const root = gltf.scene;
            root.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
              }
            });
            resolve(root);
          },
          undefined,
          () => resolve(null)
        );
      })
    );
  }
  return cache.get(url)!;
}

function normalizeModel(raw: THREE.Group, targetMaxDim: number, yOffset = 0): THREE.Group {
  const clone = raw.clone(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetMaxDim / maxDim;
  clone.scale.setScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale + yOffset, -center.z * scale);

  const wrapper = new THREE.Group();
  wrapper.add(clone);
  return wrapper;
}

export async function loadHeroGlbForKind(kind: ComponentKind): Promise<THREE.Group | null> {
  if (kind === 'esp32') {
    const [board, bb] = await Promise.all([
      loadGlb('./models/esp32-wroom.glb'),
      loadGlb('./models/breadboard-low.glb'),
    ]);
    if (!board) return null;
    const grp = new THREE.Group();
    if (bb) {
      const bbNorm = normalizeModel(bb, 1.9, 0);
      grp.add(bbNorm);
    }
    const boardNorm = normalizeModel(board, 1.45, bb ? 0.14 : 0.05);
    grp.add(boardNorm);
    return grp;
  }

  if (kind === 'arduino') {
    const m = await loadGlb('./models/esp32-mini.glb');
    if (!m) return null;
    return normalizeModel(m, 1.5, 0.05);
  }

  if (kind === 'relay') {
    const m = await loadGlb('./models/relay-module.glb');
    if (!m) return null;
    return normalizeModel(m, 1.35, 0.04);
  }

  if (kind === 'camera') {
    const m = await loadGlb('./models/ip-cam.glb');
    if (!m) return null;
    const grp = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 1.4, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6 })
    );
    pole.position.y = 0.7;
    pole.castShadow = true;
    grp.add(pole);
    grp.add(normalizeModel(m, 1.05, 1.4));
    return grp;
  }

  if (kind === 'light_sensor') {
    const m = await loadGlb('./models/ldr.glb');
    if (!m) return null;
    const grp = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 0.75, 10),
      new THREE.MeshStandardMaterial({ color: 0x475569 })
    );
    post.position.y = 0.37;
    grp.add(post);
    grp.add(normalizeModel(m, 0.85, 0.75));
    return grp;
  }

  if (kind === 'thermostat') {
    const m = await loadGlb('./models/oled-0.96-i2c.glb');
    if (!m) return null;
    return normalizeModel(m, 1.1, 0.6);
  }

  if (kind === 'pump') {
    const m = await loadGlb('./models/motor.glb');
    if (!m) return null;
    return normalizeModel(m, 1.3, 0.05);
  }

  return null;
}

export async function loadEsp32WroomGlb(): Promise<THREE.Group | null> {
  const m = await loadGlb('./models/esp32-wroom.glb');
  if (!m) return null;
  return normalizeModel(m, 3.2, 0.08);
}
