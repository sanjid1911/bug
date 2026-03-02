/**
 * DashboardPage.jsx
 * Visual analytics dashboard — overview of all projects, bugs, trends,
 * and team workload with interactive Recharts charts.
 */
import React, { useState, useEffect, useMemo } from 'react';
import { authFetch } from '../api/authFetch';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
  LineChart, Line, Area, AreaChart,
} from 'recharts';
import {
  Bug, FolderOpen, Users, CheckCircle2, AlertTriangle, Clock,
  TrendingUp, BarChart3, Activity, ArrowUpRight, ArrowDownRight,
  Loader2, RefreshCw, Bell, Crown, BugOff, RotateCcw, Shield, Layers, Trophy,
} from 'lucide-react';

/* ── colour palettes ───────────────────────────────────────── */
const STATUS_COLORS = {
  Open:          'rgba(239, 68, 68, 0.65)',
  'In Progress': 'rgba(245, 158, 11, 0.65)',
  Fixed:         'rgba(34, 197, 94, 0.65)',
  Closed:        'rgba(107, 114, 128, 0.55)',
  Re_Open:       'rgba(249, 115, 22, 0.65)',
};
const SEVERITY_COLORS = {
  HIGH:   'rgba(239, 68, 68, 0.65)',
  MEDIUM: 'rgba(245, 158, 11, 0.65)',
  LOW:    'rgba(34, 197, 94, 0.65)',
};
const PRIORITY_COLORS = {
  High:   'rgba(239, 68, 68, 0.65)',
  Medium: 'rgba(245, 158, 11, 0.65)',
  Low:    'rgba(59, 130, 246, 0.65)',
};
const BAR_GRADIENT = '#8A6642';

