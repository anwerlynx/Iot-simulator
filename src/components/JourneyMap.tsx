import React from 'react';
import { CheckCircle2, CircleDot, AlertCircle } from 'lucide-react';
import type { JourneyResult } from '../types/sim';

interface JourneyMapProps {
  journey: JourneyResult;
  isLight: boolean;
}

export const JourneyMap: React.FC<JourneyMapProps> = ({ journey, isLight }) => {
  const panelCls = isLight ? 'glass-panel-light text-slate-900' : 'glass-panel text-slate-100';

  return (
    <div className={`${panelCls} rounded-2xl px-3.5 py-2 flex flex-col gap-1.5 w-full max-w-5xl mx-auto`}>
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {journey.stages.map((st, idx) => {
          const isReached = st.reached;
          return (
            <React.Fragment key={st.id}>
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold shrink-0 border transition-all ${
                  isReached
                    ? isLight
                      ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                      : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : isLight
                    ? 'bg-slate-100 border-slate-300 text-slate-600'
                    : 'bg-white/5 border-white/10 text-slate-400'
                }`}
              >
                {isReached ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <CircleDot className="w-4 h-4 opacity-50 shrink-0" />
                )}
                <span>{st.arLabel}</span>
                <span className="text-[11px] opacity-75 ltr-term">({st.enTerm})</span>
              </div>
              {idx < journey.stages.length - 1 && (
                <span className="opacity-50 text-sm font-bold shrink-0 select-none">←</span>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 text-sm font-medium px-1">
        <AlertCircle
          className={`w-4 h-4 shrink-0 ${
            journey.completeEndToEnd ? 'text-emerald-600' : 'text-amber-500'
          }`}
        />
        <span>{journey.stopReasonAr}</span>
      </div>
    </div>
  );
};
