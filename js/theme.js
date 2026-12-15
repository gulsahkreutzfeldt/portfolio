/*
 * Theme: the visitor's saved choice, otherwise the system setting.
 * Loaded in the <head> without `defer`, so the page never flashes in the wrong colours.
 */
(() => {
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('theme');
  } catch {
    // Storage can be blocked by the browser. The system setting still works.
  }

  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = savedTheme ? savedTheme === 'dark' : prefersDark;
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
})();
