(function () {
  // Apply the saved theme before the stylesheets load, preventing a light-mode flash on refresh.
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('north-noble-theme');
  } catch (error) {
    console.warn('Theme preference could not be read; using the system preference.', error);
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = savedTheme || (prefersDark ? 'dark' : 'light');
})();
