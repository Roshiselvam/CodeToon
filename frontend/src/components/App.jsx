import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import Login from "./Login.jsx";
import Register from "./Register.jsx";
import Dashboard from "./Dashboard.jsx";
import Workspace from "./Workspace.jsx";
import Explainer from "./Explainer.jsx";
import Visualizer from "./Visualizer.jsx";
import MovieStudio from "./MovieStudio.jsx";

export default function App() {
  const { user, loading, signOut } = useAuth();

  const [authPage, setAuthPage] = useState("login");
  const [page, setPage] = useState("dashboard");
  const [logoutError, setLogoutError] = useState("");
  const [explainerDraft, setExplainerDraft] = useState(null);

  // Check authentication status
  if (loading) {
    return (
      <div style={styles.center}>
        <h2>Loading CodeToon...</h2>
      </div>
    );
  }

  // Show Login or Register when user is not authenticated
  if (!user) {
    return authPage === "login" ? (
      <Login onRegister={() => setAuthPage("register")} />
    ) : (
      <Register onLogin={() => setAuthPage("login")} />
    );
  }

  // Logout function
  const handleLogout = async () => {
    setLogoutError("");

    const { error } = await signOut();

    if (error) {
      setLogoutError(error.message);
    } else {
      setAuthPage("login");
      setPage("dashboard");
      setExplainerDraft(null);
    }
  };

  // Move between pages from the sidebar (a fresh start for the Explainer)
  const handleNavigate = (nextPage) => {
    if (nextPage !== "explainer") {
      setExplainerDraft(null);
    } else {
      setExplainerDraft(null);
    }
    setPage(nextPage);
  };

  // Open the Explainer with the code from the editor
  const handleExplainCode = (language, code) => {
    setExplainerDraft({ language, code });
    setPage("explainer");
  };

  // Protected application
  return (
    <>
      {logoutError && <div style={styles.errorBanner}>{logoutError}</div>}

      {page === "editor" ? (
        <Workspace
          user={user}
          onNavigate={handleNavigate}
          onExplainCode={handleExplainCode}
          onLogout={handleLogout}
        />
      ) : page === "explainer" ? (
        <Explainer
          user={user}
          draft={explainerDraft}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
      ) : page === "visualizer" ? (
        <Visualizer
          user={user}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
      ) : page === "movie" ? (
        <MovieStudio
          user={user}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
      ) : (
        <Dashboard
          user={user}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
      )}
    </>
  );
}

const styles = {
  center: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#0f172a",
    color: "white",
  },

  errorBanner: {
    position: "fixed",
    top: "16px",
    right: "16px",
    zIndex: 1000,
    padding: "12px 18px",
    background: "#ef4444",
    color: "white",
    borderRadius: "6px",
    fontSize: "14px",
  },
};