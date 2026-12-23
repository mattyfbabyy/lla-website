// ============================================================
//  build.js  -  Run with: node build.js
//  Generates the complete site into /public from content.json
//  EDIT content.json, NOT this file.
// ============================================================
const { fs, path, ROOT, OUT, C, CSS_SHARED, CSS_HOME, CSS_HOME_SCROLL, CSS_COURSE, CSS_CLUB, CSS_CLUB_FAMILY, COURSES, PHASES } = require('./build-data.js');

const PRICE = s => `<span class="price-ph">${s}</span>`;

// Vercel Web Analytics: counts page views without cookies, so it does not depend on the cookie banner.
// It has to be switched on once per project in the Vercel dashboard (Analytics tab); until then the script does nothing.
const VERCEL_ANALYTICS = `<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>
<script defer src="/_vercel/insights/script.js"></script>`;

// ---- Launch settings (content.json > launch) ----
// liveCourses:  the course numbers that can be bought today. Every other course shows "Coming soon"
//               with a notify-me signup instead of an Enroll button. Remove the setting and all nine are live.
// foundersRate: true shows pricing.clubFounders as the Club price with pricing.clubMonthly struck through.
//               Set it to false when the founders rate ends. The portal checkout price is set separately.
// waitlistHook: where the notify-me signups are sent. It is the site's own function, api/waitlist.js, which
//               passes them to a Zapier workflow that files them in ActiveCampaign. The Zapier address is
//               kept in Vercel (WAITLIST_HOOK_URL), never in this repo.
const LAUNCH = C.launch || {};
const LIVE_COURSES = new Set(LAUNCH.liveCourses || COURSES.map(c => c.n));
const isLive = c => LIVE_COURSES.has(c.n);
const ALL_LIVE = COURSES.every(isLive);
const FOUNDERS = !!(LAUNCH.foundersRate && C.pricing.clubFounders);
const CLUB_NOW = PRICE(FOUNDERS ? C.pricing.clubFounders : C.pricing.clubMonthly);                                  // the price someone pays today
const CLUB_WAS = FOUNDERS ? `<s class="price-was">${C.pricing.clubMonthly}</s> ` : '';                              // the regular price, struck through
const CLUB_LINE = ALL_LIVE ? 'Or get all 9 courses in' : 'Or get every course as it opens in';                      // the line beside a course's buy button
const FOUNDERS_NOTE = FOUNDERS ? `<p class="founders"><b>Founders rate.</b> Join now at ${C.pricing.clubFounders} a month and keep that price for as long as you stay a member. It goes to ${C.pricing.clubMonthly} when all nine courses are open.${ALL_LIVE ? '' : ` ${COURSES.filter(isLive).map(c => 'Course ' + c.n).join(' and ')} is open today. The rest open as each one is finished, and members get them the day they do.`}</p>` : '';
// newsletterLive: false while The Lease Up has not sent its first issue. The site then says it is
//               launching soon instead of promising an issue this Sunday. Set it to true (or delete it) at launch.
const NEWS_LIVE = LAUNCH.newsletterLive !== false;
const NEWS_MICRO = NEWS_LIVE ? 'Every Sunday. Unsubscribe anytime.' : 'Launching soon. Unsubscribe anytime.';
// While some courses are still to open, the Club page says which are open today.
const OPEN_NAMES = COURSES.filter(isLive).map(c => 'Course ' + c.n).join(' and ');
const OPEN_VERB = COURSES.filter(isLive).length === 1 ? 'is' : 'are';
// The notify-me signup shown in place of a buy button on a course that is not open yet.
const waitlist = (c, cls = '') => `<form class="wl ${cls}" data-course="${c.n}" novalidate>
  <span class="wl-tag">Coming soon</span>
  <div class="wl-row"><input type="email" name="email" placeholder="Your email" autocomplete="email" aria-label="Email address" required><button class="btn btn-gold" type="submit">Notify Me</button></div>
  <input class="wl-hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  <p class="wl-note">One email, the day this course opens.</p>
  <p class="wl-err" role="alert" hidden>Please enter a valid email address.</p>
  <p class="wl-done" role="status" hidden>You're on the list. We'll email you the day it opens.</p>
</form>`;
const WAITLIST_JS = LAUNCH.waitlistHook ? `<script>(function(){var t0=Date.now();document.querySelectorAll('form.wl').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault();
var em=f.querySelector('input[type=email]'),hp=f.querySelector('.wl-hp'),err=f.querySelector('.wl-err'),v=(em.value||'').trim();
if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v)){err.hidden=false;em.focus();return;}
err.hidden=true;
var done=function(){document.querySelectorAll('form.wl').forEach(function(g){g.querySelector('.wl-row').hidden=true;g.querySelector('.wl-note').hidden=true;g.querySelector('.wl-err').hidden=true;g.querySelector('.wl-done').hidden=false;});};
if(hp.value!==''||(Date.now()-t0)<3000){done();return;}
var body=new URLSearchParams({email:v,course:f.getAttribute('data-course'),website:hp.value,page:location.pathname});
try{window.gtag&&gtag('event','generate_lead',{method:'course_waitlist',course:f.getAttribute('data-course')});window.fbq&&fbq('track','Lead',{content_name:'Course '+f.getAttribute('data-course')+' waitlist'});window.ttq&&ttq.track('Lead',{description:'Course '+f.getAttribute('data-course')+' waitlist'});}catch(x){}
fetch(${JSON.stringify(LAUNCH.waitlistHook)},{method:'POST',body:body}).finally(done);});});})();</script>` : '';
const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet">`;

// Analytics + advertising tags: GA4, Meta Pixel and TikTok Pixel. All three wait for the cookie banner.
const TIKTOK_PIXEL = 'DCM5PC3C77U5RM1TB6CG'; // pixel "luxuryleasingacademy.com" in TikTok Events Manager
// GA4 G-0EJWTZD0T9 with cross-domain linking between the marketing site and the portal.
const TRACKING = `<!-- Google tag (gtag.js) - GA4 -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-0EJWTZD0T9"></script>
<script>
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
// Consent Mode v2: everything denied until the visitor accepts (or has accepted before)
var __llaConsented=false;try{__llaConsented=localStorage.getItem('lla_cookie_consent')==='accepted';}catch(e){}
gtag('consent','default',{ad_storage:__llaConsented?'granted':'denied',ad_user_data:__llaConsented?'granted':'denied',ad_personalization:__llaConsented?'granted':'denied',analytics_storage:__llaConsented?'granted':'denied'});
gtag('js', new Date());
gtag('config', 'G-0EJWTZD0T9', { linker: { domains: ['luxuryleasingacademy.com','portal.luxuryleasingacademy.com'] } });
</script>
<!-- Meta Pixel -->
<script>
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
if(!window.__llaConsented){fbq('consent','revoke');}
fbq('init', '2652339411805018');
fbq('track', 'PageView');
</script>
<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=2652339411805018&ev=PageView&noscript=1"/></noscript>
<!-- TikTok Pixel -->
<script>
!function (w, d, t) {
  w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
  // Consent: nothing is shared with TikTok until the visitor accepts cookies. Events wait in a queue until then.
  var c=null;try{c=localStorage.getItem('lla_cookie_consent');}catch(x){}
  if(c!=='accepted'){ttq.holdConsent();if(c==='declined'){ttq.revokeConsent();}}
  ttq.load('${TIKTOK_PIXEL}');
  ttq.page();
}(window, document, 'ttq');
</script>`;

// Cookie consent: brand-matched, Accept/Decline, remembers the choice, and actually
// gates GA4, the Meta Pixel and the TikTok Pixel. Shows once; returning visitors keep their choice.
const COOKIE = `<div id="cookie-bar" role="dialog" aria-label="Cookie notice" style="display:none">
<style>
#cookie-bar{position:fixed;left:18px;bottom:18px;z-index:80;max-width:340px;background:#FFFDF9;border:1px solid rgba(185,137,47,.28);border-radius:14px;box-shadow:0 16px 40px rgba(42,32,24,.16);padding:15px 17px;font-family:'Figtree',sans-serif}
#cookie-bar p{font-size:13px;line-height:1.5;color:#4A3D30;margin:0 0 12px}
#cookie-bar a.cb-link{font-size:12.5px;color:#8C7C68;text-decoration:none}
#cookie-bar a.cb-link:hover{color:#2A2018;text-decoration:underline}
#cookie-bar .cb-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
#cookie-bar .cb-accept{font-family:inherit;font-size:13.5px;font-weight:600;color:#fff;background:linear-gradient(120deg,#B9892F,#D4A94E);border:none;border-radius:999px;padding:9px 24px;cursor:pointer;transition:transform .2s}
#cookie-bar .cb-accept:hover{transform:translateY(-1px)}
#cookie-bar .cb-decline{font-family:inherit;font-size:13px;font-weight:500;color:#8C7C68;background:none;border:none;cursor:pointer;padding:9px 4px}
#cookie-bar .cb-decline:hover{color:#2A2018;text-decoration:underline}
@media (max-width:520px){#cookie-bar{left:12px;right:12px;bottom:12px;max-width:none}}
</style>
<p>We use cookies to measure where our traffic comes from and improve your experience.</p>
<div class="cb-row">
<button class="cb-accept" type="button" onclick="window.__llaCookie&&window.__llaCookie(true)">Accept</button>
<button class="cb-decline" type="button" onclick="window.__llaCookie&&window.__llaCookie(false)">Decline</button>
<a class="cb-link" href="privacy.html">Privacy Policy</a>
</div>
</div>
<script>
(function(){var K='lla_cookie_consent';function el(){return document.getElementById('cookie-bar');}
window.__llaCookie=function(ok){try{localStorage.setItem(K,ok?'accepted':'declined');}catch(e){}
if(ok){window.__llaConsented=true;
if(window.gtag)gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});
if(window.fbq){fbq('consent','grant');}
if(window.ttq){ttq.grantConsent();}}else if(window.ttq){ttq.revokeConsent();}
var b=el();if(b)b.style.display='none';};
try{if(!localStorage.getItem(K)){var b=el();if(b)b.style.display='block';}}catch(e){var b2=el();if(b2)b2.style.display='block';}})();
</script>`;

function nav() {
  const L = [['courses.html', C.nav.courses], ['club.html', C.nav.club], ['ebook.html', C.nav.ebook], ['meet-matty.html', C.nav.matty]];
  const desk = L.map(([h, t]) => `<a href="${h}">${t}</a>`).join('');
  const mob = L.map(([h, t]) => `<a href="${h}">${t}</a>`).join('');
  return `<nav>
  <div class="nav-inner">
    <a class="nav-logo" href="index.html"><img src="${C.images.crest}" alt="${C.brand.name}"></a>
    <button class="nav-burger" id="burger" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>
    <div class="nav-links">${desk}<a href="${C.brand.portalUrl}" class="nav-login">${C.nav.login}</a><a href="club.html" class="btn btn-gold">${C.nav.joinButton}</a></div>
  </div>
  <div class="mobile-menu" id="mobileMenu">${mob}<a href="${C.brand.portalUrl}" class="mm-login">${C.nav.login}</a><a href="club.html" class="btn btn-gold">${C.nav.joinButton}</a></div>
</nav>`;
}

const FOOTER = `<footer>
  <div class="wrap">
    <div class="foot-brand">
      <div class="foot-logo-big"><img src="${C.images.footerLogo}" alt="${C.brand.name}"></div>
      <div class="foot-tag-center">${C.brand.tagline}</div>
      <div class="foot-hash">${C.brand.hashtag}</div>
    </div>
    <div class="foot-grid foot-grid-3">
      <div><h4>Learn</h4><a href="courses.html">${C.nav.courses}</a><a href="club.html">${C.nav.club}</a><a href="ebook.html">${C.nav.ebook}</a><a href="playbook.html">The Playbook</a></div>
      <div><h4>About</h4><a href="meet-matty.html">${C.nav.matty}</a><a href="the-lease-up.html">The Lease Up</a><a href="/blog">Articles</a><a href="mailto:${C.brand.contactEmail}">Contact</a></div>
      <div><h4>Students</h4><a href="${C.brand.portalUrl}">${C.nav.login}</a><a href="${C.links.termsUrl}">Terms</a><a href="${C.links.privacyUrl}">Privacy</a></div>
    </div>
    <div class="foot-legal" style="max-width:880px;margin:0 auto 16px;padding-top:18px;border-top:1px solid rgba(255,255,255,.09);font-size:12px;line-height:1.55;color:rgba(255,255,255,.42);text-align:center">Results vary and are not typical. Luxury Leasing Academy LLC does not guarantee any specific income, earnings, or results. Individual outcomes depend on your own effort, skill, and market conditions. See our <a href="${C.links.termsUrl}" style="color:rgba(255,255,255,.62);text-decoration:underline">Terms</a> for full details.</div>
    <div class="foot-bottom"><div>&copy; 2026 ${C.brand.name}, LLC &middot; Founded by <a href="https://mattyv3rse.com" style="color:rgba(255,255,255,.62);text-decoration:underline">Matt Friedman</a></div><div>${C.brand.city}</div></div>
  </div>
</footer>`;

const JS = `<script>
const burger=document.getElementById('burger'),mm=document.getElementById('mobileMenu');
if(burger){burger.addEventListener('click',()=>{const o=mm.classList.toggle('open');burger.classList.toggle('open',o);burger.setAttribute('aria-expanded',o)});
mm.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mm.classList.remove('open');burger.classList.remove('open')}));}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
document.querySelectorAll('.rv').forEach(el=>io.observe(el));
(function(){var t0=Date.now();
function trapFor(f){var h=document.createElement('input');h.type='text';h.name='company_website';h.tabIndex=-1;h.autocomplete='off';h.setAttribute('aria-hidden','true');h.style.cssText='position:absolute;left:-9999px;top:auto;width:1px;height:1px;opacity:0;pointer-events:none';f.appendChild(h);return h;}
document.querySelectorAll('form[data-optin],.optin form,form[data-newsletter]').forEach(function(f){var trap=trapFor(f);f.addEventListener('submit',function(e){e.preventDefault();
if(trap.value!==''||(Date.now()-t0)<3000){window.location.href='thanks.html';return;}
var em=f.querySelector('input[type=email]');var fn=f.querySelector('input[name=firstname]');
var fid=f.hasAttribute('data-newsletter')?'5':'3';
var body=new URLSearchParams({u:'5',f:fid,s:'',c:'0',m:'0',act:'sub',v:'2',email:em?em.value:'',firstname:fn?fn.value:''});
fetch('https://luxuryleasingacademy.activehosted.com/proc.php',{method:'POST',mode:'no-cors',body:body}).finally(function(){window.location.href='thanks.html';});});});})();
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;cio.unobserve(e.target);const el=e.target,end=parseFloat(el.dataset.count||0);}),{threshold:.6});
</script>`;

