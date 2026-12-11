'use strict';

(() => {
  const root = document.documentElement;
  const toggle = document.querySelector('.theme-toggle');
  if (!toggle) return;

  const storedTheme = window.localStorage.getItem('edushield-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const applyTheme = (theme) => {
    const dark = theme === 'dark';
    root.dataset.theme = dark ? 'dark' : 'light';
    toggle.setAttribute('aria-pressed', String(dark));
    toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    toggle.querySelector('.theme-label').textContent = dark ? 'Light mode' : 'Dark mode';
    toggle.querySelector('.theme-icon').textContent = dark ? '○' : '◐';
  };

  applyTheme(storedTheme || (prefersDark ? 'dark' : 'light'));
  toggle.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    window.localStorage.setItem('edushield-theme', nextTheme);
  });
})();
