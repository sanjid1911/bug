import React from 'react';
import { X, AlertTriangle, AlertCircle, ArrowDown } from 'lucide-react';

const PRIORITIES = [
  { val: 'High',   label: 'High',   icon: AlertTriangle, color: 'text-red-500',   bg: 'bg-red-50 border-red-200 hover:bg-red-100'    },
  { val: 'Medium', label: 'Medium', icon: AlertCircle,   color: 'text-amber-500', bg: 'bg-amber-50 border-amber-200 hover:bg-amber-100' },
  { val: 'Low',    label: 'Low',    icon: ArrowDown,     color: 'text-blue-500',  bg: 'bg-blue-50 border-blue-200 hover:bg-blue-100'  },
];

export default function PriorityModal({ bug, onClose, onSave }) {
  if (!bug) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[340px] animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">Change Priority</h2>
          <button type="button" onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors duration-150">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-gray-400 mb-3 truncate">{bug.title}</p>
          <div className="space-y-2">
            {PRIORITIES.map(p => {
              const Icon = p.icon;
              const active = bug.priority === p.val;
              return (
                <button
                  key={p.val}
                  onClick={() => onSave(p.val)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200 ${p.bg} ${
                    active ? 'ring-2 ring-[#8A6642]/30 border-[#8A6642] shadow-sm' : ''
                  }`}
                >
                  <Icon className={`w-4 h-4 ${p.color}`} />
                  <span className="text-gray-700">{p.label}</span>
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
