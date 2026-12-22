// Both profile types use SpeakerProfile, with different API/display flags.
export const getProfileDeepLink = value => {
  if (typeof value !== 'string') return null;
  const url = value.trim().replace(/^emedevents:\/\//i, 'https://www.emedevents.com/');
  const match = url.match(/^https?:\/\/(?:www\.)?emedevents\.com(?::443)?\/(speaker-profile|organizer-profile)\/([^/?#]+)\/?(?:[?#].*)?$/i);
  if (!match) return null;
  const type = match[1].toLowerCase() === 'speaker-profile' ? 'speaker' : 'organ';
  return {
    fullUrl: {
      fullUrl: match[2],
      speaks: type,
      showtext: type,
      textHo: 'fs',
    },
  };
};
