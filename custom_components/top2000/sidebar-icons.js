// A local, monochrome wordmark sized for Home Assistant's 24px sidebar.
// Solid glyphs inherit the sidebar theme; no external assets or icon library.
(() => {
  const path = [
    // TOP, using compact block lettering.
    'M3 3H8.5V4.8H6.65V10H4.85V4.8H3Z',
    'M9.3 3H14.65V10H9.3ZM11.05 4.8V8.2H12.9V4.8Z',
    'M15.5 3H21V7.45H17.25V10H15.5ZM17.25 4.65V5.8H19.25V4.65Z',
    // 2000, on a larger baseline.
    'M1 12H5.8V17H2.75V19.2H5.8V21H1V15.2H4.05V13.8H1Z',
    'M6.7 12H11.5V21H6.7ZM8.4 13.8V19.2H9.8V13.8Z',
    'M12.4 12H17.2V21H12.4ZM14.1 13.8V19.2H15.5V13.8Z',
    'M18.1 12H22.9V21H18.1ZM19.8 13.8V19.2H21.2V13.8Z',
  ].join(' ');
  const getIcon = async (name) => ({
    path: name === 'control-center' ? path : '',
    viewBox: '0 0 24 24',
  });
  // Current API plus legacy support; preserve other integrations' icon sets.
  window.customIcons = window.customIcons || {};
  window.customIcons.top2000 = {
    getIcon,
    getIconList: async () => [{ name: 'control-center', keywords: ['top 2000', 'radio', 'ranking'] }],
  };
  window.customIconsets = window.customIconsets || {};
  window.customIconsets.top2000 = getIcon;
})();
