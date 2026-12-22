import {getProfileDeepLink} from '../src/Navigator/profileDeepLink';

test.each([
  ['https://www.emedevents.com/speaker-profile/jason-l-siegel', 'jason-l-siegel', 'speaker'],
  ['https://www.emedevents.com/organizer-profile/psychedelic-psychotherapy-forum', 'psychedelic-psychotherapy-forum', 'organ'],
  ['https://emedevents.com/speaker-profile/jason-l-siegel/?RefID=123#about', 'jason-l-siegel', 'speaker'],
  ['emedevents://organizer-profile/psychedelic-psychotherapy-forum', 'psychedelic-psychotherapy-forum', 'organ'],
])('maps %s to the correct native profile and API type', (url, slug, type) => {
  expect(getProfileDeepLink(url)).toEqual({fullUrl: {
    fullUrl: slug, speaks: type, showtext: type, textHo: 'fs',
  }});
});

test.each([
  null,
  'https://example.com/speaker-profile/jason-l-siegel',
  'https://emedevents.com.evil.com/speaker-profile/jason-l-siegel',
  'https://www.emedevents.com/speaker-profile/',
  'https://www.emedevents.com/speaker-profile/name/extra',
  'https://www.emedevents.com/cme/',
  'https://www.emedevents.com/c/medical-conferences-2027/sample',
])('does not claim unrelated or incomplete URLs: %s', url => {
  expect(getProfileDeepLink(url)).toBeNull();
});
