/* Google tag (GA4). Visitors from the EEA, UK and Switzerland get no analytics cookies until consent exists. */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag('consent', 'default', {
  analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  region: ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH']
});
gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
window.SD_CONSENT_REGIONS = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];
window.sdConsent = function (granted) {
  try { localStorage.setItem('sd_consent', granted ? 'granted' : 'denied'); } catch (e) {}
  gtag('consent', 'update', { analytics_storage: granted ? 'granted' : 'denied' });
};
try { if (localStorage.getItem('sd_consent') === 'granted') gtag('consent', 'update', { analytics_storage: 'granted' }); } catch (e) {}
gtag('js', new Date());
gtag('config', 'G-W8CYWXS27S');
// The Google tag itself is large, so it is fetched only once the page has loaded. Events sent before that wait in dataLayer.
(function () {
  function load() {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-W8CYWXS27S';
    document.head.appendChild(s);
  }
  if (location.hostname !== 'sitedoctor.parsmedia.ca') return;  // Vercel previews and local runs stay out of the reports
  if (document.readyState === 'complete') load();
  else window.addEventListener('load', function () { setTimeout(load, 0); });
})();
