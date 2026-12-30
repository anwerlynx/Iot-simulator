import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X, Cpu, Zap } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import type { InternalPart, InternalWire, SimNode } from '../types/sim';

interface InsideViewProps {
  node: SimNode;
  onClose: () => void;
}

export const InsideView: React.FC<InsideViewProps> = ({ node, onClose }) => {
  const cat = CATALOG[node.kind];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedPart, setSelectedPart] = useState<InternalPart | null>(
    cat.internalParts[0] ?? null
  );
  const [selectedWire, setSelectedWire] = useState<InternalWire | null>(
    cat.internalWires[0] ?? null
  );

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      50
    );
    camera.position.set(0, 3.2, 5.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dir = new THREE.DirectionalLight(0xffffff, 1.1);
    dir.position.set(4, 7, 5);
    scene.add(dir);

    // PCB / Enclosure base
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.14, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.5 })
    );
    base.position.y = -0.05;
    scene.add(base);

    const partMeshes: THREE.Mesh[] = [];
    const partMap = new Map<string, THREE.Vector3>();

    for (const p of cat.internalParts) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]),
        new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4, metalness: 0.25 })
      );
      m.position.set(p.pos[0], p.pos[1], p.pos[2]);
      m.userData.part = p;
      scene.add(m);
      partMeshes.push(m);
      partMap.set(p.id, new THREE.Vector3(p.pos[0], p.pos[1], p.pos[2]));
    }

    const wireMeshes: THREE.Mesh[] = [];
    const packets: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number }[] = [];

    cat.internalWires.forEach((w, idx) => {
      const from = partMap.get(w.fromPart);
      const to = partMap.get(w.toPart);
      if (!from || !to) return;

      const mid = new THREE.Vector3().lerpVectors(from, to, 0.5);
      mid.y += 0.45 + (idx % 3) * 0.22;
      mid.z += ((idx % 2) * 2 - 1) * 0.25;

      const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 20, 0.04, 8, false),
        new THREE.MeshStandardMaterial({
          color: w.color,
          emissive: w.color,
          emissiveIntensity: 0.35,
        })
      );
      tube.userData.wire = w;
      scene.add(tube);
      wireMeshes.push(tube);

      const pkt = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      scene.add(pkt);
      packets.push({ mesh: pkt, curve, t: idx * 0.2 });
    });

    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();

    const onClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);

      const wHits = raycaster.intersectObjects(wireMeshes, false);
      if (wHits.length > 0) {
        setSelectedWire(wHits[0].object.userData.wire as InternalWire);
        return;
      }
      const pHits = raycaster.intersectObjects(partMeshes, false);
      if (pHits.length > 0) {
        setSelectedPart(pHits[0].object.userData.part as InternalPart);
      }
    };

    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let animId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      controls.update();
      for (const p of packets) {
        p.t = (p.t + dt * 0.7) % 1;
        p.curve.getPointAt(p.t, p.mesh.position);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [cat]);

  return (
    <div className="ui-modal-layer fixed inset-0 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6">
      <div className="glass-panel w-full max-w-4xl rounded-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-white">
                جوه القطعة: {node.label}
              </h2>
              <p className="text-xs text-slate-300">
                <span className="ltr-term">{cat.enTerm}</span> — دوس على أي سلك أو جزء عشان تعرف بيمشي عليه إيه
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 md:grid-cols-5 flex-1 min-h-[380px]">
          <div ref={mountRef} className="md:col-span-3 h-64 md:h-auto min-h-[260px] relative" />

          <div className="md:col-span-2 p-4 border-t md:border-t-0 md:border-r border-white/10 overflow-y-auto space-y-4">
            {/* Internal Wires List */}
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                الأسلاك والناقلات الداخلية (Internal Buses)
              </h3>
              {cat.internalWires.length === 0 ? (
                <p className="text-xs text-slate-400">
                  القطعة دي عبارة عن وحدة تغذية أو شبكة بدون ناقلات داخلية قابلة للفحص.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {cat.internalWires.map((w) => (
                    <button
                      key={w.id}
                      onClick={() => setSelectedWire(w)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                        selectedWire?.id === w.id
                          ? 'bg-white/20 border-white/40 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full ml-1.5"
                        style={{ backgroundColor: w.color }}
                      />
                      <span className="ltr-term">{w.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedWire && (
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                <div className="text-sm font-bold text-sky-300 ltr-term">
                  {selectedWire.enTerm}
                </div>
                <p className="text-xs leading-relaxed text-slate-200">
                  {selectedWire.arExplain}
                </p>
              </div>
            )}

            {/* Internal Parts */}
            {cat.internalParts.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold text-slate-400 mb-2">
                  الأجزاء الداخلية (Internal Modules)
                </h3>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {cat.internalParts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPart(p)}
                      className={`px-2 py-1 rounded-lg text-xs border transition ${
                        selectedPart?.id === p.id
                          ? 'bg-sky-500/25 border-sky-400/50 text-white'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {p.nameAr}
                    </button>
                  ))}
                </div>
                {selectedPart && (
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-1">
                    <div className="text-xs font-bold text-emerald-300 ltr-term">
                      {selectedPart.enTerm}
                    </div>
                    <p className="text-xs text-slate-200">{selectedPart.arDesc}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
