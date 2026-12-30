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
import type { PowerMode, RadioType, SimNode } from '../types/sim';

interface DetailsPanelProps {
  node: SimNode;
  allNodes: SimNode[];
  onClose: () => void;
  onUpdate: (id: string, patch: Partial<SimNode>) => void;
  onKickIntruder: (gwId: string, intruderId: string) => void;
  onEnterInside: (id: string) => void;
}

export const DetailsPanel: React.FC<DetailsPanelProps> = ({
  node,
  allNodes,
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

  return (
    <div className="ui-modal-layer fixed top-20 left-3 sm:left-4 w-[calc(100vw-24px)] sm:w-80 max-h-[70vh] glass-panel rounded-2xl flex flex-col overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex items-center gap-2.5 p-3 border-b border-white/10">
        <img
          src={imgSrc}
          alt={cat.enTerm}
          className="w-12 h-12 rounded-xl object-cover bg-slate-800 border border-white/10 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-white truncate">{node.label}</div>
          <div className="text-xs font-semibold text-sky-300 truncate ltr-term">
            {cat.enTerm}
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition"
          aria-label="إغلاق التفاصيل"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-3 overflow-y-auto space-y-3 text-xs">
        <p className="text-slate-200 leading-relaxed">{cat.oneLineAr}</p>
        <div className="p-2 rounded-xl bg-white/5 border border-white/10 text-slate-300">
          <span className="text-amber-300 font-semibold">مكان التركيب: </span>
          {cat.mountRuleAr}
        </div>

        {/* Radio selector */}
        {cat.supportedRadios.length > 1 && (
          <div className="space-y-1">
            <div className="text-slate-400 font-semibold flex items-center gap-1">
              <Radio className="w-3.5 h-3.5 text-sky-400" />
              الراديو / البروتوكول
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cat.supportedRadios.map((r: RadioType) => (
                <button
                  key={r}
                  onClick={() => onUpdate(node.id, { radio: r })}
                  className={`px-2 py-1 rounded-lg border ltr-term text-[11px] font-medium transition ${
                    node.radio === r
                      ? 'bg-sky-500 border-sky-300 text-white'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Power Details */}
        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-emerald-300 flex items-center gap-1">
              <BatteryCharging className="w-3.5 h-3.5" />
              تفاصيل الطاقة
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200">
              تبسيط محاكاة
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
            <div>الجهد: <span className="ltr-term text-white font-semibold">{cat.voltageV}V</span></div>
            <div>الاستهلاك: <span className="ltr-term text-white font-semibold">{effectiveMa} mA</span></div>
            <div className="col-span-2">المصدر: {cat.powerSourceDescAr}</div>
            <div className="col-span-2 flex items-center justify-between">
              <span>البطارية: {Math.round(node.batteryPct)}%</span>
              <span className="text-slate-400">
                العمر التقديري: <span className="ltr-term text-white">{estHours > 2000 ? 'مستمر' : `${estHours}h`}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Sensor / Controller Settings */}
        {(cat.isSensor || cat.isController) && (
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-2">
            <div className="font-semibold text-sky-300">إعدادات العقدة والحساس</div>

            <div className="space-y-1">
              <div className="text-[11px] text-slate-400">وضع الطاقة (Power Mode)</div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  ['always_on', 'صاحي دايماً'],
                  ['duty_cycle', 'تقطيع دوري'],
                  ['sleep', 'نوم عميق'],
                ] as [PowerMode, string][]).map(([pm, lbl]) => (
                  <button
                    key={pm}
                    onClick={() => onUpdate(node.id, { powerMode: pm })}
                    className={`py-1 px-1.5 rounded-lg text-[10px] border transition ${
                      node.powerMode === pm
                        ? 'bg-emerald-500/30 border-emerald-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>فترة القياس (Interval)</span>
                <span className="ltr-term">{node.intervalSec}s</span>
              </div>
              <input
                type="range"
                min={1}
                max={30}
                value={node.intervalSec}
                onChange={(e) => onUpdate(node.id, { intervalSec: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>حد التنبيه (Threshold)</span>
                <span className="ltr-term">{node.threshold}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={90}
                value={node.threshold}
                onChange={(e) => onUpdate(node.id, { threshold: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </label>
          </div>
        )}

        {/* Gateway Settings: Security & Store-and-Forward Buffer */}
        {cat.isGateway && (
          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-2.5">
            <div className="font-semibold text-amber-300 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" />
              إعدادات البوابة (Gateway)
            </div>

            {/* Buffer stats */}
            <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-950/50 p-2 rounded-lg">
              <div>المخزن (Buffer): <span className="ltr-term text-sky-300 font-bold">{node.bufferedReadings}/{node.bufferSize}</span></div>
              <div>المفقود (Lost): <span className={`ltr-term font-bold ${node.lostReadings > 0 ? 'text-red-400' : 'text-emerald-400'}`}>{node.lostReadings}</span></div>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>حجم الذاكرة (Buffer Size)</span>
                <span className="ltr-term">{node.bufferSize}</span>
              </div>
              <input
                type="range"
                min={4}
                max={40}
                value={node.bufferSize}
                onChange={(e) => onUpdate(node.id, { bufferSize: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>سرعة إعادة الإرسال (Resend)</span>
                <span className="ltr-term">{node.resendSpeed}/tick</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                value={node.resendSpeed}
                onChange={(e) => onUpdate(node.id, { resendSpeed: Number(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </label>

            {/* Security toggles */}
            <div className="pt-1 border-t border-white/10 space-y-1.5">
              <button
                onClick={() => onUpdate(node.id, { authEnabled: !node.authEnabled })}
                className={`w-full py-1.5 px-2.5 rounded-lg border flex items-center justify-between transition ${
                  node.authEnabled
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {node.authEnabled ? <ShieldCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />}
                  المصادقة (Authentication)
                </span>
                <span>{node.authEnabled ? 'مفعّلة' : 'مقفولة'}</span>
              </button>

              <button
                onClick={() => onUpdate(node.id, { accessAllowlist: !node.accessAllowlist })}
                className={`w-full py-1.5 px-2.5 rounded-lg border flex items-center justify-between transition ${
                  node.accessAllowlist
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-white/5 border-white/10 text-slate-300'
                }`}
              >
                <span>إدارة الوصول (Access Allowlist)</span>
                <span>{node.accessAllowlist ? 'مفعّلة' : 'مفتوحة'}</span>
              </button>

              {intruders.map((intr) => {
                const isBlocked = node.blockedIds.includes(intr.id);
                return (
                  <button
                    key={intr.id}
                    disabled={isBlocked}
                    onClick={() => onKickIntruder(node.id, intr.id)}
                    className={`w-full py-1.5 px-2.5 rounded-lg font-semibold transition ${
                      isBlocked
                        ? 'bg-slate-800 text-slate-400 cursor-default'
                        : 'bg-red-500/80 hover:bg-red-500 text-white'
                    }`}
                  >
                    {isBlocked ? `تم طرد ${intr.label}` : `طرد الدخيل (${intr.label})`}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 pt-1">
          {(cat.internalParts.length > 0 || cat.internalWires.length > 0) && (
            <button
              onClick={() => onEnterInside(node.id)}
              className="flex-1 py-1.5 px-2 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/40 text-sky-200 font-semibold flex items-center justify-center gap-1 transition"
            >
              <Cpu className="w-3.5 h-3.5" />
              ادخل جوّه
            </button>
          )}
          <button
            onClick={() => onUpdate(node.id, { isFailed: !node.isFailed })}
            className={`flex-1 py-1.5 px-2 rounded-xl border font-semibold flex items-center justify-center gap-1 transition ${
              node.isFailed
                ? 'bg-emerald-500/25 border-emerald-400/40 text-emerald-200'
                : 'bg-red-500/20 border-red-400/40 text-red-200 hover:bg-red-500/30'
            }`}
          >
            {node.isFailed ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                إصلاح العطل
              </>
            ) : (
              <>
                <PowerOff className="w-3.5 h-3.5" />
                محاكاة عطل
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
