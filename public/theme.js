(() => {
  const key = "mobilemechanic.theme";
  const root = document.documentElement;
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference;
  try {
    preference = localStorage.getItem(key);
  } catch {}
  const apply = (theme) => {
    root.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#080b11" : "#f5f7fa");
    const button = document.querySelector("[data-theme-toggle]");
    if (button) {
      const label = `Switch to ${theme === "dark" ? "light" : "dark"} mode`;
      button.setAttribute("aria-label", label);
      button.title = label;
      button.setAttribute("aria-pressed", String(theme === "dark"));
    }
  };
  apply(
    preference === "light" || preference === "dark"
      ? preference
      : system.matches
        ? "dark"
        : "light",
  );
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-theme-toggle]")) return;
    preference = root.dataset.theme === "dark" ? "light" : "dark";
    apply(preference);
    try {
      localStorage.setItem(key, preference);
    } catch {}
  });
  system.addEventListener("change", () => {
    if (preference !== "light" && preference !== "dark")
      apply(system.matches ? "dark" : "light");
  });
})();
