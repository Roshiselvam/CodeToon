import "../css/style.css";

import {
    initializeEditor,
    changeLanguage,
    resetEditor
} from "./editor.js";

import { initializeTheme } from "./theme.js";
import { checkServer } from "./api.js";

async function startApplication() {

    // Initialize Monaco Editor
    const editor = initializeEditor();

    // Initialize Dark / Light theme
    initializeTheme(editor);

    // Language selection
    const languageSelect =
        document.getElementById("language-select");

    languageSelect.addEventListener("change", (event) => {
        changeLanguage(event.target.value);
    });

    // Reset editor
    document.getElementById("reset-button")
        .addEventListener("click", resetEditor);

    // Check backend connection
    const server = await checkServer();

    const status = document.querySelector(".workspace-status");

    if (server.success) {
        status.textContent = "● Backend Connected";
        status.style.color = "#22c55e";
    } else {
        status.textContent = "● Backend Offline";
        status.style.color = "#ef4444";
    }

    console.log("CodeToon initialized successfully!");
}

startApplication();