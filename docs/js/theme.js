(function () {
  const toggleBtn = document.getElementById("theme-toggle");
  const toggleIcon = toggleBtn?.querySelector(".theme-toggle-icon");
  const toggleLabel = toggleBtn?.querySelector(".theme-toggle-label");
  const root = document.documentElement;

  function updateToggle(theme) {
    const next = theme === "dark" ? "light" : "dark";
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-label", `Switch to ${next} mode`);
      toggleBtn.setAttribute("title", `Switch to ${next} mode`);
    }
    if (toggleIcon) toggleIcon.textContent = next === "dark" ? "☾" : "☀";
    if (toggleLabel) toggleLabel.textContent = next === "dark" ? "Dark" : "Light";
  }

  // Get stored preference or fallback to system
  const saved = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initial = saved || (prefersDark ? "dark" : "light");
  root.setAttribute("data-theme", initial);
  updateToggle(initial);

  // Toggle and save
  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const current = root.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
      updateToggle(next);
    });
  }
})();
