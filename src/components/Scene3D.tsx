import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CATALOG } from '../data/catalog';
import { buildEnvironment, type EnvHandles } from '../sim/envBuilder';
import { buildHeroModel } from '../sim/models';
import { FARM_BEDS, RADIO_RANGE } from '../sim/rules';
import { createTilledSoilTexture } from '../sim/textures';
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
  connectedActuatorIds: string[];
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

interface ProjectedLinkChip {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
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
  connectedActuatorIds,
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
  const [linkChips, setLinkChips] = useState<ProjectedLinkChip[]>([]);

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
    connectedActuatorIds,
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
    connectedActuatorIds,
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
  const envHandlesRef = useRef<EnvHandles | null>(null);
  const nodeGroupRef = useRef<THREE.Group | null>(null);
  const linkGroupRef = useRef<THREE.Group | null>(null);
  const coverageMeshRef = useRef<THREE.Mesh | null>(null);
  const sparkGroupRef = useRef<THREE.Group | null>(null);
  const nodeMeshMapRef = useRef<Map<string, THREE.Group>>(new Map());
  const linkMeshListRef = useRef<{ linkId: string; hitMesh: THREE.Mesh }[]>([]);
  const packetMeshesRef = useRef<
    { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; speed: number; t: number }[]
  >([]);
  const wetTexRef = useRef<THREE.CanvasTexture | null>(null);
  const dryTexRef = useRef<THREE.CanvasTexture | null>(null);

  const draggingNodeIdRef = useRef<string | null>(null);
  const dragMovedRef = useRef(false);