const SOCIAL_ICONS = {
  youtube:'<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6z"/></svg>',
  instagram:'<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.8.07 1.2.05 1.8.25 2.2.42.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.17.4.37 1 .42 2.2.07 1.2.07 1.6.07 4.8s0 3.6-.07 4.8c-.05 1.2-.25 1.8-.42 2.2a3.8 3.8 0 0 1-.9 1.4 3.8 3.8 0 0 1-1.4.9c-.4.17-1 .37-2.2.42-1.2.07-1.6.07-4.8.07s-3.6 0-4.8-.07c-1.2-.05-1.8-.25-2.2-.42a3.8 3.8 0 0 1-1.4-.9 3.8 3.8 0 0 1-.9-1.4c-.17-.4-.37-1-.42-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.07-4.8c.05-1.2.25-1.8.42-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.17 1-.37 2.2-.42C8.4 2.2 8.8 2.2 12 2.2zm0 3.05A6.75 6.75 0 1 0 18.75 12 6.75 6.75 0 0 0 12 5.25zm0 11.13A4.38 4.38 0 1 1 16.38 12 4.38 4.38 0 0 1 12 16.38zm6.97-11.4a1.58 1.58 0 1 1-1.57-1.58 1.58 1.58 0 0 1 1.57 1.58z"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24"><path d="M16.6 5.8a4.3 4.3 0 0 1-1-2.8h-3.3v13.2a2.4 2.4 0 1 1-2.4-2.4c.2 0 .5 0 .7.1V8.5a5.7 5.7 0 0 0-.7 0 5.7 5.7 0 1 0 5.7 5.7V8.6a7.5 7.5 0 0 0 4.4 1.4V6.7a4.3 4.3 0 0 1-3.4-.9z"/></svg>',
  facebook:'<svg viewBox="0 0 24 24"><path d="M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.6 4.5-4.6 1.3 0 2.7.23 2.7.23v2.9h-1.5c-1.5 0-2 .93-2 1.9V12h3.3l-.53 3.5h-2.8v8.4A12 12 0 0 0 24 12z"/></svg>',
  linkedin:'<svg viewBox="0 0 24 24"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.42v1.56h.05a3.75 3.75 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46zM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56zM22.22 0H1.77C.8 0 0 .78 0 1.73v20.53C0 23.22.8 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.74V1.73C24 .78 23.2 0 22.22 0z"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M18.9 1.5h3.68l-8.04 9.19L24 22.5h-7.41l-5.8-7.58-6.64 7.58H.46l8.6-9.83L0 1.5h7.6l5.24 6.93zm-1.29 18.8h2.04L6.49 3.6H4.3z"/></svg>'
};
function socialIconLinks(obj){
  obj = obj || {};
  return ['youtube','instagram','tiktok','facebook','linkedin','x']
    .filter(k => obj[k] && obj[k].trim())
    .map(k => `<a href="${obj[k]}" target="_blank" rel="noopener" aria-label="${k}">${SOCIAL_ICONS[k]}</a>`).join('');
}

const SITE_URL = 'https://www.luxuryleasingacademy.com';
const attr = s => String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function shareMeta(title, meta) {
  meta = meta || {};
  const img  = meta.image || `${SITE_URL}/img/og-card.png`;
  const desc = meta.desc || C.brand.tagline;
  return `<meta name="description" content="${attr(desc)}">
<meta property="og:type" content="${meta.type || 'website'}">
<meta property="og:site_name" content="${attr(C.brand.name)}">
<meta property="og:title" content="${attr(title)}">
<meta property="og:description" content="${attr(desc)}">
${meta.url ? `<meta property="og:url" content="${meta.url}">` : ''}
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="${meta.image ? '1280' : '1200'}">
<meta property="og:image:height" content="${meta.image ? '720' : '630'}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${attr(title)}">
<meta name="twitter:description" content="${attr(desc)}">
<meta name="twitter:image" content="${img}">`;
}

function page(title, body, css, meta) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${title}</title>
${meta && meta.url ? `<link rel="canonical" href="${meta.url}">` : ''}
${shareMeta(title, meta)}
<link rel="icon" type="image/png" href="img/favicon.png">
<link rel="shortcut icon" type="image/png" href="img/favicon.png">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
${FONTS}
<style>${css || CSS_SHARED}</style>
${TRACKING}
${VERCEL_ANALYTICS}
</head>
<body>
${nav()}
${body}
${FOOTER}
${JS}
${COOKIE}
</body>
</html>`;
}

function esc(s){return s;}
function highlight(text, phrase, cls='em-gold'){
  if(!phrase || !text.includes(phrase)) return text;
  return text.replace(phrase, `<em style="font-style:italic;color:var(--gold)">${phrase}</em>`);
}

// ---- SEO: canonicals, sitemap collection, structured data ----
const SITEMAP_URLS = [];
const urlForFile = name => name === 'index.html' ? `${SITE_URL}/` : `${SITE_URL}/${name.replace(/\.html$/, '')}`;
const NOINDEX = /^(thanks\.html|thank-you-)/;          // conversion pages: keep out of Google
const SITEMAP_SKIP = /^(thanks\.html|thank-you-|hub\.html)/; // and out of the sitemap (hub is the bio-link page)
const ldjson = obj => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;

// ---- per-page share cards (img/og/, 1200x628) ----
// filename -> card image; pages not listed keep the default og-card.png
const OG_CARDS = {};
['home','courses','club','ebook','playbook','meet-matty','the-lease-up',
 'course-1','course-2','course-3','course-4','course-5','course-6','course-7','course-8','course-9']
  .forEach(k => { OG_CARDS[k === 'home' ? 'index.html' : `${k}.html`] = `${SITE_URL}/img/og/og-${k}.jpg`; });

const applyOgCard = (name, html) => {
  const card = OG_CARDS[name];
  if (!card) return html;
  return html
    .replace(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${card}">`)
    .replace(/<meta property="og:image:width" content="[^"]*">/, `<meta property="og:image:width" content="1200">`)
    .replace(/<meta property="og:image:height" content="[^"]*">/, `<meta property="og:image:height" content="628">`)
    .replace(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${card}">`);
};

