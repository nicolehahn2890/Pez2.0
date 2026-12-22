/** Laeuft die App vom Home-Bildschirm? (iOS meldet das ueber navigator.standalone) */
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
