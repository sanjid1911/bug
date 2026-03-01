import React, { useState } from 'react';
import { X, Shield, FolderPlus, Edit3, Trash2, Save } from 'lucide-react';

export default function PermissionsModal({ user, onClose, onSave }) {
  const p = user?.permissions || {};
  const [canCreate, setCanCreate] = useState(p.canCreateProject !== false);
  const [canEdit,   setCanEdit]   = useState(p.canEditBug       !== false);
  const [canDelete, setCanDelete] = useState(p.canDeleteBug     !== false);
  const [loading,   setLoading]   = useState(false);

  async function handleSave() {
    setLoading(true);
    try {
      await onSave({ canCreateProject: canCreate, canEditBug: canEdit, canDeleteBug: canDelete });
      onClose();
    } finally { setLoading(false); }
  }

  const perms = [
    { label: 'Create Projects', desc: 'Can create new projects', icon: FolderPlus, val: canCreate, set: setCanCreate, color: 'text-emerald-500' },
    { label: 'Edit Bugs',       desc: 'Can edit existing bugs',  icon: Edit3,      val: canEdit,   set: setCanEdit,   color: 'text-blue-500' },
    { label: 'Delete Bugs',     desc: 'Can delete bug reports',  icon: Trash2,     val: canDelete, set: setCanDelete, color: 'text-red-400' },
  ];

  if (!user) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[440px] animate-slide-up" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#8A6642]/10 flex items-center justify-center">
              <Shield className="w-4 h-4 text-[#8A6642]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-800">Permissions</h2>
              <p className="text-[11px] text-gray-400">{user.name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors duration-150">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Permission toggles */}
        <div className="px-6 py-5 space-y-3">
          {perms.map(item => {
            const Icon = item.icon;
            return (
              <label key={item.label} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-200 ${
                item.val ? 'border-[#8A6642]/20 bg-[#8A6642]/5' : 'border-gray-100 bg-gray-50 hover:bg-gray-100'
              }`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${item.val ? 'bg-white shadow-sm' : 'bg-gray-200/60'}`}>
                  <Icon className={`w-4 h-4 ${item.val ? item.color : 'text-gray-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${item.val ? 'text-gray-800' : 'text-gray-500'}`}>{item.label}</p>
                  <p className="text-[11px] text-gray-400">{item.desc}</p>
                </div>
                <div className="relative">
                  <input type="checkbox" checked={item.val} onChange={e => item.set(e.target.checked)} className="sr-only peer" />
                  <div className="w-9 h-5 bg-gray-300 rounded-full peer-checked:bg-[#8A6642] transition-colors duration-200"></div>
                  <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow peer-checked:translate-x-4 transition-transform duration-200"></div>
                </div>
              </label>
            );
          })}
        </div>

        {/* Actions */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center gap-3">
          <button
            onClick={handleSave}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8A6642] text-white text-sm font-semibold rounded-lg hover:bg-[#a97b50] disabled:opacity-60 transition-all duration-200 shadow-sm"
          >
            <Save className="w-4 h-4" />
            {loading ? 'Saving…' : 'Save'}
          </button>
          <button onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-gray-500 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors duration-200">Cancel</button>
        </div>
      </div>
    </div>
  );
}