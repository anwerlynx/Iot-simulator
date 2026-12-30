import React, { useState } from 'react';
import { CATALOG, TRAY_KINDS } from '../data/catalog';
import { getImage } from '../data/images';
import type { ComponentKind } from '../types/sim';

interface ComponentTrayProps {
  pendingPlaceKind: ComponentKind | null;
  onPickKind: (kind: ComponentKind | null) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'الكل' },
  { id: 'sensor', label: 'حساسات' },
  { id: 'controller', label: 'بوردات' },
  { id: 'network', label: 'شبكة' },
  { id: 'actuator', label: 'مشغّلات' },
  { id: 'power', label: 'طاقة' },
  { id: 'cloud', label: 'سحابة/موبايل' },
  { id: 'security', label: 'أمان' },
] as const;

export const ComponentTray: React.FC<ComponentTrayProps> = ({
  pendingPlaceKind,
  onPickKind,
}) => {
  const [catFilter, setCatFilter] = useState<(typeof CATEGORIES)[number]['id']>('all');

  const items = TRAY_KINDS.map((k) => CATALOG[k]).filter(
    (item) => catFilter === 'all' || item.category === catFilter
  );

  return (
    <div className="glass-panel rounded-2xl p-2 flex flex-col gap-1.5 w-full max-w-5xl mx-auto">
      {/* Category pills */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar px-1">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCatFilter(c.id)}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0 transition ${
              catFilter === c.id
                ? 'bg-sky-500 text-white'
                : 'bg-white/5 text-slate-300 hover:bg-white/15'
            }`}
          >
            {c.label}
          </button>
        ))}
        {pendingPlaceKind && (
          <span className="mr-auto text-[11px] text-amber-300 px-2 shrink-0">
            دوس على الأرض للوضع — كليك يمين للإلغاء
          </span>
        )}
      </div>

      {/* Horizontal scrollable tray with realistic photos */}
      <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {items.map((item) => {
          const isPicked = pendingPlaceKind === item.kind;
          const imgSrc = getImage(item.imageKey);
          return (
            <button
              key={item.kind}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/iot-kind', item.kind);
                onPickKind(null);
              }}
              onClick={() => onPickKind(isPicked ? null : item.kind)}
              title={item.oneLineAr}
              className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border shrink-0 text-right transition-all cursor-grab active:cursor-grabbing ${
                isPicked
                  ? 'bg-sky-500/30 border-sky-400 ring-2 ring-sky-400/50'
                  : 'bg-white/5 border-white/10 hover:bg-white/15'
              }`}
            >
              <img
                src={imgSrc}
                alt={item.enTerm}
                className="w-10 h-10 rounded-lg object-cover bg-slate-800 shrink-0 border border-white/10"
              />
              <div className="leading-tight w-[135px] min-w-0 text-right">
                <div className="text-xs font-semibold text-white truncate">
                  {item.arName}
                </div>
                <div className="text-[10px] text-sky-300 truncate ltr-term block w-full text-left">
                  {item.enTerm}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