  // Initialize Three.js once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      220
    );
    camera.position.set(0, 19, 27);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 8;
    controls.maxDistance = 48;
    controlsRef.current = controls;

    // Daytime-ready hemisphere + directional sun light
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.05);
    scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xfffbeb, 1.45);
    dir.position.set(18, 28, 16);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 75;
    dir.shadow.camera.left = -24;
    dir.shadow.camera.right = 24;
    dir.shadow.camera.top = 24;
    dir.shadow.camera.bottom = -24;
    dir.shadow.bias = -0.0005;
    scene.add(dir);

    wetTexRef.current = createTilledSoilTexture(true);
    dryTexRef.current = createTilledSoilTexture(false);

    const envGroup = new THREE.Group();
    const nodeGroup = new THREE.Group();
    const linkGroup = new THREE.Group();
    const sparkGroup = new THREE.Group();
    scene.add(envGroup, nodeGroup, linkGroup, sparkGroup);

    envGroupRef.current = envGroup;
    nodeGroupRef.current = nodeGroup;
    linkGroupRef.current = linkGroup;
    sparkGroupRef.current = sparkGroup;

    // Soft coverage gradient plane (OFF by default, shown in connect mode or when toggled)
    const covCanvas = document.createElement('canvas');
    covCanvas.width = 256;
    covCanvas.height = 256;
    const covTex = new THREE.CanvasTexture(covCanvas);
    const covPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(44, 36),
      new THREE.MeshBasicMaterial({
        map: covTex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      })
    );
    covPlane.rotation.x = -Math.PI / 2;
    covPlane.position.y = 0.08;
    covPlane.visible = false;
    scene.add(covPlane);
    coverageMeshRef.current = covPlane;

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
      while (obj && !obj.userData.nodeId) obj = obj.parent;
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
        if (propsRef.current.mode === 'connect' || e.shiftKey) {
          propsRef.current.onSelectNode(hitNodeId, e.shiftKey);
          return;
        }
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
        if (dragMovedRef.current) propsRef.current.onMoveEnd();
        draggingNodeIdRef.current = null;
        dragMovedRef.current = false;
        controls.enabled = true;
      }
    };

    const onDblClick = (e: MouseEvent) => {
      updatePointer(e.clientX, e.clientY);
      const hitNodeId = getHitNodeId();
      if (hitNodeId) propsRef.current.onEnterInside(hitNodeId);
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

    let animId = 0;
    const clock = new THREE.Clock();
    let frameCount = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      frameCount++;

      controls.update();

      // Animate protocol-colored data packets along curved links
      for (const pkt of packetMeshesRef.current) {
        pkt.t = (pkt.t + dt * pkt.speed) % 1;
        pkt.curve.getPointAt(pkt.t, pkt.mesh.position);
      }

      const handles = envHandlesRef.current;
      const currNodes = propsRef.current.nodes;
      const currEnv = propsRef.current.envId;

      if (handles) {
        for (const mx of handles.mixers) {
          mx.update(dt);
        }

        // 1. Farm reactive world: water flow + sprinklers + soil/plants + greenhouse fans + grow lights
        if (currEnv === 'farm') {
          const connectedActs = new Set(propsRef.current.connectedActuatorIds);
          const waterOn = currNodes.some(
            (n) =>
              (n.kind === 'valve' || n.kind === 'pump') &&
              n.actuatorOn &&
              n.hasPower &&
              !n.isFailed &&
              connectedActs.has(n.id)
          );
          const fanOn = currNodes.some(
            (n) =>
              (n.kind === 'thermostat' || n.kind === 'relay') &&
              n.actuatorOn &&
              n.hasPower &&
              !n.isFailed &&
              connectedActs.has(n.id)
          );
          const lightsOn = currNodes.some(
            (n) =>
              n.kind === 'smart_bulb' &&
              n.actuatorOn &&
              n.hasPower &&
              !n.isFailed &&
              connectedActs.has(n.id)
          );
          const soilSensors = currNodes.filter((n) => n.kind === 'soil_sensor');

          for (let i = 0; i < handles.waterParticles.length; i++) {
            const drop = handles.waterParticles[i];
            drop.visible = waterOn;
            if (waterOn) {
              drop.position.x = -13 + ((elapsed * 4.5 + i * 1.2) % 21);
            }
          }

          for (const spr of handles.sprinklers) {
            if (waterOn) spr.rotation.y += dt * 5.0;
          }

          for (const blade of handles.fanBlades) {
            if (fanOn) blade.rotation.z += dt * 14.0;
          }

          for (const gl of handles.greenhouseLights) {
            gl.light.intensity = lightsOn ? 2.8 : 0;
            gl.cone.visible = lightsOn;
            (gl.bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = lightsOn ? 1.2 : 0;
          }

          if (handles.tankWaterMesh) {
            handles.tankWaterMesh.scale.y = waterOn ? 0.8 + Math.sin(elapsed * 2) * 0.03 : 1.0;
          }

          for (const sm of handles.soilMats) {
            const targetTex = waterOn ? wetTexRef.current : dryTexRef.current;
            if (targetTex && sm.mat.map !== targetTex) {
              sm.mat.map = targetTex;
              sm.mat.needsUpdate = true;
            }
          }

          for (const p of handles.plants) {
            const bed = FARM_BEDS.find((b) => b.id === p.bedId);
            let moisture = 25;
            if (waterOn) moisture = 78;
            else if (bed) {
              const nearest = soilSensors.find(
                (s) => Math.abs(s.x - bed.x) < 3.5 && Math.abs(s.z - bed.z) < 3.0
              );
              if (nearest) moisture = nearest.readingValue;
            }
            const watered = moisture >= 35;
            p.leafMat.color.setHex(watered ? 0x16a34a : 0xca8a04);
            p.group.rotation.z = watered ? 0 : 0.28 + Math.sin(elapsed + p.bedId) * 0.04;
            p.group.scale.y = watered ? 1.15 : 0.72;
          }
        }
      }

      // Sparks
      if (sparkGroupRef.current) {
        for (let i = sparkGroupRef.current.children.length - 1; i >= 0; i--) {
          const p = sparkGroupRef.current.children[i] as THREE.Mesh;
          const vel = p.userData.vel as THREE.Vector3;
          p.position.addScaledVector(vel, dt);
          vel.y -= 9.8 * dt;
          p.userData.life -= dt;
          if (p.userData.life <= 0) sparkGroupRef.current.remove(p);
        }
      }

      // Project labels & link protocol chips
      if (frameCount % 2 === 0) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextLabels: ProjectedLabel[] = [];
        for (const n of currNodes) {
          const yOff = n.kind === 'cloud' ? 7.6 : n.kind === 'phone' ? 6.8 : n.kind === 'street_pole' ? 4.4 : 2.7;
          const worldPos = new THREE.Vector3(n.x, yOff, n.z);
          worldPos.project(camera);
          if (worldPos.z > 1) continue;
          const sx = (worldPos.x * 0.5 + 0.5) * w;
          const sy = (-worldPos.y * 0.5 + 0.5) * h;
          if (sx < -40 || sx > w + 40 || sy < 40 || sy > h - 40) continue;
          const isGw = CATALOG[n.kind].isGateway;
          const bufSuffix =
            isGw && (propsRef.current.internetCut || n.bufferedReadings > 0 || n.lostReadings > 0)
              ? ` | متخزن: ${n.bufferedReadings}/${n.bufferSize}${n.lostReadings > 0 ? ` (ضاع ${n.lostReadings})` : ''}`
              : '';
          const hasActiveLink = propsRef.current.links.some(
            (l) => l.active && (l.fromId === n.id || l.toId === n.id)
          );
          const isCloudOrPhone = CATALOG[n.kind].isCloud || CATALOG[n.kind].isPhone;
          const isDisconnectedEndpoint =
            (isCloudOrPhone && (!hasActiveLink || propsRef.current.internetCut)) ||
            (CATALOG[n.kind].isActuator && !propsRef.current.connectedActuatorIds.includes(n.id));

          nextLabels.push({
            id: n.id,
            label: n.label + bufSuffix,
            x: sx,
            y: sy,
            statusColor: n.isFailed
              ? '#ef4444'
              : !n.hasPower
              ? '#f59e0b'
              : isDisconnectedEndpoint
              ? '#64748b'
              : n.powerMode === 'sleep'
              ? '#94a3b8'
              : '#10b981',
            isSelected: n.id === propsRef.current.selectedId,
            isFailed: n.isFailed,
            isSleeping: n.powerMode === 'sleep',
          });
        }
        setLabels(nextLabels);

        // Project protocol chips on active links
        const nodeMap = new Map(currNodes.map((n) => [n.id, n]));
        const nextChips: ProjectedLinkChip[] = [];
        for (const l of propsRef.current.links) {
          const a = nodeMap.get(l.fromId);
          const b = nodeMap.get(l.toId);
          if (!a || !b) continue;
          const mid = new THREE.Vector3((a.x + b.x) / 2, 2.0, (a.z + b.z) / 2);
          mid.project(camera);
          if (mid.z > 1) continue;
          const sx = (mid.x * 0.5 + 0.5) * w;
          const sy = (-mid.y * 0.5 + 0.5) * h;
          if (sx < 40 || sx > w - 40 || sy < 60 || sy > h - 60) continue;
          const touchesCloud = CATALOG[a.kind].isCloud || CATALOG[b.kind].isCloud;
          const isCut = propsRef.current.internetCut && touchesCloud;
          const col =
            isCut || l.outOfRange || l.blocked
              ? '#ef4444'
              : l.linkType === 'zigbee'
              ? '#10b981'
              : l.linkType === 'internet'
              ? '#a855f7'
              : l.linkType === 'wired_power'
              ? '#f59e0b'
              : '#0ea5e9';
          nextChips.push({
            id: l.id,
            text: isCut ? 'مقطوع ✕' : l.outOfRange ? 'بره المدى' : l.blocked ? 'محظور' : l.label,
            x: sx,
            y: sy,
            color: col,
          });
        }
        setLinkChips(nextChips);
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

  const [terrainTick, setTerrainTick] = useState(0);

  const getSurfaceY = useCallback((x: number, z: number): number => {
    const envGroup = envGroupRef.current;
    if (!envGroup) return 0;
    const terrain = envGroup.children.find((c) => c.userData.isTerrain);
    if (!terrain) return 0;
    const ray = new THREE.Raycaster(new THREE.Vector3(x, 30, z), new THREE.Vector3(0, -1, 0));
    const hits = ray.intersectObject(terrain, true);
    if (hits.length > 0) {
      const y = hits[0].point.y;
      if (y > -1.0 && y < 3.5) return y + 0.04;
    }
    return 0;
  }, []);

  // Build environment on envId change
  useEffect(() => {
    if (!envGroupRef.current || !sceneRef.current) return;
    envHandlesRef.current = buildEnvironment(envId, envGroupRef.current, sceneRef.current, () => {
      setTerrainTick((t) => t + 1);
    });
  }, [envId]);

  // Sync nodes, bulb/street-pole lights, and soft coverage gradient
  useEffect(() => {
    const nodeGroup = nodeGroupRef.current;
    const covPlane = coverageMeshRef.current;
    if (!nodeGroup || !covPlane) return;

    const currentIds = new Set(nodes.map((n) => n.id));
    for (const [id, mesh] of nodeMeshMapRef.current.entries()) {
      if (!currentIds.has(id)) {
        nodeGroup.remove(mesh);
        nodeMeshMapRef.current.delete(id);
      }
    }

    for (const n of nodes) {
      let mesh = nodeMeshMapRef.current.get(n.id);
      if (!mesh) {
        mesh = buildHeroModel(n.kind);
        mesh.userData.nodeId = n.id;
        nodeGroup.add(mesh);
        nodeMeshMapRef.current.set(n.id, mesh);
      }
      const surfY = getSurfaceY(n.x, n.z);
      mesh.position.set(n.x, n.y + surfY, n.z);

      const isActuatorConnected = connectedActuatorIds.includes(n.id);
      const isOn = n.hasPower && !n.isFailed && isActuatorConnected && n.actuatorOn;
      mesh.userData.isOn = isOn;
      const cone = mesh.getObjectByName('light_cone') as THREE.Mesh | undefined;
      const pool = mesh.getObjectByName('light_pool') as THREE.Mesh | undefined;
      const lampLight = mesh.getObjectByName('lamp_light') as THREE.PointLight | undefined;
      const lampHead = mesh.getObjectByName('lamp_head') as THREE.Mesh | undefined;
      if (cone) cone.visible = isOn;
      if (pool) pool.visible = isOn;
      if (lampLight) lampLight.intensity = isOn ? 2.5 : 0;
      if (lampHead) {
        (lampHead.material as THREE.MeshStandardMaterial).emissiveIntensity = isOn ? 1.0 : 0.0;
      }

      const bulbLight = mesh.getObjectByName('bulb_light') as THREE.PointLight | undefined;
      const bulbHead = mesh.getObjectByName('bulb_head') as THREE.Mesh | undefined;
      if (bulbLight) bulbLight.intensity = isOn ? 3.0 : 0;
      if (bulbHead) {
        (bulbHead.material as THREE.MeshStandardMaterial).emissiveIntensity = isOn ? 1.0 : 0.1;
      }

      // Dim cloud hologram when internet is cut
      if (n.kind === 'cloud') {
        mesh.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (m && m.transparent) m.opacity = internetCut ? 0.22 : 0.72;
          }
        });
      }

      // Highlight selected object body (not only label)
      const isSel = n.id === selectedId || n.id === connectFromId;
      mesh.scale.setScalar(isSel ? 1.08 : 1.0);

      const hasActiveLink = links.some((l) => l.active && (l.fromId === n.id || l.toId === n.id));
      const isCloudOrPhone = CATALOG[n.kind].isCloud || CATALOG[n.kind].isPhone;
      const isDisconnectedEndpoint =
        (isCloudOrPhone && (!hasActiveLink || internetCut)) ||
        (CATALOG[n.kind].isActuator && !isActuatorConnected);

      const led = mesh.getObjectByName('status_led') as THREE.Mesh | undefined;
      if (led) {
        (led.material as THREE.MeshBasicMaterial).color.setHex(
          n.isFailed
            ? 0xef4444
            : !n.hasPower
            ? 0xf59e0b
            : isDisconnectedEndpoint
            ? 0x64748b
            : n.powerMode === 'sleep'
            ? 0x94a3b8
            : 0x22c55e
        );
      }
      const ring = mesh.getObjectByName('select_ring') as THREE.Mesh | undefined;
      if (ring) {
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = isSel ? 0.95 : 0;
        mat.color.setHex(n.id === connectFromId ? 0xf59e0b : 0x0284c7);
      }
    }

    // Coverage is OFF by default — shown ONLY in connect mode or when toggled ON!
    const shouldShowCov = showCoverage || mode === 'connect';
    covPlane.visible = shouldShowCov;
    if (shouldShowCov) {
      const mat = covPlane.material as THREE.MeshBasicMaterial;
      const tex = mat.map as THREE.CanvasTexture;
      const canvas = tex.image as HTMLCanvasElement;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const toPxX = (x: number) => ((x + 22) / 44) * canvas.width;
        const toPxZ = (z: number) => ((z + 18) / 36) * canvas.height;

        // Green covered rings around Gateway & active Routers
        for (const n of nodes) {
          const isRelay =
            n.hasPower &&
            !n.isFailed &&
            (CATALOG[n.kind].isGateway || (CATALOG[n.kind].canRelayMesh && n.powerMode !== 'sleep' && n.isCovered));
          if (!isRelay) continue;
          const r = RADIO_RANGE[n.radio] || 16;
          const px = toPxX(n.x);
          const pz = toPxZ(n.z);
          const pr = (r / 44) * canvas.width;
          const grad = ctx.createRadialGradient(px, pz, 4, px, pz, pr);
          grad.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
          grad.addColorStop(0.85, 'rgba(16, 185, 129, 0.12)');
          grad.addColorStop(1, 'rgba(16, 185, 129, 0.02)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, pz, pr, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.arc(px, pz, pr, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Red uncovered halos around uncovered nodes
        for (const n of nodes) {
          if (CATALOG[n.kind].isCloud || CATALOG[n.kind].isPhone) continue;
          if (!n.isCovered && n.radio !== 'none') {
            const px = toPxX(n.x);
            const pz = toPxZ(n.z);
            const grad = ctx.createRadialGradient(px, pz, 2, px, pz, 22);
            grad.addColorStop(0, 'rgba(239, 68, 68, 0.65)');
            grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, pz, 22, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, pz, 18, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
        tex.needsUpdate = true;
      }
    }
  }, [nodes, links, selectedId, connectFromId, showCoverage, mode, envId, internetCut, connectedActuatorIds, terrainTick, getSurfaceY]);

  // Sync thicker glowing links & protocol-colored packet pulses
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

      const yA = a.kind === 'cloud' ? 6.2 : a.kind === 'phone' ? 5.4 : 1.3;
      const yB = b.kind === 'cloud' ? 6.2 : b.kind === 'phone' ? 5.4 : 1.3;
      const pA = new THREE.Vector3(a.x, yA, a.z);
      const pB = new THREE.Vector3(b.x, yB, b.z);
      const mid = new THREE.Vector3().lerpVectors(pA, pB, 0.5);
      mid.y += 0.75;

      const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);

      const touchesCloud = CATALOG[a.kind].isCloud || CATALOG[b.kind].isCloud;
      const cutByNet = internetCut && touchesCloud;

      const color =
        cutByNet || l.outOfRange || l.blocked
          ? 0xef4444
          : !l.active
          ? 0x64748b
          : l.linkType === 'wired_power'
          ? 0xf59e0b
          : l.linkType === 'zigbee'
          ? 0x10b981
          : l.linkType === 'internet'
          ? 0xa855f7
          : 0x0ea5e9;

      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.055, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: cutByNet ? 0.65 : l.active ? 0.85 : 0.45 });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      linkGroup.add(tube);

      const dist = pA.distanceTo(pB);
      const hitGeo = new THREE.CylinderGeometry(0.32, 0.32, dist, 6);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(pA).lerp(pB, 0.5);
      hitMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pB.clone().sub(pA).normalize());
      hitMesh.userData.linkId = l.id;
      linkGroup.add(hitMesh);
      linkMeshListRef.current.push({ linkId: l.id, hitMesh });

      if (l.active) {
        const pkt = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 10, 10),
          new THREE.MeshBasicMaterial({ color })
        );
        linkGroup.add(pkt);
        packetMeshesRef.current.push({
          mesh: pkt,
          curve,
          speed: l.linkType === 'wired_power' ? 0.55 : 0.85,
          t: Math.random(),
        });
      }
    }
  }, [links, nodes, internetCut]);

  // Sparks
  useEffect(() => {
    const sparkGroup = sparkGroupRef.current;
    if (!sparkBurst || !sparkGroup) return;

    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 6, 6),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf97316 : 0xfacc15 })
      );
      p.position.set(sparkBurst.x, sparkBurst.y + 1.4, sparkBurst.z);
      p.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 5 + 2, (Math.random() - 0.5) * 7);
      p.userData.life = 0.7;
      sparkGroup.add(p);
    }
  }, [sparkBurst]);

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
        pendingPlaceKind || mode === 'connect'
          ? 'cursor-crosshair'
          : mode === 'arrange'
          ? 'cursor-move'
          : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {(showCoverage || mode === 'connect') && (
        <div className="pointer-events-none fixed bottom-24 left-3 z-20 flex items-center gap-3 px-3 py-1.5 rounded-xl bg-slate-900/85 text-white text-xs font-semibold border border-white/15 backdrop-blur-md">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500/40 border border-emerald-400 inline-block" />
            منطقة مغطاة (Covered)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500/50 border border-red-400 inline-block" />
            خارج التغطية (Uncovered)
          </span>
        </div>
      )}

      {/* 3D Projected Labels & Protocol Chips (strictly z-index: 10) */}
      <div className="scene-label-layer absolute inset-0 overflow-hidden">
        {linkChips.map((c) => (
          <div
            key={c.id}
            style={{
              transform: `translate3d(${c.x}px, ${c.y}px, 0) translate(-50%, -50%)`,
              borderColor: c.color,
            }}
            className="absolute top-0 left-0 px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/95 text-slate-900 border-2 shadow-sm whitespace-nowrap ltr-term"
          >
            {c.text}
          </div>
        ))}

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
            className={`pointer-events-auto cursor-pointer absolute top-0 left-0 px-3 py-0.5 rounded-full text-sm font-bold whitespace-nowrap backdrop-blur-md transition-colors border shadow-sm ${
              l.isSelected
                ? 'bg-sky-600 text-white border-sky-200 ring-2 ring-sky-300'
                : 'bg-slate-900/85 text-white border-white/20 hover:bg-slate-800'
            }`}
          >
            <span
              className="inline-block w-2.5 h-2.5 rounded-full ml-1.5 align-middle"
              style={{ backgroundColor: l.statusColor }}
            />
            {l.label}
            {l.isFailed && <span className="mr-1 text-red-300">(عطلان)</span>}
            {l.isSleeping && !l.isFailed && <span className="mr-1 text-slate-300">(نايم)</span>}
          </button>
        ))}
      </div>
    </div>
  );
};
