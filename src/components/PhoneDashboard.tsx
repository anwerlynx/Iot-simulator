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
  const connectedSet = new Set(journey.connectedSensorIds);
  const connectedActuators = new Set(journey.connectedActuatorIds);
  const connectedToPhone = journey.completeEndToEnd && !internetCut && connectedSet.size > 0;

  // ONLY show sensors that are actually connected all the way to the phone!
  const connectedSensors = connectedToPhone
    ? nodes.filter((n) => CATALOG[n.kind].isSensor && connectedSet.has(n.id))
    : [];
  const disconnectedSensors = nodes.filter(
    (n) => CATALOG[n.kind].isSensor && (!connectedToPhone || !connectedSet.has(n.id))
  );

  const actuators = nodes.filter((n) => CATALOG[n.kind].isActuator);
  const gateways = nodes.filter((n) => CATALOG[n.kind].isGateway);
  const hasIntruder =
    nodes.some((n) => n.kind === 'intruder') && gateways.some((g) => !g.authEnabled);

  const firstSensor = connectedSensors[0];
  const jsonPayload = firstSensor
    ? JSON.stringify({
        device: firstSensor.id,
        val: Math.round(firstSensor.readingValue),
        bat: Math.round(firstSensor.batteryPct),
      })
    : '';

  return (
    <div className="ui-modal-layer fixed top-20 left-3 sm:left-4 w-[calc(100vw-24px)] sm:w-88 max-h-[78vh] rounded-2xl bg-white text-slate-900 border border-slate-300 shadow-2xl overflow-hidden flex flex-col">
      <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-sky-400" />
          <span className="text-base font-bold">تطبيق الموبايل</span>
        </div>
        <div className="flex items-center gap-2">
          {connectedToPhone ? (
            <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold">
              <Wifi className="w-4 h-4" /> متصل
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

      <div className="p-4 overflow-y-auto space-y-3 text-sm">
        {!connectedToPhone && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900">
            <div className="font-bold">لسه موصلتش قراءة</div>
            <div className="text-xs mt-1">{journey.stopReasonAr}</div>
          </div>
        )}

        {hasIntruder && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span className="text-xs font-semibold">تنبيه أمان: جهاز دخيل يحاول الوصول للشبكة!</span>
          </div>
        )}

        {connectedSensors.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-500">القراءات الواصلة للموبايل (MQTT)</div>
            {connectedSensors.map((s) => {
              const isAlert = s.readingValue < s.threshold && s.kind === 'soil_sensor';
              return (
                <div
                  key={s.id}
                  className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between"
                >
                  <div>
                    <div className="font-bold text-slate-900">{s.label}</div>
                    <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                      <Battery className="w-3.5 h-3.5" /> {Math.round(s.batteryPct)}%
                    </div>
                  </div>
                  <div className="text-left">
                    <div className={`text-lg font-bold ltr-term ${isAlert ? 'text-amber-600' : 'text-emerald-700'}`}>
                      {Math.round(s.readingValue)}%
                    </div>
                    {isAlert && <div className="text-xs text-amber-700 font-semibold">تحتاج ري!</div>}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {disconnectedSensors.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-400">حساسات لم تصل الموبايل بعد</div>
            {disconnectedSensors.map((s) => (
              <div
                key={s.id}
                className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-between text-xs text-slate-500"
              >
                <span>{s.label}</span>
                <span>غير متصل</span>
              </div>
            ))}
          </div>
        )}

        {actuators.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-500">التحكم في المشغّلات</div>
            {actuators.map((act) => {
              const canControl = connectedToPhone && connectedActuators.has(act.id);
              return (
                <button
                  key={act.id}
                  disabled={!canControl}
                  onClick={() => onToggleActuator(act.id)}
                  className={`w-full p-3 rounded-xl border flex items-center justify-between transition font-semibold ${
                    !canControl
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
                    {!canControl ? 'غير متصل' : act.actuatorOn ? 'شغال (ON)' : 'مقفول (OFF)'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {connectedToPhone && jsonPayload && (
          <div className="p-3 rounded-xl bg-slate-900 text-white space-y-1">
            <div className="text-xs text-sky-400 font-semibold ltr-term">MQTT: iot/telemetry/live</div>
            <pre className="text-xs text-emerald-300 ltr-term overflow-x-auto">{jsonPayload}</pre>
          </div>
        )}
      </div>
    </div>
  );
};
