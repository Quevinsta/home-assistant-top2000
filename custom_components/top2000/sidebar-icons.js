// Local monochrome, 24px wordmarks. Both sidebar entries share TOP 2000
// lettering; the final row identifies the app (APP) or the dashboard (CC).
(() => {
  const brand = [
    // TOP
    'M3 1H8.5V2.4H6.5V6.5H5V2.4H3Z',
    'M9.3 1H14.65V6.5H9.3ZM10.8 2.4V5.1H13.15V2.4Z',
    'M15.5 1H21V4.6H17V6.5H15.5ZM17 2.4V3.2H19.5V2.4Z',
    // 2000
    'M1 8H5.8V12.5H2.65V14.1H5.8V15.7H1V10.9H4.15V9.6H1Z',
    'M6.7 8H11.5V15.7H6.7ZM8.3 9.6V14.1H9.9V9.6Z',
    'M12.4 8H17.2V15.7H12.4ZM14 9.6V14.1H15.6V9.6Z',
    'M18.1 8H22.9V15.7H18.1ZM19.7 9.6V14.1H21.3V9.6Z',
  ].join(' ');
  const labels = {
    'app': [
      // A P P
      'M3.3 17.4H8.6V23H7.05V21.3H4.85V23H3.3ZM4.85 18.8V19.8H7.05V18.8Z',
      'M9.35 17.4H14.65V21.1H10.9V23H9.35ZM10.9 18.8V19.65H13.1V18.8Z',
      'M15.4 17.4H20.7V21.1H16.95V23H15.4ZM16.95 18.8V19.65H19.15V18.8Z',
    ].join(' '),
    'control-center': [
      // C C
      'M5.2 17.4H11.1V18.9H6.8V21.5H11.1V23H5.2Z',
      'M12.9 17.4H18.8V18.9H14.5V21.5H18.8V23H12.9Z',
    ].join(' '),
  };
  const getIcon = async (name) => ({
    path: Object.prototype.hasOwnProperty.call(labels, name) ? `${brand} ${labels[name]}` : '',
    viewBox: '0 0 24 24',
  });
  // Current API plus legacy support; preserve other integrations' icon sets.
  window.customIcons = window.customIcons || {};
  window.customIcons.top2000 = {
    getIcon,
    getIconList: async () => [
      { name: 'control-center', keywords: ['top 2000', 'radio', 'ranking', 'dashboard'] },
      { name: 'app', keywords: ['top 2000', 'radio', 'app', 'server'] },
    ],
  };
  window.customIconsets = window.customIconsets || {};
  window.customIconsets.top2000 = getIcon;
})();
