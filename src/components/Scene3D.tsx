import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CATALOG } from '../data/catalog';
import { FARM_BEDS, RADIO_RANGE } from '../sim/rules';
import type {
  ComponentKind,
  EnvId,
  InteractionMode,
  SimLink,
  SimNode,
} from '../types/sim';

export interface SparkBurst {
  id: number;
  x: number;
  y: number;
  z: number;
}

interface Scene3DProps {
  envId: EnvId;
  mode: InteractionMode;
  nodes: SimNode[];
  links: SimLink[];
  selectedId: string | null;
  connectFromId: string | null;
  pendingPlaceKind: ComponentKind | null;
  showCoverage: boolean;
  internetCut: boolean;
  sparkBurst: SparkBurst | null;
  onSelectNode: (id: string | null, shiftKey?: boolean) => void;
  onMoveNode: (id: string, x: number, z: number) => void;
  onMoveEnd: () => void;
  onPlaceAt: (kind: ComponentKind, x: number, z: number, replaceId?: string) => void;
  onCancelPending: () => void;
  onClickLink: (linkId: string) => void;
  onEnterInside: (id: string) => void;
}

interface ProjectedLabel {
  id: string;
  label: string;
  x: number;
  y: number;
  statusColor: string;
  isSelected: boolean;
  isFailed: boolean;
  isSleeping: boolean;
}

