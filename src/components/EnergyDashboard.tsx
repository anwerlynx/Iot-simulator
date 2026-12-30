import React from 'react';
import { BatteryCharging, X, Zap } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import type { SimNode } from '../types/sim';

interface EnergyDashboardProps {
  nodes: SimNode[];
  onClose: () => void;
}

export const EnergyDashboard: React.FC<EnergyDashboardProps> = ({ nodes, onClose }) => {
  const totalMa = nodes.reduce((acc, n) => {
    if (!n.hasPower || n.isFailed) return acc;
    const cat = CATALOG[n.kind];
    const ma =
      n.powerMode === 'sleep' && cat.sleepCurrentMa !== undefined
        ? cat.sleepCurrentMa
        : n.powerMode === 'duty_cycle'
        ? cat.currentMa * 0.25
        : cat.currentMa;
    return acc + ma;
  }, 0);

  return (
    <div className="ui-modal-layer fixed inset-0 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white">لوحة الطاقة والاستهلاك (Energy Dashboard)</h2>
              <p className="text-[11px] text-slate-400">
                إجمالي الاستهلاك الحالي: <span className="ltr-term text-emerald-300 font-bold">{Math.round(totalMa)} mA</span>
                <span className="mr-2 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 text-[10px]">
                  تبسيط محاكاة: سرعة تفريغ البطارية مسرّعة للتجربة
                </span>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2 text-xs">
          {nodes.map((n) => {
            const cat = CATALOG[n.kind];
            const ma =
              n.powerMode === 'sleep' && cat.sleepCurrentMa !== undefined
                ? cat.sleepCurrentMa
                : n.powerMode === 'duty_cycle'
                ? Math.round(cat.currentMa * 0.25)
                : cat.currentMa;
            return (
              <div
                key={n.id}
                className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <div className="font-semibold text-white">{n.label}</div>
                  <div className="text-[10px] text-slate-400">{cat.powerSourceDescAr}</div>
                </div>
                <div className="flex items-center gap-3 ltr-term">
                  <span className="text-sky-300">{cat.voltageV}V</span>
                  <span className={ma < 0 ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
                    {ma < 0 ? `+${Math.abs(ma)} mA شحن` : `${ma} mA`}
                  </span>
                  <span className="flex items-center gap-1 text-slate-200">
                    {n.charging && <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />}
                    {Math.round(n.batteryPct)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
