import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X, Cpu, Zap, Cable, RotateCcw } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import { createPcbTexture } from '../sim/textures';
import type { SimNode } from '../types/sim';

interface InsideViewProps {
  node: SimNode;
  onClose: () => void;
}

interface PinDef {
  id: string;
  label: string;
  side: 'board' | 'module';
  role: 'VCC' | 'GND' | 'ADC' | 'GPIO' | 'TX' | 'RX' | 'SDA' | 'SCL' | 'MOSI' | 'MISO';
  pos: [number, number, number];
  color: string;
  descAr: string;
}

const BOARD_PINS: PinDef[] = [
  { id: 'b_vcc', label: 'VCC 3.3V', side: 'board', role: 'VCC', pos: [-1.5, 0.25, -1.0], color: '#ef4444', descAr: 'مخرج تغذية 3.3 فولت لتشغيل الحساسات والموديول.' },
  { id: 'b_gnd', label: 'GND', side: 'board', role: 'GND', pos: [-1.5, 0.25, -0.5], color: '#1e293b', descAr: 'الأرضي المشترك للدائرة (Ground).' },
  { id: 'b_adc', label: 'ADC (GPIO34)', side: 'board', role: 'ADC', pos: [-1.5, 0.25, 0.0], color: '#f59e0b', descAr: 'مدخل تناظري يحوّل جهد الحساس (0–3.3V) إلى رقم.' },
  { id: 'b_gpio', label: 'GPIO4', side: 'board', role: 'GPIO', pos: [-1.5, 0.25, 0.5], color: '#22c55e', descAr: 'طرف إدخال/إخراج رقمي (HIGH/LOW) للتحكم أو القراءة.' },
  { id: 'b_tx', label: 'TX (UART)', side: 'board', role: 'TX', pos: [1.5, 0.25, -1.0], color: '#38bdf8', descAr: 'طرف إرسال البيانات التسلسلية — يتوصل بـ RX في الطرف التاني.' },
  { id: 'b_rx', label: 'RX (UART)', side: 'board', role: 'RX', pos: [1.5, 0.25, -0.5], color: '#0284c7', descAr: 'طرف استقبال البيانات التسلسلية — يتوصل بـ TX في الطرف التاني.' },
  { id: 'b_sda', label: 'SDA (I2C)', side: 'board', role: 'SDA', pos: [1.5, 0.25, 0.0], color: '#10b981', descAr: 'خط بيانات ناقل I2C.' },
  { id: 'b_scl', label: 'SCL (I2C)', side: 'board', role: 'SCL', pos: [1.5, 0.25, 0.5], color: '#059669', descAr: 'خط نبضة الساعة (Clock) لناقل I2C.' },
  { id: 'b_mosi', label: 'MOSI (SPI)', side: 'board', role: 'MOSI', pos: [1.5, 0.25, 1.0], color: '#a855f7', descAr: 'خط خروج البيانات من الماستر إلى التابع في ناقل SPI.' },
];

const MODULE_PINS: PinDef[] = [
  { id: 'm_vcc', label: 'Sensor VCC', side: 'module', role: 'VCC', pos: [-3.1, 0.25, -0.8], color: '#ef4444', descAr: 'تغذية الحساس أو الموديول.' },
  { id: 'm_gnd', label: 'Sensor GND', side: 'module', role: 'GND', pos: [-3.1, 0.25, -0.3], color: '#1e293b', descAr: 'أرضي الحساس.' },
  { id: 'm_aout', label: 'Analog Out', side: 'module', role: 'ADC', pos: [-3.1, 0.25, 0.2], color: '#f59e0b', descAr: 'مخرج الإشارة التناظرية من الحساس (يتوصل بـ ADC).' },
  { id: 'm_rx', label: 'Radio RX', side: 'module', role: 'RX', pos: [3.1, 0.25, -0.8], color: '#0284c7', descAr: 'مستقبل UART للراديو (يتوصل بـ TX البوردة).' },
  { id: 'm_tx', label: 'Radio TX', side: 'module', role: 'TX', pos: [3.1, 0.25, -0.3], color: '#38bdf8', descAr: 'مرسل UART للراديو (يتوصل بـ RX البوردة).' },
  { id: 'm_sda', label: 'I2C SDA', side: 'module', role: 'SDA', pos: [3.1, 0.25, 0.2], color: '#10b981', descAr: 'خط بيانات I2C في الحساس الرقمي.' },
  { id: 'm_scl', label: 'I2C SCL', side: 'module', role: 'SCL', pos: [3.1, 0.25, 0.7], color: '#059669', descAr: 'خط ساعة I2C في الحساس الرقمي.' },
];

