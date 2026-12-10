
import {
    initializeEditor,
    changeLanguage,
    resetEditor,
    getEditor
} from "./editor.js";

import {
    requireAuth,
    logout
} from "./auth.js";

// HTML elements
const languageSelect = document.getElementById("language-select");
const resetButton = document.getElementById("resetButton");
const runButton = document.getElementById("runButton");
const clearOutputButton = document.getElementById("clearOutputButton");
const outputContent = document.getElementById("output-content");
const logoutButton = document.getElementById("logoutButton");


// Display output messages
function showOutput(message) {
    outputContent.textContent = message;
}


// Load authenticated workspace
async function initializeWorkspace() {

    const user = await requireAuth();

    if (!user) {
        return;
    }

    // Display user information
    const fullName = user.fullName || "Student";

    document.getElementById("userName").textContent = fullName;

    document.getElementById("userAvatar").textContent =
        fullName
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(name => name[0].toUpperCase())
            .join("");

    // Display workspace first
    document.getElementById("workspace").hidden = false;

    // Initialize Monaco after workspace becomes visible
    requestAnimationFrame(() => {
    initializeEditor();
    });
}


// Language selection
languageSelect.addEventListener("change", () => {

    const language = languageSelect.value;

    changeLanguage(language);

    showOutput(
        `${languageSelect.options[languageSelect.selectedIndex].text} editor ready.`
    );

});


// Reset code
resetButton.addEventListener("click", () => {

    const confirmed = window.confirm(
        "Are you sure you want to reset your code?"
    );

    if (!confirmed) return;

    resetEditor();

    showOutput("Code has been reset.");

});


// Run button
runButton.addEventListener("click", () => {

    const editor = getEditor();

    if (!editor) return;

    const code = editor.getValue();

    if (!code.trim()) {
        showOutput("Please write some code first.");
        return;
    }

    showOutput(
        "Your code is ready.\n\n" +
        "Code execution will be connected in the next development step."
    );

});


// Clear output
clearOutputButton.addEventListener("click", () => {

    outputContent.textContent = "";
});


// Logout
logoutButton.addEventListener("click", () => {

    const confirmed = window.confirm(
        "Are you sure you want to log out?"
    );

    if (confirmed) {
        logout();
    }

});


// Start workspace
initializeWorkspace().catch(error => {

    console.error("Workspace initialization error:", error);

    showOutput("Unable to initialize workspace. Please refresh and try again.");

});
