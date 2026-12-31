import React from 'react';
import { BatteryCharging, X, Zap } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import type { SimLink, SimNode } from '../types/sim';

interface EnergyDashboardProps {
  nodes: SimNode[];
  links: SimLink[];
  connectedActuatorIds: string[];
  onClose: () => void;
}

const MAINS_KINDS = new Set(['gateway', 'street_pole', 'smart_bulb', 'thermostat', 'cell_tower', 'raspberry_pi']);

export const EnergyDashboard: React.FC<EnergyDashboardProps> = ({
  nodes,
  links,
  connectedActuatorIds,
  onClose,
}) => {
  // Exclude cloud & phone from local site power budget
  const localNodes = nodes.filter((n) => !CATALOG[n.kind].isCloud && !CATALOG[n.kind].isPhone);
  const connectedActSet = new Set(connectedActuatorIds);

  const hasSolarOrBatteryPower = (nodeId: string): boolean =>
    links.some((l) => {
      if (l.linkType !== 'wired_power' || !l.active) return false;
      const otherId = l.fromId === nodeId ? l.toId : l.toId === nodeId ? l.fromId : null;
      if (!otherId) return false;
      const other = nodes.find((x) => x.id === otherId);
      return other ? other.kind === 'battery' || other.kind === 'solar_panel' : false;
    });

  const getNodeWatts = (n: SimNode): number => {
    if (!n.hasPower || n.isFailed) return 0;
    const cat = CATALOG[n.kind];
    if (cat.isActuator && (!n.actuatorOn || !connectedActSet.has(n.id))) {
      return 0;
    }
    const ma =
      n.powerMode === 'sleep' && cat.sleepCurrentMa !== undefined
        ? cat.sleepCurrentMa
        : n.powerMode === 'duty_cycle'
        ? cat.currentMa * 0.25
        : cat.currentMa;
    return cat.voltageV * (ma / 1000);
  };

  const totalWatts = localNodes.reduce((acc, n) => {
    const w = getNodeWatts(n);
    return n.kind === 'solar_panel' ? acc : acc + Math.max(0, w);
  }, 0);

  return (
    <div className="ui-modal-layer fixed top-20 left-3 sm:left-4 w-[calc(100vw-24px)] sm:w-88 max-h-[75vh] rounded-2xl bg-white text-slate-900 border border-slate-300 shadow-2xl overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-500" />
          <div>
            <h2 className="text-base font-bold text-slate-900">لوحة الطاقة (بالوات)</h2>
            <p className="text-xs text-slate-600">
              الإجمالي: <span className="ltr-term text-emerald-700 font-bold">{totalWatts.toFixed(2)} W</span>
              <span className="mr-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-semibold">
                تبسيط محاكاة
              </span>
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 overflow-y-auto space-y-2 text-sm">
        {localNodes.map((n) => {
          const cat = CATALOG[n.kind];
          const watts = getNodeWatts(n);
          const fedByDc = hasSolarOrBatteryPower(n.id);
          const isMains = MAINS_KINDS.has(n.kind) && !fedByDc;
          const isSolar = n.kind === 'solar_panel';
          const isActOff = cat.isActuator && (!n.actuatorOn || !connectedActSet.has(n.id));

          return (
            <div
              key={n.id}
              className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-900 truncate">{n.label}</div>
                <div className="text-xs text-slate-500 truncate">
                  {isActOff
                    ? !connectedActSet.has(n.id)
                      ? 'غير متصل (0 W)'
                      : 'مقفول (0 W)'
                    : fedByDc
                    ? 'تغذية شمسية / بطارية DC'
                    : cat.powerSourceDescAr}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ltr-term text-xs font-bold">
                <span className="text-sky-700">{cat.voltageV}V</span>
                <span className={isSolar ? 'text-emerald-600' : 'text-amber-700'}>
                  {isSolar ? `+${watts.toFixed(2)} W` : `${watts.toFixed(2)} W`}
                </span>
                {isMains ? (
                  <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[11px]">Mains</span>
                ) : !isSolar ? (
                  <span className="flex items-center gap-1 text-slate-700">
                    {n.charging && <BatteryCharging className="w-3.5 h-3.5 text-emerald-600" />}
                    {Math.round(n.batteryPct)}%
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}

        <div className="p-2.5 rounded-xl bg-slate-100 text-xs text-slate-600 text-center">
          السحابة (Cloud) والموبايل (Phone) خارج ميزانية طاقة الموقع المحلي.
        </div>
      </div>
    </div>
  );
};