/* ── tiny helper: format date for display ──────────────────── */
function fmtDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ── custom recharts tooltip ───────────────────────────────── */
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 px-3 py-2 text-xs">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }} className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          {p.name}: <span className="font-bold">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════════════ */
export default function DashboardPage({ currentUser, onNavigate }) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [notifications, setNotifications] = useState([]);
  const [notiLoading, setNotiLoading]     = useState(false);
  const [notiViewed, setNotiViewed]       = useState(false);

  // ── New state for notification toggle & project dropdown ──
  const [showNotifications, setShowNotifications] = useState(false);
  const [projects, setProjects]                   = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);

  /* ── fetch dashboard stats (optionally filtered by project) ── */
  async function loadStats(projId) {
    try {
      setLoading(true);
      setError('');
      const url = projId ? `/dashboard/stats?projectId=${projId}` : '/dashboard/stats';
      const res = await authFetch(url);
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }

  /* ── fetch notifications ─────────────────────────────── */
  async function loadNotifications() {
    try {
      setNotiLoading(true);
      const res = await authFetch('/dashboard/notifications');
      setNotifications(res.data || []);
      setNotiViewed(true);
    } catch (err) {
      console.error('Failed to load notifications', err);
    } finally {
      setNotiLoading(false);
    }
  }

  /* ── fetch projects list for dropdown ──────────────────── */
  async function loadProjects() {
    try {
      const res = await authFetch('/projects');
      setProjects(res.data || []);
    } catch (err) {
      console.error('Failed to load projects', err);
    }
  }

  useEffect(() => { loadStats(); loadNotifications(); loadProjects(); }, []);

  /* ── handle project selection ──────────────────────────── */
  function handleProjectSelect(projId) {
    setSelectedProjectId(projId);
    setShowProjectDropdown(false);
    loadStats(projId || '');
  }

  /* ── loading / error states ─────────────────────────────── */
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 text-[#8A6642] animate-spin" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <AlertTriangle className="h-10 w-10 text-red-400" />
        <p className="text-red-500 text-sm">{error}</p>
        <button onClick={() => loadStats(selectedProjectId)} className="text-sm text-[#8A6642] hover:underline flex items-center gap-1">
          <RefreshCw className="h-3 w-3" /> Retry
        </button>
      </div>
    );
  }

  const { summary, bugsByStatus, bugsByPriority, bugsPerProject, recentBugs, recentProjects, bugTrend, topAssignees, openBugsPerProject, developerBugCount, bugsBySeverity, ongoingLeaderboard, projectVersionStats } = data;

  /* ── chart data transforms ─────────────────────────────── */
  const statusChartData   = bugsByStatus.map(s => ({ name: s._id, value: s.count, fill: STATUS_COLORS[s._id] || '#94a3b8' }));
  const priorityChartData = bugsByPriority.map(p => ({ name: p._id, value: p.count, fill: PRIORITY_COLORS[p._id] || '#94a3b8' }));
  const severityChartData = (bugsBySeverity || []).map(s => ({ name: s._id, value: s.count, fill: SEVERITY_COLORS[s._id] || '#94a3b8' }));
  const trendData         = bugTrend.map(t => ({ date: t._id.slice(5), bugs: t.count })); // "MM-DD"
  const projectBarData    = bugsPerProject.map(p => ({ name: p.projectTitle?.length > 18 ? p.projectTitle.slice(0, 18) + '…' : p.projectTitle, bugs: p.count }));
  const openProjectBarData = (openBugsPerProject || []).map(p => ({ name: p.projectTitle?.length > 18 ? p.projectTitle.slice(0, 18) + '…' : p.projectTitle, bugs: p.count }));

  /* ── KPI cards config ───────────────────────────────────── */
  const kpis = [
    { label: 'Total Projects',  value: summary.totalProjects,  Icon: FolderOpen,    bg: 'bg-blue-50',  text: 'text-blue-600' },
    { label: 'Total Bugs',      value: summary.totalBugs,      Icon: Bug,           bg: 'bg-red-50',   text: 'text-red-600' },
    { label: 'Open Bugs',       value: summary.openBugs,       Icon: AlertTriangle, bg: 'bg-amber-50', text: 'text-amber-600' },
    { label: 'In Progress',     value: summary.inProgress,     Icon: Clock,         bg: 'bg-yellow-50',text: 'text-yellow-600' },
    { label: 'Re-Opened',       value: summary.reOpenBugs || 0, Icon: RotateCcw,    bg: 'bg-orange-50', text: 'text-orange-600' },
    { label: 'Fixed',           value: summary.fixedBugs,      Icon: CheckCircle2,  bg: 'bg-green-50', text: 'text-green-600' },
    { label: 'Resolved Rate',   value: summary.resolvedRate + '%', Icon: TrendingUp, bg: 'bg-orange-50', text: 'text-[#8A6642]' },
    { label: 'Reopen Rate',     value: (summary.reopenRate || 0) + '%', Icon: RotateCcw, bg: 'bg-red-50', text: 'text-red-500' },
    { label: 'Avg Resolution',  value: summary.avgResolutionHours ? summary.avgResolutionHours + 'h' : '—', Icon: Clock, bg: 'bg-purple-50', text: 'text-purple-600' },
    { label: 'Closed Bugs',     value: summary.closedBugs,     Icon: CheckCircle2,  bg: 'bg-gray-50',  text: 'text-gray-600' },
  ];

  return (
    <div className="max-w-[1400px] mx-auto space-y-6 animate-fade-in">
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-[#8A6642]" />
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {selectedProjectId
              ? `Filtered: ${projects.find(p => p._id === selectedProjectId)?.projectTitle || 'Project'}`
              : 'Overview of projects, bugs & team activity'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* ── Project Dropdown ──────────────────────────── */}
          <div className="relative">
            <button
              onClick={() => { setShowProjectDropdown(!showProjectDropdown); setShowNotifications(false); }}
              className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white text-gray-600
                         hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              {selectedProjectId ? (projects.find(p => p._id === selectedProjectId)?.projectTitle || 'Project') : 'All Projects'}
            </button>
            {showProjectDropdown && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowProjectDropdown(false)} />
                <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden animate-fade-in">
                  <div className="max-h-64 overflow-y-auto divide-y divide-gray-50">
                    <button
                      onClick={() => handleProjectSelect('')}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors flex items-center gap-2 ${
                        !selectedProjectId ? 'bg-blue-50 text-[#8A6642] font-semibold' : 'text-gray-700'
                      }`}
                    >
                      <Layers className="h-3.5 w-3.5" /> All Projects
                    </button>
                    {projects.map(proj => (
                      <button
                        key={proj._id}
                        onClick={() => handleProjectSelect(proj._id)}
                        className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors flex items-center gap-2 ${
                          selectedProjectId === proj._id ? 'bg-blue-50 text-[#8A6642] font-semibold' : 'text-gray-700'
                        }`}
                      >
                        <FolderOpen className="h-3.5 w-3.5 text-blue-400" /> {proj.projectTitle}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── Notification Bell ─────────────────────────── */}
          <div className="relative">
            <button
              onClick={() => { setShowNotifications(!showNotifications); setShowProjectDropdown(false); if (!showNotifications) loadNotifications(); }}
              className="relative flex items-center justify-center w-9 h-9 rounded-lg border border-gray-200 bg-white text-gray-600
                         hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
            >
              <Bell className="h-4 w-4" />
              {notifications.length > 0 && !notiViewed && (
                <span className="absolute -top-1 -right-1 text-[9px] font-bold bg-red-500 text-white w-4 h-4 rounded-full flex items-center justify-center">
                  {notifications.length > 9 ? '9+' : notifications.length}
                </span>
              )}
            </button>
            {showNotifications && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                <div className="absolute right-0 mt-1 w-80 sm:w-96 bg-white rounded-xl border border-gray-200 shadow-xl z-50 overflow-hidden animate-fade-in">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100">
                    <span className="text-sm font-semibold text-gray-700">Notifications</span>
                    <button onClick={loadNotifications} className="text-xs text-gray-400 hover:text-[#8A6642] transition-colors">
                      <RefreshCw className={`h-3 w-3 ${notiLoading ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-gray-300">
                      <Bell className="h-7 w-7 mb-1.5" />
                      <p className="text-xs text-gray-400">No notifications</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-50 max-h-[360px] overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className="px-4 py-2.5 hover:bg-gray-50/60 transition-colors flex items-start gap-2.5 cursor-pointer"
                          onClick={async () => {
                            setShowNotifications(false);
                            if (n.projectId) {
                              try {
                                const res = await authFetch(`/projects/${n.projectId}`);
                                if (res?.data) onNavigate('project-detail', res.data);
                              } catch (err) { console.error('Failed to navigate', err); }
                            }
                          }}
                        >
                          {n.type === 'bug' ? (
                            <div className="mt-0.5 flex-shrink-0 w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center">
                              <Bug className="h-3.5 w-3.5 text-red-500" />
                            </div>
                          ) : (
                            <div className="mt-0.5 flex-shrink-0 w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
                              <FolderOpen className="h-3.5 w-3.5 text-blue-500" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-gray-800 truncate">{n.title}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5 truncate">{n.detail}</p>
                            <p className="text-[9px] text-gray-300 mt-0.5">{fmtDate(n.createdAt)}</p>
                          </div>
                          {n.priority && <PriorityBadge priority={n.priority} />}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* ── Refresh Button ────────────────────────────── */}
          <button
            onClick={() => loadStats(selectedProjectId)}
            className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white text-gray-600
                       hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* ── KPI Cards ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map(({ label, value, Icon, color, bg, text }, idx) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 p-4 group"
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className={`${bg} p-2 rounded-lg group-hover:scale-110 transition-transform duration-300`}>
                <Icon className={`h-4 w-4 ${text}`} />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-800">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* ── Charts Row 1: Status Pie + Priority Pie + Trend Line ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Status Distribution */}
        <ChartCard title="Bugs by Status" icon={<Activity className="h-4 w-4" />}>
          {statusChartData.length === 0
            ? <EmptyChart />
            : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {statusChartData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  formatter={(val) => <span className="text-xs text-gray-600">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Priority Distribution */}
        <ChartCard title="Bugs by Priority" icon={<AlertTriangle className="h-4 w-4" />}>
          {priorityChartData.length === 0
            ? <EmptyChart />
            : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={priorityChartData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {priorityChartData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  formatter={(val) => <span className="text-xs text-gray-600">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Bug Trend — last 30 days */}
        <ChartCard title="Bug Trend (30 days)" icon={<TrendingUp className="h-4 w-4" />}>
          {trendData.length === 0
            ? <EmptyChart message="No recent bug activity" />
            : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#8A6642" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#8A6642" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} stroke="#94a3b8" />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="bugs" stroke="#8A6642" fill="url(#trendGrad)" strokeWidth={2} dot={{ r: 2, fill: '#8A6642' }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* ── Charts Row 2: Bugs per Project Bar + Top Assignees ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bugs per Project */}
        <ChartCard title="Bugs per Project" icon={<BarChart3 className="h-4 w-4" />}>
          {projectBarData.length === 0
            ? <EmptyChart message="No projects yet" />
            : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={projectBarData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="bugs" fill={BAR_GRADIENT} radius={[0, 6, 6, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Top Assignees */}
        <ChartCard title="Top Assignees (Open / In Progress)" icon={<Users className="h-4 w-4" />}>
          {topAssignees.length === 0
            ? <EmptyChart message="No assigned bugs" />
            : (
            <div className="space-y-2.5 mt-2 px-1">
              {topAssignees.map((a, i) => {
                const maxCount = topAssignees[0]?.count || 1;
                const pct = Math.round((a.count / maxCount) * 100);
                return (
                  <div key={a._id} className="group">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-700 font-medium truncate max-w-[180px]">{a._id}</span>
                      <span className="text-gray-500 text-xs font-semibold">{a.count} bug{a.count !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8A6642] to-[#c4956a] transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Charts Row 3: Open Bugs per Project + Developer Bug Count ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Open Bugs Per Project */}
        <ChartCard title="Open Bugs per Project" icon={<AlertTriangle className="h-4 w-4" />}>
          {openProjectBarData.length === 0
            ? <EmptyChart message="No open bugs" />
            : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={openProjectBarData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} stroke="#94a3b8" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="bugs" fill="#ef4444" radius={[0, 6, 6, 0]} barSize={22} name="Open Bugs" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Developer-wise Bug Count */}
        <ChartCard title="Developer-wise Bug Count" icon={<Users className="h-4 w-4" />}>
          {(!developerBugCount || developerBugCount.length === 0)
            ? <EmptyChart message="No developer data" />
            : (
            <div className="overflow-x-auto mt-1">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Developer</th>
                    <th className="text-center py-2 px-3 text-gray-500 font-medium text-xs">Total</th>
                    <th className="text-center py-2 px-3 text-gray-500 font-medium text-xs">Open</th>
                    <th className="text-center py-2 px-3 text-gray-500 font-medium text-xs">Resolved</th>
                  </tr>
                </thead>
                <tbody>
                  {developerBugCount.map((dev, i) => (
                    <tr key={dev._id || i} className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                      <td className="py-2 px-3 text-gray-700 font-medium truncate max-w-[180px]">{dev._id || 'Unassigned'}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold text-xs">{dev.total}</span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full bg-red-50 text-red-600 font-semibold text-xs">{dev.open}</span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-full bg-green-50 text-green-600 font-semibold text-xs">{dev.resolved}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Charts Row 4: Severity Distribution + Ongoing Leaderboard ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Severity Distribution */}
        <ChartCard title="Bugs by Severity" icon={<Shield className="h-4 w-4" />}>
          {severityChartData.length === 0
            ? <EmptyChart message="No severity data" />
            : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={severityChartData}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {severityChartData.map((entry, i) => (
                    <Cell key={i} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  iconSize={8}
                  formatter={(val) => <span className="text-xs text-gray-600">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Ongoing Bugs Leaderboard */}
        <ChartCard title="Longest Running Open Bugs" icon={<Trophy className="h-4 w-4" />}>
          {(!ongoingLeaderboard || ongoingLeaderboard.length === 0)
            ? <EmptyChart message="No ongoing bugs" />
            : (
            <div className="overflow-x-auto mt-1">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Bug</th>
                    <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Project</th>
                    <th className="text-left py-2 px-3 text-gray-500 font-medium text-xs">Assigned</th>
                    <th className="text-center py-2 px-3 text-gray-500 font-medium text-xs">Days</th>
                    <th className="text-center py-2 px-3 text-gray-500 font-medium text-xs">Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {ongoingLeaderboard.map((bug, i) => (
                    <tr
                      key={bug._id || i}
                      className="border-b border-gray-50 hover:bg-gray-50/60 transition-colors cursor-pointer"
                      onClick={async () => {
                        if (bug.project) {
                          try {
                            const res = await authFetch(`/projects/${bug.project}`);
                            if (res?.data) onNavigate('project-detail', res.data);
                          } catch (err) { console.error('Failed to navigate', err); }
                        }
                      }}
                    >
                      <td className="py-2 px-3 text-gray-700 font-medium truncate max-w-[160px]">{bug.title}</td>
                      <td className="py-2 px-3 text-gray-500 text-xs truncate max-w-[120px]">{bug.projectTitle || '—'}</td>
                      <td className="py-2 px-3 text-gray-500 text-xs truncate max-w-[100px]">{bug.assignedToName || 'Unassigned'}</td>
                      <td className="py-2 px-3 text-center">
                        <span className={`inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 rounded-full font-semibold text-xs ${
                          bug.durationDays > 14 ? 'bg-red-50 text-red-600' : bug.durationDays > 7 ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                        }`}>{bug.durationDays || 0}d</span>
                      </td>
                      <td className="py-2 px-3 text-center">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          bug.severity === 'HIGH' ? 'bg-red-50 text-red-600' : bug.severity === 'MEDIUM' ? 'bg-amber-50 text-amber-600' : 'bg-green-50 text-green-600'
                        }`}>{bug.severity || 'MEDIUM'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartCard>
      </div>

      {/* ── Project Version Overview ─────────────────────── */}
      {projectVersionStats && projectVersionStats.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <span className="text-[#8A6642]"><Layers className="h-4 w-4" /></span>
              Project Version Overview
            </h3>
          </div>
          <div className="divide-y divide-gray-50">
            {projectVersionStats.map((proj) => (
              <div key={proj.projectId} className="px-5 py-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="h-4 w-4 text-blue-400" />
                    <span className="text-sm font-semibold text-gray-800">{proj.projectTitle}</span>
                  </div>
                  <span className="text-xs text-gray-400">{proj.totalBugs} total bug{proj.totalBugs !== 1 ? 's' : ''}</span>
                </div>
                {proj.versions && proj.versions.length > 0 ? (
                  <div className="ml-6 mt-2 space-y-1.5">
                    {proj.versions.map((v) => (
                      <div key={v.versionId} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`inline-block w-2 h-2 rounded-full ${
                            v.status === 'Active' ? 'bg-green-400' : v.status === 'Released' ? 'bg-blue-400' : 'bg-gray-300'
                          }`} />
                          <span className="text-gray-700 font-medium">{v.versionName}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                            v.status === 'Active' ? 'bg-green-50 text-green-600' : v.status === 'Released' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'
                          }`}>{v.status === 'Archived' ? 'Deactivated' : v.status}</span>
                        </div>
                        <span className="text-gray-500">{v.bugCount} bug{v.bugCount !== 1 ? 's' : ''}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="ml-6 mt-1 text-xs text-gray-400">No versions defined</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Tables Row: Recent Bugs + Recent Projects ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Bugs */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Bug className="h-4 w-4 text-red-400" /> Recent Bugs
            </h3>
          </div>
          {recentBugs.length === 0 ? (
            <p className="text-center py-10 text-gray-400 text-sm">No bugs reported yet</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentBugs.map((bug) => (
                <div
                  key={bug._id}
                  className="px-5 py-3 hover:bg-gray-50/60 transition-colors flex items-start gap-3 cursor-pointer group"
                  onClick={async () => {
                    if (bug.project?._id) {
                      try {
                        const res = await authFetch(`/projects/${bug.project._id}`);
                        if (res?.data) onNavigate('project-detail', res.data);
                      } catch (err) { console.error('Failed to navigate', err); }
                    }
                  }}
                >
                  <StatusDot status={bug.status} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate group-hover:text-[#8A6642] transition-colors">{bug.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {bug.project?.projectTitle || 'Unknown Project'} &middot; {fmtDate(bug.createdAt)}
                    </p>
                  </div>
                  <PriorityBadge priority={bug.priority} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Projects */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <FolderOpen className="h-4 w-4 text-blue-400" /> Recent Projects
            </h3>
          </div>
          {recentProjects.length === 0 ? (
            <p className="text-center py-10 text-gray-400 text-sm">No projects yet</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentProjects.map((proj) => (
                <div
                  key={proj._id}
                  className="px-5 py-3 hover:bg-gray-50/60 transition-colors flex items-center justify-between cursor-pointer group"
                  onClick={() => onNavigate('project-detail', proj)}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-800 truncate group-hover:text-[#8A6642] transition-colors">
                      {proj.projectTitle}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {proj.assignedEmployee?.length || 0} member{proj.assignedEmployee?.length !== 1 ? 's' : ''} &middot; Created {fmtDate(proj.createdAt)}
                    </p>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-gray-300 group-hover:text-[#8A6642] transition-colors flex-shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   SUB-COMPONENTS
══════════════════════════════════════════════════════════════ */
function ChartCard({ title, icon, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
      <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-3">
        <span className="text-[#8A6642]">{icon}</span> {title}
      </h3>
      {children}
    </div>
  );
}

function EmptyChart({ message = 'No data available' }) {
  return (
    <div className="flex flex-col items-center justify-center h-[200px] text-gray-300">
      <BarChart3 className="h-10 w-10 mb-2" />
      <p className="text-sm">{message}</p>
    </div>
  );
}

function StatusDot({ status }) {
  const colors = {
    Open:          'bg-red-400',
    'In Progress': 'bg-amber-400',
    Fixed:         'bg-green-400',
    Closed:        'bg-gray-400',
    Re_Open:       'bg-orange-400',
  };
  return (
    <span className={`mt-1.5 flex-shrink-0 w-2 h-2 rounded-full ${colors[status] || 'bg-gray-300'}`} />
  );
}

function PriorityBadge({ priority }) {
  const styles = {
    High:   'bg-red-50 text-red-600',
    Medium: 'bg-amber-50 text-amber-600',
    Low:    'bg-blue-50 text-blue-600',
  };
  return (
    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${styles[priority] || 'bg-gray-50 text-gray-500'}`}>
      {priority}
    </span>
  );
}
