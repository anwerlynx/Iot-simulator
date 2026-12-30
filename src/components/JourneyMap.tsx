import React from 'react';
import { CheckCircle2, CircleDot, AlertCircle } from 'lucide-react';
import type { JourneyResult } from '../types/sim';

interface JourneyMapProps {
  journey: JourneyResult;
}

export const JourneyMap: React.FC<JourneyMapProps> = ({ journey }) => {
  return (
    <div className="glass-panel rounded-2xl px-3 py-2 flex flex-col gap-1.5 w-full max-w-4xl mx-auto">
      {/* Stages row */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {journey.stages.map((st, idx) => {
          const isReached = st.reached;
          return (
            <React.Fragment key={st.id}>
              <div
                className={`flex items-center gap-1.5 px-2 py-1 rounded-xl text-[11px] shrink-0 border transition-all ${
                  isReached
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                {isReached ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <CircleDot className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                )}
                <div className="leading-tight">
                  <div className="font-semibold">{st.arLabel}</div>
                  <div className="text-[9px] opacity-80 ltr-term">{st.enTerm}</div>
                </div>
              </div>
              {idx < journey.stages.length - 1 && (
                <span className="text-slate-500 text-xs shrink-0 select-none">←</span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Exact stop reason */}
      <div className="flex items-center gap-1.5 text-xs text-slate-200 px-1">
        <AlertCircle
          className={`w-3.5 h-3.5 shrink-0 ${
            journey.completeEndToEnd ? 'text-emerald-400' : 'text-amber-400'
          }`}
        />
        <span className="truncate sm:whitespace-normal">{journey.stopReasonAr}</span>
      </div>
    </div>
  );
};
