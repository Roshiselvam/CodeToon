import React from "react";
import Logo from "./Logo.jsx";
import { getDisplayName, getInitials } from "../lib/userInfo";
import "../css/workspace.css";
import "../css/sidebar.css";

const NAV_ITEMS = [
  { id: "dashboard", icon: "🏠", label: "Dashboard" },
  { id: "editor", icon: "💻", label: "Code Editor" },
  { id: "explainer", icon: "🧠", label: "AI Explainer" },
  { id: "movie", icon: "🎬", label: "3D Movie" },
  { id: "learn", icon: "📚", label: "Learning Center", soon: true },
];

export default function Sidebar({ user, page, onNavigate, onLogout }) {
  const name = getDisplayName(user);

  function handleLogout() {
    if (window.confirm("Are you sure you want to log out?")) {
      onLogout();
    }
  }

  return (
    <aside className="sidebar">
      <div className="ct-sidebar-logo">
        <Logo size="md" />
      </div>

      <div className="section-label">MENU</div>

      {NAV_ITEMS.map((item) => (
        <a
          key={item.id}
          href="#"
          className={`nav-item${page === item.id ? " active" : ""}${
            item.soon ? " disabled" : ""
          }`}
          onClick={(e) => {
            e.preventDefault();
            if (!item.soon) onNavigate(item.id);
          }}
        >
          <span>{item.icon}</span>
          {item.label}
          {item.soon && <em className="soon-tag">Soon</em>}
        </a>
      ))}

      <div className="sidebar-bottom">
        <div className="user-info">
          <div className="user-avatar">{getInitials(name)}</div>
          <div>
            <strong>{name}</strong>
            <small>{user?.email}</small>
          </div>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </aside>
  );
}