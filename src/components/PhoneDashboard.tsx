import React from 'react';
import { Smartphone, X, Wifi, WifiOff, Droplets, Power, AlertTriangle, Battery } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import type { JourneyResult, SimNode } from '../types/sim';

interface PhoneDashboardProps {
  nodes: SimNode[];
  journey: JourneyResult;
  internetCut: boolean;
  onToggleActuator: (id: string) => void;
  onClose: () => void;
}

export const PhoneDashboard: React.FC<PhoneDashboardProps> = ({
  nodes,
  journey,
  internetCut,
  onToggleActuator,
  onClose,
}) => {
  const sensors = nodes.filter((n) => CATALOG[n.kind].isSensor);
  const actuators = nodes.filter((n) => CATALOG[n.kind].isActuator);
  const gateways = nodes.filter((n) => CATALOG[n.kind].isGateway);
  const hasIntruder = nodes.some((n) => n.kind === 'intruder') &&
    gateways.some((g) => !g.authEnabled);

  const connectedToPhone = journey.completeEndToEnd && !internetCut;
  const firstSensor = sensors[0];

  const jsonPayload = firstSensor
    ? JSON.stringify(
        {
          device: firstSensor.id,
          val: Math.round(firstSensor.readingValue),
          bat: Math.round(firstSensor.batteryPct),
        },
        null,
        0
      )
    : '{}';

  return (
    <div className="ui-modal-layer fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-[2rem] bg-slate-900 border-4 border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Phone Notch Header */}
        <div className="bg-slate-800 px-4 py-3 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-sky-400" />
            <span className="text-sm font-bold text-white">تطبيق الموبايل</span>
          </div>
          <div className="flex items-center gap-2">
            {connectedToPhone ? (
              <span className="flex items-center gap-1 text-[11px] text-emerald-400">
                <Wifi className="w-3.5 h-3.5" /> متصل
              </span>
            ) : (
              <span className="flex items-center gap-1 text-[11px] text-red-400">
                <WifiOff className="w-3.5 h-3.5" /> غير متصل
              </span>
            )}
            <button onClick={onClose} className="p-1 rounded-full bg-white/10 text-slate-300">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3 text-xs">
          {!connectedToPhone && (
            <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200">
              <div className="font-bold mb-0.5">القراءات مش واصلة للموبايل لسه</div>
              <div className="text-[11px] opacity-90">{journey.stopReasonAr}</div>
            </div>
          )}

          {hasIntruder && (
            <div className="p-2.5 rounded-xl bg-red-500/20 border border-red-400/40 text-red-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>تنبيه أمان: جهاز دخيل يحاول الوصول للشبكة!</span>
            </div>
          )}

          {/* Live Sensor Readings */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-400">القراءات الحية (MQTT Subscribe)</div>
            {sensors.length === 0 ? (
              <div className="text-slate-500 p-2">مفيش حساسات في المشهد.</div>
            ) : (
              sensors.map((s) => {
                const isAlert = s.readingValue < s.threshold && s.kind === 'soil_sensor';
                return (
                  <div
                    key={s.id}
                    className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-white">{s.label}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Battery className="w-3 h-3" /> {Math.round(s.batteryPct)}%
                      </div>
                    </div>
                    <div className="text-left">
                      <div
                        className={`text-base font-bold ltr-term ${
                          !connectedToPhone
                            ? 'text-slate-500'
                            : isAlert
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {connectedToPhone ? `${Math.round(s.readingValue)}%` : '--'}
                      </div>
                      {connectedToPhone && isAlert && (
                        <div className="text-[10px] text-amber-300">تحتاج ري!</div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Actuator Controls */}
          {actuators.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-slate-400">التحكم في المشغّلات (Actuators)</div>
              {actuators.map((act) => (
                <button
                  key={act.id}
                  disabled={!connectedToPhone}
                  onClick={() => onToggleActuator(act.id)}
                  className={`w-full p-2.5 rounded-xl border flex items-center justify-between transition ${
                    !connectedToPhone
                      ? 'bg-white/5 border-white/5 text-slate-500 cursor-not-allowed'
                      : act.actuatorOn
                      ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
                      : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
                  }`}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    {act.kind === 'valve' || act.kind === 'pump' ? (
                      <Droplets className="w-4 h-4 text-sky-400" />
                    ) : (
                      <Power className="w-4 h-4 text-amber-400" />
                    )}
                    {act.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-black/30">
                    {act.actuatorOn ? 'شغال (ON)' : 'مقفول (OFF)'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* MQTT JSON Preview */}
          {connectedToPhone && (
            <div className="p-2.5 rounded-xl bg-slate-950 border border-white/10 space-y-1">
              <div className="text-[10px] text-sky-400 font-semibold ltr-term">
                MQTT Topic: iot/telemetry/live
              </div>
              <pre className="text-[10px] text-emerald-300 ltr-term overflow-x-auto">
                {jsonPayload}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
