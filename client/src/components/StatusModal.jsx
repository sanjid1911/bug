import React from 'react';
import { X, Circle, Loader, CheckCircle, XCircle, RotateCcw } from 'lucide-react';

const STATUSES = [
  { val: 'Open',        label: 'Open',        icon: Circle,      color: 'text-blue-500',   bg: 'bg-blue-50 border-blue-200 hover:bg-blue-100'  },
  { val: 'In Progress', label: 'In Progress',  icon: Loader,      color: 'text-amber-500',  bg: 'bg-amber-50 border-amber-200 hover:bg-amber-100' },
  { val: 'Fixed',       label: 'Fixed',        icon: CheckCircle, color: 'text-emerald-500', bg: 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100' },
  { val: 'Closed',      label: 'Closed',       icon: XCircle,     color: 'text-gray-400',   bg: 'bg-gray-50 border-gray-200 hover:bg-gray-100' },
  { val: 'Re_Open',     label: 'Re-Open',      icon: RotateCcw,   color: 'text-orange-500', bg: 'bg-orange-50 border-orange-200 hover:bg-orange-100' },
];

export default function StatusModal({ bug, onClose, onSave }) {
  if (!bug) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[340px] animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">Change Status</h2>
          <button type="button" onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors duration-150">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-gray-400 mb-3 truncate">{bug.title}</p>
          <div className="space-y-2">
            {STATUSES.map(s => {
              const Icon = s.icon;
              const active = bug.status === s.val;
              return (
                <button
                  key={s.val}
                  onClick={() => onSave(s.val)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200 ${s.bg} ${
                    active ? 'ring-2 ring-[#8A6642]/30 border-[#8A6642] shadow-sm' : ''
                  }`}
                >
                  <Icon className={`w-4 h-4 ${s.color}`} />
                  <span className="text-gray-700">{s.label}</span>
                  {active && <span className="ml-auto text-[10px] font-semibold text-[#8A6642] bg-[#8A6642]/10 px-2 py-0.5 rounded-full">Current</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}