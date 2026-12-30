import React, { useState } from 'react';
import { ChevronRight, ChevronLeft, GripVertical } from 'lucide-react';
import { CATALOG, TRAY_KINDS } from '../data/catalog';
import { getImage } from '../data/images';
import type { ComponentKind } from '../types/sim';

interface ComponentTrayProps {
  pendingPlaceKind: ComponentKind | null;
  isLight: boolean;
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
  isLight,
  onPickKind,
}) => {
  const [catFilter, setCatFilter] = useState<(typeof CATEGORIES)[number]['id']>('all');
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  const items = TRAY_KINDS.map((k) => CATALOG[k]).filter(
    (item) => catFilter === 'all' || item.category === catFilter
  );

  const panelCls = isLight ? 'glass-panel-light text-slate-900' : 'glass-panel text-slate-100';

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className={`${panelCls} rounded-2xl px-3 py-2.5 flex items-center gap-1.5 text-sm font-bold shadow-lg`}
      >
        <ChevronRight className="w-4 h-4" />
        القطع
      </button>
    );
  }

  return (
    <div className={`${panelCls} rounded-2xl p-2.5 flex flex-col gap-2 w-60 max-h-[68vh] shadow-xl`}>
      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-bold">مكتبة القطع</span>
        <button
          onClick={() => setCollapsed(true)}
          className={`p-1 rounded-lg ${isLight ? 'hover:bg-slate-200' : 'hover:bg-white/10'}`}
          title="طي القائمة"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Category pills */}
      <div className="flex flex-wrap gap-1">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCatFilter(c.id)}
            className={`px-2 py-0.5 rounded-full text-xs font-semibold transition ${
              catFilter === c.id
                ? 'bg-sky-600 text-white'
                : isLight
                ? 'bg-slate-200/80 text-slate-700 hover:bg-slate-300'
                : 'bg-white/10 text-slate-300 hover:bg-white/20'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {pendingPlaceKind && (
        <div className="text-xs font-medium text-amber-600 bg-amber-100/90 px-2 py-1 rounded-lg">
          دوس على الأرض للوضع — كليك يمين للإلغاء
        </div>
      )}

      {/* Large clean cards: Photo + Arabic Name ONLY (no duplicated truncated English) */}
      <div className="overflow-y-auto space-y-1.5 pl-0.5">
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
              className={`w-full flex items-center gap-2.5 p-2 rounded-xl border text-right transition cursor-grab active:cursor-grabbing ${
                isPicked
                  ? 'bg-sky-500/20 border-sky-500 ring-2 ring-sky-400/50'
                  : isLight
                  ? 'bg-white/80 border-slate-200 hover:bg-white'
                  : 'bg-white/5 border-white/10 hover:bg-white/15'
              }`}
            >
              <GripVertical className="w-3.5 h-3.5 opacity-40 shrink-0" />
              <img
                src={imgSrc}
                alt={item.enTerm}
                className="w-10 h-10 rounded-lg object-cover bg-slate-200 shrink-0 border border-black/10"
              />
              <span className="text-sm font-semibold leading-snug flex-1">
                {item.arName}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
