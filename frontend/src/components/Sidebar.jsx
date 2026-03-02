/**
 * Sidebar.jsx
 * Collapsible sidebar navigation — design matches Monkeyman portal.
 * On desktop (≥1024px): always expanded (184px wide).
 * On smaller screens: icon-only (collapsed at 80px), expands on hover.
 * Mobile (<640px): hidden sidebar, bottom bar shown instead.
 */
import React, { useState, useEffect, useRef } from 'react';
import {
  FolderOpen,
  PlusCircle,
  ShieldCheck,
  LogOut,
  User as UserIcon,
  Bug,
  BarChart3,
} from 'lucide-react';

/* ── nav items ──────────────────────────────────────────────── */
function getNavItems(role) {
  const items = [
    { key: 'dashboard',      label: 'Dashboard',    Icon: BarChart3   },
    { key: 'projects',       label: 'Projects',     Icon: FolderOpen  },
  ];
  if (role === 'admin' || role === 'Project Manager') {
    items.push({ key: 'create-project', label: 'New Project', Icon: PlusCircle });
  }
  if (role === 'admin') {
    items.push({ key: 'admin', label: 'Admin', Icon: ShieldCheck });
  }
  return items;
}

/* ── hook: is large screen ──────────────────────────────────── */
function useIsLgUp() {
  const [isLgUp, setIsLgUp] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false
  );
  useEffect(() => {
    const check = () => setIsLgUp(window.innerWidth >= 1024);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return isLgUp;
}

/* ── hook: is mobile (<640) ─────────────────────────────────── */
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return isMobile;
}

