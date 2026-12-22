import {getCmeWebLink, getConferenceWebLink} from '../src/Navigator/cmeWebLink';

test.each([
  'https://www.emedevents.com/cme',
  'https://www.emedevents.com/cme/',
  'https://emedevents.com/cme/course?RefID=123#tickets',
  'https://www.emedevents.com/cme?q=cardiology&source=email',
])('preserves the CME destination and query: %s', url => {
  expect(getCmeWebLink(url)).toBe(url);
});
test('upgrades HTTP CME links to HTTPS', () => {
  expect(getCmeWebLink('http://www.emedevents.com/cme')).toBe('https://www.emedevents.com/cme');
});
test.each(['https://example.com/cme', 'https://emedevents.com.evil.com/cme', 'https://www.emedevents.com/cmepackages', 'javascript:alert(1)', null])('does not claim unrelated links: %s', url => {
  expect(getCmeWebLink(url)).toBeNull();
});

test.each([
  'https://www.emedevents.com/c/medical-conferences/heart-transplant-and-advanced-heart-failure-summit-2027',
  'https://www.emedevents.com/cme/heart-transplant-and-advanced-heart-failure-summit-2027',
  'https://www.emedevents.com/conferences/heart-transplant-and-advanced-heart-failure-summit-2027',
  'https://www.emedevents.com/heart-transplant-and-advanced-heart-failure-summit-2027',
  'https://v2.emedevents.com/any-new-conference-2028',
])('claims conference deep link for GuestHero WebView: %s', url => {
  expect(getConferenceWebLink(url)).toBe(url);
});

test('normalizes emedevents:// conference deep links to HTTPS', () => {
  expect(getConferenceWebLink('emedevents://c/medical-conferences/heart-transplant-and-advanced-heart-failure-summit-2027'))
    .toBe('https://www.emedevents.com/c/medical-conferences/heart-transplant-and-advanced-heart-failure-summit-2027');
});

test.each([
  'https://www.emedevents.com/',
  'https://www.emedevents.com/cmepackages',
  'https://www.emedevents.com/contactus',
  'https://www.emedevents.com/price-page/prime',
  'https://www.emedevents.com/online-cme-courses/sample',
  'https://www.emedevents.com/webcasts/sample',
  'https://www.emedevents.com/activity-fulfillment/assessment?con=1',
  'https://www.emedevents.com/directLogin/abc',
  'https://static.emedevents.com/uploads/conferences/certificates/cert.pdf',
  'https://emedevents.com.evil.com/c/medical-conferences/heart-transplant-and-advanced-heart-failure-summit-2027',
])('leaves non-conference and external URLs untouched: %s', url => {
  expect(getConferenceWebLink(url)).toBeNull();
});
