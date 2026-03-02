import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { authFetch } from '../api/authFetch';
import BugModal from '../components/BugModal.jsx';
import StatusModal from '../components/StatusModal.jsx';
import PriorityModal from '../components/PriorityModal.jsx';
import Lightbox from '../components/Lightbox.jsx';
import { ArrowLeft, Bug, CheckCircle2, AlertCircle, Clock, Filter, RotateCcw, Plus, Users, Calendar, ChevronDown, X, Eye, Crown, Layers, Tag, Edit3, Trash2, Paperclip, AlertTriangle, Loader2, Search } from 'lucide-react';

function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function stripHtml(html) {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
function truncate(str, max) {
    if (!str) return '—';
    return str.length > max ? str.slice(0, max) + '…' : str;
}
function StatusBadge({ v }) {
    return <span className={`badge badge-${v.replace(/\s+/g, '-')}`}>{v}</span>;
}

/* ── Mini Stat ── */
function MiniStat({ icon: Icon, label, value, color, delay }) {
  return (
    <div
      className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3 animate-slide-up"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-xl font-bold text-gray-800">{value}</p>
        <p className="text-xs text-gray-400 font-medium">{label}</p>
      </div>
    </div>
  );
}

export default function ProjectDetailPage({ project, currentUser, onNavigate }) {
    const [bugs, setBugs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);

    // Modal state
    const [bugModal, setBugModal] = useState(null);  // null | 'add' | bug-object
    const [statusBug, setStatusBug] = useState(null);  // bug object for status modal
    const [lightbox, setLightbox] = useState(null);  // { srcs, idx }
    const [viewBug, setViewBug] = useState(null);    // bug object for detail view
    const [priorityBug, setPriorityBug] = useState(null); // bug object for priority modal

    // Filters
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [filterPriority, setFilterPriority] = useState('');
    const [filterAssigned, setFilterAssigned] = useState('');
    const [filterVersion, setFilterVersion] = useState('');
    const [filterSection, setFilterSection] = useState('');
    const [showFilters, setShowFilters] = useState(false);

    // Sections from DB
    const [sections, setSections] = useState([]);

    // Confirm delete modal
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    const employees = [...(project?.teamLeaders || []), ...(project?.assignedEmployee || [])];
    const teamLeaders = project?.teamLeaders || [];
    const teamEmployees = project?.assignedEmployee || [];

    const userRole = currentUser?.role;
    const isAdmin  = userRole === 'admin';
    const isQA     = userRole === 'QA';
    const isDev    = userRole === 'Developer';
    const isPM     = userRole === 'Project Manager';

    const canCreate = isQA || isAdmin;
    const canChangeStatus = isDev || isAdmin || isQA;
    const canChangePriority = isPM || isAdmin || isQA;
    const canEdit   = isAdmin || isQA;
    const canDelete = isAdmin || isQA;

    // Versions
    const [versions, setVersions] = useState([]);
    const [showVersionForm, setShowVersionForm] = useState(false);
    const [newVersionName, setNewVersionName] = useState('');

    useEffect(() => { loadBugs(); loadVersions(); loadSections(); }, [project]);

    // Auto-reload bugs when version filter changes
    useEffect(() => { if (project) loadBugs(); }, [filterVersion]);

    // Auto-search: debounce 400ms so typing doesn't hammer the server
    const filterTouched = useRef(false);
    useEffect(() => {
        if (!filterTouched.current) { filterTouched.current = true; return; }
        const t = setTimeout(loadBugs, 400);
        return () => clearTimeout(t);
    }, [search, filterStatus, filterPriority, filterAssigned, filterSection]);

    async function loadVersions() {
      try {
        const { data } = await authFetch(`/projects/${project._id}/versions`);
        setVersions(data || []);
      } catch {}
    }

    async function loadSections() {
      try {
        const { data } = await authFetch(`/projects/${project._id}/bugs/sections`);
        setSections(data || []);
      } catch {}
    }

    async function handleAddVersion() {
      if (!newVersionName.trim()) return;
      try {
        await authFetch(`/projects/${project._id}/versions`, {
          method: 'POST',
          body: JSON.stringify({ versionName: newVersionName.trim() }),
        });
        setNewVersionName('');
        setShowVersionForm(false);
        loadVersions();
        showToast('Version created!', 'success');
      } catch (e) { showToast(e.message, 'error'); }
    }

    function showToast(msg, type = 'info') {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    }

    async function loadBugs() {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            if (filterStatus) params.set('status', filterStatus);
            if (filterPriority) params.set('priority', filterPriority);
            if (filterAssigned) params.set('assignedTo', filterAssigned);
            if (filterVersion) params.set('version', filterVersion);
            if (filterSection) params.set('section', filterSection);
            const { data } = await authFetch(`/projects/${project._id}/bugs?${params}`);
            setBugs(data || []);
            return data || [];
        } catch (e) { showToast(e.message, 'error'); return []; }
        finally { setLoading(false); }
    }

    async function handleSaveBug(formData, keepOpen) {
        const isEdit = bugModal !== 'add';
        const currentIndex = isEdit ? bugs.findIndex(b => b._id === bugModal._id) : -1;
        const url = isEdit
            ? `/projects/${project._id}/bugs/${bugModal._id}`
            : `/projects/${project._id}/bugs`;
        await authFetch(url, { method: isEdit ? 'PATCH' : 'POST', body: formData });
        showToast(isEdit ? 'Bug updated!' : 'Bug added!', 'success');
        const freshBugs = await loadBugs();
        loadSections();
        if (keepOpen && isEdit) {
            const nextBug = freshBugs[currentIndex + 1];
            if (nextBug) {
                setBugModal(nextBug);
            } else {
                setBugModal(null);
                showToast('No more bugs to edit.', 'info');
            }
        } else if (!keepOpen) {
            setBugModal(null);
        }
    }

    async function handleStatusSave(newStatus) {
        try {
            await authFetch(`/projects/${project._id}/bugs/${statusBug._id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: newStatus }),
            });
            showToast('Status updated to ' + newStatus, 'success');
            setStatusBug(null);
            loadBugs();
        } catch (e) { showToast(e.message, 'error'); }
    }

    async function handlePrioritySave(newPriority) {
        try {
            await authFetch(`/projects/${project._id}/bugs/${priorityBug._id}/priority`, {
                method: 'PATCH',
                body: JSON.stringify({ priority: newPriority }),
            });
            showToast('Priority updated to ' + newPriority, 'success');
            setPriorityBug(null);
            loadBugs();
        } catch (e) { showToast(e.message, 'error'); }
    }

    async function handleDelete(bug) {
        setDeleteTarget(bug);
    }

    async function confirmDelete() {
        if (!deleteTarget) return;
        setDeleteLoading(true);
        try {
            await authFetch(`/projects/${project._id}/bugs/${deleteTarget._id}`, { method: 'DELETE' });
            showToast('Bug deleted.', 'success');
            setDeleteTarget(null);
            loadBugs();
            loadSections();
        } catch (e) { showToast(e.message, 'error'); }
        finally { setDeleteLoading(false); }
    }

    function openLightbox(srcs, idx) { setLightbox({ srcs, idx }); }

    /* ── Bug stats ── */
    const bugStats = useMemo(() => {
      const open = bugs.filter(b => b.status === 'Open').length;
      const inProgress = bugs.filter(b => b.status === 'In Progress').length;
      const fixed = bugs.filter(b => b.status === 'Fixed').length;
      const closed = bugs.filter(b => b.status === 'Closed').length;
      const reOpen = bugs.filter(b => b.status === 'Re_Open').length;
      const highP = bugs.filter(b => b.priority === 'High').length;
      return { total: bugs.length, open, inProgress, fixed, closed, reOpen, highP };
    }, [bugs]);

    return (
        <div className="max-w-[1400px] mx-auto">
            {/* Toast */}
            {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

            {/* ── Back + Project Header ── */}
            <div className="animate-fade-in mb-6">
              <button
                onClick={() => onNavigate('projects')}
                className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-[#8A6642] transition-colors duration-200 mb-3 group"
              >
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                Back to Projects
              </button>

              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="text-xl font-bold text-gray-800 mb-1">{project.projectTitle}</h1>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-400">
                    <span className="flex items-center gap-1">
                      <span className="font-medium text-gray-500">#{project.projectId}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(project.projectStartDate)} → {formatDate(project.projectEndDate)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {teamLeaders.map(e => (
                    <span key={'l-'+e} className="text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Crown className="w-3 h-3" /> {e}
                    </span>
                  ))}
                  {teamEmployees.map(e => (
                    <span key={'e-'+e} className="text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full flex items-center gap-1">
                      <Users className="w-3 h-3" /> {e}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Bug Stats ── */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 mb-6">
              <MiniStat icon={Bug} label="Total" value={bugStats.total} color="bg-blue-50 text-blue-600" delay={0} />
              <MiniStat icon={AlertCircle} label="Open" value={bugStats.open} color="bg-red-50 text-red-500" delay={50} />
              <MiniStat icon={Clock} label="In Progress" value={bugStats.inProgress} color="bg-amber-50 text-amber-600" delay={100} />
              <MiniStat icon={CheckCircle2} label="Fixed" value={bugStats.fixed} color="bg-green-50 text-green-600" delay={150} />
              <MiniStat icon={CheckCircle2} label="Closed" value={bugStats.closed} color="bg-gray-100 text-gray-500" delay={200} />
              <MiniStat icon={RotateCcw} label="Re-Opened" value={bugStats.reOpen} color="bg-orange-50 text-orange-500" delay={250} />
              <MiniStat icon={AlertCircle} label="High Priority" value={bugStats.highP} color="bg-rose-50 text-rose-600" delay={300} />
            </div>

            {/* ── Version Management ── */}
            {versions.length > 0 || canEdit ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm mb-5 animate-fade-in" style={{ animationDelay: '80ms', animationFillMode: 'both' }}>
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#8A6642]" /> Versions
                </h3>
                {canEdit && (
                  <button
                    onClick={() => setShowVersionForm(v => !v)}
                    className="text-xs font-medium text-[#8A6642] hover:text-[#a97b50] transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add
                  </button>
                )}
              </div>
              {showVersionForm && (
                <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2 animate-fade-in">
                  <input
                    type="text"
                    value={newVersionName}
                    onChange={e => setNewVersionName(e.target.value)}
                    placeholder="e.g. v1.0, v2.1-beta"
                    className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg outline-none focus:border-[#8A6642]"
                    onKeyDown={e => e.key === 'Enter' && handleAddVersion()}
                  />
                  <button onClick={handleAddVersion} className="px-3 py-1.5 text-xs font-medium bg-[#8A6642] text-white rounded-lg hover:bg-[#a97b50]">Create</button>
                  <button onClick={() => setShowVersionForm(false)} className="px-3 py-1.5 text-xs text-gray-400 hover:text-gray-600">Cancel</button>
                </div>
              )}
              {versions.length > 0 && (
                <div className="px-4 py-2 flex flex-wrap gap-2">
                  {versions.map(v => (
                    <button
                      key={v._id}
                      onClick={() => {
                        setFilterVersion(prev => prev === v._id ? '' : v._id);
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer transition-all duration-200 ${
                        filterVersion === v._id
                          ? 'bg-[#8A6642] text-white border border-[#8A6642] ring-2 ring-[#8A6642]/20'
                          : v.status === 'Active' ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                          : v.status === 'Released' ? 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                          : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      <Tag className="w-3 h-3" /> {v.versionName}
                      {filterVersion === v._id && <X className="w-3 h-3 ml-0.5" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            ) : null}

            {/* ── Filter Bar ── */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm mb-5 animate-fade-in" style={{ animationDelay: '100ms', animationFillMode: 'both' }}>
              <div className="flex flex-col gap-2 p-3">
                {/* Row 1: Search */}
                <div className="relative w-full">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="w-4 h-4 text-gray-400" />
                  </div>
                  <input
                    placeholder="Search bugs by title, section, assignee…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10 transition-all"
                  />
                </div>
                {/* Row 2: Dropdowns + Buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                  <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
                    className="flex-1 min-w-[120px] px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] bg-white">
                      <option value="">All Statuses</option>
                      <option>Open</option><option>In Progress</option><option>Fixed</option><option>Closed</option><option value="Re_Open">Re-Open</option>
                  </select>
                  <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}
                    className="flex-1 min-w-[120px] px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] bg-white">
                      <option value="">All Priorities</option>
                      <option>High</option><option>Medium</option><option>Low</option>
                  </select>
                  <select value={filterAssigned} onChange={e => setFilterAssigned(e.target.value)}
                    className="flex-1 min-w-[120px] px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] bg-white">
                      <option value="">All Assignees</option>
                      {employees.map(e => <option key={e}>{e}</option>)}
                  </select>
                  {sections.length > 0 && (
                    <select value={filterSection} onChange={e => setFilterSection(e.target.value)}
                      className="flex-1 min-w-[120px] px-2.5 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] bg-white">
                        <option value="">All Sections</option>
                        {sections.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  )}
                  <button onClick={loadBugs}
                    className="px-4 py-1.5 bg-[#8A6642] text-white text-sm font-medium rounded-lg hover:bg-[#a97b50] transition-colors duration-200 flex items-center gap-1 flex-shrink-0">
                    <Filter className="w-3.5 h-3.5" /> Apply
                  </button>
                  <button onClick={() => {
                      setSearch(''); setFilterStatus(''); setFilterPriority(''); setFilterAssigned(''); setFilterVersion(''); setFilterSection('');
                      setTimeout(loadBugs, 0);
                  }}
                    className="px-4 py-1.5 text-gray-500 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors duration-200 flex items-center gap-1 flex-shrink-0">
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>
              </div>
            </div>

            {/* Bug table */}
            {loading ? (
                <div className="flex items-center justify-center h-48">
                  <div className="flex flex-col items-center gap-3 animate-fade-in">
                    <div className="w-10 h-10 border-3 border-gray-200 border-t-[#8A6642] rounded-full animate-spin" style={{ borderWidth: '3px' }} />
                    <p className="text-sm text-gray-400">Loading bugs…</p>
                  </div>
                </div>
            ) : bugs.length === 0 ? (
                <div className="text-center py-16 animate-fade-in">
                  <div className="w-16 h-16 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-8 h-8 text-green-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-600">No bugs found</h3>
                  <p className="text-sm text-gray-400 mt-1">Great job! Click + to report one.</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden animate-slide-up" style={{ animationDelay: '150ms', animationFillMode: 'both' }}>
                  <div className="overflow-x-auto">
                    <table className="bug-table">
                        <thead>
                            <tr>
                                <th>Bug #</th><th>Title</th><th>Description</th><th>Section</th>
                                <th>Version</th><th>Status</th><th>Priority</th><th>Severity</th><th>Assigned</th><th>Comment</th>
                                <th>Attachments</th><th>Created</th>
                                <th>View</th>
                                {canEdit && <th>Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {bugs.map(bug => {
                                const imgs = bug.resources?.length ? bug.resources : (bug.resource ? [bug.resource] : []);
                                const srcs = imgs.map(p => '/' + p);
                                return (
                                    <tr key={bug._id}>
                                        <td className="td-id">#{bug.bugId}</td>
                                        <td className="td-title"><strong>{truncate(bug.title, 40)}</strong></td>
                                        <td className="td-desc">{truncate(stripHtml(bug.description), 80)}</td>
                                        <td className="td-section">{truncate(bug.section, 20)}</td>
                                        <td className="td-section">
                                            {bug.version
                                                ? (versions.find(v => v._id === bug.version)?.versionName || '—')
                                                : '—'}
                                        </td>
                                        <td className="td-status">
                                            {canChangeStatus ? (
                                            <button
                                              onClick={() => setStatusBug(bug)}
                                              title="Click to change status"
                                              className="cursor-pointer hover:opacity-80 transition-opacity"
                                            >
                                              <StatusBadge v={bug.status} />
                                            </button>
                                            ) : (
                                              <StatusBadge v={bug.status} />
                                            )}
                                        </td>
                                        <td className="td-priority">
                                            {canChangePriority ? (
                                            <button
                                              onClick={() => setPriorityBug(bug)}
                                              title="Click to change priority"
                                              className="cursor-pointer hover:opacity-80 transition-opacity"
                                            >
                                              <span className={`badge badge-${bug.priority}`}>{bug.priority}</span>
                                            </button>
                                            ) : (
                                              <span className={`badge badge-${bug.priority}`}>{bug.priority}</span>
                                            )}
                                        </td>
                                        <td className="td-priority">
                                            <span className={`badge badge-severity-${(bug.severity || 'MEDIUM')}`}>{bug.severity || 'MEDIUM'}</span>
                                        </td>
                                        <td className="td-assign">{bug.assignedTo || '—'}</td>
                                        <td className="td-desc">{truncate(bug.comment, 60)}</td>

                                        {/* Attachments cell */}
                                        <td className="td-screenshot">
                                            {imgs.length === 0 ? (
                                                <span style={{ color: 'var(--text-muted)' }}>—</span>
                                            ) : (
                                                <button
                                                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-600 transition-colors"
                                                  onClick={() => openLightbox(srcs, 0)}
                                                >
                                                    <Paperclip className="w-3 h-3" /> View ({imgs.length})
                                                </button>
                                            )}
                                        </td>

                                        <td className="td-date">{formatDate(bug.createdAt)}</td>

                                        {/* View details button */}
                                        <td className="td-screenshot">
                                            <button
                                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition-colors"
                                              onClick={() => setViewBug(bug)}
                                              title="View full details"
                                            >
                                              <Eye className="w-3 h-3" /> View
                                            </button>
                                        </td>

                                {canEdit && (
                                            <td className="td-actions">
                                                <div className="flex items-center gap-1.5">
                                                  <button
                                                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition-colors"
                                                    onClick={() => setBugModal(bug)}
                                                    title="Edit"
                                                  >
                                                    <Edit3 className="w-3 h-3" /> Edit
                                                  </button>
                                                  <button
                                                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
                                                    onClick={() => handleDelete(bug)}
                                                    title="Delete"
                                                  >
                                                    <Trash2 className="w-3 h-3" /> Delete
                                                  </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                  </div>
                </div>
            )}

            {/* FAB — only QA and admin can add bugs */}
            {canCreate && (
            <button
              className="fixed bottom-8 right-8 w-14 h-14 rounded-full bg-gradient-to-br from-[#8A6642] to-[#a97b50] text-white text-2xl border-none cursor-pointer shadow-lg shadow-[#8A6642]/30 hover:shadow-xl hover:shadow-[#8A6642]/40 hover:scale-110 transition-all duration-300 z-40 flex items-center justify-center"
              onClick={() => setBugModal('add')}
              title="Add Bug"
            >
              <Plus className="w-6 h-6" />
            </button>
            )}

            {/* Bug add/edit modal */}
            {bugModal && (
                <BugModal
                    bug={bugModal === 'add' ? null : bugModal}
                    employees={employees}
                    versions={versions}
                    onClose={() => setBugModal(null)}
                    onSave={handleSaveBug}
                />
            )}

            {/* Status modal */}
            {statusBug && (
                <StatusModal
                    bug={statusBug}
                    onClose={() => setStatusBug(null)}
                    onSave={handleStatusSave}
                />
            )}

            {/* Priority modal */}
            {priorityBug && (
                <PriorityModal
                    bug={priorityBug}
                    onClose={() => setPriorityBug(null)}
                    onSave={handlePrioritySave}
                />
            )}

            {/* Lightbox */}
            {lightbox && (
                <Lightbox
                    srcs={lightbox.srcs}
                    index={lightbox.idx}
                    onClose={() => setLightbox(null)}
                    onChange={idx => setLightbox(l => ({ ...l, idx }))}
                />
            )}

            {/* Bug Detail View Modal */}
            {viewBug && (
                <BugDetailModal
                    bug={viewBug}
                    projectTitle={project.projectTitle}
                    versions={versions}
                    onClose={() => setViewBug(null)}
                    onOpenLightbox={(srcs, idx) => { setViewBug(null); openLightbox(srcs, idx); }}
                />
            )}

            {/* Confirm Delete Modal */}
            {deleteTarget && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={(e) => { if (e.target === e.currentTarget && !deleteLoading) setDeleteTarget(null); }}>
                    <div className="bg-white rounded-2xl w-full max-w-md p-6 animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-4 mb-4">
                            <div className="p-3 bg-red-100 rounded-full">
                                <AlertTriangle className="w-6 h-6 text-red-600" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-gray-900">Delete Bug</h3>
                                <p className="text-gray-500 text-sm">This action cannot be undone.</p>
                            </div>
                        </div>
                        <div className="p-4 bg-gray-50 rounded-lg mb-6">
                            <p className="font-medium text-gray-900">#{deleteTarget.bugId} — {deleteTarget.title}</p>
                            <p className="text-sm text-gray-500">Status: {deleteTarget.status} · Priority: {deleteTarget.priority}</p>
                        </div>
                        <p className="text-gray-600 mb-6 text-sm">Are you sure you want to delete this bug? All associated data and attachments will be permanently removed.</p>
                        <div className="flex items-center justify-end gap-3">
                            <button
                                onClick={() => setDeleteTarget(null)}
                                disabled={deleteLoading}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                disabled={deleteLoading}
                                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 text-sm font-medium"
                            >
                                {deleteLoading ? (
                                    <><Loader2 className="w-4 h-4 animate-spin" /> Deleting...</>
                                ) : (
                                    <><Trash2 className="w-4 h-4" /> Delete</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   BUG DETAIL VIEW MODAL
══════════════════════════════════════════════════════════════ */
function BugDetailModal({ bug, projectTitle, versions, onClose, onOpenLightbox }) {
    const imgs = bug.resources?.length ? bug.resources : (bug.resource ? [bug.resource] : []);
    const srcs = imgs.map(p => '/' + p);

    function DetailRow({ label, value, className = '', html = false }) {
        return (
            <div className="flex flex-col sm:flex-row sm:items-start gap-1 py-2.5 border-b border-gray-50 last:border-0">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide w-28 flex-shrink-0">{label}</span>
                {html
                    ? <div className={`text-sm text-gray-700 flex-1 min-w-0 break-words overflow-hidden rich-text ${className}`} dangerouslySetInnerHTML={{ __html: value || '—' }} />
                    : <span className={`text-sm text-gray-700 flex-1 min-w-0 break-words whitespace-pre-wrap overflow-hidden ${className}`}>{value || '—'}</span>
                }
            </div>
        );
    }

    function StatusBadgeLg({ v }) {
        const colors = {
            'Open': 'bg-blue-100 text-blue-700',
            'In Progress': 'bg-yellow-100 text-yellow-700',
            'Fixed': 'bg-green-100 text-green-700',
            'Closed': 'bg-gray-100 text-gray-600',
            'Re_Open': 'bg-orange-100 text-orange-700',
        };
        return <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${colors[v] || 'bg-gray-100 text-gray-600'}`}>{v === 'Re_Open' ? 'Re-Open' : v}</span>;
    }

    function PriorityBadgeLg({ v }) {
        const colors = { High: 'bg-red-100 text-red-700', Medium: 'bg-amber-100 text-amber-700', Low: 'bg-green-100 text-green-700' };
        return <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${colors[v] || 'bg-gray-100 text-gray-600'}`}>{v}</span>;
    }

    function SeverityBadgeLg({ v }) {
        const colors = { HIGH: 'bg-red-100 text-red-700', MEDIUM: 'bg-orange-100 text-orange-700', LOW: 'bg-green-100 text-green-700' };
        return <span className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase ${colors[v] || 'bg-gray-100 text-gray-600'}`}>{v}</span>;
    }

    function isVideoPath(p) {
        const ext = p.split('.').pop().split('?')[0].toLowerCase();
        return ['mp4', 'webm'].includes(ext);
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[5vh] px-4 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose}>
            <div
                className="bg-white rounded-2xl shadow-2xl w-full max-w-[600px] max-h-[88vh] overflow-y-auto animate-slide-up"
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
                    <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-[#8A6642]/10 flex items-center justify-center">
                            <Eye className="w-4 h-4 text-[#8A6642]" />
                        </div>
                        <h2 className="text-base font-bold text-gray-800">Bug #{bug.bugId} Details</h2>
                    </div>
                    <button type="button" onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors duration-150">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="px-6 py-5 space-y-1">
                    <DetailRow label="Project" value={projectTitle} className="font-medium" />
                    <DetailRow label="Title" value={bug.title} className="font-semibold text-gray-800" />
                    <DetailRow label="Description" value={bug.description} html />
                    <DetailRow label="Section" value={bug.section} />
                    <DetailRow label="Version" value={bug.version ? (versions.find(v => v._id === bug.version)?.versionName || '—') : '—'} />
                    <DetailRow label="Status" value={<StatusBadgeLg v={bug.status} />} />
                    <DetailRow label="Priority" value={<PriorityBadgeLg v={bug.priority} />} />
                    <DetailRow label="Severity" value={<SeverityBadgeLg v={bug.severity || 'MEDIUM'} />} />
                    <DetailRow label="Assigned To" value={bug.assignedTo} />
                    <DetailRow label="Comment" value={bug.comment} />
                    <DetailRow label="Created" value={formatDate(bug.createdAt)} />
                    <DetailRow label="Updated" value={formatDate(bug.updatedAt)} />

                    {/* Attachments */}
                    {imgs.length > 0 && (
                        <div className="pt-3">
                            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Attachments ({imgs.length})</span>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {srcs.map((src, idx) => (
                                    isVideoPath(src) ? (
                                      <div key={idx} className="w-20 h-20 bg-gray-900 rounded-lg border border-gray-200 flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
                                        onClick={() => onOpenLightbox(srcs, idx)}>
                                        <span className="text-white text-2xl">▶</span>
                                      </div>
                                    ) : (
                                      <img
                                          key={idx}
                                          src={src}
                                          alt={`Screenshot ${idx + 1}`}
                                          className="w-20 h-20 object-cover rounded-lg border border-gray-200 cursor-pointer hover:opacity-80 transition-opacity"
                                          onClick={() => onOpenLightbox(srcs, idx)}
                                      />
                                    )
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}