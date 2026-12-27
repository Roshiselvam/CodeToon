import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { createLearnSync } from "../lib/learnProgressSync.js";
import Login from "./Login.jsx";
import Register from "./Register.jsx";
import Dashboard from "./Dashboard.jsx";

const Workspace = React.lazy(() => import("./Workspace.jsx"));
const Explainer = React.lazy(() => import("./Explainer.jsx"));
const AlgoVisualizer = React.lazy(() => import("./AlgoVisualizer.jsx"));
const MovieStudio = React.lazy(() => import("./MovieStudio.jsx"));
const LearningCenter = React.lazy(() => import("./LearningCenter.jsx"));
const VALID_PAGES = new Set(["dashboard", "editor", "explainer", "algo", "movie", "learn"]);

function pageFromLocation() {
  const hashPage = window.location.hash.match(/^#\/([^/?#]+)/)?.[1];
  return VALID_PAGES.has(hashPage) ? hashPage : "dashboard";
}

export default function App() {
  const { user, loading, signOut } = useAuth();

  const userId = user?.id;
  const learnSync = useMemo(() => userId ? createLearnSync(userId) : null, [userId]);
  useEffect(() => learnSync?.start(), [learnSync]);

  const [authPage, setAuthPage] = useState("login");
  const [page, setPage] = useState(() => pageFromLocation());
  const [logoutError, setLogoutError] = useState("");
  const [editorDraft, setEditorDraft] = useState(null);
  const [explainerDraft, setExplainerDraft] = useState(null);
  const [learningStart, setLearningStart] = useState(null);

  useEffect(() => {
    if (loading || !user) return undefined;

    const initialPage = pageFromLocation();
    window.history.replaceState({ codetoon: true, page: initialPage }, "", "#/" + initialPage);
    setPage(initialPage);

    const handlePopState = (event) => {
      const nextPage = VALID_PAGES.has(event.state?.page) ? event.state.page : pageFromLocation();
      setEditorDraft(null);
      setExplainerDraft(null);
      setLearningStart(null);
      setPage(nextPage);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [loading, user]);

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
      setEditorDraft(null);
      setExplainerDraft(null);
      setLearningStart(null);
      window.history.replaceState(null, "", "#/login");
    }
  };

  const handleNavigate = (nextPage) => {
    if (!VALID_PAGES.has(nextPage)) return;
    setEditorDraft(null);
    setExplainerDraft(null);
    setLearningStart(null);
    setPage(nextPage);
    window.history.pushState({ codetoon: true, page: nextPage }, "", "#/" + nextPage);
  };

  const handleOpenEditor = (language, code) => {
    handleNavigate("editor");
    setEditorDraft({ language, code });
  };

  const handleResumeLearning = (lesson) => {
    handleNavigate("learn");
    setLearningStart(lesson);
  };

  // Open the Explainer with the code from the editor
  const handleExplainCode = (language, code) => {
    setExplainerDraft({ language, code });
    setPage("explainer");
    window.history.pushState({ codetoon: true, page: "explainer" }, "", "#/explainer");
  };

  // Protected application
  return (
    <>
      {logoutError && <div style={styles.errorBanner}>{logoutError}</div>}

      <Suspense fallback={<div style={styles.center}><h2>Loading...</h2></div>}>
        {page === "editor" ? (
          <Workspace
            key={user.id}
            user={user}
            draft={editorDraft}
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
        ) : page === "algo" ? (
          <AlgoVisualizer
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
        ) : page === "learn" ? (
          <LearningCenter
            sync={learnSync}
            key={user.id}
            user={user}
            initialLesson={learningStart}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            onOpenEditor={handleOpenEditor}
            onExplainCode={handleExplainCode}
          />
        ) : (
          <Dashboard
            user={user}
            onNavigate={handleNavigate}
            onLogout={handleLogout}
            onResumeLearning={handleResumeLearning}
          />
        )}
      </Suspense>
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