const ALL_PINS = [...BOARD_PINS, ...MODULE_PINS];

interface PinWire {
  from: string;
  to: string;
  color: string;
  label: string;
}

const DEFAULT_WIRES: PinWire[] = [
  { from: 'b_vcc', to: 'm_vcc', color: '#ef4444', label: 'VCC 3.3V' },
  { from: 'b_gnd', to: 'm_gnd', color: '#64748b', label: 'GND' },
  { from: 'b_adc', to: 'm_aout', color: '#f59e0b', label: 'ADC Analog' },
  { from: 'b_tx', to: 'm_rx', color: '#38bdf8', label: 'UART TX→RX' },
  { from: 'b_rx', to: 'm_tx', color: '#0284c7', label: 'UART RX←TX' },
];

function validatePinPair(a: PinDef, b: PinDef): { ok: boolean; label?: string; color?: string; msgAr: string } {
  if (a.id === b.id) return { ok: false, msgAr: 'اختر بنّتين مختلفتين!' };
  if (a.side === b.side) return { ok: false, msgAr: 'وصّل بنّ من البوردة مع بنّ من الحساس/الموديول!' };

  // Short circuit check
  if ((a.role === 'VCC' && b.role === 'GND') || (a.role === 'GND' && b.role === 'VCC')) {
    return { ok: false, msgAr: 'شرار (Short Circuit)! ممنوع توصيل VCC مباشرة بـ GND!' };
  }
  if (a.role === 'VCC' && b.role === 'VCC') {
    return { ok: true, label: 'VCC 3.3V', color: '#ef4444', msgAr: 'توصيلة تغذية صحيحة (VCC → VCC).' };
  }
  if (a.role === 'GND' && b.role === 'GND') {
    return { ok: true, label: 'GND', color: '#64748b', msgAr: 'توصيلة أرضي مشترك صحيحة (GND → GND).' };
  }
  if ((a.role === 'TX' && b.role === 'RX') || (a.role === 'RX' && b.role === 'TX')) {
    return { ok: true, label: 'UART TX↔RX', color: '#38bdf8', msgAr: 'توصيلة UART صحيحة! المرسل (TX) اتوصل بالمستقبل (RX).' };
  }
  if (a.role === 'TX' && b.role === 'TX') {
    return { ok: false, msgAr: 'شرار! ما ينفعش TX يتوصل بـ TX — لازم TX في البوردة يتوصل بـ RX في الراديو!' };
  }
  if (a.role === 'RX' && b.role === 'RX') {
    return { ok: false, msgAr: 'شرار! ما ينفعش RX يتوصل بـ RX — لازم RX يتوصل بـ TX!' };
  }
  if (a.role === 'ADC' && b.role === 'ADC') {
    return { ok: true, label: 'ADC Analog', color: '#f59e0b', msgAr: 'توصيلة ADC صحيحة! الإشارة التناظرية دخلت محوّل الـ ADC.' };
  }
  if (a.role === 'SDA' && b.role === 'SDA') {
    return { ok: true, label: 'I2C SDA', color: '#10b981', msgAr: 'توصيلة بيانات I2C صحيحة (SDA ↔ SDA).' };
  }
  if (a.role === 'SCL' && b.role === 'SCL') {
    return { ok: true, label: 'I2C SCL', color: '#059669', msgAr: 'توصيلة ساعة I2C صحيحة (SCL ↔ SCL).' };
  }
  return { ok: false, msgAr: `تعارض أطراف: ${a.label} مينفعش يتوصل بـ ${b.label}!` };
}

