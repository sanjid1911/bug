import React, { useState, useEffect, useCallback, useRef } from 'react';
import ImageUpload from './ImageUpload.jsx';
import Lightbox   from './Lightbox.jsx';
import { X, Bug, Save, Plus, Bold, Italic, Underline as UnderlineIcon, List, ListOrdered } from 'lucide-react';

const MAX_IMAGES = 10;

export default function BugModal({ bug, employees, onClose, onSave, versions }) {
  const isEdit = !!bug;

  const [title,       setTitle]       = useState(bug?.title       || '');
  const [description, setDescription] = useState(bug?.description || '');
  const [section,     setSection]     = useState(bug?.section     || '');
  const [status,      setStatus]      = useState(bug?.status      || 'Open');
  const [priority,    setPriority]    = useState(bug?.priority    || 'Medium');
  const [severity,    setSeverity]    = useState(bug?.severity    || 'MEDIUM');
  const [assignedTo,  setAssignedTo]  = useState(bug?.assignedTo  || '');
  const [comment,     setComment]     = useState(bug?.comment     || '');
  const [version,     setVersion]     = useState(bug?.version     || '');
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState('');
  const [createAnother, setCreateAnother] = useState(false);
  const [editAnother,   setEditAnother]   = useState(false);
  const [descLength, setDescLength] = useState((bug?.description || '').replace(/<[^>]*>/g, '').length);

  const descRef = useRef(null);

  // Set initial content once on mount (avoids dangerouslySetInnerHTML re-render issues)
  useEffect(() => {
    if (descRef.current && (bug?.description || '')) {
      descRef.current.innerHTML = bug.description;
    }
  }, []);

  const [queue,         setQueue]         = useState([]);
  const [removedPaths,  setRemovedPaths]  = useState([]);
  const [lbOpen,        setLbOpen]        = useState(false);
  const [lbIdx,         setLbIdx]         = useState(0);

  useEffect(() => {
    if (!bug) return;
    const existing = bug.resources?.length ? bug.resources : (bug.resource ? [bug.resource] : []);
    setQueue(existing.map(p => ({
      id:   'ex-' + p.replace(/[^a-z0-9]/gi, '-'),
      src:  '/' + p,
      file: null,
      type: 'existing',
      path: p,
    })));
  }, [bug]);

  const addFile = useCallback((file) => {
    const isImage = file?.type.startsWith('image/');
    const isVideo = file?.type.startsWith('video/');
    if (!isImage && !isVideo) return;
    setQueue(prev => {
      if (prev.length >= MAX_IMAGES) return prev;
      const id = 'new-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      if (isImage) {
        const reader = new FileReader();
        reader.onload = ev => {
          setQueue(q => q.map(i => i.id === id ? { ...i, src: ev.target.result } : i));
        };
        reader.readAsDataURL(file);
      } else {
        // For videos, create object URL
        const url = URL.createObjectURL(file);
        setTimeout(() => {
          setQueue(q => q.map(i => i.id === id ? { ...i, src: url } : i));
        }, 0);
      }
      return [...prev, { id, src: '', file, type: 'new', mediaType: isVideo ? 'video' : 'image' }];
    });
  }, []);

  function removeImage(id) {
    const item = queue.find(i => i.id === id);
    if (item?.type === 'existing') setRemovedPaths(p => [...p, item.path]);
    setQueue(q => q.filter(i => i.id !== id));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const fd = new FormData();
      fd.append('title',       title.trim());
      fd.append('description', descRef.current ? descRef.current.innerHTML.trim() : '');
      fd.append('section',     section.trim());
      fd.append('status',      status);
      fd.append('priority',    priority);
      fd.append('severity',    severity);
      fd.append('assignedTo',  assignedTo);
      fd.append('comment',     comment.trim());
      if (version) fd.append('version', version);
      queue.filter(i => i.type === 'new' && i.file).forEach(i => fd.append('resources', i.file));
      if (isEdit && removedPaths.length) fd.append('removeImages', JSON.stringify(removedPaths));
      const keepOpen = isEdit ? editAnother : createAnother;
      await onSave(fd, keepOpen);
      if (keepOpen && !isEdit) {
        setTitle(''); setDescription(''); setSection(''); setStatus('Open');
        setPriority('Medium'); setSeverity('MEDIUM'); setAssignedTo('');
        setComment(''); setVersion(''); setQueue([]); setRemovedPaths([]);
        if (descRef.current) descRef.current.innerHTML = '';
        setDescLength(0);
      }
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  const lbSrcs = queue.map(i => i.src).filter(Boolean);

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-[5vh] px-4 bg-black/40 backdrop-blur-sm animate-fade-in">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-[600px] max-h-[88vh] overflow-y-auto animate-slide-up"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#8A6642]/10 flex items-center justify-center">
                <Bug className="w-4 h-4 text-[#8A6642]" />
              </div>
              <h2 className="text-base font-bold text-gray-800">{isEdit ? `Edit Bug #${bug.bugId}` : 'New Bug Report'}</h2>
            </div>
            <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors duration-150">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-6 py-5">
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-4 animate-fade-in">{error}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-group">
                <label>Bug Title <span className="required">*</span></label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Login button unresponsive" required />
              </div>

              <div className="form-group">
                <label>Description</label>
                <div className="border border-gray-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-[#8A6642]/30 focus-within:border-[#8A6642]">
                  <div className="flex items-center gap-0.5 px-2 py-1.5 bg-gray-50 border-b border-gray-200">
                    {[
                      { cmd: 'bold',          icon: Bold },
                      { cmd: 'italic',        icon: Italic },
                      { cmd: 'underline',     icon: UnderlineIcon },
                      { cmd: 'insertUnorderedList', icon: List },
                      { cmd: 'insertOrderedList',   icon: ListOrdered },
                    ].map(({ cmd, icon: Icon }) => (
                      <button
                        key={cmd}
                        type="button"
                        onMouseDown={e => { e.preventDefault(); document.execCommand(cmd, false, null); }}
                        className="w-7 h-7 flex items-center justify-center rounded hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-colors"
                        title={cmd}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                  <div
                    ref={descRef}
                    contentEditable
                    suppressContentEditableWarning
                    className="px-3 py-2 min-h-[80px] max-h-[200px] overflow-y-auto text-sm outline-none"
                    onInput={() => {
                      const text = descRef.current?.innerText || '';
                      setDescLength(text.length);
                    }}
                    data-placeholder="Steps to reproduce, expected vs actual…"
                  />
                </div>
                <small className="block text-right text-xs text-gray-400 mt-1">{descLength} / 1000</small>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Section</label>
                  <input type="text" maxLength={60} value={section} onChange={e => setSection(e.target.value)} placeholder="e.g. Login, Dashboard…" />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value)}>
                    <option>Open</option><option>In Progress</option><option>Fixed</option><option>Closed</option><option value="Re_Open">Re-Open</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Priority</label>
                  <select value={priority} onChange={e => setPriority(e.target.value)}>
                    <option>High</option><option>Medium</option><option>Low</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Severity</label>
                  <select value={severity} onChange={e => setSeverity(e.target.value)}>
                    <option value="HIGH">HIGH</option><option value="MEDIUM">MEDIUM</option><option value="LOW">LOW</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Assigned To</label>
                  <select value={assignedTo} onChange={e => setAssignedTo(e.target.value)}>
                    <option value="">Unassigned</option>
                    {(employees || []).map(emp => <option key={emp}>{emp}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Version</label>
                  <select value={version} onChange={e => setVersion(e.target.value)}>
                    <option value="">No Version</option>
                    {(versions || []).map(v => <option key={v._id} value={v._id}>{v.versionName}</option>)}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Comment / Notes</label>
                <textarea rows={2} maxLength={500} value={comment} onChange={e => setComment(e.target.value)} placeholder="Additional notes or comments…" />
                <small className="block text-right text-xs text-gray-400 mt-1">{comment.length} / 500</small>
              </div>

              <ImageUpload
                queue={queue}
                onAdd={addFile}
                onRemove={removeImage}
                onThumbClick={idx => { setLbIdx(idx); setLbOpen(true); }}
                modalOpen={true}
              />

              <div className="flex flex-col gap-3 pt-3 border-t border-gray-100">
                {!isEdit && (
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={createAnother}
                      onChange={e => setCreateAnother(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-[#8A6642] focus:ring-[#8A6642]"
                    />
                    <span className="text-sm text-gray-600">Create another</span>
                  </label>
                )}
                {isEdit && (
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editAnother}
                      onChange={e => setEditAnother(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-[#8A6642] focus:ring-[#8A6642]"
                    />
                    <span className="text-sm text-gray-600">Edit another</span>
                  </label>
                )}
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8A6642] text-white text-sm font-semibold rounded-lg hover:bg-[#a97b50] disabled:opacity-60 transition-all duration-200 shadow-sm"
                  >
                    {isEdit ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {loading ? 'Saving…' : (isEdit ? 'Update Bug' : 'Create')}
                  </button>
                  <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-medium text-gray-500 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors duration-200">Cancel</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {lbOpen && (
        <Lightbox
          srcs={lbSrcs}
          index={lbIdx}
          onClose={() => setLbOpen(false)}
          onChange={setLbIdx}
        />
      )}
    </>
  );
}