function buildComponentMesh(kind: ComponentKind): THREE.Group {
  const g = new THREE.Group();

  const addBox = (
    w: number,
    h: number,
    d: number,
    color: number,
    x = 0,
    y = h / 2,
    z = 0,
    emissive = 0x000000
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.45,
      metalness: 0.25,
      emissive,
      emissiveIntensity: emissive ? 0.4 : 0,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  const addCyl = (
    rt: number,
    rb: number,
    h: number,
    color: number,
    x = 0,
    y = h / 2,
    z = 0,
    emissive = 0x000000
  ) => {
    const geo = new THREE.CylinderGeometry(rt, rb, h, 16);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.4,
      metalness: 0.3,
      emissive,
      emissiveIntensity: emissive ? 0.5 : 0,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  switch (kind) {
    case 'soil_sensor': {
      // Tall visible stem & head ABOVE plants, two metallic probes into soil
      addCyl(0.05, 0.05, 0.55, 0x94a3b8, -0.14, 0.25, 0);
      addCyl(0.05, 0.05, 0.55, 0x94a3b8, 0.14, 0.25, 0);
      addCyl(0.07, 0.07, 1.35, 0x334155, 0, 1.15, 0);
      addBox(0.65, 0.42, 0.45, 0x0ea5e9, 0, 1.9, 0);
      addBox(0.5, 0.12, 0.35, 0x0f172a, 0, 2.15, 0);
      break;
    }
    case 'temp_sensor':
    case 'motion_sensor':
    case 'light_sensor':
    case 'vibration_sensor':
    case 'vehicle_sensor': {
      addCyl(0.08, 0.1, 0.8, 0x475569, 0, 0.4, 0);
      const col =
        kind === 'temp_sensor'
          ? 0xf97316
          : kind === 'motion_sensor'
          ? 0xeab308
          : kind === 'light_sensor'
          ? 0x38bdf8
          : kind === 'vibration_sensor'
          ? 0xa855f7
          : 0x14b8a6;
      addBox(0.6, 0.5, 0.45, col, 0, 1.0, 0);
      addCyl(0.18, 0.18, 0.12, 0xf8fafc, 0, 1.0, 0.25);
      break;
    }
    case 'esp32':
    case 'arduino':
    case 'raspberry_pi': {
      // Weatherproof box on short pole
      addCyl(0.09, 0.11, 1.0, 0x64748b, 0, 0.5, 0);
      const boardCol = kind === 'esp32' ? 0x0f172a : kind === 'arduino' ? 0x0284c7 : 0x16a34a;
      addBox(0.95, 0.65, 0.65, 0xe2e8f0, 0, 1.25, 0);
      addBox(0.75, 0.45, 0.1, boardCol, 0, 1.25, 0.32);
      // Antenna
      addCyl(0.03, 0.03, 0.55, 0x1e293b, 0.32, 1.8, -0.1);
      break;
    }
    case 'zigbee_router':
    case 'zigbee_end': {
      addCyl(0.08, 0.1, 1.2, 0x475569, 0, 0.6, 0);
      const col = kind === 'zigbee_router' ? 0x10b981 : 0xf59e0b;
      addBox(0.75, 0.55, 0.55, col, 0, 1.4, 0);
      addCyl(0.04, 0.04, 0.7, 0x0f172a, 0, 2.0, 0);
      break;
    }
    case 'gateway': {
      addCyl(0.12, 0.15, 1.9, 0x334155, 0, 0.95, 0);
      addBox(1.25, 0.75, 0.75, 0x1e293b, 0, 2.15, 0);
      addBox(1.05, 0.15, 0.1, 0x38bdf8, 0, 2.15, 0.38, 0x38bdf8);
      addCyl(0.04, 0.04, 0.85, 0x94a3b8, -0.4, 2.85, 0);
      addCyl(0.04, 0.04, 0.85, 0x94a3b8, 0.4, 2.85, 0);
      break;
    }
    case 'camera': {
      addCyl(0.09, 0.11, 1.7, 0x475569, 0, 0.85, 0);
      addBox(0.55, 0.45, 0.85, 0xf1f5f9, 0, 1.85, 0.1);
      addCyl(0.18, 0.18, 0.25, 0x0f172a, 0, 1.85, 0.55);
      break;
    }
    case 'valve':
    case 'pump':
    case 'relay': {
      const col = kind === 'valve' ? 0x2563eb : kind === 'pump' ? 0x0284c7 : 0x7c3aed;
      addBox(0.9, 0.55, 0.65, 0x334155, 0, 0.3, 0);
      addCyl(0.28, 0.28, 0.5, col, 0, 0.75, 0);
      break;
    }
    case 'smart_bulb': {
      addCyl(0.08, 0.1, 0.9, 0x475569, 0, 0.45, 0);
      const bulbGeo = new THREE.SphereGeometry(0.42, 16, 16);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.7,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(0, 1.25, 0);
      bulb.name = 'bulb_head';
      g.add(bulb);
      break;
    }
    case 'thermostat': {
      addBox(0.8, 0.8, 0.25, 0xf8fafc, 0, 1.1, 0);
      addCyl(0.25, 0.25, 0.1, 0x0ea5e9, 0, 1.1, 0.15, 0x0ea5e9);
      break;
    }
    case 'street_pole': {
      addCyl(0.11, 0.16, 3.2, 0x475569, 0, 1.6, 0);
      addBox(0.95, 0.16, 0.25, 0x334155, 0.35, 3.15, 0);
      const lamp = addBox(0.55, 0.12, 0.3, 0xfef08a, 0.65, 3.04, 0, 0xfacc15);
      lamp.name = 'lamp_head';
      // Controller box on pole
      addBox(0.45, 0.55, 0.35, 0x1e293b, 0, 1.2, 0.18);
      break;
    }
    case 'solar_panel': {
      addCyl(0.08, 0.1, 0.7, 0x64748b, 0, 0.35, 0);
      const panel = addBox(1.4, 0.08, 1.0, 0x1d4ed8, 0, 0.85, 0, 0x1e40af);
      panel.rotation.x = 0.4;
      break;
    }
    case 'battery': {
      addBox(0.9, 0.65, 0.6, 0x1e293b, 0, 0.35, 0);
      addBox(0.75, 0.15, 0.5, 0x22c55e, 0, 0.7, 0, 0x16a34a);
      break;
    }
    case 'cloud': {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        roughness: 0.3,
      });
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 16), mat);
      s1.position.set(0, 2.2, 0);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), mat);
      s2.position.set(-0.55, 2.05, 0);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), mat);
      s3.position.set(0.55, 2.05, 0);
      g.add(s1, s2, s3);
      break;
    }
    case 'phone': {
      addBox(0.75, 1.35, 0.12, 0x0f172a, 0, 1.1, 0);
      addBox(0.63, 1.12, 0.03, 0x38bdf8, 0, 1.1, 0.07, 0x0284c7);
      break;
    }
    case 'cell_tower': {
      addCyl(0.15, 0.35, 3.6, 0x94a3b8, 0, 1.8, 0);
      addBox(0.8, 0.2, 0.8, 0xef4444, 0, 3.5, 0, 0xef4444);
      break;
    }
    case 'intruder': {
      addCyl(0.15, 0.22, 1.1, 0x7f1d1d, 0, 0.55, 0);
      addBox(0.75, 0.55, 0.55, 0xdc2626, 0, 1.3, 0, 0xef4444);
      addCyl(0.03, 0.03, 0.65, 0x000000, 0, 1.85, 0);
      break;
    }
  }

  // Status LED on top
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  led.position.set(0, 2.55, 0);
  led.name = 'status_led';
  g.add(led);

  // Selection ring on ground
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.05, 32),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  ring.name = 'select_ring';
  g.add(ring);

  return g;
}