/* ══════════════════════════════════════════════════════════════
   SIDEBAR  (desktop / tablet)
══════════════════════════════════════════════════════════════ */
export function Sidebar({ currentPage, currentUser, onNavigate, onLogout }) {
  const role      = currentUser?.role;
  const navItems  = getNavItems(role);
  const isLgUp    = useIsLgUp();
  const isMobile  = useIsMobile();

  const [collapsed,  setCollapsed]  = useState(true);
  const timeoutRef   = useRef(null);

  /* keep expanded on large screens */
  useEffect(() => { setCollapsed(!isLgUp); }, [isLgUp]);

  const handleMouseEnter = () => {
    if (isLgUp) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setCollapsed(false);
  };
  const handleMouseLeave = () => {
    if (isLgUp) return;
    timeoutRef.current = setTimeout(() => setCollapsed(true), 300);
  };

  /* hide sidebar on pure mobile — bottom bar handles it */
  if (isMobile) return null;

  return (
    <div
      className={`fixed left-0 top-0 h-full bg-white border-r border-gray-200 shadow-md transition-all duration-300 z-30 flex flex-col ${
        collapsed ? 'w-20' : 'w-[11.5rem]'
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* ── Logo ── */}
      <div
        className="flex items-center h-16 px-4 border-b border-gray-200 cursor-pointer gap-2 flex-shrink-0"
        onClick={() => onNavigate('projects')}
      >
        <img
          src="https://portal.octopi-digital.com/odl.gif"
          alt="logo"
          className={`object-contain flex-shrink-0 transition-all duration-300 ${collapsed ? 'h-8 w-8' : 'h-10 w-10'}`}
        />
        {!collapsed && (
          <span className="text-sm font-bold text-gray-800 leading-tight whitespace-nowrap animate-fade-in">
            QA Bug Tracker
          </span>
        )}
      </div>

      {/* ── Nav items ── */}
      <div className="overflow-y-auto flex-1 py-3">
        <nav className="px-2">
          <ul className="space-y-1">
            {navItems.map(({ key, label, Icon }, idx) => {
              const isActive = currentPage === key;
              return (
                <li key={key} style={{ animationDelay: `${idx * 50}ms` }} className="animate-fade-in">
                  <button
                    onClick={() => onNavigate(key)}
                    className={`w-full flex items-center text-nowrap px-3 py-2.5 rounded-lg text-sm font-medium group
                      transition-all duration-200 ${
                      isActive
                        ? 'bg-[#8A6642] text-white shadow-md shadow-[#8A6642]/25'
                        : 'text-gray-600 hover:bg-[#8A6642]/5 hover:text-gray-900'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 flex-shrink-0 transition-all duration-200 ${
                        isActive ? 'text-white' : 'text-gray-400 group-hover:text-[#8A6642]'
                      }`}
                    />
                    {!collapsed && <span className="ml-3">{label}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* ── User / Logout ── */}
      <div className="border-t border-gray-200 bg-gray-50/80 flex-shrink-0">
        <div className="flex items-center p-3">
          {currentUser?.profileImage ? (
            <img src={`/${currentUser.profileImage}`} alt="" className="w-9 h-9 rounded-full object-cover flex-shrink-0 shadow-sm border border-gray-200" />
          ) : (
            <div className="bg-gradient-to-br from-[#8A6642] to-[#a97b50] rounded-full w-9 h-9 flex items-center justify-center flex-shrink-0 shadow-sm">
              <UserIcon className="text-white w-4 h-4" />
            </div>
          )}
          {!collapsed && (
            <div className="ml-2.5 overflow-hidden flex-1 min-w-0 animate-fade-in">
              <p className="text-sm font-semibold text-gray-700 truncate">
                {currentUser?.name || 'User'}
              </p>
              <p className="text-xs text-gray-400 capitalize">
                {currentUser?.role || ''}
              </p>
            </div>
          )}
          {!collapsed && (
            <button
              onClick={onLogout}
              title="Logout"
              className="ml-auto text-red-300 hover:text-red-500 transition-all duration-200 hover:scale-110 flex-shrink-0 animate-fade-in"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   BOTTOM BAR  (mobile)
══════════════════════════════════════════════════════════════ */
export function BottomBar({ currentPage, currentUser, onNavigate, onLogout }) {
  const role     = currentUser?.role;
  const navItems = getNavItems(role);

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-lg border-t border-gray-200 z-30 flex items-center justify-around h-16 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] sm:hidden">
      {navItems.map(({ key, label, Icon }) => {
        const isActive = currentPage === key;
        return (
          <button
            key={key}
            onClick={() => onNavigate(key)}
            className={`flex flex-col items-center justify-center flex-1 h-full text-xs gap-0.5 transition-all duration-200 ${
              isActive ? 'text-[#8A6642] scale-105' : 'text-gray-400'
            }`}
          >
            <Icon className={`h-5 w-5 transition-all duration-200 ${isActive ? 'drop-shadow-sm' : ''}`} />
            <span className={`transition-all duration-200 ${isActive ? 'font-semibold' : ''}`}>{label}</span>
            {isActive && <div className="w-1 h-1 rounded-full bg-[#8A6642] mt-0.5" />}
          </button>
        );
      })}
      <button
        onClick={onLogout}
        className="flex flex-col items-center justify-center flex-1 h-full text-xs gap-0.5 text-gray-400 hover:text-red-500 transition-all duration-200"
      >
        <LogOut className="h-5 w-5" />
        <span>Logout</span>
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   TOP BAR  (mobile — shows logo + user)
══════════════════════════════════════════════════════════════ */
export function MobileTopBar({ currentUser, onNavigate }) {
  return (
    <div className="fixed top-0 left-0 right-0 h-14 bg-white/95 backdrop-blur-lg border-b border-gray-200 z-40 flex items-center px-4 gap-3 shadow-sm sm:hidden">
      <img
        src="https://portal.octopi-digital.com/odl.gif"
        alt="logo"
        className="h-9 w-9 object-contain cursor-pointer"
        onClick={() => onNavigate('projects')}
      />
      <span
        className="text-sm font-bold text-gray-800 flex-1 cursor-pointer"
        onClick={() => onNavigate('projects')}
      >
        QA Bug Tracker
      </span>
      {currentUser?.profileImage ? (
        <img src={`/${currentUser.profileImage}`} alt="" className="w-9 h-9 rounded-full object-cover shadow-sm border border-gray-200" />
      ) : (
        <div className="bg-gradient-to-br from-[#8A6642] to-[#a97b50] rounded-full w-9 h-9 flex items-center justify-center shadow-sm">
          <UserIcon className="text-white w-4 h-4" />
        </div>
      )}
    </div>
  );
}
