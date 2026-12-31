import React from 'react';
import { X, ExternalLink } from 'lucide-react';
import { MODEL_CREDITS } from '../data/credits';

interface CreditsModalProps {
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" dir="rtl">
      <div className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl bg-[var(--panel-bg)] border border-[var(--panel-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--panel-border)]">
          <div>
            <h2 className="text-base font-extrabold">تراخيص النماذج ثلاثية الأبعاد (CC Attribution)</h2>
            <p className="text-xs opacity-70 mt-0.5">
              النماذج المستخدمة من Sketchfab مرخصة تحت رخصة المشاع الإبداعي CC BY 4.0
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl hover:bg-black/10">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-4 space-y-2 text-xs">
          {MODEL_CREDITS.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-black/5 border border-[var(--panel-border)]"
            >
              <div className="min-w-0">
                <div className="font-bold truncate">{c.title}</div>
                <div className="opacity-70 truncate">
                  بواسطة: {c.author} · <span className="uppercase">{c.category}</span>
                </div>
              </div>
              <a
                href={c.url}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-500 font-bold hover:bg-sky-500/25"
              >
                Sketchfab <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
