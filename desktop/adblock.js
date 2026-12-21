// Blocks requests to known ad and tracking servers, the same list the Android app uses.
// YouTube serves some ads from its own servers, so this catches many ads but not all.
const HOSTS = [
  'doubleclick.net', 'googlesyndication.com', 'googleadservices.com', 'googletagservices.com',
  'googletagmanager.com', 'google-analytics.com', 'adservice.google.com', 'imasdk.googleapis.com',
  'ads.youtube.com', 'admob.com', 'moatads.com', 'scorecardresearch.com'
];
const YT_PATHS = ['/pagead/', '/api/stats/ads', '/api/stats/atr', '/get_midroll_info', '/ptracking', '/pcs/activeview', '/ad_data_204'];

function shouldBlock(url) {
  let u;
  try { u = new URL(url); } catch (e) { return false; }
  const host = u.hostname.toLowerCase();
  if (HOSTS.some(h => host === h || host.endsWith('.' + h))) return true;
  if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    return YT_PATHS.some(p => u.pathname.startsWith(p));
  }
  return false;
}

module.exports = { shouldBlock };
