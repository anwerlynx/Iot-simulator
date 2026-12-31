import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Move,
  Cable,
  WifiOff,
  Wifi,
  Sparkles,
  Lightbulb,
  Wand2,
  LayoutGrid,
  Smartphone,
  Zap,
  Award,
  ScrollText,
  Undo2,
  Redo2,
  RotateCcw,
  Eye,
  Trash2,
  Info,
  Cpu,
  BookOpen,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { CATALOG } from './data/catalog';
import { CONCEPTS } from './data/concepts';
import { ENV_LIST, ENVIRONMENTS, makeNode } from './data/environments';
import { getImage } from './data/images';
import {
  distance2D,
  evaluateSimulation,
  getNextStepAdvice,
  validateConnection,
  validatePlacement,
} from './sim/rules';
import type {
  ComponentKind,
  ConceptCard,
  EnvId,
  InteractionMode,
  LogEntry,
  SimLink,
  SimNode,
} from './types/sim';
import { Scene3D, type SparkBurst } from './components/Scene3D';
import { JourneyMap } from './components/JourneyMap';
import { ComponentTray } from './components/ComponentTray';
import { DetailsPanel } from './components/DetailsPanel';
import { InsideView } from './components/InsideView';
import { PhoneDashboard } from './components/PhoneDashboard';
import { EnergyDashboard } from './components/EnergyDashboard';
import { MissionsModal } from './components/MissionsModal';
import { CreditsModal } from './components/CreditsModal';

const STORAGE_KEY = 'iot_sim_v2_state';

interface Snapshot {
  nodes: SimNode[];
  links: SimLink[];
}

