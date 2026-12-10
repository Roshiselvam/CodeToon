export function initializeTheme(editor) {
    const savedTheme = localStorage.getItem("codetoon-theme");

    const theme = savedTheme || "dark";

    applyTheme(theme, editor);

    document.getElementById("theme-toggle")
        .addEventListener("click", () => {

            const current =
                document.documentElement.dataset.theme;

            const next = current === "dark" ? "light" : "dark";

            localStorage.setItem("codetoon-theme", next);

            applyTheme(next, editor);
        });
}

function applyTheme(theme, editor) {
    document.documentElement.dataset.theme = theme;

    const button = document.getElementById("theme-toggle");

    button.textContent = theme === "dark" ? "☀️" : "🌙";

    if (editor) {
        editor.updateOptions({
            theme: theme === "dark" ? "vs-dark" : "vs"
        });
    }
}