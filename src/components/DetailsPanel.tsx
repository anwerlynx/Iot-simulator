import React from 'react';
import {
  X,
  BatteryCharging,
  ShieldAlert,
  ShieldCheck,
  Cpu,
  PowerOff,
  RotateCcw,
  Radio,
  Database,
} from 'lucide-react';
import { CATALOG } from '../data/catalog';
import { getImage } from '../data/images';
import type { PowerMode, RadioType, SimLink, SimNode } from '../types/sim';

interface DetailsPanelProps {
  node: SimNode;
  allNodes: SimNode[];
  links: SimLink[];
  connectedActuatorIds: string[];
  isLight: boolean;
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<SimNode>) => void;
  onKickIntruder: (gwId: string, intruderId: string) => void;
  onEnterInside: (id: string) => void;
}

export const DetailsPanel: React.FC<DetailsPanelProps> = ({
  node,
  allNodes,
  links,
  connectedActuatorIds,
  isLight,
  onClose,
  onUpdate,
  onKickIntruder,
  onEnterInside,
}) => {
  const cat = CATALOG[node.kind];
  const imgSrc = getImage(cat.imageKey);

  const effectiveMa =
    node.powerMode === 'sleep' && cat.sleepCurrentMa !== undefined
      ? cat.sleepCurrentMa
      : node.powerMode === 'duty_cycle'
      ? Math.max(1, Math.round(cat.currentMa * 0.25))
      : cat.currentMa;

  const capMah = cat.batteryCapacityMah ?? 2600;
  const estHours =
    effectiveMa > 0 ? Math.round((capMah / effectiveMa) * (node.batteryPct / 100)) : 9999;

  const intruders = allNodes.filter((n) => n.kind === 'intruder');

  const panelCls = isLight
    ? 'bg-white/95 backdrop-blur-xl text-slate-900 border border-slate-300 shadow-2xl'
    : 'bg-slate-900/95 backdrop-blur-xl text-slate-100 border border-white/15 shadow-2xl';
  const boxCls = isLight ? 'bg-slate-100 border border-slate-200' : 'bg-white/5 border border-white/10';

  return (
    <div className={`ui-modal-layer fixed top-24 right-3 sm:right-4 w-[calc(100vw-24px)] sm:w-72 max-h-[68vh] rounded-2xl flex flex-col overflow-hidden ${panelCls}`}>
      <div className={`flex items-center gap-3 p-3.5 border-b ${isLight ? 'border-slate-200' : 'border-white/10'}`}>
        <img
          src={imgSrc}
          alt={cat.enTerm}
          className="w-12 h-12 rounded-xl object-cover bg-slate-200 border border-black/10 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="text-base font-bold truncate">{node.label}</div>
          <div className="text-xs font-semibold text-sky-600 truncate ltr-term">{cat.enTerm}</div>
        </div>
        <button
          onClick={onClose}
          className={`p-1.5 rounded-lg ${isLight ? 'bg-slate-200 hover:bg-slate-300' : 'bg-white/10 hover:bg-white/20'}`}
          aria-label="إغلاق التفاصيل"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 overflow-y-auto space-y-3 text-sm">
        <p className="leading-relaxed">{cat.oneLineAr}</p>
        <div className={`p-2.5 rounded-xl text-xs ${boxCls}`}>
          <span className="text-amber-600 font-bold">مكان التركيب: </span>
          {cat.mountRuleAr}
        </div>

        {cat.isGateway ? (
          <div className={`p-3 rounded-xl space-y-1.5 ${boxCls}`}>
            <div className="text-xs font-bold text-sky-600 flex items-center gap-1.5">
              <Radio className="w-4 h-4" />
              راديوهات البوابة (نشطة معاً)
            </div>
            <div className="text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="ltr-term font-bold text-emerald-600">ZigBee Coordinator</span>
                <span>تستقبل العقد المحلية</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="ltr-term font-bold text-sky-600">Wi-Fi / Ethernet WAN</span>
                <span>تتصل بالسحابة (MQTT)</span>
              </div>
              <div className="text-[11px] opacity-80 pt-1">
                البوابة تشغّل الراديوهين في نفس الوقت وتترجم بينهما (Protocol Translation).
              </div>
            </div>
          </div>
        ) : (
          cat.supportedRadios.length > 1 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold opacity-70 flex items-center gap-1">
                <Radio className="w-4 h-4 text-sky-500" />
                الراديو / البروتوكول
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cat.supportedRadios.map((r: RadioType) => (
                  <button
                    key={r}
                    onClick={() => onUpdate(node.id, { radio: r })}
                    className={`px-2.5 py-1 rounded-lg border ltr-term text-xs font-semibold transition ${
                      node.radio === r
                        ? 'bg-sky-600 border-sky-700 text-white'
                        : isLight
                        ? 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                        : 'bg-white/5 border-white/15 text-slate-200'
                    }`}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )
        )}

        <div className={`p-3 rounded-xl space-y-1.5 ${boxCls}`}>
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-600 flex items-center gap-1 text-xs">
              <BatteryCharging className="w-4 h-4" />
              تفاصيل الطاقة
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 font-semibold">
              تبسيط محاكاة
            </span>
          </div>
          {(() => {
            const fedByDc = links.some((l) => {
              if (l.linkType !== 'wired_power' || !l.active) return false;
              const otherId = l.fromId === node.id ? l.toId : l.toId === node.id ? l.fromId : null;
              if (!otherId) return false;
              const other = allNodes.find((x) => x.id === otherId);
              return other ? other.kind === 'battery' || other.kind === 'solar_panel' : false;
            });
            const isMains = ['gateway', 'street_pole', 'smart_bulb', 'thermostat', 'cell_tower', 'raspberry_pi'].includes(node.kind) && !fedByDc;
            const isActOff = cat.isActuator && (!node.actuatorOn || !connectedActuatorIds.includes(node.id));
            const activeMa = !node.hasPower || node.isFailed || isActOff ? 0 : effectiveMa;
            const watts = (cat.voltageV * (activeMa / 1000)).toFixed(2);
            return (
              <div className="grid grid-cols-2 gap-1.5 text-xs">
                <div>الجهد: <span className="ltr-term font-bold">{cat.voltageV}V</span></div>
                <div>القدرة: <span className="ltr-term font-bold">{watts} W</span></div>
                <div className="col-span-2 opacity-80">
                  المصدر: {fedByDc ? 'تغذية شمسية / بطارية DC' : cat.powerSourceDescAr}
                </div>
                {!cat.isCloud && !cat.isPhone && (
                  <div className="col-span-2 flex items-center justify-between font-semibold">
                    {isMains ? (
                      <span className="text-sky-600">تغذية كهرباء رئيسية (Mains — بدون بطارية)</span>
                    ) : (
                      <>
                        <span>البطارية: {Math.round(node.batteryPct)}%</span>
                        <span className="opacity-75">
                          العمر: <span className="ltr-term">{estHours > 2000 ? 'مستمر' : `${estHours}h`}</span>
                        </span>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {(cat.isSensor || cat.isController) && (
          <div className={`p-3 rounded-xl space-y-2.5 ${boxCls}`}>
            <div className="font-bold text-sky-600 text-xs">إعدادات العقدة والحساس</div>
            <div className="grid grid-cols-3 gap-1">
              {([
                ['always_on', 'صاحي'],
                ['duty_cycle', 'دوري'],
                ['sleep', 'نوم'],
              ] as [PowerMode, string][]).map(([pm, lbl]) => (
                <button
                  key={pm}
                  onClick={() => onUpdate(node.id, { powerMode: pm })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold border transition ${
                    node.powerMode === pm
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : isLight
                      ? 'bg-white border-slate-300 text-slate-700'
                      : 'bg-white/5 border-white/10 text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span>فترة القياس</span>
                <span className="ltr-term font-bold">{node.intervalSec}s</span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                value={node.intervalSec}
                onChange={(e) => onUpdate(node.id, { intervalSec: Number(e.target.value) })}
                className="w-full accent-sky-600"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span>حد التنبيه</span>
                <span className="ltr-term font-bold">{node.threshold}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={90}
                value={node.threshold}
                onChange={(e) => onUpdate(node.id, { threshold: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </label>
          </div>
        )}

        {cat.isGateway && (
          <div className={`p-3 rounded-xl space-y-2.5 ${boxCls}`}>
            <div className="font-bold text-amber-600 flex items-center gap-1.5 text-xs">
              <Database className="w-4 h-4" />
              إعدادات البوابة (Gateway)
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-xs p-2 rounded-lg bg-black/10">
              <div>المخزن: <span className="ltr-term font-bold">{node.bufferedReadings}/{node.bufferSize}</span></div>
              <div>المفقود: <span className={`ltr-term font-bold ${node.lostReadings > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{node.lostReadings}</span></div>
            </div>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span>حجم الذاكرة (Buffer)</span>
                <span className="ltr-term font-bold">{node.bufferSize}</span>
              </div>
              <input
                type="range"
                min={4}
                max={40}
                value={node.bufferSize}
                onChange={(e) => onUpdate(node.id, { bufferSize: Number(e.target.value) })}
                className="w-full accent-sky-600"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <div className="flex justify-between">
                <span>سرعة إعادة الإرسال</span>
                <span className="ltr-term font-bold">{node.resendSpeed}/tick</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                value={node.resendSpeed}
                onChange={(e) => onUpdate(node.id, { resendSpeed: Number(e.target.value) })}
                className="w-full accent-emerald-600"
              />
            </label>

            <div className="pt-1 space-y-1.5 text-xs">
              <button
                onClick={() => onUpdate(node.id, { authEnabled: !node.authEnabled })}
                className={`w-full py-2 px-3 rounded-lg border flex items-center justify-between font-semibold ${
                  node.authEnabled
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : isLight
                    ? 'bg-white border-slate-300 text-slate-800'
                    : 'bg-white/5 border-white/15'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {node.authEnabled ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4 text-amber-500" />}
                  المصادقة (Auth)
                </span>
                <span>{node.authEnabled ? 'مفعّلة' : 'مقفولة'}</span>
              </button>

              <button
                onClick={() => onUpdate(node.id, { accessAllowlist: !node.accessAllowlist })}
                className={`w-full py-2 px-3 rounded-lg border flex items-center justify-between font-semibold ${
                  node.accessAllowlist
                    ? 'bg-sky-600 border-sky-700 text-white'
                    : isLight
                    ? 'bg-white border-slate-300 text-slate-800'
                    : 'bg-white/5 border-white/15'
                }`}
              >
                <span>قائمة السماح (Allowlist)</span>
                <span>{node.accessAllowlist ? 'مفعّلة' : 'مفتوحة'}</span>
              </button>

              {intruders.map((intr) => {
                const isBlocked = node.blockedIds.includes(intr.id);
                return (
                  <button
                    key={intr.id}
                    disabled={isBlocked}
                    onClick={() => onKickIntruder(node.id, intr.id)}
                    className={`w-full py-2 px-3 rounded-lg font-bold ${
                      isBlocked ? 'bg-slate-400 text-white cursor-default' : 'bg-red-600 hover:bg-red-500 text-white'
                    }`}
                  >
                    {isBlocked ? `تم طرد ${intr.label}` : `طرد الدخيل (${intr.label})`}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-1 text-xs">
          {(cat.internalParts.length > 0 || cat.internalWires.length > 0) && (
            <button
              onClick={() => onEnterInside(node.id)}
              className="flex-1 py-2 px-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center justify-center gap-1.5"
            >
              <Cpu className="w-4 h-4" />
              ادخل جوّه
            </button>
          )}
          <button
            onClick={() => onUpdate(node.id, { isFailed: !node.isFailed })}
            className={`flex-1 py-2 px-2.5 rounded-xl font-bold flex items-center justify-center gap-1.5 ${
              node.isFailed ? 'bg-emerald-600 text-white' : 'bg-red-600 hover:bg-red-500 text-white'
            }`}
          >
            {node.isFailed ? (
              <>
                <RotateCcw className="w-4 h-4" />
                إصلاح العطل
              </>
            ) : (
              <>
                <PowerOff className="w-4 h-4" />
                محاكاة عطل
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
