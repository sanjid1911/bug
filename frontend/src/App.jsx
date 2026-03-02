/**
 * App.jsx — Top-level component: handles routing
 *
 * ROUTING IN REACT (without react-router):
 * We use window.location.pathname and a simple useState to track current page.
 * When user navigates, we call navigate('projects') which updates state,
 * and React re-renders to show the right page component.
 *
 * WHY NO REACT-ROUTER?
 * Keeping dependencies minimal so it's easier to understand.
 * You can add react-router-dom later for URL-based routing.
 */
import React, { useState, useEffect } from 'react';
import { getToken, getUser, clearSession } from './api/authFetch';

import { Sidebar, BottomBar, MobileTopBar } from './components/Sidebar.jsx';
import LoginPage        from './pages/LoginPage.jsx';
import RegisterPage     from './pages/RegisterPage.jsx';
import ProjectsPage     from './pages/ProjectsPage.jsx';
import CreateProjectPage from './pages/CreateProjectPage.jsx';
import ProjectDetailPage from './pages/ProjectDetailPage.jsx';
import AdminPage        from './pages/AdminPage.jsx';
import DashboardPage    from './pages/DashboardPage.jsx';

export default function App() {
  /**
   * STATE: currentPage — which page to render
   * useState returns [value, setter]
   * When setter is called, React re-renders this component automatically.
   */
  const [currentPage,   setCurrentPage]   = useState(null);  // null = checking auth
  const [currentUser,   setCurrentUser]   = useState(null);  // logged-in user object
  const [currentProject, setCurrentProject] = useState(null); // selected project

  // ── On first load: validate token, determine starting page ────────────────
  useEffect(() => {
    const token = getToken();

    // No token → go to login
    if (!token) { setCurrentPage('login'); return; }

    // Validate token with server
    fetch('/auth/me', { headers: { 'Authorization': 'Bearer ' + token } })
      .then(res => {
        if (!res.ok) { clearSession(); setCurrentPage('login'); return null; }
        return res.json();
      })
      .then(data => {
        if (!data || !data.user) { clearSession(); setCurrentPage('login'); return; }
        // Refresh user data from server
        localStorage.setItem('qa_user', JSON.stringify(data.user));
        setCurrentUser(data.user);
        // Restore page from URL path if valid, otherwise go to dashboard
        const path = window.location.pathname.replace(/^\//, '') || 'dashboard';
        const validPages = ['dashboard', 'projects', 'create-project', 'project-detail', 'admin'];
        if (path === 'project-detail') {
          const saved = sessionStorage.getItem('qa_current_project');
          if (saved) { try { setCurrentProject(JSON.parse(saved)); } catch {} }
          else { setCurrentPage('projects'); return; }
        }
        setCurrentPage(validPages.includes(path) ? path : 'dashboard');
      })
      .catch(() => { clearSession(); setCurrentPage('login'); });
  }, []);

  // ── Handle browser back/forward buttons ──────────────────────────────────
  useEffect(() => {
    function handlePopState() {
      const token = getToken();
      if (!token) {
        setCurrentPage('login');
        return;
      }
      const path = window.location.pathname.replace(/^\//, '') || 'dashboard';
      const validPages = ['dashboard', 'projects', 'create-project', 'project-detail', 'admin', 'login'];
      if (validPages.includes(path)) {
        setCurrentPage(path);
      } else {
        setCurrentPage('dashboard');
      }
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // ── navigate: change page + optionally pass data ──────────────────────────
  function navigate(page, data = null) {
    if (page === 'project-detail' && data) {
      setCurrentProject(data);      // store selected project
      sessionStorage.setItem('qa_current_project', JSON.stringify(data));
    }
    if (page !== 'project-detail') {
      sessionStorage.removeItem('qa_current_project');
    }
    setCurrentPage(page);
    // Update browser URL for back-button awareness (but we handle nav ourselves)
    window.history.pushState({}, '', '/' + page);
  }

  // ── logout ────────────────────────────────────────────────────────────────
  function logout() {
    clearSession();
    setCurrentUser(null);
    setCurrentPage('login');
    window.history.replaceState({}, '', '/login');
  }

  // ── Refresh current user from localStorage (called after login) ───────────
  function refreshUser() {
    setCurrentUser(getUser());
  }

  // ── Loading state while checking auth ────────────────────────────────────
  if (currentPage === null) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#f5f5f5]">
        <div className="spinner"></div>
      </div>
    );
  }

  // ── Auth pages: no sidebar ─────────────────────────────────────────────────
  if (currentPage === 'login') {
    return <LoginPage onLogin={(user) => { setCurrentUser(user); navigate('dashboard'); }} />;
  }
  if (currentPage === 'register') {
    return <RegisterPage onGoLogin={() => navigate('login')} />;
  }

  // ── Main app: sidebar layout ──────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#f5f5f5]">
      {/* Sidebar — desktop/tablet */}
      <Sidebar
        currentPage={currentPage}
        currentUser={currentUser}
        onNavigate={navigate}
        onLogout={logout}
      />

      {/* Mobile top bar */}
      <MobileTopBar currentUser={currentUser} onNavigate={navigate} />

      {/* Page content — offset for sidebar */}
      <main className="transition-all duration-300 pt-4 pb-20 px-4 sm:px-6
                        ml-0 sm:ml-20 lg:ml-[11.5rem]
                        mt-14 sm:mt-0">
        {currentPage === 'dashboard' && (
          <DashboardPage currentUser={currentUser} onNavigate={navigate} />
        )}

        {currentPage === 'projects' && (
          <ProjectsPage onOpenProject={(project) => navigate('project-detail', project)} onNavigate={navigate} currentUser={currentUser} />
        )}

        {currentPage === 'create-project' && (currentUser?.role === 'admin' || currentUser?.role === 'Project Manager') && (
          <CreateProjectPage onCreated={() => navigate('projects')} onCancel={() => navigate('projects')} />
        )}

        {currentPage === 'project-detail' && currentProject && (
          <ProjectDetailPage project={currentProject} currentUser={currentUser} onNavigate={navigate} />
        )}

        {currentPage === 'admin' && currentUser?.role === 'admin' && (
          <AdminPage currentUser={currentUser} />
        )}
      </main>

      {/* Bottom bar — mobile only */}
      <BottomBar
        currentPage={currentPage}
        currentUser={currentUser}
        onNavigate={navigate}
        onLogout={logout}
      />
    </div>
  );
}