export const Scene3D: React.FC<Scene3DProps> = ({
  envId,
  mode,
  nodes,
  links,
  selectedId,
  connectFromId,
  pendingPlaceKind,
  showCoverage,
  internetCut,
  sparkBurst,
  onSelectNode,
  onMoveNode,
  onMoveEnd,
  onPlaceAt,
  onCancelPending,
  onClickLink,
  onEnterInside,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  // Refs for latest props inside animation/pointer loops
  const propsRef = useRef({
    envId,
    mode,
    nodes,
    links,
    selectedId,
    connectFromId,
    pendingPlaceKind,
    showCoverage,
    internetCut,
    onSelectNode,
    onMoveNode,
    onMoveEnd,
    onPlaceAt,
    onCancelPending,
    onClickLink,
    onEnterInside,
  });
  propsRef.current = {
    envId,
    mode,
    nodes,
    links,
    selectedId,
    connectFromId,
    pendingPlaceKind,
    showCoverage,
    internetCut,
    onSelectNode,
    onMoveNode,
    onMoveEnd,
    onPlaceAt,
    onCancelPending,
    onClickLink,
    onEnterInside,
  };

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const envGroupRef = useRef<THREE.Group | null>(null);
  const nodeGroupRef = useRef<THREE.Group | null>(null);
  const linkGroupRef = useRef<THREE.Group | null>(null);
  const coverageMeshRef = useRef<THREE.Mesh | null>(null);
  const rangeRingsRef = useRef<THREE.Group | null>(null);
  const plantMeshesRef = useRef<{ bedId: number; mesh: THREE.Mesh; leafMat: THREE.MeshStandardMaterial }[]>([]);
  const trafficCarsRef = useRef<THREE.Mesh[]>([]);
  const factoryGearsRef = useRef<THREE.Mesh[]>([]);
  const packetMeshesRef = useRef<{ mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; speed: number; t: number }[]>([]);
  const sparkGroupRef = useRef<THREE.Group | null>(null);
  const nodeMeshMapRef = useRef<Map<string, THREE.Group>>(new Map());
  const linkMeshListRef = useRef<{ linkId: string; hitMesh: THREE.Mesh }[]>([]);

  // Dragging state
  const draggingNodeIdRef = useRef<string | null>(null);
  const dragMovedRef = useRef(false);

  // Initialize Three.js once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.FogExp2(0x0b1220, 0.012);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      200
    );
    camera.position.set(0, 19, 24);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 8;
    controls.maxDistance = 48;
    controlsRef.current = controls;

    // Lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xffffff, 1.25);
    dir.position.set(16, 26, 14);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 70;
    dir.shadow.camera.left = -22;
    dir.shadow.camera.right = 22;
    dir.shadow.camera.top = 22;
    dir.shadow.camera.bottom = -22;
    scene.add(dir);

    // Groups
    const envGroup = new THREE.Group();
    const nodeGroup = new THREE.Group();
    const linkGroup = new THREE.Group();
    const rangeRings = new THREE.Group();
    const sparkGroup = new THREE.Group();
    scene.add(envGroup, rangeRings, nodeGroup, linkGroup, sparkGroup);

    envGroupRef.current = envGroup;
    nodeGroupRef.current = nodeGroup;
    linkGroupRef.current = linkGroup;
    rangeRingsRef.current = rangeRings;
    sparkGroupRef.current = sparkGroup;

    // Coverage canvas plane
    const covCanvas = document.createElement('canvas');
    covCanvas.width = 256;
    covCanvas.height = 256;
    const covTex = new THREE.CanvasTexture(covCanvas);
    const covPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 34),
      new THREE.MeshBasicMaterial({
        map: covTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    covPlane.rotation.x = -Math.PI / 2;
    covPlane.position.y = 0.04;
    scene.add(covPlane);
    coverageMeshRef.current = covPlane;

    // Raycaster & pointer handlers
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pointer = new THREE.Vector2();

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
    };

    const getHitNodeId = (): string | null => {
      const meshes = Array.from(nodeMeshMapRef.current.values());
      const hits = raycaster.intersectObjects(meshes, true);
      if (hits.length === 0) return null;
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData.nodeId) {
        obj = obj.parent;
      }
      return (obj?.userData.nodeId as string) ?? null;
    };

    const getHitLinkId = (): string | null => {
      const hits = raycaster.intersectObjects(
        linkMeshListRef.current.map((l) => l.hitMesh),
        false
      );
      if (hits.length === 0) return null;
      return (hits[0].object.userData.linkId as string) ?? null;
    };

    const getGroundPoint = (): THREE.Vector3 | null => {
      const target = new THREE.Vector3();
      return raycaster.ray.intersectPlane(groundPlane, target);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) {
        propsRef.current.onCancelPending();
        return;
      }
      if (e.button !== 0) return;

      updatePointer(e.clientX, e.clientY);

      // Pending placement from tray
      if (propsRef.current.pendingPlaceKind) {
        const hitNodeId = getHitNodeId();
        const pt = getGroundPoint();
        if (pt) {
          propsRef.current.onPlaceAt(
            propsRef.current.pendingPlaceKind,
            Math.max(-18, Math.min(18, pt.x)),
            Math.max(-14, Math.min(14, pt.z)),
            hitNodeId ?? undefined
          );
        }
        return;
      }

      const hitNodeId = getHitNodeId();
      if (hitNodeId) {
        // In connect mode or Shift-click, connect immediately instead of dragging
        if (propsRef.current.mode === 'connect' || e.shiftKey) {
          propsRef.current.onSelectNode(hitNodeId, e.shiftKey);
          return;
        }
        // Selecting a piece lets you move it immediately!
        propsRef.current.onSelectNode(hitNodeId, false);
        draggingNodeIdRef.current = hitNodeId;
        dragMovedRef.current = false;
        controls.enabled = false;
        return;
      }

      const hitLinkId = getHitLinkId();
      if (hitLinkId) {
        propsRef.current.onClickLink(hitLinkId);
        return;
      }

      // Empty ground: allow OrbitControls to orbit/pan
      propsRef.current.onSelectNode(null, false);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingNodeIdRef.current) return;
      updatePointer(e.clientX, e.clientY);
      const pt = getGroundPoint();
      if (pt) {
        dragMovedRef.current = true;
        const clampedX = Math.max(-18, Math.min(18, Math.round(pt.x * 4) / 4));
        const clampedZ = Math.max(-14, Math.min(14, Math.round(pt.z * 4) / 4));
        propsRef.current.onMoveNode(draggingNodeIdRef.current, clampedX, clampedZ);
      }
    };

    const onPointerUp = () => {
      if (draggingNodeIdRef.current) {
        if (dragMovedRef.current) {
          propsRef.current.onMoveEnd();
        }
        draggingNodeIdRef.current = null;
        dragMovedRef.current = false;
        controls.enabled = true;
      }
    };

    const onDblClick = (e: MouseEvent) => {
      updatePointer(e.clientX, e.clientY);
      const hitNodeId = getHitNodeId();
      if (hitNodeId) {
        propsRef.current.onEnterInside(hitNodeId);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      propsRef.current.onCancelPending();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('dblclick', onDblClick);
    dom.addEventListener('contextmenu', onContextMenu);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();
    let frameCount = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      frameCount++;

      controls.update();

      // Animate data packets
      for (const pkt of packetMeshesRef.current) {
        pkt.t = (pkt.t + dt * pkt.speed) % 1;
        pkt.mesh.position.lerpVectors(pkt.from, pkt.to, pkt.t);
        pkt.mesh.position.y += Math.sin(pkt.t * Math.PI) * 0.65;
      }

      // Animate traffic cars
      for (let i = 0; i < trafficCarsRef.current.length; i++) {
        const car = trafficCarsRef.current[i];
        car.position.x += dt * (i % 2 === 0 ? 3.5 : -3.5);
        if (car.position.x > 16) car.position.x = -16;
        if (car.position.x < -16) car.position.x = 16;
      }

      // Animate factory gears
      for (const gear of factoryGearsRef.current) {
        gear.rotation.y += dt * 2.2;
      }

      // Animate sparks
      if (sparkGroupRef.current) {
        for (let i = sparkGroupRef.current.children.length - 1; i >= 0; i--) {
          const p = sparkGroupRef.current.children[i] as THREE.Mesh;
          const vel = p.userData.vel as THREE.Vector3;
          p.position.addScaledVector(vel, dt);
          vel.y -= 9.8 * dt;
          p.userData.life -= dt;
          if (p.userData.life <= 0) {
            sparkGroupRef.current.remove(p);
          }
        }
      }

      // Update plant moisture visuals in Farm
      if (propsRef.current.envId === 'farm' && plantMeshesRef.current.length > 0) {
        const soilSensors = propsRef.current.nodes.filter((n) => n.kind === 'soil_sensor');
        const valveOpen = propsRef.current.nodes.some((n) => n.kind === 'valve' && n.actuatorOn);
        for (const p of plantMeshesRef.current) {
          const bed = FARM_BEDS.find((b) => b.id === p.bedId);
          let moisture = 25;
          if (valveOpen) moisture = 75;
          else if (bed) {
            const nearest = soilSensors.find(
              (s) => Math.abs(s.x - bed.x) < 3.5 && Math.abs(s.z - bed.z) < 3.0
            );
            if (nearest) moisture = nearest.readingValue;
          }
          const watered = moisture >= 35;
          p.leafMat.color.setHex(watered ? 0x22c55e : 0xca8a04);
          p.mesh.rotation.z = watered ? 0 : Math.sin(elapsed + p.bedId) * 0.05 + 0.35;
          p.mesh.scale.y = watered ? 1.0 : 0.72;
        }
      }

      // Project labels every 2 frames for smooth zero-stale UI
      if (frameCount % 2 === 0) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextLabels: ProjectedLabel[] = [];
        for (const n of propsRef.current.nodes) {
          const worldPos = new THREE.Vector3(n.x, 2.9, n.z);
          worldPos.project(camera);
          if (worldPos.z > 1) continue;
          const sx = (worldPos.x * 0.5 + 0.5) * w;
          const sy = (-worldPos.y * 0.5 + 0.5) * h;
          if (sx < -40 || sx > w + 40 || sy < 40 || sy > h - 40) continue;
          nextLabels.push({
            id: n.id,
            label: n.label,
            x: sx,
            y: sy,
            statusColor: n.isFailed
              ? '#ef4444'
              : !n.hasPower
              ? '#f59e0b'
              : n.powerMode === 'sleep'
              ? '#94a3b8'
              : '#10b981',
            isSelected: n.id === propsRef.current.selectedId,
            isFailed: n.isFailed,
            isSleeping: n.powerMode === 'sleep',
          });
        }
        setLabels(nextLabels);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('dblclick', onDblClick);
      dom.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
    };
  }, []);

  // Build environment geometry when envId changes
  useEffect(() => {
    const envGroup = envGroupRef.current;
    if (!envGroup) return;

    while (envGroup.children.length > 0) envGroup.remove(envGroup.children[0]);
    plantMeshesRef.current = [];
    trafficCarsRef.current = [];
    factoryGearsRef.current = [];

    // Ground
    const groundColor =
      envId === 'farm'
        ? 0x365314
        : envId === 'home'
        ? 0x1e293b
        : envId === 'factory'
        ? 0x334155
        : 0x1f2937;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 38),
      new THREE.MeshStandardMaterial({ color: groundColor, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    envGroup.add(ground);

    // Subtle grid
    const grid = new THREE.GridHelper(40, 20, 0xffffff, 0xffffff);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.08;
    grid.position.y = 0.01;
    envGroup.add(grid);

    if (envId === 'farm') {
      // 6 planting beds with visible plants
      for (const bed of FARM_BEDS) {
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(bed.w + 0.3, 0.25, bed.d + 0.3),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
        );
        frame.position.set(bed.x, 0.12, bed.z);
        frame.receiveShadow = true;
        envGroup.add(frame);

        const soil = new THREE.Mesh(
          new THREE.BoxGeometry(bed.w, 0.27, bed.d),
          new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 1 })
        );
        soil.position.set(bed.x, 0.13, bed.z);
        soil.receiveShadow = true;
        envGroup.add(soil);

        // Plants around the edges so center is clear for soil sensor
        const offsets = [
          [-1.3, -0.9],
          [1.3, -0.9],
          [-1.3, 0.9],
          [1.3, 0.9],
          [0, -1.0],
          [0, 1.0],
        ];
        for (const [ox, oz] of offsets) {
          const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
          const plant = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 7), leafMat);
          plant.position.set(bed.x + ox, 0.65, bed.z + oz);
          plant.castShadow = true;
          envGroup.add(plant);
          plantMeshesRef.current.push({ bedId: bed.id, mesh: plant, leafMat });
        }
      }

      // Water tank & blue water line
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.1, 2.4, 20),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })
      );
      tank.position.set(-14, 1.2, 2.5);
      tank.castShadow = true;
      envGroup.add(tank);

      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 18, 12),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5 })
      );
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(-5, 0.2, 2.5);
      envGroup.add(pipe);

      // Farmer's house
      const house = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 2.6, 3.8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
      );
      house.position.set(-12, 1.3, -11);
      house.castShadow = true;
      envGroup.add(house);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(3.6, 1.6, 4),
        new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 })
      );
      roof.position.set(-12, 3.4, -11);
      roof.rotation.y = Math.PI / 4;
      envGroup.add(roof);
    } else if (envId === 'home') {
      // Open-top rooms
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
      const walls: [number, number, number, number, number][] = [
        [0, -7, 18, 2.0, 0.25],
        [0, 7, 18, 2.0, 0.25],
        [-9, 0, 0.25, 2.0, 14],
        [9, 0, 0.25, 2.0, 14],
        [0, -1, 0.25, 1.8, 10],
      ];
      for (const [x, z, w, h, d] of walls) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
        wall.position.set(x, h / 2, z);
        wall.castShadow = true;
        envGroup.add(wall);
      }
    } else if (envId === 'factory') {
      for (const x of [-6, 0, 6]) {
        const machine = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.8, 2.4),
          new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.5 })
        );
        machine.position.set(x, 0.9, 0);
        machine.castShadow = true;
        envGroup.add(machine);

        const gear = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.65, 0.25, 8),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
        );
        gear.position.set(x, 2.0, 0);
        envGroup.add(gear);
        factoryGearsRef.current.push(gear);
      }
    } else if (envId === 'traffic') {
      const roadMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
      const r1 = new THREE.Mesh(new THREE.PlaneGeometry(36, 6), roadMat);
      r1.rotation.x = -Math.PI / 2;
      r1.position.y = 0.02;
      const r2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 28), roadMat);
      r2.rotation.x = -Math.PI / 2;
      r2.position.y = 0.021;
      envGroup.add(r1, r2);

      // Animated cars
      for (let i = 0; i < 3; i++) {
        const car = new THREE.Mesh(
          new THREE.BoxGeometry(1.8, 0.7, 1.0),
          new THREE.MeshStandardMaterial({ color: i === 0 ? 0xef4444 : i === 1 ? 0x3b82f6 : 0xeab308 })
        );
        car.position.set(-10 + i * 9, 0.4, i % 2 === 0 ? 1.4 : -1.4);
        car.castShadow = true;
        envGroup.add(car);
        trafficCarsRef.current.push(car);
      }
    } else if (envId === 'street') {
      const road = new THREE.Mesh(
        new THREE.PlaneGeometry(36, 7),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
      );
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0.02, 1.5);
      envGroup.add(road);

      const sidewalk = new THREE.Mesh(
        new THREE.BoxGeometry(36, 0.2, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
      );
      sidewalk.position.set(0, 0.1, -3.5);
      envGroup.add(sidewalk);
    }
  }, [envId]);

  // Sync nodes & coverage overlay
  useEffect(() => {
    const nodeGroup = nodeGroupRef.current;
    const rangeRings = rangeRingsRef.current;
    const covPlane = coverageMeshRef.current;
    if (!nodeGroup || !rangeRings || !covPlane) return;

    const currentIds = new Set(nodes.map((n) => n.id));
    // Remove deleted node meshes
    for (const [id, mesh] of nodeMeshMapRef.current.entries()) {
      if (!currentIds.has(id)) {
        nodeGroup.remove(mesh);
        nodeMeshMapRef.current.delete(id);
      }
    }

    // Clear range rings
    while (rangeRings.children.length > 0) rangeRings.remove(rangeRings.children[0]);

    for (const n of nodes) {
      let mesh = nodeMeshMapRef.current.get(n.id);
      if (!mesh) {
        mesh = buildComponentMesh(n.kind);
        mesh.userData.nodeId = n.id;
        nodeGroup.add(mesh);
        nodeMeshMapRef.current.set(n.id, mesh);
      }
      mesh.position.set(n.x, n.y, n.z);

      // Update LED & Selection ring
      const led = mesh.getObjectByName('status_led') as THREE.Mesh | undefined;
      if (led) {
        const mat = led.material as THREE.MeshBasicMaterial;
        mat.color.setHex(
          n.isFailed ? 0xef4444 : !n.hasPower ? 0xf59e0b : n.powerMode === 'sleep' ? 0x94a3b8 : 0x22c55e
        );
      }
      const ring = mesh.getObjectByName('select_ring') as THREE.Mesh | undefined;
      if (ring) {
        const mat = ring.material as THREE.MeshBasicMaterial;
        const isSel = n.id === selectedId || n.id === connectFromId;
        mat.opacity = isSel ? 0.9 : 0.0;
        mat.color.setHex(n.id === connectFromId ? 0xf59e0b : 0x38bdf8);
      }

      // Range ring for wireless nodes
      if (showCoverage && n.radio !== 'none' && n.radio !== 'ethernet' && n.hasPower && !n.isFailed) {
        const r = RADIO_RANGE[n.radio];
        if (r > 0 && r < 50) {
          const isRelay = CATALOG[n.kind].isGateway || (CATALOG[n.kind].canRelayMesh && n.powerMode !== 'sleep');
          const circleGeo = new THREE.RingGeometry(r - 0.12, r, 48);
          const circleMat = new THREE.MeshBasicMaterial({
            color: isRelay ? 0x10b981 : 0x38bdf8,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: isRelay ? 0.35 : 0.18,
          });
          const circle = new THREE.Mesh(circleGeo, circleMat);
          circle.rotation.x = -Math.PI / 2;
          circle.position.set(n.x, 0.06, n.z);
          rangeRings.add(circle);
        }
      }
    }

    // Redraw coverage canvas (green covered / red uncovered)
    covPlane.visible = showCoverage;
    if (showCoverage) {
      const mat = covPlane.material as THREE.MeshBasicMaterial;
      const tex = mat.map as THREE.CanvasTexture;
      const canvas = tex.image as HTMLCanvasElement;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const toPxX = (x: number) => ((x + 21) / 42) * canvas.width;
        const toPxZ = (z: number) => ((z + 17) / 34) * canvas.height;

        // Uncovered nodes get soft red halo
        for (const n of nodes) {
          if (CATALOG[n.kind].isCloud || CATALOG[n.kind].isPhone) continue;
          if (!n.isCovered && n.radio !== 'none') {
            const px = toPxX(n.x);
            const pz = toPxZ(n.z);
            const grad = ctx.createRadialGradient(px, pz, 2, px, pz, 24);
            grad.addColorStop(0, 'rgba(239, 68, 68, 0.65)');
            grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, pz, 24, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Covered relays (Gateway + active ZigBee Routers) get soft green coverage
        for (const n of nodes) {
          const isRelay =
            n.hasPower &&
            !n.isFailed &&
            (CATALOG[n.kind].isGateway || (CATALOG[n.kind].canRelayMesh && n.powerMode !== 'sleep' && n.isCovered));
          if (!isRelay) continue;
          const r = RADIO_RANGE[n.radio] || 16;
          const px = toPxX(n.x);
          const pz = toPxZ(n.z);
          const pr = (r / 42) * canvas.width;
          const grad = ctx.createRadialGradient(px, pz, 4, px, pz, pr);
          grad.addColorStop(0, 'rgba(16, 185, 129, 0.45)');
          grad.addColorStop(0.85, 'rgba(16, 185, 129, 0.18)');
          grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, pz, pr, 0, Math.PI * 2);
          ctx.fill();
        }
        tex.needsUpdate = true;
      }
    }
  }, [nodes, selectedId, connectFromId, showCoverage]);

  // Sync links & animated packets
  useEffect(() => {
    const linkGroup = linkGroupRef.current;
    if (!linkGroup) return;

    while (linkGroup.children.length > 0) linkGroup.remove(linkGroup.children[0]);
    packetMeshesRef.current = [];
    linkMeshListRef.current = [];

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    for (const l of links) {
      const a = nodeMap.get(l.fromId);
      const b = nodeMap.get(l.toId);
      if (!a || !b) continue;

      const pA = new THREE.Vector3(a.x, 1.35, a.z);
      const pB = new THREE.Vector3(b.x, 1.35, b.z);
      const mid = new THREE.Vector3().lerpVectors(pA, pB, 0.5);
      mid.y += 0.65;

      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
      const pts = curve.getPoints(20);
      const geo = new THREE.BufferGeometry().setFromPoints(pts);

      const color = l.outOfRange || l.blocked
        ? 0xef4444
        : !l.active
        ? 0x64748b
        : l.linkType === 'wired_power'
        ? 0xfacc15
        : l.linkType === 'zigbee'
        ? 0x10b981
        : l.linkType === 'wifi' || l.linkType === 'internet'
        ? 0x38bdf8
        : 0xa78bfa;

      const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
      const line = new THREE.Line(geo, mat);
      linkGroup.add(line);

      // Invisible hit cylinder for easy clicking to cut link
      const dist = pA.distanceTo(pB);
      const hitGeo = new THREE.CylinderGeometry(0.28, 0.28, dist, 6);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(pA).lerp(pB, 0.5);
      hitMesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        pB.clone().sub(pA).normalize()
      );
      hitMesh.userData.linkId = l.id;
      linkGroup.add(hitMesh);
      linkMeshListRef.current.push({ linkId: l.id, hitMesh });

      // Animated data packet on active links
      if (l.active) {
        const pkt = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 10, 10),
          new THREE.MeshBasicMaterial({ color })
        );
        linkGroup.add(pkt);
        packetMeshesRef.current.push({
          mesh: pkt,
          from: pA,
          to: pB,
          speed: l.linkType === 'wired_power' ? 0.55 : 0.85,
          t: Math.random(),
        });
      }
    }
  }, [links, nodes, internetCut]);

  // Spawn sparks on wrong connection
  useEffect(() => {
    const sparkGroup = sparkGroupRef.current;
    if (!sparkBurst || !sparkGroup) return;

    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 6, 6),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf97316 : 0xfacc15 })
      );
      p.position.set(sparkBurst.x, sparkBurst.y + 1.4, sparkBurst.z);
      p.userData.vel = new THREE.Vector3(
        (Math.random() - 0.5) * 7,
        Math.random() * 5 + 2,
        (Math.random() - 0.5) * 7
      );
      p.userData.life = 0.7;
      sparkGroup.add(p);
    }
  }, [sparkBurst]);

  // Handle HTML5 drag-and-drop from ComponentTray onto 3D scene
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const kind = e.dataTransfer.getData('application/iot-kind') as ComponentKind;
    if (!kind || !cameraRef.current || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const ptr = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ptr, cameraRef.current);

    // Check if dropped onto an existing node to replace it
    const meshes = Array.from(nodeMeshMapRef.current.values());
    const hits = ray.intersectObjects(meshes, true);
    let replaceId: string | undefined;
    if (hits.length > 0) {
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData.nodeId) obj = obj.parent;
      if (obj?.userData.nodeId) replaceId = obj.userData.nodeId as string;
    }

    const pt = new THREE.Vector3();
    ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt);
    onPlaceAt(
      kind,
      Math.max(-18, Math.min(18, Math.round(pt.x * 2) / 2)),
      Math.max(-14, Math.min(14, Math.round(pt.z * 2) / 2)),
      replaceId
    );
  };

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className={`relative w-full h-full overflow-hidden ${
        pendingPlaceKind ? 'cursor-crosshair' : mode === 'connect' ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* 3D Projected Labels Layer (always z-index: 10, strictly below all UI) */}
      <div className="scene-label-layer absolute inset-0 overflow-hidden">
        {labels.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectNode(l.id, e.shiftKey);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onEnterInside(l.id);
            }}
            style={{
              transform: `translate3d(${l.x}px, ${l.y}px, 0) translate(-50%, -100%)`,
            }}
            className={`pointer-events-auto cursor-pointer absolute top-0 left-0 px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap backdrop-blur-md transition-colors border ${
              l.isSelected
                ? 'bg-sky-500/90 text-white border-sky-200 shadow-lg'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800/90'
            }`}
          >
            <span
              className="inline-block w-2 h-2 rounded-full ml-1.5 align-middle"
              style={{ backgroundColor: l.statusColor }}
            />
            {l.label}
            {l.isFailed && <span className="mr-1 text-red-300">(عطلان)</span>}
            {l.isSleeping && !l.isFailed && <span className="mr-1 text-slate-400">(نايم)</span>}
          </button>
        ))}
      </div>
    </div>
  );
};
