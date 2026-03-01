import React, { useState, useEffect, useMemo } from 'react';
import { authFetch } from '../api/authFetch';
import { FolderPlus, ArrowLeft, X, ChevronDown, Crown, Users } from 'lucide-react';

/* ── Reusable Multi-Select Dropdown ── */
function MultiSelectDropdown({ placeholder, users, selected, onToggle, isOpen, setIsOpen, badgeColor }) {
  return (
    <div className="relative">
      {/* Trigger */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="min-h-[42px] w-full px-3 py-2 border border-gray-200 rounded-lg bg-[#f5f5f5] cursor-pointer flex flex-wrap items-center gap-1.5 transition-all duration-200 hover:border-[#8A6642] focus-within:border-[#8A6642] focus-within:ring-2 focus-within:ring-[#8A6642]/10"
      >
        {selected.length === 0 && (
          <span className="text-sm text-gray-400">{placeholder}</span>
        )}
        {selected.map(name => (
          <span key={name} className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full border ${badgeColor}`}>
            {name}
            <button
              type="button"
              onClick={e => { e.stopPropagation(); onToggle(name); }}
              className="hover:opacity-70"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <ChevronDown className={`w-4 h-4 text-gray-400 ml-auto flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto animate-fade-in">
          {users.length === 0 ? (
            <p className="px-3 py-3 text-sm text-gray-400 text-center">No users available</p>
          ) : (
            users.map(u => {
              const isSelected = selected.includes(u.name);
              return (
                <div
                  key={u._id || u.name}
                  onClick={() => onToggle(u.name)}
                  className={`flex items-center justify-between px-3 py-2 cursor-pointer text-sm transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#8A6642]/5 text-[#8A6642] font-medium'
                      : 'hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                      u.role === 'admin' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="truncate">{u.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold uppercase ${
                      u.role === 'admin' ? 'bg-amber-50 text-amber-600' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {u.role}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="text-[#8A6642] text-xs font-bold flex-shrink-0 ml-2">✓</span>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default function CreateProjectPage({ onCreated, onCancel }) {
    const [title, setTitle] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // Users from the server
    const [allUsers, setAllUsers] = useState([]);
    const [selectedLeaders, setSelectedLeaders] = useState([]);
    const [selectedEmployees, setSelectedEmployees] = useState([]);

    // Dropdown open state
    const [leaderOpen, setLeaderOpen] = useState(false);
    const [employeeOpen, setEmployeeOpen] = useState(false);

    useEffect(() => {
        authFetch('/auth/users/list')
            .then(res => setAllUsers(res.data || []))
            .catch(() => {});
    }, []);

    // Users available as leaders = all users minus those already selected as employees
    const availableLeaders = useMemo(
        () => allUsers.filter(u => !selectedEmployees.includes(u.name)),
        [allUsers, selectedEmployees]
    );

    // Users available as employees = all users minus those already selected as leaders
    const availableEmployees = useMemo(
        () => allUsers.filter(u => !selectedLeaders.includes(u.name)),
        [allUsers, selectedLeaders]
    );

    function toggleLeader(name) {
        setSelectedLeaders(prev =>
            prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
        );
    }

    function toggleEmployee(name) {
        setSelectedEmployees(prev =>
            prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
        );
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError(''); setLoading(true);
        try {
            await authFetch('/projects', {
                method: 'POST',
                body: JSON.stringify({
                    projectTitle: title.trim(),
                    teamLeaders: selectedLeaders,
                    assignedEmployee: selectedEmployees,
                    projectStartDate: startDate,
                    projectEndDate: endDate,
                }),
            });
            onCreated();
        } catch (err) { setError(err.message); }
        finally { setLoading(false); }
    }

    return (
        <div className="max-w-xl mx-auto animate-fade-in">
            <button
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-[#8A6642] transition-colors duration-200 mb-4 group"
            >
              <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
              Back to Projects
            </button>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-r from-[#8A6642]/10 to-transparent px-6 py-4 border-b border-gray-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#8A6642]/10 flex items-center justify-center">
                  <FolderPlus className="w-5 h-5 text-[#8A6642]" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-800">Create New Project</h1>
                  <p className="text-xs text-gray-400">Fill in the details below</p>
                </div>
              </div>

              <div className="p-6">
                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg mb-5 animate-fade-in">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="form-group">
                        <label>Project Title <span className="required">*</span></label>
                        <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. E-commerce Redesign" required />
                    </div>

                    {/* Team Leaders Dropdown */}
                    <div className="form-group">
                        <label className="flex items-center gap-1.5">
                          <Crown className="w-3.5 h-3.5 text-amber-500" />
                          Team Leader(s)
                        </label>
                        <MultiSelectDropdown
                          placeholder="Select team leaders..."
                          users={availableLeaders}
                          selected={selectedLeaders}
                          onToggle={toggleLeader}
                          isOpen={leaderOpen}
                          setIsOpen={(v) => { setLeaderOpen(v); if (v) setEmployeeOpen(false); }}
                          badgeColor="bg-amber-50 text-amber-700 border-amber-200"
                        />
                    </div>

                    {/* Employees Dropdown */}
                    <div className="form-group">
                        <label className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-blue-500" />
                          Employee(s)
                        </label>
                        <MultiSelectDropdown
                          placeholder="Select employees..."
                          users={availableEmployees}
                          selected={selectedEmployees}
                          onToggle={toggleEmployee}
                          isOpen={employeeOpen}
                          setIsOpen={(v) => { setEmployeeOpen(v); if (v) setLeaderOpen(false); }}
                          badgeColor="bg-blue-50 text-blue-700 border-blue-200"
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Start Date</label>
                            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label>End Date</label>
                            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button
                          type="submit"
                          disabled={loading}
                          className="px-6 py-2.5 bg-[#8A6642] text-white text-sm font-semibold rounded-lg hover:bg-[#a97b50] disabled:opacity-60 transition-all duration-200"
                        >
                          {loading ? 'Creating…' : 'Create Project'}
                        </button>
                        <button
                          type="button"
                          onClick={onCancel}
                          className="px-6 py-2.5 text-gray-500 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors duration-200"
                        >
                          Cancel
                        </button>
                    </div>
                </form>
              </div>
            </div>
        </div>
    );
}