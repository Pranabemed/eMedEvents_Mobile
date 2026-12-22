export const getCmeWebLink = value => {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (!/^https?:\/\/(?:www\.)?emedevents\.com(?::443)?\/cme(?:[/?#]|$)/i.test(url)) return null;
  return url.replace(/^http:/i, 'https:');
};

const NON_CONFERENCE_WEB_PATTERNS = [
  /directlogin/i,
  /\/activity-fulfillment/i,
  /\/assessment(?:\/|$)/i,
  /\/price-page(?:\/|$)/i,
  /\/cmepackages(?:\/|$)/i,
  /\/contactus(?:\/|$)/i,
  /\/online-cme-courses(?:\/|$)/i,
  /\/webcasts?(?:\/|$)/i,
  /course-bundle/i,
  /mandatory-topic/i,
  /^\/(?:login|signup|register|privacy(?:-policy)?|terms(?:-and-conditions)?|about(?:-us)?|faq|contact|master)(?:\/|$)/i,
  /\.(?:pdf|png|jpe?g|gif|svg|webp|json|xml|zip|mp4|mp3)$/i,
];

export const getConferenceWebLink = value => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const candidate = /^emedevents:\/\//i.test(trimmed)
    ? `https://www.emedevents.com/${trimmed.replace(/^emedevents:\/\//i, '').replace(/^\/+/, '')}`
    : trimmed.replace(/^http:/i, 'https:');

  if (!/^https:\/\//i.test(candidate)) return null;

  let hostname = '';
  let pathname = '';
  try {
    const parsed = new URL(candidate);
    hostname = parsed.hostname.toLowerCase();
    pathname = parsed.pathname;
  } catch {
    const [withoutQuery] = candidate.split(/[?#]/);
    const withoutScheme = withoutQuery.replace(/^https:\/\//i, '');
    const slashIndex = withoutScheme.indexOf('/');
    hostname = (slashIndex >= 0 ? withoutScheme.slice(0, slashIndex) : withoutScheme).split(':')[0].toLowerCase();
    pathname = slashIndex >= 0 ? withoutScheme.slice(slashIndex) : '/';
  }

  const isEmedHost =
    hostname === 'emedevents.com' ||
    hostname === 'emedevents.net' ||
    hostname.endsWith('.emedevents.com') ||
    hostname.endsWith('.emedevents.net');

  if (!isEmedHost || hostname.startsWith('static.')) return null;

  const normalizedPath = pathname.replace(/\/+$/, '');
  if (!normalizedPath) return null;

  if (NON_CONFERENCE_WEB_PATTERNS.some(pattern => pattern.test(normalizedPath))) {
    return null;
  }

  return candidate;
};
