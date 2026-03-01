import React, { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

export default function Lightbox({ srcs, index, onClose, onChange }) {
  if (!srcs || srcs.length === 0) return null;

  function isVideoSrc(src) {
    if (!src) return false;
    const ext = src.split('.').pop().split('?')[0].toLowerCase();
    return ['mp4', 'webm'].includes(ext);
  }

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape')      onClose();
      if (e.key === 'ArrowRight')  onChange((index + 1) % srcs.length);
      if (e.key === 'ArrowLeft')   onChange((index - 1 + srcs.length) % srcs.length);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, srcs]);

  const currentSrc = srcs[index];
  const isVid = isVideoSrc(currentSrc);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in" onClick={onClose}>
      <div className="relative flex items-center gap-4 max-w-[92vw] max-h-[90vh]" onClick={e => e.stopPropagation()}>

        {srcs.length > 1 && (
          <button
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors duration-200 shrink-0"
            onClick={() => onChange((index - 1 + srcs.length) % srcs.length)}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        <div className="relative">
          {isVid ? (
            <video
              key={currentSrc}
              src={currentSrc}
              controls
              autoPlay
              className="max-h-[85vh] max-w-[80vw] rounded-xl shadow-2xl"
            />
          ) : (
            <img
              src={currentSrc}
              alt="Screenshot"
              className="max-h-[85vh] max-w-[80vw] rounded-xl shadow-2xl object-contain"
            />
          )}
          {srcs.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs font-medium px-3 py-1 rounded-full backdrop-blur-sm">
              {index + 1} / {srcs.length}
            </div>
          )}
        </div>

        {srcs.length > 1 && (
          <button
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors duration-200 shrink-0"
            onClick={() => onChange((index + 1) % srcs.length)}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      <button
        onClick={onClose}
        className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors duration-200"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );
}