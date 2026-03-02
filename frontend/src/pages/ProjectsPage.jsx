import React, { useEffect, useState, useMemo } from 'react';
import { authFetch } from '../api/authFetch';
import { FolderOpen, Bug, CheckCircle2, AlertTriangle, Clock, TrendingUp, Users, XCircle } from 'lucide-react';

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
function truncate(str, max) {
  if (!str) return '—';
  return str.length > max ? str.slice(0, max) + '…' : str;
}

/* ── Stat Card ── */
function StatCard({ icon: Icon, label, value, color, delay, active, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-300 p-5 flex items-center gap-4 animate-slide-up group cursor-pointer ${
        active ? 'border-[#8A6642] ring-2 ring-[#8A6642]/20' : 'border-gray-100'
      }`}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color} transition-transform duration-300 group-hover:scale-110`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
      </div>
    </div>
  );
}

export default function ProjectsPage({ onOpenProject, onNavigate, currentUser }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('');  // '' | 'total' | 'active' | 'overdue' | 'closed'

  useEffect(() => {
    loadProjects();
  }, []);

  async function loadProjects() {
    setLoading(true);
    try {
      const { data } = await authFetch('/projects');
      setProjects(data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  const canCreate = currentUser?.role === 'admin' || currentUser?.role === 'Project Manager';

  /* ── Filtered projects ── */
  const filtered = useMemo(() => {
    let list = projects;

    // Apply stat card filter
    if (activeFilter === 'active') {
      const now = new Date();
      list = list.filter(p => new Date(p.projectEndDate) >= now && p.status !== 'Completed');
    } else if (activeFilter === 'overdue') {
      const now = new Date();
      list = list.filter(p => new Date(p.projectEndDate) < now && p.status !== 'Completed');
    } else if (activeFilter === 'closed') {
      list = list.filter(p => p.status === 'Completed');
    }
    // 'total' shows all, so no filter needed

    // Apply search
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(p =>
        p.projectTitle?.toLowerCase().includes(q) ||
        (p.assignedEmployee || []).some(e => e.toLowerCase().includes(q))
      );
    }

    return list;
  }, [projects, searchQuery, activeFilter]);

  /* ── Stats ── */
  const stats = useMemo(() => {
    const total = projects.length;
    const now = new Date();
    const active = projects.filter(p => {
      const end = new Date(p.projectEndDate);
      return end >= now && p.status !== 'Completed';
    }).length;
    const overdue = projects.filter(p => {
      const end = new Date(p.projectEndDate);
      return end < now && p.status !== 'Completed';
    }).length;
    const closed = projects.filter(p => p.status === 'Completed').length;
    return { total, active, overdue, closed };
  }, [projects]);

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="flex flex-col items-center gap-3 animate-fade-in">
        <div className="relative">
          <div className="w-12 h-12 border-3 border-gray-200 border-t-[#8A6642] rounded-full animate-spin" style={{ borderWidth: '3px' }} />
        </div>
        <p className="text-sm text-gray-400 font-medium">Loading projects…</p>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            Projects
            <span className="text-xs font-semibold bg-[#8A6642] text-white px-2.5 py-1 rounded-full">
              {filtered.length} project{filtered.length !== 1 ? 's' : ''}
            </span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">Manage and track your QA projects</p>
        </div>

        {/* Search */}
        <div className="max-w-xs w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search projects…"
            className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10 transition-all duration-200"
          />
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={FolderOpen} label="Total Projects" value={stats.total}
          color="bg-blue-50 text-blue-600" delay={0}
          active={activeFilter === 'total'}
          onClick={() => setActiveFilter(f => f === 'total' ? '' : 'total')} />
        <StatCard icon={TrendingUp} label="Active" value={stats.active}
          color="bg-green-50 text-green-600" delay={80}
          active={activeFilter === 'active'}
          onClick={() => setActiveFilter(f => f === 'active' ? '' : 'active')} />
        <StatCard icon={AlertTriangle} label="Past Due" value={stats.overdue}
          color="bg-amber-50 text-amber-600" delay={160}
          active={activeFilter === 'overdue'}
          onClick={() => setActiveFilter(f => f === 'overdue' ? '' : 'overdue')} />
        <StatCard icon={CheckCircle2} label="Closed" value={stats.closed}
          color="bg-gray-100 text-gray-500" delay={240}
          active={activeFilter === 'closed'}
          onClick={() => setActiveFilter(f => f === 'closed' ? '' : 'closed')} />
      </div>

      {/* ── Project Cards ── */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 animate-fade-in">
          <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FolderOpen className="w-10 h-10 text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-600 mb-1">
            {searchQuery ? 'No projects match your search' : 'No projects yet'}
          </h3>
          <p className="text-sm text-gray-400">
            {canCreate && !searchQuery ? 'Click + New Project to get started.' : ''}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((p, idx) => {
            const isOverdue = new Date(p.projectEndDate) < new Date() && p.status !== 'Completed';
            return (
              <div
                key={p._id}
                onClick={() => onOpenProject(p)}
                className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden group animate-slide-up"
                style={{ animationDelay: `${idx * 60}ms`, animationFillMode: 'both' }}
              >
                {/* Top accent bar */}
                <div className={`h-1 ${isOverdue ? 'bg-gradient-to-r from-amber-400 to-red-400' : 'bg-gradient-to-r from-[#8A6642] to-[#c9a87c]'}`} />

                <div className="p-5">
                  {/* Project # */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-gray-400">Project #{p.projectId}</span>
                    {isOverdue && (
                      <span className="text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Overdue
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-bold text-gray-800 mb-3 group-hover:text-[#8A6642] transition-colors duration-200">
                    {truncate(p.projectTitle, 35)}
                  </h3>

                  {/* Employees */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {(p.assignedEmployee || []).slice(0, 4).map(e => (
                      <span key={e} className="text-xs font-medium bg-[#8A6642]/8 text-[#8A6642] border border-[#8A6642]/10 px-2.5 py-1 rounded-full">
                        {e}
                      </span>
                    ))}
                    {(p.assignedEmployee || []).length > 4 && (
                      <span className="text-xs font-medium bg-gray-100 text-gray-500 px-2.5 py-1 rounded-full">
                        +{(p.assignedEmployee || []).length - 4}
                      </span>
                    )}
                  </div>

                  {/* Date */}
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{formatDate(p.projectStartDate)} → {formatDate(p.projectEndDate)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}