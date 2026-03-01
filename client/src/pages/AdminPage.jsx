import React, { useState, useEffect, useMemo } from 'react';
import { authFetch, getUser } from '../api/authFetch';
import { Crown, Users, UserCheck, Plus, X, ChevronDown, Edit2, Upload, Eye, EyeOff } from 'lucide-react';

const ROLE_OPTIONS = ['QA', 'Developer', 'Project Manager', 'admin'];

const ROLE_COLORS = {
    admin:             'bg-amber-100 text-amber-700',
    QA:                'bg-blue-100 text-blue-700',
    Developer:         'bg-emerald-100 text-emerald-700',
    'Project Manager': 'bg-purple-100 text-purple-700',
    user:              'bg-gray-100 text-gray-600',
};

function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function MiniStat({ icon: Icon, label, value, color = 'text-[#8A6642]' }) {
    return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3 hover:shadow-md transition-shadow duration-200">
            <div className={`w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center ${color}`}>
                <Icon className="w-4 h-4" />
            </div>
            <div>
                <p className="text-xs text-gray-400 leading-none mb-1">{label}</p>
                <p className="text-lg font-bold text-gray-800 leading-none">{value}</p>
            </div>
        </div>
    );
}

export default function AdminPage({ currentUser }) {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState(null);
    const [search, setSearch] = useState('');
    const [showCreateUser, setShowCreateUser] = useState(false);
    const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'QA' });
    const [createLoading, setCreateLoading] = useState(false);
    const [roleDropdown, setRoleDropdown] = useState(null);
    const [editUser, setEditUser] = useState(null);
    const [editForm, setEditForm] = useState({ name: '', email: '', password: '' });
    const [editImage, setEditImage] = useState(null);
    const [editImagePreview, setEditImagePreview] = useState(null);
    const [editLoading, setEditLoading] = useState(false);
    const [showEditPw, setShowEditPw] = useState(false);

    useEffect(() => { loadUsers(); }, []);

    function showToast(msg, type = 'info') {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
    }

    async function loadUsers() {
        setLoading(true);
        try {
            const { data } = await authFetch('/admin/users');
            setUsers(data || []);
        } catch (e) { showToast(e.message, 'error'); }
        finally { setLoading(false); }
    }

    async function handleChangeRole(user, newRole) {
        setRoleDropdown(null);
        if (user.role === newRole) return;
        try {
            await authFetch(`/admin/users/${user._id || user.id}/role`, {
                method: 'PATCH',
                body: JSON.stringify({ role: newRole }),
            });
            showToast(`${user.name}'s role changed to ${newRole}.`, 'success');
            loadUsers();
        } catch (e) { showToast(e.message, 'error'); }
    }

    async function handleCreateUser(e) {
        e.preventDefault();
        if (!newUser.name || !newUser.email || !newUser.password) {
            showToast('All fields are required.', 'error');
            return;
        }
        setCreateLoading(true);
        try {
            await authFetch('/auth/register', {
                method: 'POST',
                body: JSON.stringify(newUser),
            });
            showToast(`User "${newUser.name}" created.`, 'success');
            setShowCreateUser(false);
            setNewUser({ name: '', email: '', password: '', role: 'QA' });
            loadUsers();
        } catch (e) { showToast(e.message, 'error'); }
        finally { setCreateLoading(false); }
    }

    function openEditModal(user) {
        setEditUser(user);
        setEditForm({ name: user.name || '', email: user.email || '', password: '' });
        setEditImage(null);
        setEditImagePreview(user.profileImage ? `/uploads/${user.profileImage}` : null);
        setShowEditPw(false);
    }

    function closeEditModal() {
        setEditUser(null);
        setEditForm({ name: '', email: '', password: '' });
        setEditImage(null);
        setEditImagePreview(null);
    }

    function handleEditImageChange(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        setEditImage(file);
        setEditImagePreview(URL.createObjectURL(file));
    }

    async function handleEditSubmit(e) {
        e.preventDefault();
        if (!editUser) return;
        setEditLoading(true);
        try {
            const fd = new FormData();
            if (editForm.name) fd.append('name', editForm.name);
            if (editForm.email) fd.append('email', editForm.email);
            if (editForm.password) fd.append('password', editForm.password);
            if (editImage) fd.append('profileImage', editImage);

            const token = localStorage.getItem('token');
            const res = await fetch(`/admin/users/${editUser._id || editUser.id}/profile`, {
                method: 'PATCH',
                headers: { Authorization: `Bearer ${token}` },
                body: fd,
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.message || 'Update failed');
            showToast(`${editForm.name || editUser.name}'s profile updated.`, 'success');
            closeEditModal();
            loadUsers();
        } catch (e) { showToast(e.message, 'error'); }
        finally { setEditLoading(false); }
    }

    const me = getUser();

    const filtered = useMemo(() => {
        if (!search.trim()) return users;
        const q = search.toLowerCase();
        return users.filter(u =>
            u.name?.toLowerCase().includes(q) ||
            u.email?.toLowerCase().includes(q) ||
            u.role?.toLowerCase().includes(q) ||
            String(u.userId).includes(q)
        );
    }, [users, search]);

    const stats = useMemo(() => ({
        total: users.length,
        admins: users.filter(u => u.role === 'admin').length,
        qa: users.filter(u => u.role === 'QA').length,
        devs: users.filter(u => u.role === 'Developer').length,
    }), [users]);

    return (
        <div className="animate-fade-in" onClick={() => setRoleDropdown(null)}>
            {/* Toast */}
            {toast && (
                <div className={`fixed top-4 right-4 z-50 px-5 py-3 rounded-xl shadow-lg text-sm font-medium animate-fade-in ${
                    toast.type === 'error' ? 'bg-red-500 text-white' :
                    toast.type === 'success' ? 'bg-emerald-500 text-white' :
                    'bg-gray-800 text-white'
                }`}>{toast.msg}</div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8A6642] to-[#a97b50] flex items-center justify-center shadow-sm">
                        <Crown className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-gray-800">User Management</h1>
                        <p className="text-xs text-gray-400">{users.length} registered users</p>
                    </div>
                </div>
                <button
                    onClick={() => setShowCreateUser(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-[#8A6642] text-white hover:bg-[#a97b50] transition-colors shadow-sm"
                >
                    <Plus className="w-4 h-4" /> Create User
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                <MiniStat icon={Users} label="Total Users" value={stats.total} />
                <MiniStat icon={Crown} label="Admins" value={stats.admins} color="text-amber-500" />
                <MiniStat icon={UserCheck} label="QA" value={stats.qa} color="text-blue-500" />
                <MiniStat icon={UserCheck} label="Developers" value={stats.devs} color="text-emerald-500" />
            </div>

            {/* Search */}
            <div className="flex items-center gap-3 mb-5">
                <div className="relative flex-1 max-w-sm">
                    <input
                        type="text"
                        placeholder="Search by name, email, or role…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10 outline-none transition-all duration-200"
                    />
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-16">
                    <div className="w-8 h-8 border-[#8A6642]/20 border-t-[#8A6642] rounded-full animate-spin" style={{ borderWidth: '3px' }} />
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">{search ? 'No users match your search' : 'No users found'}</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden animate-fade-in">
                    <div className="overflow-x-auto">
                        <table className="bug-table w-full">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Joined</th>
                                    <th className="text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((u) => {
                                    const isSelf = (u._id || u.id) === me?.id;
                                    const uid = u._id || u.id;
                                    const roleColor = ROLE_COLORS[u.role] || 'bg-gray-100 text-gray-600';

                                    return (
                                        <tr key={uid} className="hover:bg-gray-50/80 transition-colors duration-150">
                                            <td className="td-id text-gray-400 text-xs">#{u.userId}</td>
                                            <td className="td-title">
                                                <div className="flex items-center gap-2">
                                                    {u.profileImage ? (
                                                        <img src={`/uploads/${u.profileImage}`} alt="" className="w-7 h-7 rounded-full object-cover border border-gray-200" />
                                                    ) : (
                                                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400">
                                                            {u.name?.charAt(0)?.toUpperCase() || '?'}
                                                        </div>
                                                    )}
                                                    <strong className="text-gray-800">{u.name}</strong>
                                                </div>
                                            </td>
                                            <td className="td-desc text-gray-500 text-sm">{u.email}</td>
                                            <td>
                                                {isSelf ? (
                                                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${roleColor}`}>
                                                        {u.role === 'admin' && <Crown className="w-3 h-3" />}
                                                        {u.role}
                                                    </span>
                                                ) : (
                                                    <div className="relative" onClick={e => e.stopPropagation()}>
                                                        <button
                                                            onClick={() => setRoleDropdown(roleDropdown === uid ? null : uid)}
                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer hover:opacity-80 transition-opacity ${roleColor}`}
                                                        >
                                                            {u.role === 'admin' && <Crown className="w-3 h-3" />}
                                                            {u.role}
                                                            <ChevronDown className="w-3 h-3 ml-0.5" />
                                                        </button>
                                                        {roleDropdown === uid && (
                                                            <div className="absolute top-full left-0 mt-1 bg-white rounded-xl border border-gray-200 shadow-xl z-50 py-1 min-w-[160px] animate-fade-in">
                                                                {ROLE_OPTIONS.map(r => (
                                                                    <button
                                                                        key={r}
                                                                        onClick={() => handleChangeRole(u, r)}
                                                                        className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 transition-colors flex items-center justify-between ${
                                                                            u.role === r ? 'font-bold text-[#8A6642]' : 'text-gray-700'
                                                                        }`}
                                                                    >
                                                                        {r}
                                                                        {u.role === r && <span className="text-[10px] text-[#8A6642] bg-[#8A6642]/10 px-1.5 py-0.5 rounded-full">Current</span>}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="td-date text-gray-400 text-xs whitespace-nowrap">{formatDate(u.createdAt)}</td>
                                            <td className="text-center">
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); openEditModal(u); }}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-gray-50 hover:bg-gray-100 text-gray-600 hover:text-[#8A6642] transition-colors"
                                                >
                                                    <Edit2 className="w-3.5 h-3.5" /> Edit
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Create User Modal */}
            {showCreateUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={() => setShowCreateUser(false)}>
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-bold text-gray-800">Create New User</h2>
                            <button onClick={() => setShowCreateUser(false)} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <form onSubmit={handleCreateUser} className="px-6 py-5 space-y-4">
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-1 block">Full Name</label>
                                <input type="text" value={newUser.name} onChange={e => setNewUser(u => ({ ...u, name: e.target.value }))} placeholder="John Doe" required
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10" />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-1 block">Email</label>
                                <input type="email" value={newUser.email} onChange={e => setNewUser(u => ({ ...u, email: e.target.value }))} placeholder="user@example.com" required
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10" />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-1 block">Password</label>
                                <input type="password" value={newUser.password} onChange={e => setNewUser(u => ({ ...u, password: e.target.value }))} placeholder="Min 6 characters" required minLength={6}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10" />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-1 block">Role</label>
                                <select value={newUser.role} onChange={e => setNewUser(u => ({ ...u, role: e.target.value }))}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10">
                                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                                </select>
                            </div>
                            <button type="submit" disabled={createLoading}
                                className="w-full py-2.5 bg-[#8A6642] hover:bg-[#a97b50] text-white font-semibold rounded-lg transition-colors disabled:opacity-60 mt-2">
                                {createLoading ? 'Creating…' : 'Create User'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit User Modal */}
            {editUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm animate-fade-in" onClick={closeEditModal}>
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-slide-up" onClick={e => e.stopPropagation()}>
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-bold text-gray-800">Edit User Profile</h2>
                            <button onClick={closeEditModal} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors">
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <form onSubmit={handleEditSubmit} className="px-6 py-5 space-y-4">
                            {/* Profile Image */}
                            <div className="flex items-center gap-4">
                                <div className="relative group">
                                    {editImagePreview ? (
                                        <img src={editImagePreview} alt="" className="w-16 h-16 rounded-full object-cover border-2 border-gray-200" />
                                    ) : (
                                        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-xl font-bold text-gray-400">
                                            {editForm.name?.charAt(0)?.toUpperCase() || '?'}
                                        </div>
                                    )}
                                    <label className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                                        <Upload className="w-5 h-5 text-white" />
                                        <input type="file" accept="image/*" className="hidden" onChange={handleEditImageChange} />
                                    </label>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-700">{editUser.name}</p>
                                    <p className="text-xs text-gray-400">Click avatar to change photo</p>
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-1 block">Full Name</label>
                                <input type="text" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} placeholder="John Doe"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10" />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-1 block">Email</label>
                                <input type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} placeholder="user@example.com"
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10" />
                            </div>
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-1 block">New Password <span className="text-gray-400 font-normal">(leave blank to keep current)</span></label>
                                <div className="relative">
                                    <input
                                        type={showEditPw ? 'text' : 'password'}
                                        value={editForm.password}
                                        onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))}
                                        placeholder="••••••••"
                                        minLength={6}
                                        className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#8A6642] focus:ring-2 focus:ring-[#8A6642]/10"
                                    />
                                    <button type="button" onClick={() => setShowEditPw(!showEditPw)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                                        {showEditPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                            <button type="submit" disabled={editLoading}
                                className="w-full py-2.5 bg-[#8A6642] hover:bg-[#a97b50] text-white font-semibold rounded-lg transition-colors disabled:opacity-60 mt-2">
                                {editLoading ? 'Saving…' : 'Save Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}