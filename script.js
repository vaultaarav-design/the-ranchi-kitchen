/* The Ranchi Kitchen - loading screen
   Flow: 1) logo shows clearly  ->  2) everything blurs and "LOADING" keeps running. */

const CONFIG = {
  LOGO_VISIBLE_MS: 2600,   // how long the logo is shown clearly before the blur starts
  LOAD_FOREVER: true,      // true  = the page keeps loading and never opens
                           // false = the website opens after OPEN_AFTER_MS
  OPEN_AFTER_MS: 6000,     // only used when LOAD_FOREVER is false
  MESSAGE_EVERY_MS: 2600
};

const root   = document.documentElement;
const loader = document.getElementById('loader');
const site   = document.getElementById('site');
const msgEl  = document.getElementById('loadingMsg');

const messages = [
  'Preparing something delicious',
  'Lighting the chulha',
  'Bringing the taste of Jharkhand',
  'Stirring the handi',
  'Almost there'
];

document.body.classList.add('is-loading');
site.setAttribute('inert', '');          // nothing behind the blur can be clicked or tabbed to

// Step 2: after the logo has been seen, blur everything
setTimeout(() => root.classList.add('blurred'), CONFIG.LOGO_VISIBLE_MS);

// Rotating messages under LOADING
let i = 0;
setInterval(() => {
  msgEl.classList.add('fade');
  setTimeout(() => {
    i = (i + 1) % messages.length;
    msgEl.textContent = messages[i];
    msgEl.classList.remove('fade');
  }, 400);
}, CONFIG.MESSAGE_EVERY_MS);

// Optional: open the site (only when LOAD_FOREVER is false)
if (!CONFIG.LOAD_FOREVER) {
  setTimeout(() => {
    root.classList.remove('blurred');
    loader.classList.add('done');
    site.removeAttribute('inert');
    site.removeAttribute('aria-hidden');
    document.body.classList.remove('is-loading');
  }, CONFIG.LOGO_VISIBLE_MS + CONFIG.OPEN_AFTER_MS);
}
