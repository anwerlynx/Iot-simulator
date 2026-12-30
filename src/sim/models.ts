import * as THREE from 'three';
import { createPcbTexture, createSolarTexture } from './textures';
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
    roughness: opts.roughness ?? 0.45,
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
    roughness: opts.roughness ?? 0.4,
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
      // Mounting stand
      addCyl(g, 0.07, 0.09, 0.7, 0x475569, 0, 0.35, 0, { metalness: 0.6 });
      const pcbGroup = new THREE.Group();
      pcbGroup.position.set(0, 1.15, 0);
      pcbGroup.rotation.x = -0.35;
      // PCB board with traces
      addBox(pcbGroup, 0.85, 0.07, 1.55, 0xffffff, 0, 0, 0, { map: getPcbTex(), roughness: 0.5 });
      // RF metal shield
      addBox(pcbGroup, 0.55, 0.14, 0.58, 0xcbd5e1, 0, 0.1, -0.25, { metalness: 0.85, roughness: 0.25 });
      // Gold PCB meander antenna area
      addBox(pcbGroup, 0.48, 0.02, 0.22, 0xfbbf24, 0, 0.05, -0.64, { metalness: 0.9, roughness: 0.2 });
      // USB-C silver port
      addBox(pcbGroup, 0.26, 0.11, 0.22, 0xe2e8f0, 0, 0.09, 0.68, { metalness: 0.9, roughness: 0.2 });
      // Two rows of pin headers (left & right)
      addBox(pcbGroup, 0.09, 0.12, 1.2, 0x0f172a, -0.36, -0.05, 0.02);
      addBox(pcbGroup, 0.09, 0.12, 1.2, 0x0f172a, 0.36, -0.05, 0.02);
      for (let i = -5; i <= 5; i++) {
        addCyl(pcbGroup, 0.018, 0.018, 0.18, 0xfbbf24, -0.36, 0.06, i * 0.1, { metalness: 0.9 });
        addCyl(pcbGroup, 0.018, 0.018, 0.18, 0xfbbf24, 0.36, 0.06, i * 0.1, { metalness: 0.9 });
      }
      // EN & BOOT tactile buttons
      addBox(pcbGroup, 0.12, 0.08, 0.12, 0xe2e8f0, -0.2, 0.08, 0.52);
      addBox(pcbGroup, 0.12, 0.08, 0.12, 0xe2e8f0, 0.2, 0.08, 0.52);
      g.add(pcbGroup);
      break;
    }

    case 'arduino': {
      addCyl(g, 0.07, 0.09, 0.65, 0x475569, 0, 0.32, 0, { metalness: 0.6 });
      const pcb = new THREE.Group();
      pcb.position.set(0, 1.05, 0);
      pcb.rotation.x = -0.35;
      addBox(pcb, 1.15, 0.07, 1.45, 0xffffff, 0, 0, 0, { map: getBluePcbTex() });
      // USB-B silver port + barrel jack
      addBox(pcb, 0.34, 0.24, 0.36, 0xd1d5db, -0.25, 0.15, -0.58, { metalness: 0.85 });
      addBox(pcb, 0.22, 0.2, 0.32, 0x111827, 0.32, 0.13, -0.58);
      // ATmega328P DIP IC
      addBox(pcb, 0.22, 0.1, 0.68, 0x1e293b, 0.12, 0.08, 0.15);
      // Female header strips
      addBox(pcb, 0.1, 0.16, 1.15, 0x0f172a, -0.48, 0.11, 0.05);
      addBox(pcb, 0.1, 0.16, 1.15, 0x0f172a, 0.48, 0.11, 0.05);
      g.add(pcb);
      break;
    }

    case 'raspberry_pi': {
      addCyl(g, 0.07, 0.09, 0.65, 0x475569, 0, 0.32, 0, { metalness: 0.6 });
      const pcb = new THREE.Group();
      pcb.position.set(0, 1.05, 0);
      pcb.rotation.x = -0.35;
      addBox(pcb, 1.1, 0.07, 1.5, 0xffffff, 0, 0, 0, { map: getGreenPcbTex() });
      // SoC
      addBox(pcb, 0.38, 0.08, 0.38, 0xcbd5e1, 0, 0.07, -0.05, { metalness: 0.8 });
      // 40-pin GPIO
      addBox(pcb, 0.14, 0.16, 1.0, 0x0f172a, -0.42, 0.11, -0.1);
      // Ethernet + USB ports
      addBox(pcb, 0.32, 0.26, 0.36, 0xd1d5db, 0.3, 0.16, 0.56, { metalness: 0.85 });
      addBox(pcb, 0.3, 0.28, 0.36, 0xd1d5db, -0.08, 0.17, 0.56, { metalness: 0.85 });
      g.add(pcb);
      break;
    }

    case 'soil_sensor': {
      // Two copper/gold prongs into soil, tall stem, clearly visible PCB head ABOVE crops
      addBox(g, 0.07, 0.65, 0.03, 0xd97706, -0.12, 0.32, 0, { metalness: 0.8 });
      addBox(g, 0.07, 0.65, 0.03, 0xd97706, 0.12, 0.32, 0, { metalness: 0.8 });
      addCyl(g, 0.05, 0.06, 1.15, 0x1e293b, 0, 1.05, 0);
      // PCB comparator head above foliage
      addBox(g, 0.55, 0.65, 0.1, 0x0f766e, 0, 1.8, 0);
      addBox(g, 0.16, 0.16, 0.14, 0x2563eb, 0, 1.85, 0.05); // Trimpot
      addBox(g, 0.14, 0.14, 0.12, 0x1e293b, 0.14, 1.68, 0.04); // LM393
      break;
    }

    case 'temp_sensor': {
      // DHT22 iconic white ventilated grille housing
      addCyl(g, 0.05, 0.06, 0.7, 0x475569, 0, 0.35, 0);
      addBox(g, 0.55, 0.75, 0.28, 0xf8fafc, 0, 1.05, 0, { roughness: 0.3 });
      // Grille slats
      for (let y = 0.82; y <= 1.25; y += 0.1) {
        addBox(g, 0.38, 0.04, 0.3, 0x334155, 0, y, 0);
      }
      break;
    }

    case 'motion_sensor': {
      // PIR Sensor with white faceted Fresnel dome
      addCyl(g, 0.06, 0.07, 0.7, 0x475569, 0, 0.35, 0);
      addBox(g, 0.7, 0.08, 0.7, 0x15803d, 0, 0.75, 0);
      const dome = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.32, 1),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, flatShading: true })
      );
      dome.position.set(0, 0.88, 0);
      dome.castShadow = true;
      g.add(dome);
      break;
    }

    case 'light_sensor': {
      addCyl(g, 0.05, 0.06, 0.75, 0x475569, 0, 0.37, 0);
      addBox(g, 0.45, 0.55, 0.08, 0x1d4ed8, 0, 1.0, 0);
      addCyl(g, 0.14, 0.14, 0.1, 0xf97316, 0, 1.12, 0.05); // CdS LDR face
      break;
    }

    case 'vibration_sensor': {
      addCyl(g, 0.05, 0.06, 0.65, 0x475569, 0, 0.32, 0);
      addBox(g, 0.55, 0.4, 0.12, 0x0284c7, 0, 0.85, 0);
      addCyl(g, 0.12, 0.12, 0.35, 0xfbbf24, 0, 1.15, 0, { metalness: 0.85 });
      break;
    }

    case 'vehicle_sensor': {
      addCyl(g, 0.07, 0.08, 0.85, 0x334155, 0, 0.42, 0);
      addBox(g, 0.75, 0.42, 0.3, 0xeab308, 0, 1.05, 0);
      addCyl(g, 0.14, 0.14, 0.14, 0xcbd5e1, -0.18, 1.05, 0.15, { metalness: 0.8 });
      addCyl(g, 0.14, 0.14, 0.14, 0xcbd5e1, 0.18, 1.05, 0.15, { metalness: 0.8 });
      break;
    }

    case 'zigbee_router':
    case 'zigbee_end': {
      addCyl(g, 0.07, 0.09, 1.1, 0x475569, 0, 0.55, 0, { metalness: 0.5 });
      const col = kind === 'zigbee_router' ? 0x059669 : 0xd97706;
      addBox(g, 0.72, 0.48, 0.48, 0xf1f5f9, 0, 1.3, 0);
      addBox(g, 0.62, 0.12, 0.5, col, 0, 1.35, 0, { emissive: col, emissiveIntensity: 0.3 });
      addCyl(g, 0.03, 0.04, 0.7, 0x0f172a, 0, 1.85, 0);
      break;
    }

    case 'gateway': {
      // Real Gateway Router Box with two antennas & LED bar on high mount
      addCyl(g, 0.1, 0.13, 1.7, 0x334155, 0, 0.85, 0, { metalness: 0.6 });
      addBox(g, 1.35, 0.42, 0.85, 0xf8fafc, 0, 1.9, 0, { roughness: 0.3 });
      addBox(g, 1.15, 0.1, 0.06, 0x0f172a, 0, 1.9, 0.43);
      // Glowing front LEDs
      addBox(g, 0.14, 0.05, 0.08, 0x22c55e, -0.35, 1.9, 0.44, { emissive: 0x22c55e, emissiveIntensity: 0.9 });
      addBox(g, 0.14, 0.05, 0.08, 0x38bdf8, -0.1, 1.9, 0.44, { emissive: 0x38bdf8, emissiveIntensity: 0.9 });
      addBox(g, 0.14, 0.05, 0.08, 0xa855f7, 0.15, 1.9, 0.44, { emissive: 0xa855f7, emissiveIntensity: 0.9 });
      // Dual dipole antennas
      addCyl(g, 0.035, 0.045, 0.95, 0x1e293b, -0.48, 2.55, -0.2);
      addCyl(g, 0.035, 0.045, 0.95, 0x1e293b, 0.48, 2.55, -0.2);
      break;
    }

    case 'camera': {
      addCyl(g, 0.08, 0.1, 1.6, 0x475569, 0, 0.8, 0, { metalness: 0.6 });
      addBox(g, 0.5, 0.42, 0.85, 0xf8fafc, 0, 1.78, 0.1);
      addBox(g, 0.54, 0.1, 0.92, 0x1e293b, 0, 2.0, 0.14); // Sunshield
      addCyl(g, 0.17, 0.17, 0.2, 0x0f172a, 0, 1.78, 0.56);
      break;
    }

    case 'valve': {
      // Brass pipe valve + blue solenoid coil
      addBox(g, 1.0, 0.28, 0.32, 0xd97706, 0, 0.24, 0, { metalness: 0.75 });
      addBox(g, 0.48, 0.52, 0.48, 0x2563eb, 0, 0.62, 0);
      addCyl(g, 0.06, 0.06, 0.2, 0x0f172a, 0, 0.95, 0);
      break;
    }

    case 'pump': {
      addBox(g, 0.95, 0.5, 0.65, 0x0284c7, 0, 0.32, 0, { metalness: 0.4 });
      addCyl(g, 0.32, 0.32, 0.45, 0x1e293b, -0.25, 0.45, 0, { metalness: 0.6 });
      break;
    }

    case 'relay': {
      addBox(g, 0.75, 0.08, 0.65, 0x15803d, 0, 0.3, 0);
      addBox(g, 0.45, 0.42, 0.42, 0x2563eb, 0, 0.55, 0);
      addBox(g, 0.45, 0.18, 0.18, 0x22c55e, 0, 0.4, 0.25);
      break;
    }

    case 'smart_bulb': {
      addCyl(g, 0.18, 0.22, 0.28, 0x94a3b8, 0, 0.14, 0, { metalness: 0.8 });
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.2,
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
      // Tapered steel pole + curved arm + cobra head + volumetric cone + ground light pool
      addCyl(g, 0.09, 0.15, 3.8, 0x334155, 0, 1.9, 0, { metalness: 0.7 });
      addBox(g, 1.1, 0.12, 0.16, 0x334155, 0.45, 3.75, 0, { metalness: 0.7 });
      const head = addBox(g, 0.65, 0.14, 0.36, 0xfef08a, 0.92, 3.66, 0, {
        emissive: 0xfacc15,
        emissiveIntensity: 0.9,
      });
      head.name = 'lamp_head';

      // Controller box on pole
      addBox(g, 0.36, 0.5, 0.28, 0x475569, 0, 1.25, 0.16);

      // Volumetric light cone
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.6, 24, 1, true), coneMat);
      cone.position.set(0.92, 1.85, 0);
      cone.name = 'light_cone';
      g.add(cone);

      // Ground light pool
      const poolMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.3, 24), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0.92, 0.04, 0);
      pool.name = 'light_pool';
      g.add(pool);

      const pt = new THREE.PointLight(0xfde047, 2.5, 11);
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
      addBox(g, 0.92, 0.58, 0.58, 0x1e293b, 0, 0.32, 0);
      addBox(g, 0.78, 0.14, 0.48, 0x22c55e, 0, 0.64, 0, { emissive: 0x16a34a, emissiveIntensity: 0.3 });
      addCyl(g, 0.06, 0.06, 0.14, 0xef4444, -0.26, 0.68, 0);
      addCyl(g, 0.06, 0.06, 0.14, 0x0f172a, 0.26, 0.68, 0);
      break;
    }

    case 'cloud': {
      // Floating translucent hologram high above the scene (never on the ground!)
      const holoMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.72,
        roughness: 0.15,
      });
      const holo = new THREE.Group();
      holo.position.set(0, 6.2, 0);
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 16), holoMat);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), holoMat);
      s2.position.set(-0.58, -0.1, 0);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), holoMat);
      s3.position.set(0.58, -0.1, 0);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.15, 0.04, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.5 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.35;
      holo.add(s1, s2, s3, ring);
      g.add(holo);
      break;
    }

    case 'phone': {
      // Floating smartphone hologram above the scene (never a giant slab on the ground!)
      const phoneHolo = new THREE.Group();
      phoneHolo.position.set(0, 5.4, 0);
      addBox(phoneHolo, 0.85, 1.55, 0.1, 0x0f172a, 0, 0, 0, { metalness: 0.6 });
      addBox(phoneHolo, 0.72, 1.32, 0.04, 0x38bdf8, 0, 0, 0.05, { emissive: 0x0ea5e9, emissiveIntensity: 0.75 });
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 0.9, 24),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -1.0;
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

  // Status LED
  const ledY =
    kind === 'cloud'
      ? 7.2
      : kind === 'phone'
      ? 6.4
      : kind === 'street_pole'
      ? 4.05
      : 2.35;
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  led.position.set(0, ledY, 0);
  led.name = 'status_led';
  g.add(led);

  // Selection ring on ground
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
  ring.position.y = 0.05;
  ring.name = 'select_ring';
  g.add(ring);

  return g;
}
