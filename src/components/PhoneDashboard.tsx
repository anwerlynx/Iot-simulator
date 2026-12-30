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
  const hasIntruder =
    nodes.some((n) => n.kind === 'intruder') && gateways.some((g) => !g.authEnabled);

  const connectedToPhone = journey.completeEndToEnd && !internetCut;
  const firstSensor = sensors[0];

  const jsonPayload = firstSensor
    ? JSON.stringify({
        device: firstSensor.id,
        val: Math.round(firstSensor.readingValue),
        bat: Math.round(firstSensor.batteryPct),
      })
    : '{}';

  return (
    <div className="ui-modal-layer fixed inset-0 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-[2rem] bg-white text-slate-900 border-4 border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        {/* Phone Header */}
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-sky-400" />
            <span className="text-base font-bold">تطبيق الموبايل</span>
          </div>
          <div className="flex items-center gap-2">
            {connectedToPhone ? (
              <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                <Wifi className="w-4 h-4" /> متصل بالسحابة
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs text-amber-400 font-semibold">
                <WifiOff className="w-4 h-4" /> غير متصل
              </span>
            )}
            <button onClick={onClose} className="p-1 rounded-full bg-white/10 text-slate-300 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3 text-sm">
          {!connectedToPhone && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900">
              <div className="font-bold">القراءة لم تصل السحابة بعد</div>
              <div className="text-xs mt-1">{journey.stopReasonAr}</div>
            </div>
          )}

          {hasIntruder && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <span className="text-xs font-semibold">تنبيه أمان: جهاز دخيل يحاول الوصول للشبكة!</span>
            </div>
          )}

          {/* Live Sensor Readings (never "--") */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-500">القراءات الحية</div>
            {sensors.length === 0 ? (
              <div className="text-slate-500 p-2">لا توجد حساسات في المشهد.</div>
            ) : (
              sensors.map((s) => {
                const isAlert = s.readingValue < s.threshold && s.kind === 'soil_sensor';
                return (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{s.label}</div>
                      <div className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
                        <Battery className="w-3.5 h-3.5" /> {Math.round(s.batteryPct)}%
                        <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                          {connectedToPhone ? 'سحابة' : 'قياس محلي'}
                        </span>
                      </div>
                    </div>
                    <div className="text-left">
                      <div
                        className={`text-lg font-bold ltr-term ${
                          isAlert ? 'text-amber-600' : 'text-emerald-600'
                        }`}
                      >
                        {Math.round(s.readingValue)}%
                      </div>
                      {isAlert && <div className="text-xs text-amber-700 font-semibold">تحتاج ري!</div>}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Actuator Controls */}
          {actuators.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-500">التحكم في المشغّلات</div>
              {actuators.map((act) => (
                <button
                  key={act.id}
                  disabled={!connectedToPhone}
                  onClick={() => onToggleActuator(act.id)}
                  className={`w-full p-3 rounded-xl border flex items-center justify-between transition font-semibold ${
                    !connectedToPhone
                      ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      : act.actuatorOn
                      ? 'bg-emerald-600 border-emerald-700 text-white'
                      : 'bg-white border-slate-300 text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {act.kind === 'valve' || act.kind === 'pump' ? (
                      <Droplets className="w-4 h-4" />
                    ) : (
                      <Power className="w-4 h-4" />
                    )}
                    {act.label}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs bg-black/15">
                    {act.actuatorOn ? 'شغال (ON)' : 'مقفول (OFF)'}
                  </span>
                </button>
              ))}
            </div>
          )}

          {connectedToPhone && (
            <div className="p-3 rounded-xl bg-slate-900 text-white space-y-1">
              <div className="text-xs text-sky-400 font-semibold ltr-term">MQTT: iot/telemetry/live</div>
              <pre className="text-xs text-emerald-300 ltr-term overflow-x-auto">{jsonPayload}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
