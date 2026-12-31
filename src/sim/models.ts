import * as THREE from 'three';
import { createPcbTexture, createSolarTexture } from './textures';
import { loadHeroGlbForKind } from './gltfKit';
import type { ComponentKind } from '../types/sim';

let cachedPcbTex: THREE.CanvasTexture | null = null;
let cachedBluePcbTex: THREE.CanvasTexture | null = null;
let cachedGreenPcbTex: THREE.CanvasTexture | null = null;
let cachedSolarTex: THREE.CanvasTexture | null = null;

function getPcbTex() {
  if (!cachedPcbTex) cachedPcbTex = createPcbTexture('#111827', '#1e3a5f');
  return cachedPcbTex;
}
function getBluePcbTex() {
  if (!cachedBluePcbTex) cachedBluePcbTex = createPcbTexture('#0369a1', '#0ea5e9');
  return cachedBluePcbTex;
}
function getGreenPcbTex() {
  if (!cachedGreenPcbTex) cachedGreenPcbTex = createPcbTexture('#15803d', '#22c55e');
  return cachedGreenPcbTex;
}
function getSolarTex() {
  if (!cachedSolarTex) cachedSolarTex = createSolarTexture();
  return cachedSolarTex;
}

function addBox(
  g: THREE.Group,
  w: number,
  h: number,
  d: number,
  color: number,
  x = 0,
  y = h / 2,
  z = 0,
  opts: { emissive?: number; emissiveIntensity?: number; metalness?: number; roughness?: number; map?: THREE.Texture } = {}
) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.42,
    metalness: opts.metalness ?? 0.2,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    map: opts.map ?? null,
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

function addCyl(
  g: THREE.Group,
  rt: number,
  rb: number,
  h: number,
  color: number,
  x = 0,
  y = h / 2,
  z = 0,
  opts: { emissive?: number; emissiveIntensity?: number; metalness?: number; roughness?: number } = {}
) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.38,
    metalness: opts.metalness ?? 0.3,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 16), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  return m;
}

