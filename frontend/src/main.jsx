import React from "react";
import ReactDOM from "react-dom/client";
import { AuthProvider } from "./context/AuthContext";
import App from "./components/App";
import Toony from "./components/Toony.jsx";
import DeveloperCredit from "./components/DeveloperCredit.jsx";
import "./index.css";
import "./css/mobile.css";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
    <Toony />
    <DeveloperCredit />
  </React.StrictMode>
);
