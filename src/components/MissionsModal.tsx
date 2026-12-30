import React from 'react';
import { Award, CheckCircle2, Circle, X } from 'lucide-react';
import type { JourneyResult, MissionDef } from '../types/sim';

interface MissionsModalProps {
  missions: MissionDef[];
  completedIds: string[];
  journey: JourneyResult;
  sandboxMode: boolean;
  onToggleSandbox: () => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  missions,
  completedIds,
  journey,
  sandboxMode,
  onToggleSandbox,
  onClose,
}) => {
  const reachedCount = journey.stages.filter((s) => s.reached).length;
  const partialBonus = reachedCount * 10;
  const missionPts = missions.reduce(
    (sum, m) => sum + (completedIds.includes(m.id) ? m.points : 0),
    0
  );
  const totalPts = missionPts + partialBonus;

  return (
    <div className="ui-modal-layer fixed top-20 left-3 sm:left-4 w-[calc(100vw-24px)] sm:w-96 max-h-[78vh] rounded-2xl bg-white text-slate-900 border border-slate-300 shadow-2xl overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" />
          <div>
            <h2 className="text-base font-bold text-slate-900">المهام والتقدم</h2>
            <p className="text-xs text-slate-600">
              نقاطك: <span className="ltr-term text-amber-600 font-bold">{totalPts}</span>
              <span className="mr-2 text-[11px] text-emerald-700">
                (تقدم السلسلة: {reachedCount}/{journey.stages.length})
              </span>
            </p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 overflow-y-auto space-y-3 text-sm">
        <button
          onClick={onToggleSandbox}
          className={`w-full py-2 px-3 rounded-xl text-xs font-bold border transition ${
            sandboxMode
              ? 'bg-emerald-600 border-emerald-700 text-white'
              : 'bg-slate-100 border-slate-300 text-slate-700'
          }`}
        >
          {sandboxMode ? 'وضع اللعب الحر (Sandbox): شغال' : 'تفعيل اللعب الحر (Sandbox)'}
        </button>

        {missions.map((m, idx) => {
          const done = completedIds.includes(m.id);
          const pct = done ? 100 : idx === 0 ? Math.round((reachedCount / 6) * 100) : 0;
          return (
            <div
              key={m.id}
              className={`p-3 rounded-xl border space-y-2 ${
                done ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <div>
                    <div className="font-bold text-slate-900">{m.titleAr}</div>
                    <div className="text-xs text-sky-700 ltr-term">{m.enTerm}</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-xs ltr-term">
                  +{m.points}
                </span>
              </div>

              {pct > 0 && !done && (
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-500 transition-all" style={{ width: `${Math.min(95, pct)}%` }} />
                </div>
              )}

              <p className="text-xs text-slate-700">{m.goalAr}</p>
              <ol className="list-decimal list-inside space-y-0.5 text-slate-600 text-xs">
                {m.stepsAr.map((st, i) => (
                  <li key={i}>{st}</li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>
    </div>
  );
};
