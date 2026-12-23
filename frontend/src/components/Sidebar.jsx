import React from "react";
import Logo from "./Logo.jsx";
import { getNavIcon } from "./NavIcons.jsx";
import { getDisplayName, getInitials } from "../lib/userInfo";
import "../css/workspace.css";
import "../css/sidebar.css";
import "../css/navicons.css";

export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "editor", label: "Code Editor" },
  { id: "explainer", label: "AI Explainer" },
  { id: "movie", label: "3D Movie" },
  { id: "learn", label: "Learning Center" },
  { id: "algo", label: "Algorithm Visualizer", mobileOnly: true },
];

export default function Sidebar({ user, page, onNavigate, onLogout }) {
  const name = getDisplayName(user);
  const pageTitle = NAV_ITEMS.find((item) => item.id === page)?.label ?? "CodeToon";
  const primaryIds = new Set(["dashboard", "editor", "explainer", "learn"]);
  const primaryItems = NAV_ITEMS.filter((item) => primaryIds.has(item.id));
  const moreItems = NAV_ITEMS.filter((item) => !primaryIds.has(item.id));

  function handleLogout() {
    if (window.confirm("Are you sure you want to log out?")) onLogout();
  }

  return (
    <>
      <div className="mobile-app-bar">
        <button type="button" className="mobile-back-button" aria-label="Go back" hidden={page === "dashboard"} onClick={() => {
          if (window.history.state?.codetoon && window.history.length > 1) window.history.back();
          else onNavigate("dashboard");
        }}>←</button>
        <strong>{pageTitle}</strong>
        <div className="mobile-user-avatar" aria-label={`Signed in as ${name}`}>{getInitials(name)}</div>
      </div>

      <aside className="sidebar">
        <div className="ct-sidebar-logo"><Logo size="md" /></div>
        <div className="section-label">MENU</div>
        {NAV_ITEMS.map((item) => (
          <a key={item.id} href={`#/${item.id}`} className={`nav-item${item.mobileOnly ? " mobile-only-nav" : ""}${page === item.id ? " active" : ""}${item.soon ? " disabled" : ""}`} onClick={(e) => {
            e.preventDefault();
            if (!item.soon) onNavigate(item.id);
          }}>
            <span className={`nav-icon-tile nav-icon-${item.id}`} aria-hidden="true">{getNavIcon(item.id)}</span>{item.label}{item.soon && <em className="soon-tag">Soon</em>}
          </a>
        ))}
        <div className="sidebar-bottom">
          <div className="user-info">
            <div className="user-avatar">{getInitials(name)}</div>
            <div><strong>{name}</strong><small>{user?.email}</small></div>
          </div>
          <button className="logout-button" onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <nav className="mobile-tab-bar" aria-label="Mobile navigation">
        {primaryItems.map((item) => (
          <button key={item.id} type="button" className={page === item.id ? "active" : ""} aria-current={page === item.id ? "page" : undefined} onClick={() => onNavigate(item.id)}>
            <span className={`nav-icon-tile nav-icon-${item.id}`} aria-hidden="true">{getNavIcon(item.id)}</span>
            <small>{item.id === "dashboard" ? "Home" : item.id === "editor" ? "Editor" : item.id === "explainer" ? "Explain" : "Learn"}</small>
          </button>
        ))}
        <button type="button" className="mobile-more-trigger" aria-haspopup="dialog" aria-controls="mobile-more-sheet" onClick={() => document.getElementById("mobile-more-sheet")?.showModal()}>
          <span className="nav-more-dots" aria-hidden="true">•••</span><small>More</small>
        </button>
      </nav>

      <dialog id="mobile-more-sheet" className="mobile-more-sheet" onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
        <div className="mobile-more-panel">
          <div className="mobile-sheet-heading">
            <strong>More</strong>
            <button type="button" className="mobile-sheet-close" aria-label="Close more menu" onClick={(event) => event.currentTarget.closest("dialog").close()}>×</button>
          </div>
          {moreItems.map((item) => (
            <button key={item.id} type="button" onClick={() => {
              document.getElementById("mobile-more-sheet")?.close();
              onNavigate(item.id);
            }}><span className={`nav-icon-tile nav-icon-${item.id}`} aria-hidden="true">{getNavIcon(item.id)}</span>{item.label}</button>
          ))}
          <button type="button" onClick={handleLogout}>↪ Logout</button>
        </div>
      </dialog>
    </>
  );
}
