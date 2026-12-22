import {getCmeWebLink} from '../src/Navigator/cmeWebLink';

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
  'https://www.emedevents.com/c/medical-conferences-2027/psychedelics-summit-for-first-responders-and-frontline-clinicians',
  'https://www.emedevents.com/c/medical-conferences-2027/pharmacology-cme-cruise-2027-to-the-bahamas-odyssey-of-the-seas',
  'emedevents://c/medical-conferences-2027/sample',
  'https://www.emedevents.com/medical-hybrid-events-2027/sample',
  'https://www.emedevents.com/online-cme-courses/sample',
  'https://www.emedevents.com/webcasts/sample',
  'https://www.emedevents.com/activity-fulfillment/assessment?con=1',
  'https://www.emedevents.com/directLogin/abc',
])('leaves native conference and authentication links out of the WebView: %s', url => {
  expect(getCmeWebLink(url)).toBeNull();
});
