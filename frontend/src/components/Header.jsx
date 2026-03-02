/**
 * components/Header.jsx
 *
 * WHAT IS A COMPONENT?
 * A component is just a JavaScript function that returns JSX (HTML-like syntax).
 * Props are the inputs passed from the parent — like function parameters.
 *
 * Props received:
 *   currentPage  — which page is active (for highlighting nav button)
 *   currentUser  — logged-in user object { name, role, ... }
 *   onNavigate   — function to call when a nav button is clicked
 *   onLogout     — function to call when logout is clicked
 */
import React from 'react';

export default function Header({ currentPage, currentUser, onNavigate, onLogout }) {
  const isAdmin = currentUser?.role === 'admin';

  return (
    <header>
      <div className="logo-wrapper" onClick={() => onNavigate('projects')} style={{ cursor: 'pointer' }}>
        <div className="logo-img1">
          <img src="https://portal.octopi-digital.com/odl.gif" alt="logo" />
        </div>
        <div className="logo">QA Bug Tracker</div>
      </div>
      <nav>
        {/* className instead of class — React uses camelCase for HTML attributes */}
        <button
          className={`nav-btn ${currentPage === 'projects' ? 'active' : ''}`}
          onClick={() => onNavigate('projects')}
        >
          Projects
        </button>

        <button
          className={`nav-btn ${currentPage === 'create-project' ? 'active' : ''}`}
          onClick={() => onNavigate('create-project')}
        >
          + New Project
        </button>

        {/* Conditional rendering: only show Admin button if user is admin */}
        {isAdmin && (
          <button
            className={`nav-btn ${currentPage === 'admin' ? 'active' : ''}`}
            onClick={() => onNavigate('admin')}
          >
            👑 Admin
          </button>
        )}
      </nav>

      <div className="header-user">
        <div className="user-info">
          <span id="user-name-display">{currentUser?.name}</span>
          <span className={`role-badge role-${currentUser?.role}`}>
            {currentUser?.role?.toUpperCase()}
          </span>
        </div>
        <button className="btn-logout" onClick={onLogout}>Logout</button>
      </div>
    </header>
  );
}