import React, { useRef, useEffect } from 'react';
import { Upload, Clipboard, X } from 'lucide-react';

export default function ImageUpload({ queue, onAdd, onRemove, onThumbClick, modalOpen }) {
  const fileInputRef = useRef();
  const pasteZoneRef = useRef();

  useEffect(() => {
    function handlePaste(e) {
      if (!modalOpen) return;
      const item = [...e.clipboardData.items].find(i => i.type.startsWith('image/') || i.type.startsWith('video/'));
      if (item) {
        const f   = item.getAsFile();
        const ext = f.type.split('/')[1] || 'png';
        onAdd(new File([f], 'paste-' + Date.now() + '.' + ext, { type: f.type }));
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [modalOpen, onAdd]);

  function handleFileChange(e) {
    [...e.target.files].forEach(onAdd);
    e.target.value = '';
  }

  function handleDrop(e) {
    e.preventDefault();
    pasteZoneRef.current?.classList.remove('ring-2', 'ring-[#8A6642]/30');
    [...e.dataTransfer.files].forEach(f => {
      if (f.type.startsWith('image/') || f.type.startsWith('video/')) onAdd(f);
    });
  }

  function isVideo(item) {
    if (item.mediaType === 'video') return true;
    if (item.path) {
      const ext = item.path.split('.').pop().toLowerCase();
      return ['mp4', 'webm'].includes(ext);
    }
    if (item.src && item.src.startsWith('blob:')) return item.mediaType === 'video';
    return false;
  }

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">
        Attachments <span className="font-normal text-gray-400">(up to 10)</span>
      </label>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-600 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors duration-150"
        >
          <Upload className="w-3.5 h-3.5" /> Upload
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/mp4,video/webm"
          multiple
          hidden
          onChange={handleFileChange}
        />

        <div
          ref={pasteZoneRef}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs text-gray-400 border-2 border-dashed border-gray-200 rounded-lg cursor-pointer hover:border-[#8A6642]/30 hover:text-[#8A6642] transition-all duration-200"
          tabIndex={0}
          onDragOver={e => { e.preventDefault(); pasteZoneRef.current.classList.add('ring-2', 'ring-[#8A6642]/30'); }}
          onDragLeave={() => pasteZoneRef.current.classList.remove('ring-2', 'ring-[#8A6642]/30')}
          onDrop={handleDrop}
        >
          <Clipboard className="w-3.5 h-3.5" /> Paste or drag here
        </div>
      </div>

      {queue.length > 0 && (
        <div className="flex gap-2 flex-wrap mt-2">
          {queue.map((item, idx) => (
            <div key={item.id} className="relative group w-16 h-16 rounded-lg overflow-hidden border border-gray-200 shadow-sm">
              {isVideo(item) ? (
                <div
                  className="w-full h-full bg-gray-900 flex items-center justify-center cursor-pointer"
                  onClick={() => onThumbClick(idx)}
                >
                  <span className="text-white text-lg">▶</span>
                </div>
              ) : (
                <img
                  className="w-full h-full object-cover cursor-pointer transition-transform duration-200 group-hover:scale-105"
                  src={item.src}
                  alt="preview"
                  onClick={() => onThumbClick(idx)}
                />
              )}
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                title="Remove"
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow"
              >
                <X className="w-3 h-3" />
              </button>
              {item.type === 'existing' && (
                <span className="absolute bottom-0 inset-x-0 bg-black/50 text-white text-[9px] text-center py-0.5">saved</span>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] text-gray-400">Max 50 MB each · JPG / PNG / GIF / WebP / MP4 / WebM</p>
    </div>
  );
}