export function buildHeroModel(kind: ComponentKind): THREE.Group {
  const g = new THREE.Group();

  switch (kind) {
    case 'esp32': {
      // White solderless breadboard base with power rails + mounted ESP32 DevKit
      addBox(g, 1.35, 0.14, 1.85, 0xf8fafc, 0, 0.07, 0, { roughness: 0.35 });
      addBox(g, 0.05, 0.02, 1.75, 0xef4444, -0.56, 0.15, 0);
      addBox(g, 0.05, 0.02, 1.75, 0x2563eb, 0.56, 0.15, 0);

      const pcbGroup = new THREE.Group();
      pcbGroup.position.set(0, 0.28, 0);
      // PCB board with traces
      addBox(pcbGroup, 0.85, 0.07, 1.55, 0xffffff, 0, 0, 0, { map: getPcbTex(), roughness: 0.45 });
      // RF metal shield
      addBox(pcbGroup, 0.55, 0.14, 0.58, 0xcbd5e1, 0, 0.1, -0.25, { metalness: 0.88, roughness: 0.22 });
      // Gold PCB meander antenna area
      addBox(pcbGroup, 0.48, 0.02, 0.22, 0xfbbf24, 0, 0.05, -0.64, { metalness: 0.9, roughness: 0.2 });
      // USB-C silver port
      addBox(pcbGroup, 0.26, 0.11, 0.22, 0xe2e8f0, 0, 0.09, 0.68, { metalness: 0.9, roughness: 0.2 });
      // Two rows of 15-pin headers
      addBox(pcbGroup, 0.09, 0.14, 1.25, 0x0f172a, -0.36, -0.05, 0.02);
      addBox(pcbGroup, 0.09, 0.14, 1.25, 0x0f172a, 0.36, -0.05, 0.02);
      for (let i = -5; i <= 5; i++) {
        addCyl(pcbGroup, 0.018, 0.018, 0.22, 0xfbbf24, -0.36, 0.04, i * 0.1, { metalness: 0.9 });
        addCyl(pcbGroup, 0.018, 0.018, 0.22, 0xfbbf24, 0.36, 0.04, i * 0.1, { metalness: 0.9 });
      }
      // EN & BOOT tactile buttons
      addBox(pcbGroup, 0.12, 0.08, 0.12, 0xe2e8f0, -0.2, 0.08, 0.52);
      addBox(pcbGroup, 0.12, 0.08, 0.12, 0xe2e8f0, 0.2, 0.08, 0.52);
      g.add(pcbGroup);
      break;
    }

    case 'arduino': {
      addBox(g, 1.45, 0.1, 1.75, 0xe2e8f0, 0, 0.05, 0, { roughness: 0.5 });
      const pcb = new THREE.Group();
      pcb.position.set(0, 0.18, 0);
      addBox(pcb, 1.15, 0.07, 1.45, 0xffffff, 0, 0, 0, { map: getBluePcbTex() });
      addBox(pcb, 0.34, 0.24, 0.36, 0xd1d5db, -0.25, 0.15, -0.58, { metalness: 0.85 });
      addBox(pcb, 0.22, 0.2, 0.32, 0x111827, 0.32, 0.13, -0.58);
      addBox(pcb, 0.22, 0.1, 0.68, 0x1e293b, 0.12, 0.08, 0.15);
      addBox(pcb, 0.1, 0.16, 1.15, 0x0f172a, -0.48, 0.11, 0.05);
      addBox(pcb, 0.1, 0.16, 1.15, 0x0f172a, 0.48, 0.11, 0.05);
      g.add(pcb);
      break;
    }

    case 'raspberry_pi': {
      addBox(g, 1.4, 0.1, 1.8, 0x334155, 0, 0.05, 0, { roughness: 0.5 });
      const pcb = new THREE.Group();
      pcb.position.set(0, 0.18, 0);
      addBox(pcb, 1.1, 0.07, 1.5, 0xffffff, 0, 0, 0, { map: getGreenPcbTex() });
      addBox(pcb, 0.38, 0.08, 0.38, 0xcbd5e1, 0, 0.07, -0.05, { metalness: 0.8 });
      addBox(pcb, 0.14, 0.16, 1.0, 0x0f172a, -0.42, 0.11, -0.1);
      addBox(pcb, 0.32, 0.26, 0.36, 0xd1d5db, 0.3, 0.16, 0.56, { metalness: 0.85 });
      addBox(pcb, 0.3, 0.28, 0.36, 0xd1d5db, -0.08, 0.17, 0.56, { metalness: 0.85 });
      g.add(pcb);
      break;
    }

    case 'soil_sensor': {
      // Detailed capacitive/resistive soil moisture probe: gold-plated prongs in soil, PCB body, LM393 IC, trimpot & header
      addBox(g, 0.09, 0.65, 0.035, 0xf59e0b, -0.14, 0.32, 0, { metalness: 0.88, roughness: 0.22 });
      addBox(g, 0.09, 0.65, 0.035, 0xf59e0b, 0.14, 0.32, 0, { metalness: 0.88, roughness: 0.22 });
      addBox(g, 0.44, 0.18, 0.06, 0x0f766e, 0, 0.72, 0, { map: getGreenPcbTex(), roughness: 0.4 });
      // Cable & JST connector to above-crop comparator PCB
      addCyl(g, 0.035, 0.035, 0.55, 0x334155, 0, 1.05, 0);
      addBox(g, 0.16, 0.1, 0.1, 0xf8fafc, 0, 1.32, 0);
      // Comparator PCB module (LM393) clearly readable above crops
      addBox(g, 0.58, 0.74, 0.07, 0xffffff, 0, 1.72, 0, { map: getBluePcbTex(), roughness: 0.4 });
      addBox(g, 0.18, 0.2, 0.08, 0x111827, 0.08, 1.66, 0.05); // LM393 IC
      addBox(g, 0.16, 0.16, 0.1, 0x2563eb, -0.14, 1.78, 0.06); // Blue trimpot
      addCyl(g, 0.04, 0.04, 0.03, 0xfbbf24, -0.14, 1.78, 0.12, { metalness: 0.9 }); // Brass screw
      // 4-pin header (VCC, GND, DO, AO)
      addBox(g, 0.34, 0.09, 0.08, 0x0f172a, 0, 2.11, 0);
      for (let i = -1.5; i <= 1.5; i += 1) {
        addCyl(g, 0.016, 0.016, 0.18, 0xfbbf24, i * 0.08, 2.2, 0, { metalness: 0.9 });
      }
      break;
    }

    case 'temp_sensor': {
      // DHT22 iconic white ventilated grille housing on dark PCB
      addCyl(g, 0.05, 0.06, 0.65, 0x475569, 0, 0.32, 0);
      addBox(g, 0.6, 0.8, 0.12, 0x0f172a, 0, 1.05, -0.1);
      addBox(g, 0.56, 0.72, 0.26, 0xf8fafc, 0, 1.05, 0.04, { roughness: 0.28 });
      for (let y = 0.78; y <= 1.28; y += 0.1) {
        addBox(g, 0.38, 0.035, 0.28, 0x334155, 0, y, 0.04);
      }
      break;
    }

    case 'motion_sensor': {
      // PIR Sensor on white post with white faceted Fresnel dome (like reference image!)
      addCyl(g, 0.07, 0.09, 1.15, 0xf8fafc, 0, 0.58, 0);
      addBox(g, 0.74, 0.1, 0.74, 0x15803d, 0, 1.2, 0);
      const dome = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.35, 1),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, flatShading: true })
      );
      dome.position.set(0, 1.35, 0);
      dome.castShadow = true;
      g.add(dome);
      break;
    }

    case 'light_sensor': {
      addCyl(g, 0.05, 0.06, 0.75, 0x475569, 0, 0.37, 0);
      addBox(g, 0.45, 0.55, 0.08, 0x1d4ed8, 0, 1.0, 0);
      addCyl(g, 0.15, 0.15, 0.1, 0xf97316, 0, 1.12, 0.05);
      break;
    }

    case 'vibration_sensor': {
      addCyl(g, 0.05, 0.06, 0.65, 0x475569, 0, 0.32, 0);
      addBox(g, 0.55, 0.4, 0.12, 0x0284c7, 0, 0.85, 0);
      addCyl(g, 0.12, 0.12, 0.35, 0xfbbf24, 0, 1.15, 0, { metalness: 0.85 });
      break;
    }

    case 'vehicle_sensor': {
      // HC-SR04 dual-eye ultrasonic sensor on roadside post
      addCyl(g, 0.07, 0.08, 0.85, 0x334155, 0, 0.42, 0);
      addBox(g, 0.88, 0.44, 0.16, 0x0284c7, 0, 1.05, 0);
      addCyl(g, 0.17, 0.17, 0.2, 0xd1d5db, -0.22, 1.05, 0.12, { metalness: 0.88 });
      addCyl(g, 0.17, 0.17, 0.2, 0xd1d5db, 0.22, 1.05, 0.12, { metalness: 0.88 });
      break;
    }

    case 'zigbee_router':
    case 'zigbee_end': {
      addCyl(g, 0.07, 0.09, 1.1, 0x475569, 0, 0.55, 0, { metalness: 0.5 });
      const col = kind === 'zigbee_router' ? 0x059669 : 0xd97706;
      addBox(g, 0.72, 0.48, 0.48, 0xf8fafc, 0, 1.3, 0);
      addBox(g, 0.62, 0.12, 0.5, col, 0, 1.35, 0, { emissive: col, emissiveIntensity: 0.3 });
      addCyl(g, 0.03, 0.04, 0.75, 0x0f172a, 0, 1.88, 0);
      break;
    }

    case 'gateway': {
      // Real Gateway Router Box with dual dipole antennas & front LED strip on tall pole
      addCyl(g, 0.1, 0.13, 1.7, 0x334155, 0, 0.85, 0, { metalness: 0.6 });
      addBox(g, 1.4, 0.44, 0.88, 0xf8fafc, 0, 1.92, 0, { roughness: 0.28 });
      addBox(g, 1.2, 0.12, 0.06, 0x0f172a, 0, 1.92, 0.45);
      addBox(g, 0.14, 0.05, 0.08, 0x22c55e, -0.35, 1.92, 0.46, { emissive: 0x22c55e, emissiveIntensity: 0.9 });
      addBox(g, 0.14, 0.05, 0.08, 0x38bdf8, -0.1, 1.92, 0.46, { emissive: 0x38bdf8, emissiveIntensity: 0.9 });
      addBox(g, 0.14, 0.05, 0.08, 0xa855f7, 0.15, 1.92, 0.46, { emissive: 0xa855f7, emissiveIntensity: 0.9 });
      addCyl(g, 0.035, 0.045, 1.0, 0x1e293b, -0.5, 2.58, -0.2);
      addCyl(g, 0.035, 0.045, 1.0, 0x1e293b, 0.5, 2.58, -0.2);
      break;
    }

    case 'camera': {
      addCyl(g, 0.08, 0.1, 1.6, 0x475569, 0, 0.8, 0, { metalness: 0.6 });
      addBox(g, 0.52, 0.44, 0.88, 0xf8fafc, 0, 1.78, 0.1);
      addBox(g, 0.56, 0.1, 0.95, 0x1e293b, 0, 2.02, 0.14);
      addCyl(g, 0.17, 0.17, 0.2, 0x0f172a, 0, 1.78, 0.56);
      break;
    }

    case 'valve': {
      addBox(g, 1.05, 0.3, 0.34, 0xd97706, 0, 0.25, 0, { metalness: 0.75 });
      addBox(g, 0.5, 0.52, 0.5, 0x2563eb, 0, 0.64, 0);
      addCyl(g, 0.06, 0.06, 0.2, 0x0f172a, 0, 0.96, 0);
      break;
    }

    case 'pump': {
      // Yellow-and-silver industrial water pump (matches reference diorama!)
      addBox(g, 1.1, 0.55, 0.7, 0xeab308, 0.15, 0.32, 0, { roughness: 0.35 });
      addCyl(g, 0.32, 0.32, 0.65, 0x94a3b8, -0.35, 0.42, 0, { metalness: 0.75 });
      addCyl(g, 0.12, 0.12, 0.3, 0x0284c7, 0.55, 0.42, 0);
      break;
    }

    case 'relay': {
      // Dual blue SRD-05VDC relay cubes on green PCB with screw terminals
      addBox(g, 1.05, 0.08, 0.75, 0x15803d, 0, 0.12, 0);
      addBox(g, 0.4, 0.44, 0.42, 0x2563eb, -0.24, 0.36, -0.05);
      addBox(g, 0.4, 0.44, 0.42, 0x2563eb, 0.24, 0.36, -0.05);
      addBox(g, 0.85, 0.18, 0.2, 0x22c55e, 0, 0.24, 0.26);
      break;
    }

    case 'smart_bulb': {
      addCyl(g, 0.18, 0.22, 0.28, 0x94a3b8, 0, 0.14, 0, { metalness: 0.8 });
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.1,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 20), bulbMat);
      bulb.position.set(0, 0.65, 0);
      bulb.name = 'bulb_head';
      g.add(bulb);

      const ptLight = new THREE.PointLight(0xfde047, 0, 10);
      ptLight.position.set(0, 0.8, 0);
      ptLight.name = 'bulb_light';
      g.add(ptLight);
      break;
    }

    case 'thermostat': {
      addBox(g, 0.8, 0.8, 0.2, 0xf8fafc, 0, 1.1, 0);
      addBox(g, 0.56, 0.42, 0.05, 0x0f172a, 0, 1.15, 0.11, { emissive: 0x0ea5e9, emissiveIntensity: 0.5 });
      break;
    }

    case 'street_pole': {
      addCyl(g, 0.09, 0.15, 3.8, 0x334155, 0, 1.9, 0, { metalness: 0.7 });
      addBox(g, 1.1, 0.12, 0.16, 0x334155, 0.45, 3.75, 0, { metalness: 0.7 });
      const head = addBox(g, 0.65, 0.14, 0.36, 0xfef08a, 0.92, 3.66, 0, {
        emissive: 0xfacc15,
        emissiveIntensity: 0,
      });
      head.name = 'lamp_head';

      addBox(g, 0.36, 0.5, 0.28, 0x475569, 0, 1.25, 0.16);

      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.6, 24, 1, true), coneMat);
      cone.position.set(0.92, 1.85, 0);
      cone.visible = false;
      cone.name = 'light_cone';
      g.add(cone);

      const poolMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.3, 24), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0.92, 0.04, 0);
      pool.visible = false;
      pool.name = 'light_pool';
      g.add(pool);

      const pt = new THREE.PointLight(0xfde047, 0, 11);
      pt.position.set(0.92, 3.4, 0);
      pt.name = 'lamp_light';
      g.add(pt);
      break;
    }

    case 'solar_panel': {
      addCyl(g, 0.07, 0.09, 0.75, 0x64748b, 0, 0.37, 0, { metalness: 0.6 });
      const panel = new THREE.Group();
      panel.position.set(0, 0.9, 0);
      panel.rotation.x = 0.45;
      addBox(panel, 1.55, 0.07, 1.05, 0xcbd5e1, 0, 0, 0, { metalness: 0.7 });
      addBox(panel, 1.42, 0.08, 0.94, 0xffffff, 0, 0.01, 0, { map: getSolarTex(), roughness: 0.2 });
      g.add(panel);
      break;
    }

    case 'battery': {
      addBox(g, 0.95, 0.42, 0.62, 0x1e293b, 0, 0.21, 0);
      addCyl(g, 0.12, 0.12, 0.75, 0x22c55e, 0, 0.38, -0.14);
      addCyl(g, 0.12, 0.12, 0.75, 0x22c55e, 0, 0.38, 0.14);
      const cells = g.children.slice(-2);
      cells.forEach((c) => (c.rotation.z = Math.PI / 2));
      break;
    }

    case 'cloud': {
      const holoMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.75,
        roughness: 0.15,
      });
      const holo = new THREE.Group();
      holo.position.set(0, 5.2, 0);
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.78, 16, 16), holoMat);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), holoMat);
      s2.position.set(-0.65, -0.1, 0);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 16), holoMat);
      s3.position.set(0.65, -0.1, 0);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.3, 0.045, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.5 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.35;
      holo.add(s1, s2, s3, ring);
      g.add(holo);
      break;
    }

    case 'phone': {
      const phoneHolo = new THREE.Group();
      phoneHolo.position.set(0, 4.4, 0);
      addBox(phoneHolo, 0.72, 1.35, 0.08, 0x0f172a, 0, 0, 0, { metalness: 0.6 });
      addBox(phoneHolo, 0.6, 1.15, 0.04, 0x38bdf8, 0, 0, 0.04, { emissive: 0x0ea5e9, emissiveIntensity: 0.75 });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.62, 0.75, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.9;
      phoneHolo.add(ring);
      g.add(phoneHolo);
      break;
    }

    case 'cell_tower': {
      addCyl(g, 0.14, 0.36, 4.0, 0x94a3b8, 0, 2.0, 0, { metalness: 0.7 });
      addBox(g, 0.75, 0.25, 0.75, 0xef4444, 0, 3.9, 0, { emissive: 0xef4444, emissiveIntensity: 0.6 });
      break;
    }

    case 'intruder': {
      addBox(g, 0.75, 0.5, 0.55, 0x7f1d1d, 0, 0.55, 0);
      addBox(g, 0.55, 0.12, 0.4, 0xef4444, 0, 0.84, 0, { emissive: 0xef4444, emissiveIntensity: 0.9 });
      addCyl(g, 0.03, 0.04, 0.9, 0x0f172a, 0.2, 1.25, 0);
      break;
    }
  }

  const ledY =
    kind === 'cloud'
      ? 6.3
      : kind === 'phone'
      ? 5.3
      : kind === 'street_pole'
      ? 4.05
      : 2.5;
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  led.position.set(0, ledY, 0);
  led.name = 'status_led';
  g.add(led);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.05, 32),
    new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  ring.name = 'select_ring';
  g.add(ring);

  // Upgrade with real CAD GLB model if available
  const PRESERVE_NAMES = new Set([
    'status_led',
    'select_ring',
    'light_cone',
    'light_pool',
    'lamp_light',
    'lamp_head',
    'bulb_light',
    'bulb_head',
  ]);
  void loadHeroGlbForKind(kind).then((glbGroup) => {
    if (!glbGroup) return;
    const toRemove = g.children.filter((c) => !PRESERVE_NAMES.has(c.name));
    for (const c of toRemove) g.remove(c);
    g.add(glbGroup);

    // Re-apply latest actuator light state if Scene3D already synced it
    if (typeof g.userData.isOn === 'boolean') {
      const isOn = g.userData.isOn;
      const cone = g.getObjectByName('light_cone') as THREE.Mesh | undefined;
      const pool = g.getObjectByName('light_pool') as THREE.Mesh | undefined;
      const lampLight = g.getObjectByName('lamp_light') as THREE.PointLight | undefined;
      const lampHead = g.getObjectByName('lamp_head') as THREE.Mesh | undefined;
      if (cone) cone.visible = isOn;
      if (pool) pool.visible = isOn;
      if (lampLight) lampLight.intensity = isOn ? 2.5 : 0;
      if (lampHead) (lampHead.material as THREE.MeshStandardMaterial).emissiveIntensity = isOn ? 1.0 : 0.0;

      const bulbLight = g.getObjectByName('bulb_light') as THREE.PointLight | undefined;
      const bulbHead = g.getObjectByName('bulb_head') as THREE.Mesh | undefined;
      if (bulbLight) bulbLight.intensity = isOn ? 3.0 : 0;
      if (bulbHead) (bulbHead.material as THREE.MeshStandardMaterial).emissiveIntensity = isOn ? 1.0 : 0.1;
    }
  });

  return g;
}