export const InsideView: React.FC<InsideViewProps> = ({ node, onClose }) => {
  const cat = CATALOG[node.kind];
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [wires, setWires] = useState<PinWire[]>(DEFAULT_WIRES);
  const [pickedPin, setPickedPin] = useState<PinDef | null>(null);
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string }>({
    ok: true,
    text: 'دوس على أي بنّ في البوردة وبعدين بنّ في الحساس/الموديول عشان توصلهم أو تفحص إشارتهم.',
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 60);
    camera.position.set(0, 5.2, 6.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 1.0));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(5, 9, 6);
    scene.add(dir);

    // Workbench surface
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(9.5, 0.2, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 })
    );
    desk.position.y = -0.15;
    scene.add(desk);

    // Hero ESP32 / Controller PCB in center
    const pcb = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.12, 2.6),
      new THREE.MeshStandardMaterial({ map: createPcbTexture('#0f172a', '#1e40af'), roughness: 0.45 })
    );
    pcb.position.set(0, 0.06, 0);
    scene.add(pcb);

    // RF Metal Shield & USB-C port on PCB
    const shield = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.22, 1.1),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 })
    );
    shield.position.set(0, 0.22, -0.4);
    const usb = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.18, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9 })
    );
    usb.position.set(0, 0.2, 1.18);
    scene.add(shield, usb);

    // Left external sensor block & Right radio/I2C module block
    const leftMod = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.25, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 })
    );
    leftMod.position.set(-3.5, 0.12, -0.2);
    const rightMod = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.25, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.5 })
    );
    rightMod.position.set(3.5, 0.12, 0);
    scene.add(leftMod, rightMod);

    // Pin headers
    for (const p of ALL_PINS) {
      const pinMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.26, 10),
        new THREE.MeshStandardMaterial({ color: p.color, metalness: 0.5 })
      );
      pinMesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
      scene.add(pinMesh);
    }

    // Draw current wires + animated pulses
    const packets: { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; t: number }[] = [];
    wires.forEach((w, idx) => {
      const pA = ALL_PINS.find((p) => p.id === w.from);
      const pB = ALL_PINS.find((p) => p.id === w.to);
      if (!pA || !pB) return;
      const vA = new THREE.Vector3(...pA.pos);
      const vB = new THREE.Vector3(...pB.pos);
      const mid = new THREE.Vector3().lerpVectors(vA, vB, 0.5);
      mid.y += 0.65 + (idx % 3) * 0.2;
      const curve = new THREE.QuadraticBezierCurve3(vA, mid, vB);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 18, 0.035, 8, false),
        new THREE.MeshStandardMaterial({ color: w.color })
      );
      scene.add(tube);

      const pkt = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      scene.add(pkt);
      packets.push({ mesh: pkt, curve, t: (idx * 0.18) % 1 });
    });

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
        p.t = (p.t + dt * 0.75) % 1;
        p.curve.getPointAt(p.t, p.mesh.position);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [wires]);

  const handlePinClick = (pin: PinDef) => {
    if (!pickedPin) {
      setPickedPin(pin);
      setPinMsg({ ok: true, text: `${pin.label}: ${pin.descAr} — اختر البنّ التاني لتوصيله.` });
      return;
    }
    const res = validatePinPair(pickedPin, pin);
    setPinMsg({ ok: res.ok, text: res.msgAr });
    if (res.ok && res.label && res.color) {
      setWires((prev) => [
        ...prev.filter((w) => !(w.from === pickedPin.id && w.to === pin.id)),
        { from: pickedPin.id, to: pin.id, color: res.color!, label: res.label! },
      ]);
    }
    setPickedPin(null);
  };

  return (
    <div className="ui-modal-layer fixed inset-0 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="glass-panel-light text-slate-900 w-full max-w-5xl rounded-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-sky-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                توصيل البنّات الداخلي: {node.label}
              </h2>
              <p className="text-sm text-slate-600 ltr-term">{cat.enTerm} — Pin-Level Wiring</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setWires([])}
              className="px-3 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-sm font-semibold text-slate-800 flex items-center gap-1"
            >
              <RotateCcw className="w-4 h-4" />
              فك الأسلاك للتجربة
            </button>
            <button
              onClick={() => setWires(DEFAULT_WIRES)}
              className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-sm font-semibold text-white"
            >
              توصيل قياسي
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 md:grid-cols-5 flex-1 min-h-[420px]">
          <div ref={mountRef} className="md:col-span-3 h-72 md:h-auto min-h-[280px]" />

          <div className="md:col-span-2 p-4 border-t md:border-t-0 md:border-r border-slate-200 overflow-y-auto space-y-4">
            <div
              className={`p-3 rounded-xl border text-sm font-medium ${
                pinMsg.ok
                  ? 'bg-sky-50 border-sky-200 text-sky-900'
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}
            >
              {pinMsg.text}
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500" />
                بنّات البوردة (Board Pins)
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {BOARD_PINS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePinClick(p)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ltr-term border transition ${
                      pickedPin?.id === p.id
                        ? 'bg-sky-600 text-white border-sky-700 ring-2 ring-sky-300'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: p.color }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800 mb-2 flex items-center gap-1.5">
                <Cable className="w-4 h-4 text-emerald-600" />
                بنّات الحساس والموديول (External Pins)
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {MODULE_PINS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handlePinClick(p)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ltr-term border transition ${
                      pickedPin?.id === p.id
                        ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-300'
                        : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: p.color }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-1">
              <div className="font-bold text-slate-800">الأسلاك الموصلة حالياً ({wires.length}):</div>
              <div className="flex flex-wrap gap-1.5">
                {wires.map((w) => (
                  <span
                    key={`${w.from}_${w.to}`}
                    className="px-2 py-1 rounded-md bg-slate-100 border border-slate-300 text-slate-800 ltr-term"
                  >
                    {w.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