// Every internal link uses the clean address (/courses, not courses.html). Vercel serves the
// clean address either way, but a link to the .html form sends visitors and Google through a
// redirect first. Files are still written as name.html; only the links change.
const cleanLinks = html => html
  .replace(/(href=["'])\/?index\.html(?=["'#?])/g, '$1/')
  .replace(/(href=["'])\/?((?:blog\/)?[a-z0-9-]+)\.html(?=["'#?])/g, '$1/$2')
  .replace(/(location\.href=')\/?([a-z0-9-]+)\.html(?=')/g, '$1/$2');

const write = (name, html) => {
  html = cleanLinks(html);
  const url = urlForFile(name);
  let head = '';
  if (!html.includes('rel="canonical"')) head += `\n<link rel="canonical" href="${url}">`;
  if (NOINDEX.test(name)) head += `\n<meta name="robots" content="noindex">`;
  if (head) html = html.replace('</title>', `</title>${head}`);
  html = applyOgCard(name, html);
  if (!SITEMAP_SKIP.test(name)) SITEMAP_URLS.push({ url });
  fs.writeFileSync(path.join(OUT, name), html);
  console.log('  built', name);
};

const THANKS_CSS = `
.ty{padding:64px 0 92px}
.ty-grid{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"head" "card" "note";gap:30px;max-width:660px;margin:0 auto;padding:0 28px}
.ty-head{grid-area:head;text-align:center}
.ty-head h1{font-size:clamp(32px,4.2vw,48px);margin-bottom:16px}
.ty-head p{color:var(--espresso-soft);font-size:17.5px;max-width:560px;margin:0 auto}
.ty-card{grid-area:card;background:var(--white);border:1px solid rgba(185,137,47,.18);border-radius:18px;padding:34px 32px;text-align:left;box-shadow:0 20px 50px rgba(42,32,24,.07)}
.ty-card h2{font-size:23px;margin-bottom:2px}
.ty-sender{display:grid;gap:5px;background:var(--cream);border-radius:12px;padding:14px 18px;margin:16px 0 22px;font-size:15px;color:var(--espresso-soft)}
.ty-sender .lbl{font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--haze)}
.ty-sender .who{display:flex;flex-wrap:wrap;gap:2px 12px;align-items:baseline}
.ty-sender b{color:var(--espresso)}
.ty-steps{list-style:none;counter-reset:tystep}
.ty-steps li{position:relative;padding:15px 0 15px 48px;border-top:1px solid rgba(185,137,47,.14);font-size:16px;color:var(--espresso-soft);line-height:1.55}
.ty-steps li:first-child{border-top:none}
.ty-steps li:last-child{padding-bottom:0}
.ty-steps li strong{color:var(--espresso);font-weight:600}
.ty-steps li::before{counter-increment:tystep;content:counter(tystep);position:absolute;left:0;top:14px;width:31px;height:31px;border-radius:50%;background:linear-gradient(120deg,var(--gold),var(--gold-bright));color:#fff;font-family:'Fraunces',serif;font-weight:600;font-size:15px;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 13px rgba(185,137,47,.3)}
.ty-cta{margin-top:26px}
.ty-cta .btn{display:block;text-align:center;font-size:16px;padding:15px 24px}
.ty-note{grid-area:note;font-size:14.5px;color:var(--haze);margin:0 auto;text-align:center;max-width:560px;line-height:1.6}
.ty-note a{color:var(--gold);font-weight:600;text-decoration:underline}
@media(min-width:980px){
.ty{padding:104px 0 128px}
.ty-grid{max-width:1160px;grid-template-columns:minmax(0,1fr) minmax(0,540px);grid-template-rows:auto 1fr;grid-template-areas:"head card" "note card";column-gap:84px;row-gap:28px;align-items:start}
.ty-head{text-align:left;padding-top:22px}
.ty-head h1{font-size:clamp(42px,3.8vw,56px);line-height:1.08;margin-bottom:20px}
.ty-head p{font-size:19px;line-height:1.55;max-width:470px;margin:0}
.ty-note{text-align:left;margin:0;max-width:470px;padding-top:26px;border-top:1px solid rgba(185,137,47,.22)}
.ty-card{padding:38px 36px}
}
@media(max-width:600px){.ty{padding:44px 0 72px}.ty-card{padding:26px 22px}.ty-grid{padding:0 20px;gap:26px}}
`;

function tyShell(o){
  const sender = `<div class="ty-sender"><span class="lbl">Look for an email from</span><span class="who"><b>${C.brand.name}</b><span>${C.brand.contactEmail}</span></span></div>`;
  const stepsHtml = o.steps.map(s => `<li>${s}</li>`).join('');
  const ctaHtml = o.cta ? `<div class="ty-cta"><a href="${o.cta.href}" class="btn btn-gold">${o.cta.label}</a></div>` : '';
  const noteHtml = o.note ? `<div class="ty-note">${o.note}</div>` : '';
  // Phones: heading, card, note stacked and centred. Wide screens: heading and note on the left, card on the right.
  return `<section class="ty"><div class="ty-grid">
  <header class="ty-head"><div class="eyebrow">${o.eyebrow}</div><h1>${o.h1}</h1><p>${o.intro}</p></header>
  <div class="ty-card">
    <h2>${o.inboxTitle}</h2>
    ${sender}
    <ol class="ty-steps">${stepsHtml}</ol>
    ${ctaHtml}
  </div>
  ${noteHtml}
</div></section>
${o.secondary || ''}`;
}


// ---------- HOME ----------
function buildHome() {
  const h = C.home;
  // "90%" -> the number counts up on scroll, the suffix stays put
  const big = /^(\d+)(.*)$/.exec(h.problemBig) || [null, '', h.problemBig];
  // Moving strip: the two hero stats plus the extra lines in content.json (home.marquee)
  const strip = [`${h.stat1Num} ${h.stat1Label.toLowerCase()}`, `${h.stat2Num} ${h.stat2Label.toLowerCase()}`].concat(h.marquee || []);
  const stripItems = strip.map(t => `<li>${t}</li>`).join('');
  const arrowL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>';
  const arrowR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
  const reasons = [
    ['Faster commissions, no waiting', 'Sales agents wait months to close one deal. Rental agents close multiple deals a week. Get paid faster, and more consistently.'],
    ['Clients who are ready to move', "Rental clients aren't browsing. They have a move-in date, a budget, and a decision to make. Fewer tire kickers, more closed deals."],
    ['A market most agents overlook', "Everyone fights over the same sales listings. Luxury rentals are high volume and high demand, and most agents don't even know the opportunity exists."],
  ].map(([t, p], i) => `<li class="hx-reason"><span class="hx-tick">${i + 1}<i aria-hidden="true">${i + 1}</i></span><h3>${t}</h3><p>${p}</p></li>`).join('\n      ');
  const pathSteps = [
    ['ebook.html', 'img/step-ebook.jpg', 'The free e-book, Luxury Leases, Real Profits', 'Start free', 'Download the e-book and learn the 9 secrets top earners use to build their rental businesses.', 'Get the Free E-Book'],
    ['courses.html', 'img/step-courses.jpg', 'All nine courses on a shelf', 'Learn the system', 'Nine courses covering everything from your first lease to scaling a rental empire. In order, step by step.', 'Browse the Courses'],
    ['club.html', 'img/step-club.jpg', 'The Elite Leasing Club', 'Go all in', 'The Elite Leasing Club: every course, weekly live coaching, and a community of agents actually closing deals.', 'Join the Club'],
  ].map(([href, img, alt, t, p, more], i) => `<a class="hx-step" href="${href}" data-cursor="View">
        <figure><img src="${img}" alt="${alt}" width="1200" height="751" loading="lazy"></figure>
        <div class="hx-step-body"><div class="hx-step-no">Step 0${i + 1}</div><h3>${t}</h3><p class="hx-step-txt">${p}</p><span class="hx-more">${more} &rarr;</span></div>
      </a>`).join('\n      ');

  const body = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@1,9..144,500&display=swap">
<div class="hx-cursor" aria-hidden="true"><span class="hx-cursor-disc"></span><span class="hx-cursor-label"></span></div>
<header class="hx-hero">
  <div class="hx-hero-pin">
    <figure class="hx-shot"><div class="hx-shot-clip"><div class="hx-shot-par"><div class="hx-shot-img"><img src="${C.images.heroPhoto}" alt="Matt Friedman, founder of ${C.brand.name}" width="1200" height="1600" fetchpriority="high"></div></div></div></figure>
    <div class="hx-copy">
      <div class="eyebrow">${h.eyebrow}</div>
      <h1>${highlight(h.heroHeadline, h.heroHighlight)}</h1>
      <p class="hx-sub">${h.heroSub}</p>
      <div class="hx-cta">
        <span class="hx-mag"><a href="club.html" class="btn btn-gold">Join the Elite Leasing Club</a></span>
        <span class="hx-mag"><a href="ebook.html" class="btn btn-ghost">Get the Free E-Book</a></span>
      </div>
      <dl class="hx-stats">
        <div><dt>${h.stat1Num}</dt><dd>${h.stat1Label}</dd></div>
        <div><dt>${h.stat2Num}</dt><dd>${h.stat2Label}</dd></div>
      </dl>
    </div>
  </div>
</header>
<div class="hx-marquee" aria-label="${C.brand.name} at a glance">
  <div class="hx-marquee-track"><ul>${stripItems}</ul><ul aria-hidden="true">${stripItems}</ul></div>
</div>
<section class="hx-band">
  <div class="hx-band-pin">
    <div class="hx-glow" aria-hidden="true"></div>
    <div class="hx-band-grid">
      <p class="hx-big" aria-label="${h.problemBig}"><span class="hx-count" data-to="${big[1]}" aria-hidden="true">${big[1]}</span><span aria-hidden="true">${big[2]}</span></p>
      <div>
        <h2>${h.problemHeadline}</h2>
        <p class="hx-band-body">${h.problemBody}</p>
      </div>
    </div>
  </div>
</section>
<section class="hx-model">
  <div class="hx-head"><div class="eyebrow">The Model</div><h2>Why agents across the country are switching to luxury leasing</h2></div>
  <div class="hx-reasons-wrap">
    <span class="hx-line" aria-hidden="true"></span>
    <ol class="hx-reasons">
      ${reasons}
    </ol>
  </div>
</section>
<section class="hx-path">
  <div class="hx-path-in">
    <div class="hx-head"><div class="eyebrow">The Path</div><h2>Your path to a real luxury rental business</h2></div>
    <div class="hx-rail" id="hxRail" tabindex="0" aria-label="Three steps, swipe or use the arrows">
      ${pathSteps}
    </div>
    <div class="hx-rail-nav">
      <button type="button" id="hxPrev" aria-label="Previous step">${arrowL}</button>
      <span id="hxPos">01 / 03</span>
      <button type="button" id="hxNext" aria-label="Next step">${arrowR}</button>
    </div>
  </div>
</section>
<section class="hx-final">
  <div class="hx-glow" aria-hidden="true"></div>
  <div class="hx-final-in">
    <h2>${h.finalHeadline}</h2>
    <p class="hx-final-sub">${h.finalSub}</p>
    <span class="hx-mag"><a href="club.html" class="btn btn-gold">Join the Elite Leasing Club</a></span>
    <p class="hx-micro">Not ready yet? <a href="ebook.html">Start with the free e-book.</a></p>
  </div>
</section>
<script defer src="js/gsap.min.js"></script>
<script defer src="js/ScrollTrigger.min.js"></script>
<script defer src="js/lenis.min.js"></script>
<script defer src="js/home.js"></script>`;
  write('index.html', page(`${C.brand.name} | Build a Luxury Rental Business`, body + ldjson({
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": C.brand.name,
    "url": `${SITE_URL}/`,
    "logo": `${SITE_URL}/img/crest.png`,
    "email": C.brand.contactEmail,
    "founder": { "@type": "Person", "name": "Matt Friedman", "url": "https://mattyv3rse.com" },
    "address": { "@type": "PostalAddress", "streetAddress": "1 E Erie St", "addressLocality": "Chicago", "addressRegion": "IL", "addressCountry": "US" }
  }), CSS_HOME + '\n' + CSS_HOME_SCROLL));
}

// ---------- CLUB ----------
function buildClub() {
  const cl = C.club;
  const join = C.links.clubCheckout;
  const price = CLUB_NOW;
  const two = n => String(n).padStart(2, '0');
  // Until every course is open, each one in the list is marked open or coming soon.
  const courseTag = c => ALL_LIVE ? '' : `<span class="kx-state${isLive(c) ? ' open' : ''}">${isLive(c) ? 'Open now' : 'Coming soon'}</span>`;
  const courseList = COURSES.map(c => `<li><a href="${c.slug}.html"><b>${two(c.n)}</b><span class="kx-ct">${c.title}</span>${courseTag(c)}</a></li>`).join('');
  const heroSub = ALL_LIVE ? cl.heroSub : cl.heroSub.replace(/^All 9 courses\./, 'All 9 courses, opening one at a time.');
  const coursesText = 'The complete curriculum, in order, from your first lease to a scaled rental business. 300+ lessons.' + (ALL_LIVE ? '' : ` ${OPEN_NAMES} ${OPEN_VERB} open now. The rest open one at a time, and each is yours the day it opens.`);
  // The five parts of the membership. [title, value tag, text, extra markup]
  const vals = [
    ['All 9 courses, full access', `${C.pricing.coursesValue} value`, coursesText, `<ul class="kx-courses">${courseList}</ul>`],
    ['Weekly live strategy sessions', '', "Real coaching on what's working right now. Bring your deals, your objections, your stuck points. Leave with answers.", ''],
    ['The private community', '', 'Agents who close, sharing scripts, wins, and market intel. No spectators.', ''],
    ['The complete deliverables vault', `${C.pricing.deliverablesValue} value`, 'Done-for-you tools that replace years of trial and error: the 30-Day Action Plan, the Building Bible, the Objection Handling Playbook, the Follow-Up Script Vault, the Content Repurposing Flowchart, the Income Tracker &amp; Commission Forecast, and dozens more.', ''],
    ['The Lease Up, every Sunday', '', 'Weekly strategies and market insights in your inbox. Stay sharp between sessions.', ''],
  ].map(([t, tag, p, extra], i) => `<li class="kx-val"><span class="kx-tick">${i + 1}<i aria-hidden="true">${i + 1}</i></span><h3>${t}${tag ? ` <span>${tag}</span>` : ''}</h3><p>${p}</p>${extra}</li>`).join('\n        ');
  const strip = ['All 9 courses', 'Weekly live coaching', 'The private community', '70+ done-for-you tools', 'The Lease Up, every Sunday'].map(t => `<li>${t}</li>`).join('');
  // Three ways to do this. Each row: [what, alone, one by one, the Club]
  const no = '<span class="no">&#10005;</span>';
  const ways = [
    ['All 9 courses', no, PRICE(C.pricing.coursesValue), '<span class="yes">&#10003; Included</span>'],
    ['Weekly live coaching', no, no, '<span class="yes">&#10003;</span>'],
    ['Private community', no, no, '<span class="yes">&#10003;</span>'],
    ['Deliverables vault', no, 'Per course only', '<span class="yes">&#10003; All 70+</span>'],
    ['Cost', 'Years of lost commissions', `Over ${PRICE(C.pricing.totalValue)}`, `${price}/mo`],
  ].map(([what, alone, each, club]) => `<tr><th scope="row">${what}</th><td data-label="Figure it out alone"><span>${alone}</span></td><td data-label="Buy courses one by one"><span>${each}</span></td><td class="club" data-label="Elite Leasing Club"><span>${club}</span></td></tr>`).join('\n        ');
  const faqs = [
    ['Do I need a real estate license first?', "You'll need a license to close deals, but you don't need one to start. Course 1 walks you through the licensing path step by step, so plenty of members join while their license is in progress and hit the ground running the day it clears."],
    ["I'm brand new. Will this work for me?", "That's exactly who the system was built for. Course 1 starts at zero, and the 30-Day Action Plan gives you your entire first month, day by day. You'll always know what to do next."],
    ["I'm not in Chicago. Does this work in my city?", 'Yes. Chicago is where the system was built, but every framework, from the Building Bible to the lead gen playbooks, is designed to replicate in any major metro market. The principles are the same; only the building names change.'],
    ['How is the Club different from buying courses?', 'Courses teach. The Club coaches. You get every course included, plus weekly live sessions where you can bring your actual deals and roadblocks, plus a community of agents doing the work alongside you.'],
    ['What if I want to cancel?', 'Cancel anytime, no contracts, no hoops. You keep access through the end of your billing period.'],
  ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n      ');
  const body = `<header class="kx-hero">
  <div class="kx-hero-glow"></div>
  <div class="kx-hero-in">
    <div class="kx-copy">
      <div class="eyebrow">${cl.eyebrow}</div>
      <h1>${highlight(cl.heroHeadline, cl.heroHighlight)}</h1>
      <p class="kx-sub">${heroSub}</p>
      <div class="kx-buy"><a href="${join}" class="btn btn-gold">Join the Club &middot;&nbsp;${CLUB_WAS}${price}/month</a><span class="micro">Cancel anytime. No contracts.</span></div>
      ${FOUNDERS_NOTE}
      <dl class="kx-stats">
        <div><dt>${COURSES.length}</dt><dd>Courses</dd></div>
        <div><dt>300+</dt><dd>Lessons</dd></div>
        <div><dt>70+</dt><dd>Tools</dd></div>
      </dl>
    </div>
    <figure class="kx-shot"><img src="img/club-hero.webp" alt="Inside the Elite Leasing Club" width="1586" height="992" fetchpriority="high"></figure>
  </div>
</header>
<div class="kx-marquee" aria-label="What the Club includes">
  <div class="kx-marquee-track"><ul>${strip}</ul><ul aria-hidden="true">${strip}</ul></div>
</div>
<section class="kx-get">
  <div class="wrap kx-split">
    <div class="kx-side rv">
      <div class="eyebrow">The Value Stack</div>
      <h2>What you get the moment you join</h2>
      <div class="kx-total"><div class="old">Total value if bought separately: <s>over ${C.pricing.totalValue}</s></div><div class="deal">Yours inside the Club for <b>${CLUB_WAS}${price}<small>/month</small></b></div></div>
      <a href="${join}" class="btn btn-gold">Join the Club</a>
    </div>
    <div class="kx-vals-wrap">
      <span class="kx-val-line" aria-hidden="true"></span>
      <ol class="kx-vals">
        ${vals}
      </ol>
    </div>
  </div>
</section>
<section class="kx-who">
  <div class="wrap kx-two">
    <div><h2 class="rv">This is for you if</h2><ul class="kx-list yes"><li>You're new and want the full roadmap instead of piecing it together from free videos</li><li>You're licensed but stuck, and tired of guessing what to do next</li><li>You're ready to treat rentals like a real business, not a side hustle</li></ul></div>
    <div><h2 class="rv">This is not for you if</h2><ul class="kx-list no"><li>You want a get-rich-quick shortcut</li><li>You won't show up and do the work</li><li>You'd rather collect courses than close leases</li></ul></div>
  </div>
</section>
<section class="kx-math">
  <div class="kx-math-glow"></div>
  <div class="wrap kx-split">
    <div>
      <div class="eyebrow rv">The Math</div>
      <h2 class="rv">One lease pays for your membership. <em>Many times over.</em></h2>
      <p class="kx-math-close">Land just <strong>one extra lease a year</strong> and the membership has already paid for itself. The agents inside are closing far more than that.</p>
    </div>
    <div class="kx-figs rv">
      <div><div class="kx-fig-num">${PRICE(C.pricing.commissionLow)}</div><div class="kx-fig-lbl">Typical luxury lease commission</div></div>
      <div class="kx-vs">vs</div>
      <div><div class="kx-fig-num">${price}</div><div class="kx-fig-lbl">Per month in the Club</div></div>
    </div>
  </div>
</section>
<section class="kx-ways">
  <div class="wrap">
    <div class="kx-ways-head rv"><div class="eyebrow">Compare Your Paths</div><h2>Three ways to do this</h2></div>
    <table class="kx-table rv">
      <thead><tr><th></th><th scope="col">Figure it out alone</th><th scope="col">Buy courses one by one</th><th scope="col" class="club">Elite Leasing Club</th></tr></thead>
      <tbody>
        ${ways}
      </tbody>
    </table>
  </div>
</section>
<section class="kx-faq">
  <div class="wrap kx-split">
    <div class="kx-side rv"><div class="eyebrow">Questions</div><h2>Everything you're wondering</h2></div>
    <div class="rv">
      ${faqs}
    </div>
  </div>
</section>
<section class="final" id="join">
  <div class="glow"></div>
  <div class="wrap">
    <h2 class="rv">${cl.finalHeadline}</h2>
    <p class="rv">Every course. Weekly coaching. A community that closes.</p>
    <a href="${join}" class="btn btn-gold rv" style="font-size:17px;padding:16px 38px">Join the Elite Leasing Club &middot;&nbsp;${CLUB_WAS}${price}/month</a>
    <div class="micro rv">Not ready yet? <a href="ebook.html">Start with the free e-book.</a></div>
  </div>
</section>
<script defer src="js/gsap.min.js"></script>
<script defer src="js/ScrollTrigger.min.js"></script>
<script defer src="js/club.js"></script>`;
  write('club.html', page(`The Elite Leasing Club | ${C.brand.name}`, body, CSS_SHARED + '\n' + CSS_CLUB));
}

// ---------- COURSES CATALOG ----------
// Wears the Club page's look: same dark hero, moving strip, open rows and dark band (kx- styles),
// plus the few extras in templates_css_club_family.css (kf-).
function buildCourses() {
  const two = n => String(n).padStart(2, '0');
  const club = CLUB_NOW;
  const lessons = COURSES.reduce((t, c) => t + c.lessons, 0);
  // One open row per course. The whole row is the link to that course's page.
  const row = c => `<li class="kx-val"><span class="kx-tick">${two(c.n)}<i aria-hidden="true">${two(c.n)}</i></span><a class="kf-course" href="${c.slug}.html"><h3>${c.title}</h3><div class="kf-course-meta"><span>${c.level}</span><i aria-hidden="true"> &middot; </i><span>${c.lessons} lessons</span></div><p>${c.promise}</p><div class="kf-course-foot">${isLive(c) ? PRICE(c.price) : '<span class="soon">Coming soon</span>'}<span>Learn More &rarr;</span></div><img src="img/c${c.n}-box.webp" alt="${c.title} course box" width="679" height="1000" loading="lazy"></a></li>`;
  const phase = p => `<section class="kf-phase${p.n % 2 ? '' : ' alt'}" id="phase-${p.n}" aria-labelledby="phase-${p.n}-title">
  <div class="wrap kx-split">
    <div class="kx-side rv">
      <div class="eyebrow">Phase ${p.n}</div>
      <h2 id="phase-${p.n}-title">${p.name}</h2>
      <p class="kf-phase-out">${p.outcome}</p>
      <div class="kf-phase-range">${p.range}</div>
    </div>
    <div class="kx-vals-wrap">
      <span class="kx-val-line" aria-hidden="true"></span>
      <ol class="kx-vals" start="${COURSES[p.idxs[0]].n}">
        ${p.idxs.map(i => row(COURSES[i])).join('\n        ')}
      </ol>
    </div>
  </div>
</section>`;
  const strip = [...PHASES.map(p => p.name), 'Nine courses', 'One system'].map(t => `<li>${t}</li>`).join('');
  // "Want all nine?" sits between Phase 2 and Phase 3, as the Club page's dark band.
  const wantAll = `<section class="kx-math">
  <div class="kx-math-glow"></div>
  <div class="wrap kx-split">
    <div>
      <div class="eyebrow rv">${C.club.eyebrow}</div>
      <h2 class="rv">Want all nine?</h2>
      <p class="kx-math-close">Club members get every course, weekly coaching, and the full deliverables vault for <strong>${CLUB_WAS}${club}/month</strong>.</p>
      <a href="club.html" class="btn btn-gold rv">See the Club &rarr;</a>
    </div>
    <div class="kx-figs rv">
      <div><div class="kx-fig-num">${PRICE(C.pricing.coursesValue)}</div><div class="kx-fig-lbl">All nine courses, bought one by one</div></div>
      <div class="kx-vs">vs</div>
      <div><div class="kx-fig-num">${club}</div><div class="kx-fig-lbl">Per month in the Club</div></div>
    </div>
  </div>
</section>`;
  const body = `<header class="kx-hero">
  <div class="kx-hero-glow"></div>
  <div class="kx-hero-in">
    <div class="kx-copy">
      <div class="eyebrow">The Curriculum</div>
      <h1>Three phases.<br><em>One system.</em></h1>
      <p class="kx-sub">Nine courses, taken in order, from your first lease to a scaled rental business.</p>
      <div class="kx-buy"><a href="#phase-1" class="btn btn-gold">Start with Phase 1</a><span class="micro">${CLUB_LINE} <a href="club.html">the Club</a> for ${CLUB_WAS}${club}/mo</span></div>
      <dl class="kx-stats">
        <div><dt>${PHASES.length}</dt><dd>Phases</dd></div>
        <div><dt>${COURSES.length}</dt><dd>Courses</dd></div>
        <div><dt>${Math.floor(lessons / 100) * 100}+</dt><dd>Lessons</dd></div>
      </dl>
    </div>
    <figure class="kx-shot"><img src="${C.images.coursesHero || 'img/step-courses.jpg'}" alt="The nine Luxury Leasing Academy courses on a shelf" width="1200" height="751" fetchpriority="high"></figure>
  </div>
</header>
<div class="kx-marquee" aria-label="The three phases">
  <div class="kx-marquee-track"><ul>${strip}</ul><ul aria-hidden="true">${strip}</ul></div>
</div>
${phase(PHASES[0])}
${phase(PHASES[1])}
${wantAll}
${PHASES.slice(2).map(phase).join('\n')}
<section class="final">
  <div class="glow"></div>
  <div class="wrap">
    <h2 class="rv">Or skip the math. Get everything.</h2>
    <p class="rv">The Club includes all nine courses plus weekly live coaching.</p>
    <a href="club.html" class="btn btn-gold rv" style="font-size:17px;padding:16px 38px">Join the Elite Leasing Club</a>
  </div>
</section>
<script defer src="js/gsap.min.js"></script>
<script defer src="js/ScrollTrigger.min.js"></script>
<script defer src="js/club.js"></script>`;
  write('courses.html', page(`Courses | ${C.brand.name}`, body, CSS_SHARED + '\n' + CSS_CLUB + '\n' + CSS_CLUB_FAMILY, { desc: 'Nine courses in three phases: Launch, Pipeline, and Brand and Scale. The complete luxury leasing curriculum, taken in order.' }));
}

// ---------- COURSE DETAIL ----------
// Short description shown when a module card is expanded (course detail page).
const MODULE_DESC = {
 1:["Get oriented before anything else: how the program works, what to expect, and how to set yourself up for a strong start. You'll leave with a clear picture of the path ahead.","What the luxury rental market actually is, who the clients are, and why this niche pays. You'll see how high-end leasing differs from standard rentals and from sales.","The licensing steps, what they involve, and how to move through them without wasting time. A clear route from where you are now to legally working with clients.","How to evaluate brokerages so you land somewhere that supports luxury leasing. Covers the questions to ask, the splits to understand, and the red flags to avoid.","How to study your city block by block and building by building. You'll learn your inventory well enough to speak with authority to any client.","The systems, tools, and habits that make you look and operate like a professional from day one. The basics clients quietly judge you on.","The mental habits that carry agents through a slow first few months. How to stay consistent while your results are still building.","A step-by-step plan for agents starting from scratch. Your first moves, in order, so you always know what to do next.","A step-by-step plan for agents who already have a license or some experience. Where to focus so you build momentum faster."],
 2:["What this course covers and how to use it. A quick map of how you'll build your list of go-to buildings.","What separates a property worth your time from one that drains it. The features, price points, and building types that lead to real commissions.","How to find and vet buildings before you ever set foot inside. The sources and signals that tell you where the deals are.","A framework for scoring buildings on commission, ease, and client fit. How to start the Building Bible you'll rely on for years.","How to get property managers and leasing offices to know you, trust you, and send you deals. The outreach that turns a cold building warm.","The common obstacles at this stage and how to work through them. What to do when buildings are slow to respond or inventory is tight.","Your step-by-step plan to build a working list of buildings and relationships. Clear next moves you can start this week."],
 3:["What lead generation really is and why consistency beats luck. How to think about your pipeline as a system you control.","How to turn the people you already know into your first and best source of leads. Outreach that feels natural, not pushy.","Where online leads come from and how to capture them. The platforms, profiles, and follow-up that actually convert.","The in-person and local strategies most agents ignore. How to generate leads through networking, events, and your neighborhood.","How to tell a real lead from a time-waster, and how to follow up so leads don't go cold. The cadence that turns names into appointments.","What to do when your pipeline runs dry or your outreach stalls. Fixes for the common lead gen slumps.","A daily and weekly prospecting plan you can run on repeat. Your lead gen routine, mapped out."],
 4:["What closing really means and what this course will teach you. A quick look at the mindset shift ahead.","The internal game behind confident closing. How top agents lead the conversation instead of chasing it.","How to connect with clients quickly so they trust your guidance. The early moves that set up an easy close later.","How and when to ask for the commitment without being pushy. Timing and language that make the ask feel natural.","The objections you'll hear again and again, and how to answer each one. How to keep a maybe from becoming a no.","Walking a client smoothly from yes to signed. The steps that keep deals from falling apart at the finish line.","What to do when clients stall, ghost, or hesitate. How to recover a deal that looks stuck.","Your plan to practice and sharpen your closing until it's second nature. Clear reps to run on your next showings."],
 5:["Why the way you manage clients decides whether they come back and refer you. A preview of the systems you'll build.","The basics of staying organized and responsive so nothing slips. How small touches build long-term trust.","How to make every client feel looked after, whatever their budget. The service details that get you remembered and recommended.","How to stay in front of past clients and contacts without feeling like a nuisance. The follow-up rhythm that keeps you top of mind.","The tools that let you manage more clients without dropping the ball. How to set up a simple system that runs itself.","How to ask for and earn referrals on purpose, not by chance. Turning one happy client into several.","Handling difficult clients, quiet stretches, and dropped follow-ups. How to keep relationships healthy over time.","Your plan to set up a client system and referral engine. The steps to put this into practice."],
 6:["Why your brand is working for or against you whether you build it or not. What this course will help you shape.","What a personal brand actually does for an agent and why it matters more than most realize. How a strong brand brings clients to you.","Defining your voice, your look, and what you stand for. The core pieces that make your brand recognizable.","How to look honestly at your current presence and find the gaps. A clear read on where you stand today.","How to make content that sounds like you and speaks to your clients. The formats that build recognition over time.","How to grow an audience that actually cares, not just a follower count. Turning attention into relationships.","How to grow faster by working with the right people. Finding and approaching partners who share your audience.","How to tell what's working and do more of it. The simple metrics worth watching.","How to keep your brand consistent once the initial push is over. Staying visible without burning out.","Your plan to build and launch your brand step by step. Where to start and what comes next."],
 7:["How social media fits into a real leasing business. A preview of the system you'll build instead of posting at random.","Why social media is one of the highest-leverage tools an agent has. What it can do when you run it with intent.","How to set goals and pick the right platforms for your market. A plan before you post.","How to create posts, videos, and stories that grow your reach without ad spend. The content types that earn attention.","The basics of running ads that bring in leads. How to start small and spend without wasting money.","How to build a following that responds and reaches out. The engagement habits that compound over time.","How to team up with others to reach new audiences. Collaborations that put you in front of the right people.","How to read your numbers and improve what you post. Focusing on the metrics that matter.","How to keep growing without letting content take over your week. Systems to produce more with less effort.","Your plan to run social media like a system. Clear next steps to put it in motion."],
 8:["The shift from being a busy agent to running a real business. What this course will help you put in place.","The vision, structure, and legal basics a business needs underneath it. Setting the groundwork before you scale.","How to grow lead flow beyond what you can generate by hand. Turning lead gen into a repeatable engine.","How to track your numbers, plan, and run your business by the math. The financial habits that keep you in control.","When and how to hire, and who to bring on first. How to delegate without losing quality.","The tools that let you do more without adding hours. How to automate the repetitive parts of your business.","How to grow steadily without breaking what already works. Keeping quality high as volume rises.","Your plan to put business systems in place. The steps to move from agent to owner."],
 9:["What real scale looks like once the business already works. A preview of how to multiply, not just maintain.","How to know you're ready to scale and why timing matters. The signs that it's time to push.","How to grow lead flow at a larger scale. Systems that keep the pipeline full as you expand.","Using data and modern tools to run a bigger operation. How to make decisions from numbers, not guesses.","How to tighten your systems so growth doesn't create chaos. Doing more with less friction.","How to grow and lead a larger team. Hiring, onboarding, and building a culture that holds.","How to improve margins and manage money at scale. Getting more out of every dollar the business earns.","How to keep growing and when to move into a second market. Expanding without losing your footing.","Your plan to scale with structure. The steps to multiply what you've built."],
};

function buildCourseDetail(c) {
  const enroll = C.links.courseCheckout['c' + c.n];
  const phase = PHASES.find(p => p.idxs.includes(c.n - 1)) || PHASES[0];
  const two = n => String(n).padStart(2, '0');
  // Courses with a desk photo (content.json > images.coursePhotos) get the dark hero the Club, Courses and E-Book pages use.
  // The rest keep the course box on the arch until their photo is added.
  const photos = C.images.coursePhotos || {};
  const photo = photos['c' + c.n];
  const mdesc = MODULE_DESC[c.n] || [];
  const mods = c.modules.map((m, i) => `<li class="cx-mod"><span class="cx-tick">${two(i + 1)}<i aria-hidden="true">${two(i + 1)}</i></span><h3>${m}</h3>${mdesc[i] ? `<p>${mdesc[i]}</p>` : ''}</li>`).join('\n          ');
  const whos = c.who.map(w => `<li>${w}</li>`).join('');
  const tools = c.deliverables.map(d => `<li>${d}</li>`).join('');
  const kit = c.deliverables.length
    ? `<div class="rv"><div class="cx-kit-num" data-to="${c.deliverables.length}">${c.deliverables.length}</div><div class="cx-kit-label">Done-for-you tools</div></div>
      <div><div class="eyebrow rv">The Toolkit</div><h2 class="rv">Your deliverables</h2><p class="rv">These aren't worksheets for the sake of worksheets; they're the actual systems used in the field.</p><ul class="cx-tools">${tools}</ul></div>`
    : `<div></div><div><div class="eyebrow rv">The Toolkit</div><h2 class="rv">Your deliverables</h2><p class="rv">Deliverables for this course are being finalized and will be included at launch.</p></div>`;
  // The nine courses in their three phases, with this one marked.
  const rail = PHASES.map(p => `<div><div class="cx-rail-label">Phase ${p.n} <b>${p.name}</b></div><div class="cx-dots">${p.idxs.map(i => { const k = COURSES[i]; const label = `Course ${k.n}: ${k.title}`; return `<a class="cx-dot${k.n === c.n ? ' on' : ''}" href="${k.slug}.html" title="${attr(label)}" aria-label="${attr(label)}"${k.n === c.n ? ' aria-current="page"' : ''}>${k.n}</a>`; }).join('')}</div></div>`).join('\n      ');
  const nx = COURSES[c.n];        // the next course (COURSES is zero-based, c.n is one-based)
  const pv = COURSES[c.n - 2];    // the previous course
  const up = nx
    ? `<a class="cx-up rv" href="${nx.slug}.html"><div class="cx-up-art">${photos['c' + nx.n] ? `<img class="photo" src="${photos['c' + nx.n].replace(/\.webp$/, '-960.webp')}" alt="${attr(nx.title)}" loading="lazy">` : `<img class="box" src="img/c${nx.n}-box.webp" alt="${attr(nx.title)} course box" loading="lazy">`}</div><div class="cx-up-body"><div class="cx-up-kicker">Up next &middot; Course ${nx.n}</div><h3>${nx.title}</h3><p>${nx.promise}</p><span class="cx-up-more">View the course &rarr;</span></div></a>`
    : `<a class="cx-up rv" href="club.html"><div class="cx-up-art"><img class="photo" src="img/step-club.jpg" alt="The Elite Leasing Club" loading="lazy"></div><div class="cx-up-body"><div class="cx-up-kicker">Go all in</div><h3>The Elite Leasing Club</h3><p>${C.home.finalSub}</p><span class="cx-up-more">${C.nav.joinButton} &rarr;</span></div></a>`;
  const prev = pv ? `<a class="cx-prev" href="${pv.slug}.html">&larr; Previous: <b>Course ${pv.n}, ${pv.title}</b></a>` : '';
  // A long phase name ("Brand and Scale") does not leave room for the level on the same line of the dark hero,
  // so there the level takes its own line instead of wrapping behind a stray diamond.
  const crumb = `<div class="cx-crumb${phase.name.length > 10 ? ' long' : ''}"><a href="courses.html#phase-${phase.n}">Phase ${phase.n}: ${phase.name}</a><i aria-hidden="true"></i><span>Course ${c.n} of ${COURSES.length}</span><i class="cx-lvl" aria-hidden="true"></i><span class="cx-lvl">${c.level}</span></div>`;
  const strip = c.modules.filter(m => !/^welcome$/i.test(m.trim())).map(m => `<li>${m}</li>`).join('');   // the moving strip: this course's modules

  const photoHero = `<header class="kx-hero">
  <div class="kx-hero-glow"></div>
  <div class="kx-hero-in">
    <div class="kx-copy">
      ${crumb}
      <h1>${c.title}</h1>
      <p class="kx-sub">${c.promise}</p>
      <div class="kx-buy">${isLive(c) ? `<a href="${enroll}" class="btn btn-gold">Enroll Now &middot;&nbsp;${PRICE(c.price)}</a>` : waitlist(c, 'wl-dark')}<span class="micro">${CLUB_LINE} <a href="club.html">the Club</a> for ${CLUB_WAS}${CLUB_NOW}/mo</span></div>
      <dl class="kx-stats">
        <div><dt>${c.lessons}</dt><dd>Lessons</dd></div>
        <div><dt>${c.modules.length}</dt><dd>Modules</dd></div>
        <div><dt>${c.deliverables.length}</dt><dd>Tools</dd></div>
      </dl>
    </div>
    <figure class="kx-shot"><img src="${photo}" alt="${attr(c.title)}, course ${c.n} of the Luxury Leasing Academy" width="1600" height="1002" fetchpriority="high"></figure>
  </div>
</header>
<div class="kx-marquee" aria-label="What this course covers">
  <div class="kx-marquee-track"><ul>${strip}</ul><ul aria-hidden="true">${strip}</ul></div>
</div>`;
  const boxHero = `<header class="cx-hero">
  <div class="wrap cx-hero-grid">
    <figure class="cx-stage"><div class="cx-box"><img src="img/c${c.n}-box.webp" alt="${attr(c.title)} course box" fetchpriority="high"></div></figure>
    <div>
      <div class="cx-crumb"><a href="courses.html#phase-${phase.n}">Phase ${phase.n}: ${phase.name}</a><i aria-hidden="true"></i><span>Course ${c.n} of ${COURSES.length}</span><i class="cx-lvl" aria-hidden="true"></i><span class="cx-lvl">${c.level}</span></div>
      <h1>${c.title}</h1>
      <p class="cx-promise">${c.promise}</p>
      <div class="cx-buy">${isLive(c) ? `<a href="${enroll}" class="btn btn-gold">Enroll Now &middot;&nbsp;${PRICE(c.price)}</a>` : waitlist(c)}<span class="alt">${CLUB_LINE} <a href="club.html">the Club</a> for ${CLUB_WAS}${CLUB_NOW}/mo</span></div>
      <dl class="cx-stats">
        <div><dt>${c.lessons}</dt><dd>Lessons</dd></div>
        <div><dt>${c.modules.length}</dt><dd>Modules</dd></div>
        <div><dt>${c.deliverables.length}</dt><dd>Tools</dd></div>
      </dl>
    </div>
  </div>
</header>`;
  const body = `${photo ? photoHero : boxHero}
<section class="cx-who">
  <div class="wrap cx-split">
    <div class="rv"><div class="eyebrow">Who This Is For</div><h2>This course is built for you if</h2></div>
    <ul class="cx-who-list">${whos}</ul>
  </div>
</section>
<section class="cx-cur">
  <div class="wrap cx-split">
    <div class="cx-side rv"><div class="eyebrow">The Curriculum</div><h2>What you'll learn</h2><p>${c.modules.length} modules, ${c.lessons} lessons. Slide-based video lessons you can take at your own pace.</p>${isLive(c) ? `<a href="${enroll}" class="btn btn-gold">Enroll Now &middot;&nbsp;${PRICE(c.price)}</a>` : waitlist(c)}</div>
    <div class="cx-mods-wrap">
      <span class="cx-mod-line" aria-hidden="true"></span>
      <ol class="cx-mods">
          ${mods}
      </ol>
    </div>
  </div>
</section>
<section class="cx-kit">
  <div class="cx-kit-glow"></div>
  <div class="wrap cx-split">
      ${kit}
  </div>
</section>
<section class="cx-fit">
  <div class="wrap">
    <div class="cx-fit-head rv"><div class="eyebrow">The System</div><h2>Where this course fits</h2><p style="color:var(--espresso-soft);font-size:18px;margin-top:16px">Course ${c.n} of ${COURSES.length}, in Phase ${phase.n}: ${phase.name}. ${phase.outcome}</p></div>
    <div class="cx-rail rv">
      ${rail}
    </div>
    ${up}
    ${prev}
  </div>
</section>
<section class="final">
  <div class="glow"></div>
  <div class="wrap">
    ${isLive(c) ? `<h2 class="rv">Take this course. Or take everything.</h2>
    <p class="rv">This course: ${PRICE(c.price)} one-time. Every course plus weekly coaching: ${CLUB_WAS}${CLUB_NOW}/month.</p>
    <div class="final-btns rv"><a href="${enroll}" class="btn btn-gold">Enroll in ${c.title}</a><a href="club.html" class="btn btn-ghost" style="border-color:var(--gold-bright);color:var(--gold-bright)">Join the Club</a></div>`
    : `<h2 class="rv">This course opens soon.</h2>
    <p class="rv">Get one email the day it does. Or join the Club for ${CLUB_WAS}${CLUB_NOW}/month and get every course as it opens.</p>
    <div class="wl-final rv">${waitlist(c, 'wl-dark')}<a href="club.html" class="btn btn-ghost" style="border-color:var(--gold-bright);color:var(--gold-bright)">Join the Club</a></div>`}
  </div>
</section>
<script defer src="js/gsap.min.js"></script>
<script defer src="js/ScrollTrigger.min.js"></script>
${photo ? '<script defer src="js/club.js"></script>\n' : ''}<script defer src="js/course.js"></script>${isLive(c) ? '' : '\n' + WAITLIST_JS}`;
  write(`${c.slug}.html`, page(`${c.title} | ${C.brand.name}`, body, CSS_SHARED + '\n' + (photo ? CSS_CLUB + '\n' : '') + CSS_COURSE));
}


// ---------- EBOOK ----------
// Wears the Club page's look (kx- styles) plus the extras in templates_css_club_family.css (kf-).
function buildEbook() {
  const e = C.ebook;
  const form = cls => `<form class="optform optform-stack${cls}" data-optin><input type="text" name="firstname" placeholder="First name" required><input type="email" placeholder="Your best email" required><button class="btn btn-gold" type="submit">${e.formButton}</button></form>`;
  const strip = ['9 secrets', 'A 30-minute read', 'Free', 'Delivered instantly'].map(t => `<li>${t}</li>`).join('');
  const learn = [
    'Why luxury rentals can outpace sales commissions, especially in your first 1 to 3 years',
    'The <strong>Power 25</strong> framework for building a network that sends you deals',
    'The showing strategy that closes leases in the first 90 seconds',
    'How to build a personal brand that attracts clients without chasing them',
    'The system and referral engine behind a scalable rental business',
  ].map(t => `<li>${t}</li>`).join('');
  const body = `<header class="kx-hero kf-ebook-hero">
  <div class="kx-hero-glow"></div>
  <div class="kx-hero-in">
    <div class="kx-copy">
      <div class="eyebrow">Free E-Book</div>
      <h1>${highlight(e.heroHeadline, e.heroHighlight)}</h1>
      <p class="kx-sub">${e.heroSub}</p>
      ${form(' optform-left')}
      <div class="form-micro">Delivered instantly. No spam, unsubscribe anytime.</div>
    </div>
    <figure class="kx-shot"><img src="${C.images.ebookHero || C.images.ebookCover}" alt="The free e-book, Luxury Leases, Real Profits" width="1200" height="751" fetchpriority="high"></figure>
  </div>
</header>
<div class="kx-marquee" aria-label="About the e-book">
  <div class="kx-marquee-track"><ul>${strip}</ul><ul aria-hidden="true">${strip}</ul></div>
</div>
<section class="kf-learn">
  <div class="wrap kx-split">
    <div class="kx-side rv"><div class="eyebrow">Inside The Book</div><h2>What you'll learn</h2></div>
    <ul class="kx-list yes">${learn}</ul>
  </div>
</section>
<section class="kx-math">
  <div class="kx-math-glow"></div>
  <div class="wrap kx-split">
    <div class="kx-figs kf-figs-right rv"><div class="kx-fig-num" aria-hidden="true">99<span class="kf-of">/100</span></div></div>
    <div>
      <h2 class="rv">99 out of 100 agents enter real estate chasing sales and wondering why nothing is working.</h2>
      <p class="kx-math-close">This guide is the playbook for the one who doesn't.</p>
    </div>
  </div>
</section>
<section class="kf-copy">
  <div class="wrap">
    <h2 class="rv">Get your free copy</h2>
    ${form(' rv')}
    <div class="form-micro rv">Delivered instantly. No spam, unsubscribe anytime.</div>
  </div>
</section>
<script defer src="js/gsap.min.js"></script>
<script defer src="js/ScrollTrigger.min.js"></script>
<script defer src="js/club.js"></script>`;
  write('ebook.html', page(`Free E-Book | ${C.brand.name}`, body, CSS_SHARED + '\n' + CSS_CLUB + '\n' + CSS_CLUB_FAMILY));
}


// ---------- PLAYBOOK (paid e-book) ----------
function buildPlaybook() {
  const p = C.playbook;
  const body = `<header class="hero-split">
  <div class="wrap hs-grid">
    <div class="rv in">
      <div class="eyebrow">${p.eyebrow}</div>
      <h1>${highlight(p.heroHeadline, p.heroHighlight)}</h1>
      <p class="sub">${p.heroSub}</p>
      <div class="buy-row"><a href="${C.links.playbookCheckout}" class="btn btn-gold">${p.buyButton}</a><span class="buy-note">Instant access. Yours to keep.</span></div>
      <div class="buy-note" style="display:block;margin-top:14px;font-size:12.5px;color:var(--haze);max-width:480px">Results vary and are not typical. The Playbook teaches a process, not a promise of income. Your outcome depends on your effort, skill, and market.</div>
    </div>
    <div class="book-shot rv in"><img src="${C.images.playbookCover}" alt="The Luxury Leasing Playbook"></div>
  </div>
</header>
<hr class="horizon">
<section class="section"><div class="wrap"><div class="section-head rv"><div class="eyebrow">Inside The Playbook</div><h2>What's inside</h2></div><ul class="bullets rv" style="max-width:740px"><li>A <strong>day-by-day action plan</strong> for your entire first 30 days, so you always know your next move</li><li>Copy-paste <strong>email templates and phone scripts</strong> that get responses</li><li>The <strong>Power 25</strong> strategy for building a referral network fast</li><li>Real <strong>showing walkthroughs</strong> that turn tours into signed leases</li><li>A printable <strong>progress scorecard</strong> to track your momentum week by week</li></ul></div></section>
<section class="band"><div class="glow"></div><div class="wrap" style="position:relative;max-width:760px"><h2 class="rv">${p.bandLine1}</h2><p class="rv">${p.bandLine2}</p></div></section>
<section class="section center"><div class="wrap"><div class="section-head rv"><div class="eyebrow">Get Started</div><h2>${p.finalHeadline}</h2></div><div class="buy-row buy-row-center rv"><a href="${C.links.playbookCheckout}" class="btn btn-gold" style="font-size:17px;padding:16px 38px">${p.buyButton}</a></div><div class="form-micro rv">Instant access. Yours to keep. No subscription.</div></div></section>`;
  write('playbook.html', page(`The Luxury Leasing Playbook | ${C.brand.name}`, body, CSS_SHARED));
}


// ---------- THE LEASE UP (newsletter, posts to ActiveCampaign) ----------
function buildLeaseUp() {
  const l = C.leaseup;
  const ac = C.links;
  const body = `<header class="hero-split">
  <div class="wrap hs-grid">
    <div class="rv in leaseup-hero-col">
      <div class="eyebrow">${l.eyebrow}</div>
      <h1>${highlight(l.heroHeadline, l.heroHighlight)}</h1>
      <p class="sub">${l.heroSub}</p>
      <form class="optform optform-stack" data-newsletter>
        <input type="text" name="firstname" placeholder="First name" required>
        <input type="email" name="email" placeholder="Your best email" required>
        <button class="btn btn-gold" type="submit">${l.formButton}</button>
      </form>
      <div class="form-micro">${NEWS_MICRO}</div>
    </div>
    <div class="leaseup-art rv in">
      <div class="leaseup-card">
        <div class="leaseup-card-tag">SUNDAYS</div>
        <div class="leaseup-card-title">The Lease Up</div>
        <div class="leaseup-card-line"></div>
        <p class="leaseup-card-sub">One idea. Five minutes. Real leasing strategy from the field.</p>
      </div>
    </div>
  </div>
</header>
<hr class="horizon">
<section class="section"><div class="wrap"><div class="section-head rv"><div class="eyebrow">What You'll Get</div><h2>Every issue, something you can use Monday</h2></div><ul class="bullets rv" style="max-width:740px"><li>The lead gen move that's working <strong>right now</strong>, not last year</li><li>Scripts and templates you can copy straight into your next conversation</li><li>How top agents are positioning their brand to attract clients</li><li>Market shifts and what they mean for your commissions</li></ul></div></section>
<section class="band"><div class="glow"></div><div class="wrap" style="position:relative;max-width:760px"><h2 class="rv">${l.bandLine1}</h2><p class="rv">${l.bandLine2}</p></div></section>
<section class="section center"><div class="wrap"><div class="section-head rv"><div class="eyebrow">Join Free</div><h2>${NEWS_LIVE ? 'Get The Lease Up this Sunday' : 'Be on the list for the first issue'}</h2></div><form class="optform optform-stack rv" data-newsletter><input type="text" name="firstname" placeholder="First name" required><input type="email" name="email" placeholder="Your best email" required><button class="btn btn-gold" type="submit">${l.formButton}</button></form><div class="form-micro rv">${NEWS_MICRO}</div></div></section>`;
  write('the-lease-up.html', page(`The Lease Up | ${C.brand.name}`, body, CSS_SHARED));
}

// Fires a GA4 event on load (consent-aware via Consent Mode; safe if gtag is blocked)
const EVT = (name, params) => `<script>try{window.gtag&&gtag('event','${name}',${JSON.stringify(params||{})});}catch(e){}</script>`;

// Fires a standard event on load to the Meta Pixel and the TikTok Pixel, so each can count sign-ups and purchases.
// Sent once per browser session, so reloading a thank-you page does not count twice. Like every Meta call on the
// site it only leaves the browser after the visitor has accepted cookies.
// TikTok gets the same event under the same name, with the fields its Purchase event expects.
const TT_PARAMS = p => { const o = {}; if (p.value != null) { o.value = p.value; o.currency = p.currency; o.content_type = 'product'; o.quantity = 1; } if (p.content_ids) o.content_id = p.content_ids[0]; if (p.content_name) o.description = p.content_name; return o; };
const META_EVT = (name, params, key) => `<script>try{(function(){var k='lla_px_${key}';try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1');}catch(e){}window.fbq&&fbq('track','${name}',${JSON.stringify(params||{})});window.ttq&&ttq.track('${name}',${JSON.stringify(TT_PARAMS(params||{}))});})();}catch(e){}</script>`;
const USD = s => Number(String(s).replace(/[^0-9.]/g, ''));
// The course thank-you page is shared by all nine courses. The portal sends buyers to /thank-you-course?course=N,
// and the page looks up that course's price. Without the number it falls back to the one open course, if there is only one.
const COURSE_PX = Object.fromEntries(COURSES.map(c => [c.n, { v: USD(c.price), t: c.title }]));
const ONLY_LIVE = COURSES.filter(isLive).length === 1 ? COURSES.filter(isLive)[0].n : 0;
const META_COURSE_PURCHASE = `<script>try{(function(){var C=${JSON.stringify(COURSE_PX)},n=new URLSearchParams(location.search).get('course');if(!C[n])n=${ONLY_LIVE}||'';var k='lla_px_course_'+(n||'any');try{if(sessionStorage.getItem(k))return;sessionStorage.setItem(k,'1');}catch(e){}var p={currency:'USD',content_type:'product',content_category:'Course',value:C[n]?C[n].v:${USD(C.pricing.courseDefault)}};if(C[n]){p.content_name='Course '+n+': '+C[n].t;p.content_ids=['course-'+n];}window.fbq&&fbq('track','Purchase',p);var q={value:p.value,currency:'USD',content_type:'product',quantity:1};if(C[n]){q.content_id='course-'+n;q.description=p.content_name;}window.ttq&&ttq.track('Purchase',q);})();}catch(e){}</script>`;

// ---------- THANKS ----------
function buildThanks() {
  const steps = [
    `<strong>Give it a couple of minutes.</strong> It usually arrives within five.`,
    `<strong>Don't see it?</strong> Check your spam or junk folder, and if you use Gmail, look under the Promotions tab.`,
    `<strong>Never miss the next one.</strong> Drag the email into your main inbox and add ${C.brand.contactEmail} to your contacts.`
  ];
  const secondary = `<section class="final"><div class="glow"></div><div class="wrap"><h2 class="rv">While you're here</h2><p class="rv">See the full system top agents use to build a real rental business.</p><a href="https://luxuryleasingacademy.com/club" class="btn btn-gold rv">Explore the Elite Leasing Club</a></div></section>`;
  const body = tyShell({
    eyebrow: "You're In",
    h1: "You're on the list. Now check your inbox.",
    intro: "Thanks for signing up. Your first email from Luxury Leasing Academy is on its way right now.",
    inboxTitle: "Make sure it reaches you",
    steps,
    note: `Grabbed the free e-book? Your download link is inside that first email. Joined The Lease Up? ${NEWS_LIVE ? 'Your first issue lands this Sunday.' : 'It launches soon, and your first issue arrives the day it does.'} Questions anytime: <a href="mailto:${C.brand.contactEmail}">${C.brand.contactEmail}</a>.`,
    secondary
  });
  write('thanks.html', page(`You're In | ${C.brand.name}`, body + EVT('generate_lead',{method:'email_optin'}) + META_EVT('Lead', { content_name: 'Email sign-up' }, 'lead_optin'), CSS_SHARED + THANKS_CSS));
}

// ---------- PURCHASE THANK YOU PAGES ----------
function buildPurchaseThanks() {
  write('thank-you-course.html', page(`Welcome to Your Course | ${C.brand.name}`, tyShell({
    eyebrow: "Purchase Confirmed",
    h1: "You're in. Your course is ready.",
    intro: "Thank you for enrolling. Your receipt and access details are on their way to your inbox.",
    inboxTitle: "How to get started",
    steps: [
      `<strong>Check your email for your receipt and login details.</strong> It usually arrives within a few minutes.`,
      `<strong>Log in to start your course.</strong> Use the Student Login with the same email you purchased with.`,
      `<strong>Can't find the email?</strong> Check spam, junk, and Gmail's Promotions tab, then add ${C.brand.contactEmail} to your contacts.`
    ],
    cta: { href: C.brand.portalUrl, label: "Go to Student Login" },
    note: `Still nothing after ten minutes? Email <a href="mailto:${C.brand.contactEmail}">${C.brand.contactEmail}</a> and we'll get you in right away.`
  }) + EVT('course_purchase_confirmed') + META_COURSE_PURCHASE, CSS_SHARED + THANKS_CSS));

  write('thank-you-club.html', page(`Welcome to the Elite Leasing Club | ${C.brand.name}`, tyShell({
    eyebrow: "Welcome to the Club",
    h1: "Welcome to the Elite Leasing Club.",
    intro: "Your membership is active. Your receipt and access details are heading to your inbox now.",
    inboxTitle: "How to get started",
    steps: [
      `<strong>Check your email for your receipt and login details.</strong> Give it a few minutes to arrive.`,
      ALL_LIVE ? `<strong>Log in to unlock everything.</strong> All nine courses, weekly coaching, and the community are waiting behind the Student Login.` : `<strong>Log in to get started.</strong> ${OPEN_NAMES}, weekly coaching, and the community are waiting behind the Student Login. Each new course appears there the day it opens.`,
      `<strong>Don't see the email?</strong> Check spam, junk, and Gmail's Promotions tab, then add ${C.brand.contactEmail} to your contacts.`
    ],
    cta: { href: C.brand.portalUrl, label: "Enter the Club" },
    note: `Need a hand getting in? Email <a href="mailto:${C.brand.contactEmail}">${C.brand.contactEmail}</a> anytime.`
  }) + EVT('club_purchase_confirmed') + META_EVT('Purchase', { currency: 'USD', value: USD(FOUNDERS ? C.pricing.clubFounders : C.pricing.clubMonthly), content_type: 'product', content_category: 'Membership', content_name: 'Elite Leasing Club', content_ids: ['club'] }, 'club'), CSS_SHARED + THANKS_CSS));

  write('thank-you-playbook.html', page(`Your Playbook Is On The Way | ${C.brand.name}`, tyShell({
    eyebrow: "Purchase Confirmed",
    h1: "Got it. Your Playbook is on its way.",
    intro: "Thank you for your purchase. Your receipt and download are heading to your inbox right now.",
    inboxTitle: "How to get your download",
    steps: [
      `<strong>Check your email for your receipt and download link.</strong> It usually lands within a few minutes.`,
      `<strong>Don't see it?</strong> Check your spam or junk folder, and your Gmail Promotions tab.`,
      `<strong>Keep it handy.</strong> Add ${C.brand.contactEmail} to your contacts so your receipt and any updates always reach you.`
    ],
    cta: { href: "https://luxuryleasingacademy.com/club", label: "See the full system in the Club" },
    note: `Trouble with your download? Email <a href="mailto:${C.brand.contactEmail}">${C.brand.contactEmail}</a> and we'll send it straight over.`
  }) + EVT('playbook_purchase_confirmed') + META_EVT('Purchase', { currency: 'USD', value: USD(C.pricing.playbook), content_type: 'product', content_category: 'Playbook', content_name: 'The Luxury Leasing Playbook', content_ids: ['playbook'] }, 'playbook'), CSS_SHARED + THANKS_CSS));
}

// ---------- MEET MATTY ----------
function buildMatty() {
  const m = C.matty;
  const mattySocial = socialIconLinks(m.social);
  const follow = mattySocial ? `<section class="matty-follow"><div class="wrap">
  <div class="eyebrow">Follow Along</div>
  <h2>Follow my journey</h2>
  <p>Most of what I share day to day lives on my personal pages. Come say hi.</p>
  <div class="matty-social">${mattySocial}</div>
</div></section>` : '';
  const MATTY_CSS = `
.matty-follow{text-align:center;padding:4px 0 80px}
.matty-follow .eyebrow{margin-bottom:12px}
.matty-follow h2{font-size:clamp(24px,3.2vw,34px);margin-bottom:10px;color:var(--espresso)}
.matty-follow p{color:var(--espresso-soft);font-size:16.5px;max-width:460px;margin:0 auto 26px;line-height:1.55}
.matty-social{display:flex;justify-content:center;gap:14px;flex-wrap:wrap}
.matty-social a{width:50px;height:50px;border-radius:50%;border:1px solid rgba(185,137,47,.3);display:flex;align-items:center;justify-content:center;color:var(--espresso-soft);transition:color .2s,border-color .2s,transform .2s}
.matty-social a:hover{color:var(--gold);border-color:var(--gold);transform:translateY(-3px)}
.matty-social svg{width:21px;height:21px;fill:currentColor}
`;
  const body = `<header class="mhero">
  <div class="wrap mhero-grid">
    <div class="rv in"><div class="eyebrow">Meet Matty</div><h1>${m.heroHeadline}</h1><p class="sub">${m.heroSub}</p></div>
    <div class="rv in"><div class="matty-photo"><img src="${C.images.mattyPhoto}" alt="Matt Friedman, founder of ${C.brand.name}"></div></div>
  </div>
</header>
<hr class="horizon">
<section class="section"><div class="wrap story">
  <p class="lede rv">I'm Matt Friedman, but everyone calls me Matty. I didn't come from real estate. I came from behind a bar, and before that, from rock bottom.</p>
  <p class="rv">No trust fund. No team. No listings handed to me. What I had was hustle, and a belief most people thought was naive: that leasing could be more than a stepping stone. That it could be a real business.</p>
  <p class="rv">I spent five years as an independent broker learning every hard lesson this industry has, then five more onsite at Chicago's top luxury residential building. Along the way I closed <strong>more than 1,000 leases</strong>, not by selling homes, but by treating rentals like the business they really are.</p>
  <p class="rv">Somewhere in those thousand leases I realized something: it was never talent. It was a <strong>system</strong>. Repeatable, teachable, and nobody was teaching it. Agents were quitting in their first year while a lucrative market sat right in front of them, overlooked.</p>
  <p class="rv">So I built ${C.brand.name}: the roadmap I wish someone had handed me. Every course, every script, every tracker inside comes from the field, not from theory that sounds nice on a slide.</p>
</div></section>
${follow}
<section class="band"><div class="glow"></div><div class="wrap" style="position:relative"><div class="stats stats-centered">
  <div class="stat rv"><div class="num">${C.home.stat1Num}</div><div class="lbl" style="color:#A4937D">${C.home.stat1Label}</div></div>
  <div class="stat rv"><div class="num">${C.home.stat2Num}</div><div class="lbl" style="color:#A4937D">${C.home.stat2Label}</div></div>
</div></div></section>
<section class="section"><div class="wrap"><div class="section-head rv"><div class="eyebrow">What We Stand For</div><h2>Driven by discipline. Powered by purpose.</h2></div><div class="cards3">
  <div class="card rv"><div class="tick">1</div><h3 style="font-size:22px;margin-bottom:12px">Excellence over ego</h3><p style="color:var(--espresso-soft);font-size:16px">We lead with value, not vanity.</p></div>
  <div class="card rv"><div class="tick">2</div><h3 style="font-size:22px;margin-bottom:12px">Real skills = real money</h3><p style="color:var(--espresso-soft);font-size:16px">Everything we teach works in the real world.</p></div>
  <div class="card rv"><div class="tick">3</div><h3 style="font-size:22px;margin-bottom:12px">Ownership mindset</h3><p style="color:var(--espresso-soft);font-size:16px">We train agents to think like entrepreneurs, not employees.</p></div>
</div></div></section>
<section class="final"><div class="glow"></div><div class="wrap"><h2 class="rv">${m.finalHeadline}</h2><p class="rv">${C.brand.hashtag}</p><div class="final-btns rv"><a href="club.html" class="btn btn-gold">Join the Elite Leasing Club</a><a href="ebook.html" class="btn btn-ghost" style="border-color:var(--gold-bright);color:var(--gold-bright)">Start with the Free E-Book</a></div></div></section>`;
  write('meet-matty.html', page(`Meet Matt Friedman | Founder of ${C.brand.name}`, body + ldjson({
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Matt Friedman",
    "alternateName": "Matty",
    "url": "https://mattyv3rse.com",
    "jobTitle": "Founder",
    "worksFor": { "@type": "Organization", "name": C.brand.name, "url": `${SITE_URL}/` },
    "address": { "@type": "PostalAddress", "addressLocality": "Chicago", "addressRegion": "IL", "addressCountry": "US" },
    "sameAs": ["https://mattyv3rse.com", "https://www.threads.com/@mattyfbabyy"].concat(Object.values(m.social || {}))
  }), CSS_SHARED + MATTY_CSS, {
    desc: "Matt Friedman is a Chicago luxury leasing expert with 10+ years in luxury rentals and 1,000+ leases closed. He founded Luxury Leasing Academy to teach agents how to build real rental businesses."
  }));
}

// ---------- LEGAL (Terms + Privacy) ----------
function buildLegal() {
  const LEGAL_CSS = `
.legal-hero{padding:74px 0 26px}
.legal-hero h1{font-size:clamp(34px,4.6vw,54px);margin:6px 0 14px}
.legal-meta{color:var(--haze);font-weight:600;font-size:14.5px;letter-spacing:.02em}
.legal-body{max-width:820px}
.legal-body h2{font-size:25px;margin:42px 0 14px;color:var(--espresso)}
.legal-body h3{font-size:18.5px;margin:28px 0 10px;color:var(--espresso)}
.legal-body p{color:var(--espresso-soft);font-size:16.5px;line-height:1.75;margin-bottom:14px}
.legal-body ul{padding-left:22px;margin:0 0 16px}
.legal-body li{color:var(--espresso-soft);font-size:16.5px;line-height:1.7;margin-bottom:7px}
.legal-body a{color:var(--gold);font-weight:600}
.legal-body a:hover{text-decoration:underline}
.legal-body strong{color:var(--espresso)}
.legal-disclaimer{margin-top:36px;padding:20px 24px;background:var(--cream);border:1px solid rgba(185,137,47,.18);border-radius:14px;font-size:14.5px;color:var(--haze);line-height:1.6}
`;

  const shell = (h1, meta, inner) => `<header class="hero legal-hero"><div class="wrap"><div class="eyebrow">Legal</div><h1>${h1}</h1><p class="legal-meta">${meta}</p></div></header>
<hr class="horizon">
<section class="section" style="padding-top:42px"><div class="wrap legal-body">${inner}</div></section>`;

  // ---- Terms of Service ----
  const termsInner = `<h2>1. Agreement to Terms</h2>
<p>By accessing or using the Luxury Leasing Academy website (luxuryleasingacademy.com), purchasing any products, enrolling in courses, or subscribing to any membership, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our site or services.</p>
<h2>2. Services Offered</h2>
<p>Luxury Leasing Academy LLC provides online educational courses, digital products (including e-books), membership programs, live webinars, community access, and related tools and resources for real estate professionals. All services are delivered digitally through our website.</p>
<h2>3. Account Registration</h2>
<p>To access courses, memberships, or certain features, you may be required to create an account. You are responsible for maintaining the confidentiality of your login credentials and for all activity that occurs under your account. You agree to provide accurate and current information during registration.</p>
<h2>4. Purchases and Payments</h2>
<p>All purchases are processed securely through Stripe. Prices for courses, e-books, and memberships are listed on the website and are subject to change at any time. By completing a purchase, you authorize Luxury Leasing Academy LLC to charge the payment method provided.</p>
<h2>5. Memberships and Subscriptions</h2>
<p>The Elite Leasing Club is a recurring monthly subscription. By subscribing, you authorize automatic monthly charges to your payment method until you cancel. You may cancel your membership at any time. Upon cancellation, you will retain access through the end of your current billing period. No prorated refunds will be issued for partial months.</p>
<h2>6. Refund Policy</h2>
<p>All sales of digital courses, e-books, and membership subscriptions are considered final. Due to the nature of digital products and immediate access to course content upon purchase, refunds are generally not offered. If you believe there are exceptional circumstances, you may contact us at the email address listed below and your request will be reviewed on a case-by-case basis at the sole discretion of Luxury Leasing Academy LLC.</p>
<h2>7. Intellectual Property</h2>
<p>All content provided through Luxury Leasing Academy, including but not limited to course materials, videos, e-books, templates, tools, graphics, and written content, is the property of Luxury Leasing Academy LLC and is protected by copyright law. You may not reproduce, distribute, modify, resell, or share any content without prior written permission. Your purchase grants you a personal, non-transferable license to access and use the materials for your own professional development.</p>
<h2>8. User Conduct</h2>
<p>You agree not to:</p>
<ul>
<li>Share your account credentials with others</li>
<li>Distribute or resell any course content or materials</li>
<li>Use the platform for any unlawful purpose</li>
<li>Disrupt or interfere with the operation of the website</li>
<li>Post harmful, abusive, or inappropriate content in any community spaces</li>
</ul>
<p>Violation of these terms may result in immediate termination of your account and access without refund.</p>
<h2>9. Community Guidelines</h2>
<p>Participation in any Luxury Leasing Academy community (including private groups, forums, and live sessions) is a privilege. You agree to engage respectfully with other members and staff. Luxury Leasing Academy LLC reserves the right to remove any member from community spaces whose behavior is disruptive, harmful, or inconsistent with the professional environment we maintain.</p>
<h2>10. Disclaimer</h2>
<p>The content provided by Luxury Leasing Academy is for educational and informational purposes only. Results will vary based on individual effort, market conditions, and other factors. Luxury Leasing Academy LLC does not guarantee any specific income, results, or outcomes from the use of our materials or participation in our programs. Any earnings or results referenced are not typical and should not be interpreted as a promise of similar performance.</p>
<h2>11. Limitation of Liability</h2>
<p>To the fullest extent permitted by law, Luxury Leasing Academy LLC shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of or inability to use our website, courses, products, or services. Our total liability for any claim related to our services shall not exceed the amount you paid for the specific product or service in question.</p>
<h2>12. Third-Party Links and Services</h2>
<p>Our website may contain links to third-party websites or services. Luxury Leasing Academy LLC is not responsible for the content, privacy practices, or availability of any third-party sites. Use of external services is at your own risk.</p>
<h2>13. Modifications to Terms</h2>
<p>Luxury Leasing Academy LLC reserves the right to update or modify these Terms of Service at any time. When material changes are made, we will update the effective date at the top of this page. Continued use of our website and services after changes are posted constitutes acceptance of the revised terms.</p>
<h2>14. Governing Law</h2>
<p>These Terms of Service shall be governed by and construed in accordance with the laws of the State of Illinois, without regard to conflict of law principles. Any disputes arising from these terms shall be resolved in the courts of Cook County, Illinois.</p>
<h2>15. Contact Us</h2>
<p>If you have questions about these Terms of Service, please contact us at:</p>
<p><strong>Luxury Leasing Academy LLC</strong><br>Email: <a href="mailto:matty@luxuryleasingacademy.com">matty@luxuryleasingacademy.com</a><br>Website: luxuryleasingacademy.com</p>`;
  write('terms.html', page(`Terms of Service | ${C.brand.name}`, shell('Terms of Service', 'Luxury Leasing Academy LLC &middot; Effective February 16, 2026', termsInner), CSS_SHARED + LEGAL_CSS));

  // ---- Privacy Policy ----
  const privacyInner = `<p>Luxury Leasing Academy LLC ("we," "our," or "us") operates the website luxuryleasingacademy.com (the "Site"). This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our Site, purchase our products, subscribe to our newsletter, enroll in our courses, or interact with us in any way.</p>
<p>By accessing or using our Site, you agree to the terms of this Privacy Policy. If you do not agree, please discontinue use of our Site immediately.</p>
<h2>1. Information We Collect</h2>
<h3>1.1 Personal Information You Provide</h3>
<p>We may collect personally identifiable information that you voluntarily provide when you:</p>
<ul>
<li>Create an account or enroll in a course</li>
<li>Subscribe to The Lease Up newsletter</li>
<li>Purchase a product or membership (e.g., The Luxury Leasing Playbook, Elite Leasing Club)</li>
<li>Fill out a contact form or survey</li>
<li>Participate in a webinar or live event</li>
<li>Communicate with us via email or social media</li>
</ul>
<p>This information may include:</p>
<ul>
<li>Full name</li>
<li>Email address</li>
<li>Phone number</li>
<li>Billing address</li>
<li>Payment information (processed securely through Stripe; we do not store credit card numbers)</li>
<li>Professional information (e.g., brokerage, license number, market area)</li>
</ul>
<h3>1.2 Information Collected Automatically</h3>
<p>When you visit our Site, we may automatically collect certain information, including:</p>
<ul>
<li>IP address</li>
<li>Browser type and version</li>
<li>Operating system</li>
<li>Pages viewed, links clicked, and time spent on our Site</li>
<li>Referring URL</li>
<li>Device identifiers</li>
</ul>
<h3>1.3 Cookies and Tracking Technologies</h3>
<p>We use cookies, pixel tags, and similar tracking technologies to enhance your experience, analyze Site traffic, and serve targeted advertisements. These may include:</p>
<ul>
<li>Essential cookies required for Site functionality</li>
<li>Analytics cookies (e.g., Google Analytics) to understand usage patterns</li>
<li>Advertising cookies (e.g., Meta Pixel, TikTok Pixel) to deliver relevant ads and measure campaign effectiveness</li>
</ul>
<p>You can manage cookie preferences through your browser settings. Disabling certain cookies may affect Site functionality.</p>
<p>We also count visits to the Site with Vercel Web Analytics. It does not use cookies and does not identify you personally.</p>
<h2>2. How We Use Your Information</h2>
<p>We use the information we collect to:</p>
<ul>
<li>Process transactions and deliver purchased products, courses, and memberships</li>
<li>Send you The Lease Up newsletter and other marketing communications</li>
<li>Manage your account and provide customer support</li>
<li>Personalize your experience on our Site</li>
<li>Analyze Site usage to improve our content, products, and services</li>
<li>Run targeted advertising campaigns on platforms such as Facebook and Instagram</li>
<li>Send administrative communications (e.g., order confirmations, policy updates)</li>
<li>Comply with legal obligations and protect our rights</li>
</ul>
<h2>3. How We Share Your Information</h2>
<p>We do not sell your personal information. We may share your data with the following categories of third parties:</p>
<h3>3.1 Service Providers</h3>
<p>We work with trusted third-party providers who assist in operating our business, including:</p>
<ul>
<li>Stripe: payment processing</li>
<li>ActiveCampaign: email marketing and automation</li>
<li>Zapier: workflow automation</li>
<li>LifterLMS / WordPress: course delivery and website hosting</li>
<li>Vercel: website hosting and anonymous visit counts</li>
<li>Google Analytics: website analytics</li>
<li>Meta (Facebook/Instagram): advertising and retargeting</li>
</ul>
<p>These providers only access your data as necessary to perform their services and are contractually obligated to protect it.</p>
<h3>3.2 Legal Requirements</h3>
<p>We may disclose your information if required by law, regulation, legal process, or governmental request, or to protect our rights, property, or safety.</p>
<h3>3.3 Business Transfers</h3>
<p>In the event of a merger, acquisition, or sale of assets, your information may be transferred as part of that transaction. We will notify you of any such change.</p>
<h2>4. Data Security</h2>
<p>We implement reasonable administrative, technical, and physical safeguards to protect your personal information from unauthorized access, disclosure, alteration, or destruction. However, no method of electronic transmission or storage is 100% secure, and we cannot guarantee absolute security.</p>
<h2>5. Data Retention</h2>
<p>We retain your personal information for as long as necessary to fulfill the purposes outlined in this Privacy Policy, comply with legal obligations, resolve disputes, and enforce our agreements. When data is no longer needed, we will securely delete or anonymize it.</p>
<h2>6. Your Rights and Choices</h2>
<h3>6.1 Email Communications</h3>
<p>You may opt out of marketing emails at any time by clicking the "unsubscribe" link at the bottom of any email. Please note that you may still receive transactional emails related to your account or purchases.</p>
<h3>6.2 Cookies</h3>
<p>You can control cookies through your browser settings. Most browsers allow you to refuse or delete cookies.</p>
<h3>6.3 Access and Deletion</h3>
<p>You may request access to, correction of, or deletion of your personal information by contacting us at the email address listed below. We will respond to your request within a reasonable timeframe and in accordance with applicable law.</p>
<h3>6.4 California Residents (CCPA)</h3>
<p>If you are a California resident, you have the right to:</p>
<ul>
<li>Know what personal information we collect and how it is used</li>
<li>Request deletion of your personal information</li>
<li>Opt out of the sale of personal information (we do not sell personal data)</li>
<li>Not be discriminated against for exercising your privacy rights</li>
</ul>
<p>To exercise these rights, contact us using the information provided below.</p>
<h3>6.5 Illinois Residents</h3>
<p>If you are an Illinois resident, you may have additional rights under state privacy laws. We are committed to complying with all applicable state and federal regulations. Contact us for more information about your specific rights.</p>
<h2>7. Third-Party Links</h2>
<p>Our Site may contain links to third-party websites, services, or platforms. We are not responsible for the privacy practices of these external sites. We encourage you to review their privacy policies before providing any personal information.</p>
<h2>8. Children's Privacy</h2>
<p>Our Site and services are not directed to individuals under the age of 18. We do not knowingly collect personal information from children. If we become aware that a child has provided us with personal data, we will take steps to delete such information promptly.</p>
<h2>9. Changes to This Privacy Policy</h2>
<p>We may update this Privacy Policy from time to time to reflect changes in our practices, technology, or legal requirements. When we make material changes, we will update the "Effective Date" at the top of this page and, where appropriate, notify you via email or a prominent notice on our Site.</p>
<h2>10. Contact Us</h2>
<p>If you have any questions, concerns, or requests regarding this Privacy Policy, please contact us at:</p>
<p><strong>Luxury Leasing Academy LLC</strong><br>Email: <a href="mailto:matty@luxuryleasingacademy.com">matty@luxuryleasingacademy.com</a><br>Website: luxuryleasingacademy.com</p>`;
  write('privacy.html', page(`Privacy Policy | ${C.brand.name}`, shell('Privacy Policy', 'Luxury Leasing Academy LLC &middot; Effective February 13, 2026', privacyInner), CSS_SHARED + LEGAL_CSS));
}

// ---------- HUB (link-in-bio) ----------
function buildHub() {
  const hub = C.hub;
  const socialItems = socialIconLinks(hub.social);
  const socialHtml = socialItems ? `<div class="hub-social">${socialItems}</div>` : '';

  const HUB_CSS = `
body{background:var(--ivory)}
.hub{max-width:480px;margin:0 auto;padding:40px 22px 54px;text-align:center}
.hub-crest{height:92px;width:auto;margin:0 auto 16px}
.hub-brand{font-family:'Fraunces',serif;font-weight:600;font-size:25px;color:var(--espresso);letter-spacing:.01em}
.hub-hero{background:var(--white);border:1px solid rgba(185,137,47,.22);border-top:3px solid var(--gold);border-radius:20px;padding:22px 22px 20px;margin:28px 0 32px;box-shadow:0 22px 50px rgba(42,32,24,.11);text-align:left}
.hub-hero-row{display:flex;gap:16px;align-items:center;margin-bottom:14px}
.hub-hero-cover{width:82px;height:auto;background:transparent;filter:drop-shadow(0 10px 16px rgba(42,32,24,.32));flex:0 0 auto}
.hub-tag{font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin-bottom:7px}
.hub-hero-title{font-family:'Fraunces',serif;font-size:20px;line-height:1.18;color:var(--espresso)}
.hub-hero-sub{font-size:14px;color:var(--espresso-soft);margin:0 0 16px;line-height:1.5}
.hub-form{display:flex;flex-direction:column;gap:10px}
.hub-form input{width:100%;padding:13px 18px;border-radius:999px;border:1px solid rgba(185,137,47,.35);background:var(--ivory);color:var(--espresso);font-family:inherit;font-size:15px;outline:none;transition:border-color .2s}
.hub-form input::placeholder{color:var(--haze)}
.hub-form input:focus{border-color:var(--gold)}
.hub-form .btn{width:100%;text-align:center;padding:14px;font-size:15.5px}
.hub-micro{font-size:12.5px;color:var(--haze);margin-top:11px;text-align:center}
.hub-grouplabel{font-size:11.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--haze);text-align:left;margin:0 4px 12px}
.hub-stack{display:flex;flex-direction:column;gap:12px;margin-bottom:28px}
.hub-link{display:flex;align-items:center;justify-content:space-between;gap:14px;background:var(--white);border:1px solid rgba(185,137,47,.20);border-radius:15px;padding:16px 18px;text-align:left;transition:transform .2s,box-shadow .2s,border-color .2s}
.hub-link:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(42,32,24,.12);border-color:rgba(185,137,47,.42)}
.hub-link-main{display:flex;flex-direction:column;gap:3px;min-width:0}
.hub-link-title{font-weight:700;font-size:16px;color:var(--espresso)}
.hub-link-note{font-size:13px;color:var(--haze);line-height:1.35}
.hub-arrow{color:var(--gold);font-size:18px;font-weight:700;flex:0 0 auto}
.hub-price{font-family:'Fraunces',serif;font-weight:600;color:var(--gold);font-size:18px;flex:0 0 auto}
.hub-pill{font-size:10.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--amber);border:1px solid rgba(201,111,35,.4);border-radius:999px;padding:4px 10px;flex:0 0 auto}
.hub-link.feat{background:linear-gradient(180deg,rgba(212,169,78,.13),var(--white));border-color:rgba(185,137,47,.5)}
.hub-link.feat .hub-link-title{font-size:16.5px}
.hub-social{display:flex;justify-content:center;gap:13px;margin:4px 0 30px}
.hub-social a{width:42px;height:42px;border-radius:50%;border:1px solid rgba(185,137,47,.28);display:flex;align-items:center;justify-content:center;color:var(--espresso-soft);transition:color .2s,border-color .2s,transform .2s}
.hub-social a:hover{color:var(--gold);border-color:var(--gold);transform:translateY(-2px)}
.hub-social svg{width:19px;height:19px;fill:currentColor}
.hub-foot{border-top:1px solid rgba(185,137,47,.18);padding-top:22px}
.hub-hash{font-family:'Fraunces',serif;font-style:italic;color:var(--gold);font-weight:600;font-size:15px;margin-bottom:10px}
.hub-foot-links{font-size:13px;color:var(--haze);display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap}
.hub-foot-links a{color:var(--espresso-soft);transition:color .2s}
.hub-foot-links a:hover{color:var(--gold)}
.hub-copy{font-size:12px;color:var(--haze);margin-top:12px}
@media(max-width:600px){.hub-brand{display:none}}
@media(max-width:380px){.hub-hero-cover{width:68px}.hub-hero-title{font-size:18px}.hub-brand{font-size:23px}}
`;

  const HUB_JS = `<script>
(function(){var t0=Date.now();
document.querySelectorAll('form[data-optin]').forEach(function(f){var h=document.createElement('input');h.type='text';h.name='company_website';h.tabIndex=-1;h.autocomplete='off';h.setAttribute('aria-hidden','true');h.style.cssText='position:absolute;left:-9999px;top:auto;width:1px;height:1px;opacity:0;pointer-events:none';f.appendChild(h);
f.addEventListener('submit',function(e){e.preventDefault();
if(h.value!==''||(Date.now()-t0)<3000){window.location.href='thanks.html';return;}
var em=f.querySelector('input[type=email]');var body=new URLSearchParams({u:'5',f:'3',s:'',c:'0',m:'0',act:'sub',v:'2',email:em?em.value:''});fetch('https://luxuryleasingacademy.activehosted.com/proc.php',{method:'POST',mode:'no-cors',body:body}).finally(function(){window.location.href='thanks.html';});});});})();
</script>`;

  const body = `<main class="hub">
  <div class="hub-top">
    <a href="index.html"><img class="hub-crest" src="${C.images.crest}" alt="${C.brand.name}"></a>
    <div class="hub-brand">${C.brand.name}</div>
  </div>

  <div class="hub-hero">
    <div class="hub-hero-row">
      <img class="hub-hero-cover" src="${C.images.ebookCover}" alt="Free e-book">
      <div>
        <div class="hub-tag">${hub.ebookTag}</div>
        <div class="hub-hero-title">${hub.ebookTitle}</div>
      </div>
    </div>
    <p class="hub-hero-sub">${hub.ebookSub}</p>
    <form class="hub-form" data-optin>
      <input type="email" placeholder="Your best email" required>
      <button class="btn btn-gold" type="submit">${C.ebook.formButton}</button>
    </form>
    <div class="hub-micro">Delivered instantly. No spam, unsubscribe anytime.</div>
  </div>

  <div class="hub-grouplabel">${hub.group1Label}</div>
  <div class="hub-stack">
    <a class="hub-link feat" href="club.html">
      <span class="hub-link-main"><span class="hub-link-title">The Elite Leasing Club</span><span class="hub-link-note">All 9 courses, weekly coaching, the community</span></span>
      <span class="hub-arrow">&rarr;</span>
    </a>
    <a class="hub-link" href="playbook.html">
      <span class="hub-link-main"><span class="hub-link-title">The Luxury Leasing Playbook</span><span class="hub-link-note">Your first 30 days, mapped day by day</span></span>
      <span class="hub-price">${C.pricing.playbook}</span>
    </a>
    <a class="hub-link" href="courses.html">
      <span class="hub-link-main"><span class="hub-link-title">Browse the 9 Courses</span><span class="hub-link-note">From your first lease to a scaled business</span></span>
      <span class="hub-arrow">&rarr;</span>
    </a>
  </div>

  <div class="hub-grouplabel">${hub.group2Label}</div>
  <div class="hub-stack">
    <a class="hub-link" href="the-lease-up.html">
      <span class="hub-link-main"><span class="hub-link-title">The Lease Up</span><span class="hub-link-note">Weekly leasing strategy, every Sunday</span></span>
      <span class="hub-pill">Free</span>
    </a>
    <a class="hub-link" href="meet-matty.html">
      <span class="hub-link-main"><span class="hub-link-title">Meet Matty</span><span class="hub-link-note">The story behind the Academy</span></span>
      <span class="hub-arrow">&rarr;</span>
    </a>
  </div>

  ${socialHtml}

  <div class="hub-foot">
    <div class="hub-hash">${C.brand.hashtag}</div>
    <div class="hub-foot-links"><a href="index.html">Full site</a><span>&middot;</span><a href="${C.links.termsUrl}">Terms</a><span>&middot;</span><a href="${C.links.privacyUrl}">Privacy</a><span>&middot;</span><a href="mailto:${C.brand.contactEmail}">Contact</a></div>
    <div class="hub-copy">&copy; 2026 ${C.brand.name}, LLC</div>
  </div>
</main>`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>Start Here | ${C.brand.name}</title>
<link rel="icon" type="image/png" href="img/favicon.png">
<link rel="shortcut icon" type="image/png" href="img/favicon.png">
<link rel="apple-touch-icon" href="img/apple-touch-icon.png">
${FONTS}
<style>${CSS_SHARED}${HUB_CSS}</style>
${TRACKING}
${VERCEL_ANALYTICS}
</head>
<body>
${body}
${HUB_JS}
${COOKIE}
</body>
</html>`;
  write('hub.html', html);
}

// ---------- BLOG / ARTICLES ----------
// Articles live as one JSON file each in /articles. Drop a file in, commit, done.
// Schema: { slug, title, dek, date (YYYY-MM-DD), heroImage, heroAlt, heroCaption, blocks:[...] }
// Block types: p (html), quote (text), play (html), h2 (text), list (items:[{title, html}]), cta ({label, href, lead})
const ARTICLE_CSS = `
.art-wrap{max-width:720px;margin:0 auto;padding:0 28px}
.art-head{padding:72px 0 26px}
.art-kicker{font-size:12px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--gold);margin-bottom:18px}
.art-head h1{font-size:clamp(32px,4.4vw,48px);margin-bottom:18px}
.art-dek{font-size:19px;color:var(--haze);line-height:1.55}
.art-date{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--haze);margin-top:20px;font-weight:600}
.art-hero{margin:34px 0 8px}
.art-hero img{width:100%;height:auto;border-radius:16px;box-shadow:0 24px 56px rgba(42,32,24,.16)}
.art-hero figcaption{font-size:13px;color:var(--haze);font-style:italic;margin-top:10px}
.art-body{padding:26px 0 10px}
.art-body p{font-size:17.5px;line-height:1.8;color:var(--espresso-soft);margin-bottom:22px}
.art-body p strong{color:var(--espresso)}
.art-body h2{font-size:26px;margin:38px 0 16px}
.art-quote{border-left:4px solid var(--gold);padding:8px 0 8px 26px;margin:34px 0}
.art-quote div{font-family:'Fraunces',serif;font-style:italic;font-size:25px;line-height:1.42;color:var(--espresso)}
.art-play{background:var(--cream);border:1px solid rgba(185,137,47,.3);border-radius:14px;padding:28px 30px;margin:34px 0}
.art-play .lbl{font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);margin-bottom:10px}
.art-play .txt{font-family:'Fraunces',serif;font-size:19px;line-height:1.55;color:var(--espresso)}
.art-list{margin:8px 0 26px}
.art-list .row{display:flex;gap:18px;margin-bottom:16px}
.art-list .n{font-family:'Fraunces',serif;font-size:22px;color:var(--gold);line-height:1.3;min-width:26px}
.art-list .t{font-size:16.5px;line-height:1.7;color:var(--espresso-soft)}
.art-list .t strong{color:var(--espresso)}
.art-cta{text-align:center;margin:44px 0 20px}
.art-cta .lead{font-family:'Fraunces',serif;font-size:22px;color:var(--espresso);margin-bottom:20px}
.art-sub{background:var(--espresso);border-radius:18px;padding:44px 40px;margin:56px 0 76px;text-align:center;color:var(--ivory)}
.art-sub h3{font-size:24px;margin-bottom:10px}
.art-sub p{color:#CBBFAE;font-size:15.5px;margin-bottom:22px}
.art-sub form{display:flex;gap:10px;max-width:440px;margin:0 auto}
.art-sub input{flex:1;padding:13px 20px;border-radius:999px;border:1px solid rgba(212,169,78,.4);background:rgba(255,255,255,.07);color:var(--ivory);font-family:inherit;font-size:15px;outline:none}
.art-sub input::placeholder{color:#A4937D}
.blog-head{padding:76px 0 20px;text-align:center}
.blog-head .eyebrow{margin-bottom:16px}
.blog-head h1{font-size:clamp(34px,4.6vw,52px);margin-bottom:14px}
.blog-head p{color:var(--haze);font-size:18px;max-width:560px;margin:0 auto}
.blog-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:26px;padding:44px 0 90px}
.blog-card{background:var(--white);border:1px solid rgba(185,137,47,.18);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;transition:transform .3s,box-shadow .3s}
.blog-card:hover{transform:translateY(-6px);box-shadow:0 22px 44px rgba(42,32,24,.12)}
.blog-card .bc-img{height:190px;background:var(--cream)}
.blog-card .bc-img img{width:100%;height:100%;object-fit:cover}
.blog-card .bc-body{padding:26px 26px 30px;display:flex;flex-direction:column;flex:1}
.blog-card .bc-date{font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--haze);font-weight:700;margin-bottom:10px}
.blog-card h3{font-size:21px;margin-bottom:10px;line-height:1.3}
.blog-card p{color:var(--espresso-soft);font-size:15px;line-height:1.6;margin-bottom:18px;flex:1}
.blog-card .bc-link{color:var(--gold);font-weight:600;font-size:14.5px}
@media (max-width:900px){.blog-grid{grid-template-columns:1fr}}
@media (max-width:600px){.art-head{padding:48px 0 18px}.art-body p{font-size:16.5px}.art-quote div{font-size:21px}.art-sub{padding:34px 24px}.art-sub form{flex-direction:column}.blog-head{padding:52px 0 12px}}
`;

const fmtDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });

// Blog pages live under /blog/, so internal links must be root-absolute.
const rootify = html => html
  .replace(/href="([a-z0-9-]+\.html)(#[^"]*)?"/g, 'href="/$1$2"')
  .replace(/href="img\//g, 'href="/img/')
  .replace(/src="img\//g, 'src="/img/')
  .replace(/window\.location\.href='thanks\.html'/g, "window.location.href='/thanks.html'");

function renderBlock(b) {
  if (b.type === 'p') return `<p>${b.html}</p>`;
  if (b.type === 'h2') return `<h2>${b.text}</h2>`;
  if (b.type === 'quote') return `<div class="art-quote"><div>&ldquo;${b.text}&rdquo;</div></div>`;
  if (b.type === 'play') return `<div class="art-play"><div class="lbl">The Play</div><div class="txt">${b.html}</div></div>`;
  if (b.type === 'list') return `<div class="art-list">${(b.items||[]).map((it,i)=>`<div class="row"><div class="n">${i+1}</div><div class="t"><strong>${it.title}</strong> ${it.html}</div></div>`).join('')}</div>`;
  if (b.type === 'cta') return `<div class="art-cta">${b.lead?`<div class="lead">${b.lead}</div>`:''}<a href="${b.href}" class="btn btn-gold">${b.label}</a></div>`;
  return '';
}

// Scheduling: articles dated in the future are skipped until their date arrives
// (Chicago time). A daily rebuild publishes them automatically on the right day.
const TODAY = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });

// ============================================================
//  MASTER SWITCH: article publishing pause
//  true  = NO articles publish, no matter their date. The blog
//          page stays in its "first article drops soon" state.
//  false = normal scheduling resumes (articles publish on their
//          date via the daily rebuild).
//  NOTE: before flipping this back to false, re-date the
//  articles in /articles so they roll out from your new launch
//  date instead of all publishing at once as past-dated posts.
// ============================================================
const PUBLISHING_PAUSED = true;

function loadArticles() {
  const dir = path.join(ROOT, 'articles');
  if (!fs.existsSync(dir)) return null;
  const all = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const live = PUBLISHING_PAUSED ? [] : all.filter(a => a.date <= TODAY);
  const scheduled = PUBLISHING_PAUSED ? all : all.filter(a => a.date > TODAY);
  if (PUBLISHING_PAUSED) console.log(`  (PUBLISHING PAUSED: ${all.length} articles held back)`);
  else scheduled.forEach(a => console.log(`  (scheduled: ${a.slug} publishes ${a.date})`));
  return { live, scheduled };
}

const SUB_BOX = `<div class="art-sub rv"><h3>Get the next one in your inbox</h3><p>The Lease Up: one sharp leasing idea every Sunday.</p><form data-optin><input type="email" name="email" placeholder="Your best email" required><button class="btn btn-gold" type="submit">Subscribe Free</button></form></div>`;

function buildBlog() {
  const res = loadArticles();
  if (!res) { console.log('  (no articles folder, skipping blog)'); return; }
  const arts = res.live;
  fs.mkdirSync(path.join(OUT, 'blog'), { recursive: true });

  for (const a of arts) {
    // Hero only renders if the image file actually exists in the repo, so a post
    // never ships a broken image. Drop the photo in img/blog/ anytime; the next
    // rebuild picks it up automatically.
    const heroPath = a.heroImage && a.heroImage.startsWith('/img/') ? path.join(ROOT, a.heroImage.slice(1)) : null;
    const heroOk = a.heroImage && (!heroPath || fs.existsSync(heroPath));
    const hero = heroOk ? `<figure class="art-hero rv in"><img src="${a.heroImage}" alt="${a.heroAlt||''}">${a.heroCaption?`<figcaption>${a.heroCaption}</figcaption>`:''}</figure>` : '';
    a._heroOk = heroOk;
    const body = `<article><div class="art-wrap">
<header class="art-head rv in"><div class="art-kicker">${a.kicker || 'Luxury Leasing Academy'}</div><h1>${a.title}</h1>${a.dek?`<div class="art-dek">${a.dek}</div>`:''}<div class="art-date">${fmtDate(a.date)}</div></header>
${hero}
<div class="art-body rv in">${(a.blocks||[]).map(renderBlock).join('\n')}</div>
${SUB_BOX}
<div style="padding-bottom:70px;text-align:center"><a href="/blog" style="color:var(--gold);font-weight:600">&larr; All articles</a></div>
</div></article>`;
    const html = rootify(page(`${a.title} | ${C.brand.name}`, body, CSS_SHARED + ARTICLE_CSS, {
      desc: a.dek || '', type: 'article',
      url: `${SITE_URL}/blog/${a.slug}`,
      image: heroOk && a.heroImage ? `${SITE_URL}${a.heroImage}` : null
    }));
    fs.writeFileSync(path.join(OUT, 'blog', `${a.slug}.html`), cleanLinks(html));
    SITEMAP_URLS.push({ url: `${SITE_URL}/blog/${a.slug}`, lastmod: a.date });
    console.log('  built blog/' + a.slug + '.html');
  }

  const cards = arts.length ? arts.map(a => `<a class="blog-card rv in" href="/blog/${a.slug}">
${a._heroOk?`<div class="bc-img"><img src="${a.heroImage}" alt="${a.heroAlt||''}"></div>`:''}
<div class="bc-body"><div class="bc-date">${fmtDate(a.date)}</div><h3>${a.title}</h3><p>${a.dek||''}</p><span class="bc-link">Read the article &rarr;</span></div></a>`).join('\n')
  : `<div style="grid-column:1/-1;text-align:center;padding:40px 0;color:var(--haze);font-size:17px">First article drops soon. Join <a href="/the-lease-up.html" style="color:var(--gold);font-weight:600">The Lease Up</a> and get it in your inbox the moment it lands.</div>`;
  const idxBody = `<header class="blog-head rv in"><div class="wrap"><div class="eyebrow">Luxury Leasing Academy</div><h1>The Blog</h1><p>One sharp leasing idea at a time. Strategy, scripts, and systems for agents who treat rentals like a real business.</p></div></header>
<hr class="horizon">
<div class="wrap"><div class="blog-grid">${cards}</div></div>`;
  const idxHtml = rootify(page(`Articles | ${C.brand.name}`, idxBody, CSS_SHARED + ARTICLE_CSS, {
    desc: 'One sharp leasing idea at a time. Strategy, scripts, and systems for agents who treat rentals like a real business.',
    url: `${SITE_URL}/blog`
  }));
  fs.writeFileSync(path.join(OUT, 'blog', 'index.html'), cleanLinks(idxHtml));
  SITEMAP_URLS.push({ url: `${SITE_URL}/blog` });
  console.log('  built blog/index.html');
}

// ---------- RUN ----------
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dest, f);
    if (fs.statSync(s).isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

console.log('Building Luxury Leasing Academy site...');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
copyDir(path.join(ROOT, 'img'), path.join(OUT, 'img'));
copyDir(path.join(ROOT, 'js'), path.join(OUT, 'js'));   // homepage motion: gsap, ScrollTrigger, lenis, home.js
buildHome();
buildClub();
buildCourses();
COURSES.forEach(buildCourseDetail);
buildEbook();
buildPlaybook();
buildLeaseUp();
buildThanks();
buildPurchaseThanks();
buildMatty();
buildHub();
buildLegal();
buildBlog();
// ---- sitemap.xml + robots.txt ----
{
  const rows = SITEMAP_URLS.map(u => `  <url>\n    <loc>${u.url}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}\n  </url>`).join('\n');
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows}\n</urlset>\n`);
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  console.log(`  built sitemap.xml (${SITEMAP_URLS.length} URLs) + robots.txt`);
}
console.log('Done. Site is in /public');
