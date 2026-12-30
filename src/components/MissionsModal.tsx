import React from 'react';
import { Award, CheckCircle2, Circle, X } from 'lucide-react';
import type { MissionDef } from '../types/sim';

interface MissionsModalProps {
  missions: MissionDef[];
  completedIds: string[];
  sandboxMode: boolean;
  onToggleSandbox: () => void;
  onClose: () => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  missions,
  completedIds,
  sandboxMode,
  onToggleSandbox,
  onClose,
}) => {
  const totalPts = missions.reduce(
    (sum, m) => sum + (completedIds.includes(m.id) ? m.points : 0),
    0
  );

  return (
    <div className="ui-modal-layer fixed inset-0 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white">المهام والتحديات العملية</h2>
              <p className="text-[11px] text-slate-300">
                نقاطك: <span className="ltr-term text-amber-300 font-bold">{totalPts}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleSandbox}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                sandboxMode
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-white/5 border-white/15 text-slate-300'
              }`}
            >
              {sandboxMode ? 'وضع اللعب الحر: شغال' : 'تفعيل اللعب الحر (Sandbox)'}
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg bg-white/10 text-slate-300">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto space-y-3 text-xs">
          {missions.map((m) => {
            const done = completedIds.includes(m.id);
            return (
              <div
                key={m.id}
                className={`p-3 rounded-xl border space-y-2 ${
                  done
                    ? 'bg-emerald-500/15 border-emerald-400/40'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <div>
                      <div className="font-bold text-white">{m.titleAr}</div>
                      <div className="text-[10px] text-sky-300 ltr-term">{m.enTerm}</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold ltr-term">
                    +{m.points}
                  </span>
                </div>
                <p className="text-slate-200">{m.goalAr}</p>
                <ol className="list-decimal list-inside space-y-0.5 text-slate-300 text-[11px]">
                  {m.stepsAr.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
