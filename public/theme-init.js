// Apply the saved interface theme before the app bundle loads. Never change cube colours or data.
(() => {
  let preference = 'system';
  try {
    const saved = JSON.parse(localStorage.getItem('afterlook.v2') ?? localStorage.getItem('afterlook.v1') ?? 'null');
    if (['light', 'dark', 'system'].includes(saved?.settings?.theme)) preference = saved.settings.theme;
  } catch {
    // A blocked/corrupt store must not prevent the interface following the device theme.
  }
  const theme = preference === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : preference;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#101010' : '#f6f6f6');
})();