export const App: React.FC = () => {
  const [envId, setEnvId] = useState<EnvId>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.envId && ENVIRONMENTS[parsed.envId as EnvId]) return parsed.envId;
      }
    } catch {
      // ignore
    }
    return 'farm';
  });

  const [nodes, setNodes] = useState<SimNode[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.nodes) && parsed.nodes.length > 0) return parsed.nodes;
      }
    } catch {
      // ignore
    }
    return ENVIRONMENTS.farm.starterNodes;
  });

  const [links, setLinks] = useState<SimLink[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.links)) return parsed.links;
      }
    } catch {
      // ignore
    }
    return ENVIRONMENTS.farm.starterLinks;
  });

  const [completedMissions, setCompletedMissions] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.completedMissions)) return parsed.completedMissions;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [unlockedConcepts, setUnlockedConcepts] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.unlockedConcepts)) return parsed.unlockedConcepts;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [mode, setMode] = useState<InteractionMode>('camera');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsOpenId, setDetailsOpenId] = useState<string | null>(null);
  const [insideNodeId, setInsideNodeId] = useState<string | null>(null);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [pendingPlaceKind, setPendingPlaceKind] = useState<ComponentKind | null>(null);
  const [pendingCutLinkId, setPendingCutLinkId] = useState<string | null>(null);

  // Coverage is OFF by default!
  const [showCoverage, setShowCoverage] = useState(false);
  const [internetCut, setInternetCut] = useState(false);
  const [hadOutage, setHadOutage] = useState(false);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [themeOverride, setThemeOverride] = useState<'auto' | 'light' | 'dark'>('auto');

  const [showPhone, setShowPhone] = useState(false);
  const [showEnergy, setShowEnergy] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'error' | 'success' | 'info'; text: string } | null>(null);
  const [activeConcept, setActiveConcept] = useState<ConceptCard | null>(null);
  const [sparkBurst, setSparkBurst] = useState<SparkBurst | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const isLight = themeOverride === 'auto' ? envId !== 'street' : themeOverride === 'light';
  const panelCls = isLight ? 'glass-panel-light text-slate-900' : 'glass-panel text-slate-100';

  const undoStackRef = useRef<Snapshot[]>([]);
  const redoStackRef = useRef<Snapshot[]>([]);

  const pushHistory = useCallback((currNodes: SimNode[], currLinks: SimLink[]) => {
    undoStackRef.current = [
      ...undoStackRef.current.slice(-29),
      { nodes: JSON.parse(JSON.stringify(currNodes)), links: JSON.parse(JSON.stringify(currLinks)) },
    ];
    redoStackRef.current = [];
  }, []);

  const addLog = useCallback((type: LogEntry['type'], textAr: string, enTag?: string) => {
    const time = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLogs((prev) => [{ id: `${Date.now()}_${Math.random()}`, time, type, textAr, enTag }, ...prev.slice(0, 49)]);
  }, []);

  const showToast = useCallback((type: 'error' | 'success' | 'info', text: string) => {
    setFeedback({ type, text });
  }, []);

  const unlockConcept = useCallback((conceptId?: string) => {
    if (!conceptId || !CONCEPTS[conceptId]) return;
    setUnlockedConcepts((prev) => {
      if (prev.includes(conceptId)) return prev;
      setActiveConcept(CONCEPTS[conceptId]);
      return [...prev, conceptId];
    });
  }, []);

  const evalResult = useMemo(
    () => evaluateSimulation(nodes, links, internetCut),
    [nodes, links, internetCut]
  );

  const evaluatedNodes = evalResult.updatedNodes;
  const evaluatedLinks = evalResult.updatedLinks;
  const journey = evalResult.journey;

  const advice = useMemo(
    () => getNextStepAdvice(evaluatedNodes, evaluatedLinks, journey, internetCut),
    [evaluatedNodes, evaluatedLinks, journey, internetCut]
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ envId, nodes, links, completedMissions, unlockedConcepts })
      );
    } catch {
      // ignore
    }
  }, [envId, nodes, links, completedMissions, unlockedConcepts]);

  useEffect(() => {
    const envMissions = ENVIRONMENTS[envId].missions;
    for (const m of envMissions) {
      if (completedMissions.includes(m.id)) continue;
      if (m.check({ nodes: evaluatedNodes, links: evaluatedLinks, journey, internetCut, hadOutage })) {
        setCompletedMissions((prev) => [...prev, m.id]);
        showToast('success', `عاش! خلصت مهمة «${m.titleAr}» (+${m.points} نقطة)`);
        addLog('success', `اكتمال مهمة: ${m.titleAr}`, m.enTerm);
      }
    }
  }, [envId, evaluatedNodes, evaluatedLinks, journey, internetCut, hadOutage, completedMissions, showToast, addLog]);

  // Simulation tick: live readings + draining/charging batteries from the start
  useEffect(() => {
    const timer = setInterval(() => {
      setNodes((prev) => {
        const valveOpen = prev.some((n) => n.kind === 'valve' && n.actuatorOn && !n.isFailed);
        const hasActiveSensors = prev.some((n) => CATALOG[n.kind].isSensor && n.hasPower && !n.isFailed);

        return prev.map((n) => {
          const cat = CATALOG[n.kind];
          let nextVal = n.readingValue;
          let nextBat = n.batteryPct;
          let nextBuf = n.bufferedReadings;
          let nextLost = n.lostReadings;

          if (n.kind === 'soil_sensor' && !n.isFailed) {
            nextVal = valveOpen
              ? Math.min(85, n.readingValue + 3.5)
              : Math.max(15, n.readingValue - 0.6);
          } else if (cat.isSensor && !n.isFailed) {
            nextVal = Math.max(5, Math.min(95, n.readingValue + (Math.random() - 0.5) * 2));
          }

          if (n.charging) {
            nextBat = Math.min(100, n.batteryPct + 2.5);
          } else if (!n.isFailed && (n.kind === 'battery' || cat.isController || cat.isSensor)) {
            const drain =
              n.powerMode === 'sleep'
                ? 0.03
                : n.powerMode === 'duty_cycle'
                ? 0.14
                : n.radio === 'wifi'
                ? 0.4
                : 0.2;
            nextBat = Math.max(0, n.batteryPct - drain);
          }

          if (cat.isGateway && !n.isFailed && hasActiveSensors) {
            if (internetCut) {
              if (nextBuf < n.bufferSize) nextBuf += 1;
              else nextLost += 1;
            } else if (nextBuf > 0) {
              nextBuf = Math.max(0, nextBuf - n.resendSpeed);
            }
          }

          if (
            nextVal === n.readingValue &&
            nextBat === n.batteryPct &&
            nextBuf === n.bufferedReadings &&
            nextLost === n.lostReadings
          ) {
            return n;
          }
          return {
            ...n,
            readingValue: nextVal,
            batteryPct: nextBat,
            bufferedReadings: nextBuf,
            lostReadings: nextLost,
          };
        });
      });
    }, 1200);
    return () => clearInterval(timer);
  }, [internetCut]);

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    redoStackRef.current = [
      ...redoStackRef.current,
      { nodes: JSON.parse(JSON.stringify(nodes)), links: JSON.parse(JSON.stringify(links)) },
    ];
    setNodes(prev.nodes);
    setLinks(prev.links);
    setSelectedId(null);
    setDetailsOpenId(null);
    showToast('info', 'تم التراجع (Undo)');
  }, [nodes, links, showToast]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const nxt = redoStackRef.current[redoStackRef.current.length - 1];
    redoStackRef.current = redoStackRef.current.slice(0, -1);
    undoStackRef.current = [
      ...undoStackRef.current,
      { nodes: JSON.parse(JSON.stringify(nodes)), links: JSON.parse(JSON.stringify(links)) },
    ];
    setNodes(nxt.nodes);
    setLinks(nxt.links);
    showToast('info', 'تمت الإعادة (Redo)');
  }, [nodes, links, showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Escape') {
        setPendingPlaceKind(null);
        setConnectFromId(null);
        setPendingCutLinkId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleSwitchEnv = (nextEnv: EnvId) => {
    pushHistory(nodes, links);
    setEnvId(nextEnv);
    setNodes(ENVIRONMENTS[nextEnv].starterNodes);
    setLinks(ENVIRONMENTS[nextEnv].starterLinks);
    setSelectedId(null);
    setDetailsOpenId(null);
    setConnectFromId(null);
    setPendingPlaceKind(null);
    setInternetCut(false);
    setHadOutage(false);
    setFeedback(null);
    setActiveConcept(null);
    addLog('info', `تم الانتقال إلى بيئة: ${ENVIRONMENTS[nextEnv].arName}`, ENVIRONMENTS[nextEnv].enTerm);
  };

  const attemptConnect = useCallback(
    (idA: string, idB: string) => {
      const a = evaluatedNodes.find((n) => n.id === idA);
      const b = evaluatedNodes.find((n) => n.id === idB);
      if (!a || !b) return;

      const exists = links.some(
        (l) => (l.fromId === idA && l.toId === idB) || (l.fromId === idB && l.toId === idA)
      );
      if (exists) {
        showToast('info', 'القطعتين دول متوصلين ببعض أصلاً!');
        return;
      }

      const res = validateConnection(a, b);
      if (!res.ok) {
        if (res.spark) setSparkBurst({ id: Date.now(), x: b.x, y: b.y, z: b.z });
        showToast('error', res.errorAr ?? 'توصيلة غير متوافقة!');
        addLog('error', res.errorAr ?? 'توصيلة خاطئة');
        if (res.conceptId) unlockConcept(res.conceptId);
        return;
      }

      pushHistory(nodes, links);
      const newLink: SimLink = {
        id: `lnk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromId: idA,
        toId: idB,
        linkType: res.linkType!,
        label: res.label ?? '',
        active: true,
        outOfRange: false,
        blocked: false,
      };
      setLinks((prev) => [...prev, newLink]);
      showToast('success', `تم التوصيل: ${a.label} ↔ ${b.label} (${res.label})`);
      addLog('success', `توصيل ${a.label} مع ${b.label}`, res.label);
      if (res.conceptId) unlockConcept(res.conceptId);
    },
    [evaluatedNodes, links, nodes, pushHistory, showToast, addLog, unlockConcept]
  );

  const handleSelectNode = useCallback(
    (id: string | null, shiftKey = false) => {
      if (!id) {
        setSelectedId(null);
        setPendingCutLinkId(null);
        return;
      }
      if ((mode === 'connect' || shiftKey) && connectFromId && connectFromId !== id) {
        attemptConnect(connectFromId, id);
        setConnectFromId(null);
        setSelectedId(id);
        return;
      }
      if (mode === 'connect' || (shiftKey && selectedId && selectedId !== id)) {
        if (shiftKey && selectedId && selectedId !== id) {
          attemptConnect(selectedId, id);
          return;
        }
        setConnectFromId(id);
        setSelectedId(id);
        showToast('info', 'اختار القطعة التانية عشان توصلهم ببعض');
        return;
      }
      if (connectFromId && connectFromId !== id) {
        attemptConnect(connectFromId, id);
        setConnectFromId(null);
      }
      setSelectedId(id);
      setPendingCutLinkId(null);
    },
    [mode, connectFromId, selectedId, attemptConnect, showToast]
  );

  const dragSnapshotTakenRef = useRef(false);
  const handleMoveNode = useCallback(
    (id: string, x: number, z: number) => {
      if (!dragSnapshotTakenRef.current) {
        pushHistory(nodes, links);
        dragSnapshotTakenRef.current = true;
      }
      setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x, z } : n)));
    },
    [nodes, links, pushHistory]
  );

  const handleMoveEnd = useCallback(() => {
    dragSnapshotTakenRef.current = false;
    const moved = nodes.find((n) => n.id === selectedId);
    if (moved) {
      const check = validatePlacement(moved.kind, moved.x, moved.z, envId);
      if (!check.ok) {
        showToast('error', check.errorAr ?? 'مكان غير مناسب!');
        handleUndo();
      }
    }
  }, [nodes, selectedId, envId, showToast, handleUndo]);

  const handlePlaceAt = useCallback(
    (kind: ComponentKind, x: number, z: number, replaceId?: string) => {
      const check = validatePlacement(kind, x, z, envId, nodes);
      if (!check.ok) {
        setSparkBurst({ id: Date.now(), x, y: 0, z });
        showToast('error', check.errorAr ?? 'مكان غير مناسب!');
        addLog('error', check.errorAr ?? 'رفض وضع قطعة');
        return;
      }

      pushHistory(nodes, links);

      if (replaceId) {
        const cat = CATALOG[kind];
        setNodes((prev) =>
          prev.map((n) =>
            n.id === replaceId ? { ...n, kind, label: cat.arName, radio: cat.defaultRadio } : n
          )
        );
        setSelectedId(replaceId);
        setPendingPlaceKind(null);
        showToast('success', `تم استبدال القطعة بـ ${cat.arName}`);
        return;
      }

      const newNode = makeNode(`n_${Date.now().toString(36)}`, kind, x, z);
      setNodes((prev) => [...prev, newNode]);
      setSelectedId(newNode.id);
      setPendingPlaceKind(null);
      addLog('info', `تم إضافة ${newNode.label}`, CATALOG[kind].enTerm);
      if (kind === 'intruder') {
        unlockConcept('security_access');
        showToast('info', 'تم إضافة جهاز دخيل! جرّب توصله بالبوابة أو تأمّن الشبكة من إعدادات البوابة.');
      }
    },
    [envId, nodes, links, pushHistory, showToast, addLog, unlockConcept]
  );

  const handleDeleteNode = useCallback(
    (id: string) => {
      pushHistory(nodes, links);
      setNodes((prev) => prev.filter((n) => n.id !== id));
      setLinks((prev) => prev.filter((l) => l.fromId !== id && l.toId !== id));
      if (selectedId === id) setSelectedId(null);
      if (detailsOpenId === id) setDetailsOpenId(null);
      if (connectFromId === id) setConnectFromId(null);
      if (insideNodeId === id) setInsideNodeId(null);
      showToast('info', 'تم حذف القطعة ووصلاتها');
    },
    [nodes, links, selectedId, detailsOpenId, connectFromId, insideNodeId, pushHistory, showToast]
  );

  const handleTidy = () => {
    pushHistory(nodes, links);
    const updated = nodes.map((n) => ({
      ...n,
      x: Math.max(-15, Math.min(15, Math.round(n.x * 2) / 2)),
      z: Math.max(-11, Math.min(11, Math.round(n.z * 2) / 2)),
    }));
    // Separate any nodes closer than 2.8m
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < updated.length; i++) {
        for (let j = i + 1; j < updated.length; j++) {
          const d = distance2D(updated[i], updated[j]);
          if (d < 2.8) {
            const dx = updated[j].x - updated[i].x;
            const dz = updated[j].z - updated[i].z;
            const angle = d > 0.05 ? Math.atan2(dz, dx) : (j * 1.1) % (Math.PI * 2);
            updated[j] = {
              ...updated[j],
              x: Math.max(-15, Math.min(15, Math.round((updated[i].x + Math.cos(angle) * 3.0) * 2) / 2)),
              z: Math.max(-11, Math.min(11, Math.round((updated[i].z + Math.sin(angle) * 3.0) * 2) / 2)),
            };
          }
        }
      }
    }
    setNodes(updated);
    showToast('success', 'تم ترتيب القطع ومحاذاة الشبكة بدون قطع أي وصلة');
  };

  const handleResetAll = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setCompletedMissions([]);
    setLogs([]);
    setNodes(ENVIRONMENTS[envId].starterNodes);
    setLinks(ENVIRONMENTS[envId].starterLinks);
    setSelectedId(null);
    setDetailsOpenId(null);
    setConnectFromId(null);
    setPendingPlaceKind(null);
    setInternetCut(false);
    setHadOutage(false);
    setFeedback(null);
    setActiveConcept(null);
    showToast('info', 'تمت إعادة ضبط المحاكاة والبيئة بالكامل');
  };

  const handleDoItForMe = () => {
    const act = advice.actionType;
    if (act === 'fix_internet') {
      setInternetCut(false);
      showToast('success', 'تم رجوع الإنترنت — البوابة بتبعت المخزون دلوقتي');
      return;
    }
    if (act === 'kick_intruder') {
      const gw = nodes.find((n) => CATALOG[n.kind].isGateway);
      const intr = nodes.find((n) => n.kind === 'intruder');
      if (gw && intr) {
        setNodes((prev) =>
          prev.map((n) =>
            n.id === gw.id
              ? { ...n, authEnabled: true, accessAllowlist: true, blockedIds: [...n.blockedIds, intr.id] }
              : n
          )
        );
        unlockConcept('security_access');
        showToast('success', 'تم تفعيل المصادقة وطرد الدخيل من البوابة!');
      }
      return;
    }
    if (act === 'add_sensor') {
      handlePlaceAt('soil_sensor', 0, -4);
      return;
    }
    if (act === 'add_board') {
      handlePlaceAt('esp32', -4, -7);
      return;
    }
    if (act === 'connect_sensor_board') {
      const s = evaluatedNodes.find((n) => CATALOG[n.kind].isSensor && !CATALOG[n.kind].isController);
      const b = evaluatedNodes.find((n) => CATALOG[n.kind].isController);
      if (s && b) attemptConnect(s.id, b.id);
      return;
    }
    if (act === 'add_router') {
      const gw = evaluatedNodes.find((n) => CATALOG[n.kind].isGateway);
      const badLink = evaluatedLinks.find((l) => l.outOfRange);
      if (gw && badLink) {
        const far = evaluatedNodes.find((n) => n.id === badLink.fromId || n.id === badLink.toId);
        if (far) {
          const rx = (gw.x + far.x) / 2;
          const rz = (gw.z + far.z) / 2;
          const router = makeNode(`r_${Date.now().toString(36)}`, 'zigbee_router', rx, rz);
          pushHistory(nodes, links);
          setNodes((prev) => [...prev, router]);
          setLinks((prev) => [
            ...prev.filter((l) => l.id !== badLink.id),
            { id: `l1_${Date.now()}`, fromId: far.id, toId: router.id, linkType: 'zigbee', label: 'ZIGBEE Mesh', active: true, outOfRange: false, blocked: false },
            { id: `l2_${Date.now()}`, fromId: router.id, toId: gw.id, linkType: 'zigbee', label: 'ZIGBEE Mesh', active: true, outOfRange: false, blocked: false },
          ]);
          unlockConcept('zigbee_mesh');
          showToast('success', 'تم إضافة ZigBee Router في النص وتوصيل الـ Mesh!');
        }
      }
      return;
    }
    if (act === 'connect_board_gw') {
      const gw = evaluatedNodes.find((n) => CATALOG[n.kind].isGateway);
      const board =
        evaluatedNodes.find(
          (n) =>
            CATALOG[n.kind].isController &&
            !evaluatedLinks.some((l) => (l.fromId === n.id || l.toId === n.id) && l.linkType !== 'wired_adc' && l.linkType !== 'wired_i2c')
        ) ?? evaluatedNodes.find((n) => CATALOG[n.kind].isController);
      if (gw && board) attemptConnect(board.id, gw.id);
      return;
    }
    if (act === 'add_cloud') {
      handlePlaceAt('cloud', 11, -10);
      return;
    }
    if (act === 'connect_gw_cloud') {
      const gw = evaluatedNodes.find((n) => CATALOG[n.kind].isGateway);
      const cl = evaluatedNodes.find((n) => n.kind === 'cloud');
      if (gw && cl) attemptConnect(gw.id, cl.id);
      return;
    }
    if (act === 'add_phone') {
      handlePlaceAt('phone', 14.5, -6);
      return;
    }
    if (act === 'connect_cloud_phone') {
      const cl = evaluatedNodes.find((n) => n.kind === 'cloud');
      const ph = evaluatedNodes.find((n) => n.kind === 'phone');
      if (cl && ph) attemptConnect(cl.id, ph.id);
    }
  };

  const selectedNode = evaluatedNodes.find((n) => n.id === selectedId) ?? null;
  const detailsNode = evaluatedNodes.find((n) => n.id === detailsOpenId) ?? null;
  const insideNode = evaluatedNodes.find((n) => n.id === insideNodeId) ?? null;

  return (
    <div className="relative w-screen h-screen overflow-hidden">
      {/* 3D Scene Hero */}
      <Scene3D
        envId={envId}
        mode={mode}
        nodes={evaluatedNodes}
        links={evaluatedLinks}
        selectedId={selectedId}
        connectFromId={connectFromId}
        pendingPlaceKind={pendingPlaceKind}
        showCoverage={showCoverage}
        internetCut={internetCut}
        connectedActuatorIds={journey.connectedActuatorIds}
        sparkBurst={sparkBurst}
        onSelectNode={handleSelectNode}
        onMoveNode={handleMoveNode}
        onMoveEnd={handleMoveEnd}
        onPlaceAt={handlePlaceAt}
        onCancelPending={() => {
          setPendingPlaceKind(null);
          setConnectFromId(null);
        }}
        onClickLink={(linkId) => setPendingCutLinkId(linkId)}
        onEnterInside={(id) => setInsideNodeId(id)}
      />

      {/* ONE COMPACT TOP BAR + JOURNEY MAP */}
      <div className="ui-hud-layer fixed top-2.5 inset-x-2.5 sm:inset-x-4 flex flex-col gap-2 pointer-events-none">
        <div className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
          {/* Environments */}
          <div className={`${panelCls} rounded-2xl p-1 flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full`}>
            {ENV_LIST.map((e) => (
              <button
                key={e.id}
                onClick={() => handleSwitchEnv(e.id)}
                className={`px-3 py-1.5 rounded-xl text-sm font-bold shrink-0 transition ${
                  envId === e.id
                    ? 'bg-sky-600 text-white shadow'
                    : 'hover:bg-black/10 opacity-80'
                }`}
              >
                {e.arName}
              </button>
            ))}
          </div>

          {/* 3 Explicit Modes */}
          <div className={`${panelCls} rounded-2xl p-1 flex items-center gap-1`}>
            {([
              ['camera', 'كاميرا', Camera],
              ['arrange', 'ترتيب', Move],
              ['connect', 'توصيل', Cable],
            ] as const).map(([mId, lbl, Icon]) => (
              <button
                key={mId}
                onClick={() => {
                  setMode(mId);
                  if (mId !== 'connect') setConnectFromId(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-sm font-bold flex items-center gap-1.5 transition ${
                  mode === mId
                    ? 'bg-emerald-600 text-white shadow'
                    : 'hover:bg-black/10 opacity-80'
                }`}
              >
                <Icon className="w-4 h-4" />
                {lbl}
              </button>
            ))}
          </div>

          {/* Compact Utility Actions */}
          <div className={`${panelCls} rounded-2xl p-1 flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full text-sm`}>
            <button
              onClick={() => {
                const next = !internetCut;
                setInternetCut(next);
                if (next) {
                  setHadOutage(true);
                  unlockConcept('store_and_forward');
                  addLog('warning', 'تم قطع الإنترنت — البوابة تخزن القراءات مؤقتاً (Buffer)');
                } else {
                  addLog('info', 'رجع الإنترنت — البوابة تعيد إرسال المخزون');
                }
              }}
              className={`px-2.5 py-1.5 rounded-xl font-bold flex items-center gap-1 shrink-0 ${
                internetCut ? 'bg-red-600 text-white animate-pulse' : 'hover:bg-black/10'
              }`}
            >
              {internetCut ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4 text-emerald-600" />}
              {internetCut ? 'رجّع النت' : 'قطع النت'}
            </button>

            <button
              onClick={() => setShowCoverage((v) => !v)}
              className={`px-2.5 py-1.5 rounded-xl font-semibold flex items-center gap-1 shrink-0 ${
                showCoverage ? 'bg-emerald-600 text-white' : 'hover:bg-black/10'
              }`}
            >
              <Eye className="w-4 h-4" />
              التغطية
            </button>

            <button onClick={handleTidy} className="px-2.5 py-1.5 rounded-xl font-semibold hover:bg-black/10 flex items-center gap-1 shrink-0">
              <LayoutGrid className="w-4 h-4" />
              رتّب
            </button>

            <button
              onClick={() => {
                setShowPhone((v) => !v);
                setShowEnergy(false);
              }}
              className="px-2.5 py-1.5 rounded-xl font-bold text-sky-600 hover:bg-black/10 flex items-center gap-1 shrink-0"
            >
              <Smartphone className="w-4 h-4" />
              الموبايل
            </button>

            <button
              onClick={() => {
                setShowEnergy((v) => !v);
                setShowPhone(false);
              }}
              className="px-2.5 py-1.5 rounded-xl font-bold text-amber-600 hover:bg-black/10 flex items-center gap-1 shrink-0"
            >
              <Zap className="w-4 h-4" />
              الطاقة
            </button>

            <button onClick={() => setShowMissions(true)} className="px-2.5 py-1.5 rounded-xl font-bold text-emerald-600 hover:bg-black/10 flex items-center gap-1 shrink-0">
              <Award className="w-4 h-4" />
              المهام ({completedMissions.length}/{ENVIRONMENTS[envId].missions.length})
            </button>

            <button onClick={() => setShowCredits(true)} className="p-1.5 rounded-xl hover:bg-black/10" title="تراخيص النماذج (CC BY)">
              <Info className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setShowLog((v) => !v);
                setDetailsOpenId(null);
              }}
              className="p-1.5 rounded-xl hover:bg-black/10"
              title="سجل الأحداث"
            >
              <ScrollText className="w-4 h-4" />
            </button>
            <button onClick={handleUndo} className="p-1.5 rounded-xl hover:bg-black/10" title="تراجع Ctrl+Z">
              <Undo2 className="w-4 h-4" />
            </button>
            <button onClick={handleRedo} className="p-1.5 rounded-xl hover:bg-black/10" title="إعادة Ctrl+Y">
              <Redo2 className="w-4 h-4" />
            </button>
            <button onClick={handleResetAll} className="p-1.5 rounded-xl hover:bg-black/10" title="إعادة ضبط">
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setThemeOverride(isLight ? 'dark' : 'light')}
              className="p-1.5 rounded-xl hover:bg-black/10"
              title="تبديل المظهر فاتح/داكن"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Top-center Journey Map */}
        <div className="pointer-events-auto">
          <JourneyMap journey={journey} isLight={isLight} />
        </div>

        {/* Single non-stacking feedback toast */}
        {feedback && (
          <div className="self-center pointer-events-auto">
            <div
              className={`rounded-2xl px-4 py-2 text-sm font-semibold flex items-center gap-3 shadow-xl border ${
                feedback.type === 'error'
                  ? 'bg-red-600 border-red-400 text-white'
                  : feedback.type === 'success'
                  ? 'bg-emerald-600 border-emerald-400 text-white'
                  : 'bg-slate-900 border-sky-400 text-white'
              }`}
            >
              <span>{feedback.text}</span>
              <button onClick={() => setFeedback(null)} className="opacity-80 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* LEFT COLLAPSIBLE COMPONENT PALETTE */}
      <div className="ui-hud-layer fixed top-36 left-2.5 sm:left-4 pointer-events-auto hidden sm:block">
        <ComponentTray
          pendingPlaceKind={pendingPlaceKind}
          isLight={isLight}
          onPickKind={(k) => setPendingPlaceKind(k)}
        />
      </div>

      {/* Mobile palette button/drawer positioned cleanly */}
      <div className="ui-hud-layer fixed bottom-16 left-2 pointer-events-auto sm:hidden">
        <ComponentTray
          pendingPlaceKind={pendingPlaceKind}
          isLight={isLight}
          onPickKind={(k) => setPendingPlaceKind(k)}
        />
      </div>

      {/* Cut Link Confirmation */}
      {pendingCutLinkId && (
        <div className={`ui-hud-layer fixed bottom-20 left-1/2 -translate-x-1/2 ${panelCls} rounded-2xl px-4 py-2.5 flex items-center gap-3 pointer-events-auto`}>
          <span className="text-sm font-bold">تقطع الوصلة دي؟</span>
          <button
            onClick={() => {
              pushHistory(nodes, links);
              setLinks((prev) => prev.filter((l) => l.id !== pendingCutLinkId));
              setPendingCutLinkId(null);
              showToast('info', 'تم قطع الوصلة (Ctrl+Z للرجوع)');
            }}
            className="px-3 py-1 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-bold text-white"
          >
            اقطعها
          </button>
          <button
            onClick={() => setPendingCutLinkId(null)}
            className="px-3 py-1 rounded-xl bg-black/10 text-sm font-semibold"
          >
            إلغاء
          </button>
        </div>
      )}

      {/* BOTTOM-CENTER: Selected Piece Bar (when selected) + Always-Visible Single Guidance Bar */}
      {!pendingCutLinkId && (
        <div className="ui-hud-layer fixed bottom-2.5 left-1/2 -translate-x-1/2 w-[calc(100vw-16px)] sm:w-auto max-w-3xl pointer-events-auto flex flex-col items-center gap-1.5">
          {selectedNode && (
            <div className={`${panelCls} rounded-2xl px-3 sm:px-4 py-1.5 flex items-center gap-2 sm:gap-3 shadow-xl overflow-x-auto no-scrollbar max-w-full`}>
              <div className="pl-2 sm:pl-3 border-l border-current/15 shrink-0">
                <div className="text-sm font-bold">{selectedNode.label}</div>
              </div>
              <button
                onClick={() => setDetailsOpenId(detailsOpenId === selectedNode.id ? null : selectedNode.id)}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold flex items-center gap-1.5 shrink-0"
              >
                <Info className="w-4 h-4" />
                التفاصيل
              </button>
              <button
                onClick={() => {
                  setMode('connect');
                  setConnectFromId(selectedNode.id);
                  showToast('info', 'اختار القطعة التانية عشان توصلها بـ ' + selectedNode.label);
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center gap-1.5 shrink-0"
              >
                <Cable className="w-4 h-4" />
                وصّلها
              </button>
              {(CATALOG[selectedNode.kind].internalParts.length > 0 ||
                CATALOG[selectedNode.kind].internalWires.length > 0) && (
                <button
                  onClick={() => setInsideNodeId(selectedNode.id)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-sm font-bold flex items-center gap-1.5 shrink-0"
                >
                  <Cpu className="w-4 h-4" />
                  ادخل جوّه
                </button>
              )}
              <button
                onClick={() => handleDeleteNode(selectedNode.id)}
                className="p-2 rounded-xl bg-red-600/15 hover:bg-red-600/30 text-red-600 shrink-0"
                title="حذف القطعة"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Always-visible single guidance bar */}
          <div className={`${panelCls} rounded-2xl px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-3 shadow-xl border-r-4 border-r-sky-500 max-w-full`}>
            <Sparkles className="w-5 h-5 text-sky-500 shrink-0" />
            <div className="text-xs sm:text-sm font-semibold flex-1 min-w-0">
              <span className="text-sky-600 font-bold ml-1.5">دلوقتي اعمل كذا:</span>
              {advice.textAr}
              {showHint && <div className="text-xs text-amber-700 mt-0.5">{advice.hintAr}</div>}
            </div>
            <button
              onClick={() => setShowHint((v) => !v)}
              className="px-2.5 py-1 rounded-xl bg-amber-500/20 text-amber-700 text-xs font-bold flex items-center gap-1 shrink-0"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              تلميح
            </button>
            {advice.actionType !== 'done' && (
              <button
                onClick={handleDoItForMe}
                className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-bold flex items-center gap-1 shrink-0"
              >
                <Wand2 className="w-4 h-4" />
                اعملها لي
              </button>
            )}
          </div>
        </div>
      )}

      {/* RIGHT INSPECTOR (opened ONLY by «التفاصيل» button) */}
      {detailsNode && (
        <DetailsPanel
          node={detailsNode}
          allNodes={evaluatedNodes}
          links={evaluatedLinks}
          connectedActuatorIds={journey.connectedActuatorIds}
          isLight={isLight}
          onClose={() => setDetailsOpenId(null)}
          onUpdate={(id, patch) => {
            if (patch.radio) {
              const target = nodes.find((n) => n.id === id);
              if (target && target.radio !== patch.radio) {
                addLog('info', `تغيير بروتوكول ${target.label} إلى ${patch.radio.toUpperCase()}`, patch.radio.toUpperCase());
              }
            }
            setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
          }}
          onKickIntruder={(gwId, intruderId) => {
            setNodes((prev) =>
              prev.map((n) =>
                n.id === gwId
                  ? {
                      ...n,
                      authEnabled: true,
                      accessAllowlist: true,
                      blockedIds: Array.from(new Set([...n.blockedIds, intruderId])),
                    }
                  : n
              )
            );
            unlockConcept('security_access');
            showToast('success', 'تم تفعيل المصادقة وطرد الجهاز الدخيل!');
            addLog('success', 'تم طرد الجهاز الدخيل من البوابة', 'Access Control');
          }}
          onEnterInside={(id) => setInsideNodeId(id)}
        />
      )}

      {/* Event Log Drawer */}
      {showLog && (
        <div className={`ui-modal-layer fixed top-24 right-3 w-80 max-h-80 ${panelCls} rounded-2xl p-3.5 flex flex-col gap-2`}>
          <div className="flex items-center justify-between border-b border-current/10 pb-2">
            <span className="text-sm font-bold">سجل الأحداث</span>
            <button onClick={() => setShowLog(false)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="overflow-y-auto space-y-1.5 text-xs">
            {logs.length === 0 ? (
              <div className="opacity-60">لسه مفيش أحداث مسجلة.</div>
            ) : (
              logs.map((lg) => (
                <div key={lg.id} className="p-2 rounded-lg bg-black/5">
                  <span className="opacity-60 ltr-term ml-1.5">{lg.time}</span>
                  <span className="font-medium">{lg.textAr}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Raj Kamal Concept Side Drawer (never blocks scene center) */}
      {activeConcept && (
        <div className={`ui-modal-layer fixed bottom-16 right-3 sm:right-4 w-[calc(100vw-24px)] sm:w-96 ${panelCls} rounded-2xl p-4 border-r-4 border-r-sky-500 shadow-2xl space-y-2.5`}>
          <div className="flex items-start gap-3">
            <img
              src={getImage(activeConcept.imageKey)}
              alt={activeConcept.enTerm}
              className="w-12 h-12 rounded-xl object-cover border border-black/10 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs text-sky-600 font-bold flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                {activeConcept.chapterRef}
              </div>
              <div className="text-sm font-bold ltr-term">{activeConcept.enTerm}</div>
              <div className="text-sm font-bold text-emerald-600">{activeConcept.arTitle}</div>
            </div>
            <button onClick={() => setActiveConcept(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm leading-relaxed">{activeConcept.arBody}</p>
          {activeConcept.isSimplification && activeConcept.simplificationNoteAr && (
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-xs font-medium text-amber-800">
              {activeConcept.simplificationNoteAr}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {insideNode && (
        <InsideView
          node={insideNode}
          onClose={() => {
            setInsideNodeId(null);
            unlockConcept('internal_buses');
          }}
        />
      )}

      {showPhone && (
        <PhoneDashboard
          nodes={evaluatedNodes}
          journey={journey}
          internetCut={internetCut}
          onToggleActuator={(id) =>
            setNodes((prev) =>
              prev.map((n) => (n.id === id ? { ...n, actuatorOn: !n.actuatorOn } : n))
            )
          }
          onClose={() => setShowPhone(false)}
        />
      )}

      {showEnergy && (
        <EnergyDashboard
          nodes={evaluatedNodes}
          links={evaluatedLinks}
          connectedActuatorIds={journey.connectedActuatorIds}
          onClose={() => setShowEnergy(false)}
        />
      )}

      {showMissions && (
        <MissionsModal
          missions={ENVIRONMENTS[envId].missions}
          completedIds={completedMissions}
          journey={journey}
          sandboxMode={sandboxMode}
          onToggleSandbox={() => setSandboxMode((v) => !v)}
          onClose={() => setShowMissions(false)}
        />
      )}

      {showCredits && <CreditsModal onClose={() => setShowCredits(false)} />}
    </div>
  );
};
