const measurementId = 'G-6XQWS7BPEF';
const consentKey = 'vinted-analytics-consent';
let analyticsLoaded = false;

function getConsent() {
  try {
    return window.localStorage.getItem(consentKey);
  } catch {
    return null;
  }
}

function setConsent(value) {
  try {
    if (value == null) window.localStorage.removeItem(consentKey);
    else window.localStorage.setItem(consentKey, value);
  } catch {
    // Analytics remains disabled if browser storage is unavailable.
  }
}

function loadAnalytics() {
  if (analyticsLoaded || getConsent() !== 'granted') return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { anonymize_ip: true });

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
  document.head.append(script);
  analyticsLoaded = true;
}

export function initialiseAnalyticsConsent() {
  const banner = document.querySelector('#analytics-consent');
  const accept = document.querySelector('#analytics-accept');
  const decline = document.querySelector('#analytics-decline');
  const settings = document.querySelector('#analytics-settings');
  if (!banner || !accept || !decline || !settings) return;

  const consent = getConsent();
  if (consent === 'granted') loadAnalytics();
  else if (consent == null) banner.hidden = false;

  accept.addEventListener('click', () => {
    setConsent('granted');
    banner.hidden = true;
    loadAnalytics();
  });

  decline.addEventListener('click', () => {
    setConsent('denied');
    banner.hidden = true;
  });

  settings.addEventListener('click', () => {
    setConsent(null);
    if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
    window.location.reload();
  });
}

export function trackSearch(searchTerm, resultsCount) {
  if (!analyticsLoaded || getConsent() !== 'granted' || !searchTerm) return;

  window.gtag('event', 'search', {
    search_term: searchTerm.slice(0, 80),
    results_count: resultsCount,
  });
}
