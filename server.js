'use strict';
/* The Ranchi Kitchen - website + ordering + staff management server.
   Zero dependencies. Needs only Node.js 18+.  Run:  node server.js            */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PUB = path.join(__dirname, 'public');
fs.mkdirSync(DATA_DIR, { recursive: true });

/* ------------------------------------------------------------ database */
let db;

const SEED_BANNERS = () => [
  { title: 'Litti Chokha, the Jharkhand way', subtitle: 'Smoky roasted litti with sattu, chokha and chutney. Hot from our kitchen.', badge: 'JHARKHAND SPECIAL', cta: 'Order Litti Chokha', link: '/menu', img: 'litti-chokha.jpg', theme: 'orange' },
  { title: 'Dum Biryani, slow cooked', subtitle: 'Chicken Biryani at just \u20B9179. Mutton, Egg and Veg also ready.', badge: 'BIRYANI LOVERS', cta: 'Order Biryani', link: '/menu', img: 'biryani.jpg', theme: 'gold' },
  { title: 'Free delivery above \u20B9499', subtitle: 'Order for the whole family and we bring it to your door in Ranchi at no extra cost.', badge: 'FREE DELIVERY', cta: 'Start ordering', link: '/menu', img: 'chicken-chawal.jpg', theme: 'green' },
  { title: 'Wedding, birthday or any party?', subtitle: 'Regional specialist chefs, banquet and venue arrangement. We handle the food, you enjoy the function.', badge: 'EVENT CATERING', cta: 'Get a free quote', link: '/catering#quote', img: '', theme: 'dark' },
  { title: 'Pizza night, sorted', subtitle: 'Margherita, Paneer, Veg Supreme, Chicken and Mix pizzas, baked fresh.', badge: 'PIZZA', cta: 'See pizzas', link: '/menu', img: 'pizza.jpg', theme: 'red' },
  { title: 'Chowmin and Burger combo craving?', subtitle: 'Wok tossed chowmin, juicy burgers and rolls. Quick, tasty, pocket friendly.', badge: 'QUICK BITES', cta: 'Order now', link: '/menu', img: 'chowmin.jpg', theme: 'orange' },
].map((b, i) => ({ id: 'b' + (i + 1), active: true, order: i, layout: 'split', ...b }));
function seed() {
  const V = true, N = false;
  const cats = [
    ['jharkhand', 'Jharkhand Special'], ['indian', 'Indian Food & Rice'], ['biryani', 'Biryani'],
    ['chinese', 'Chinese'], ['rolls', 'Rolls & Burger'], ['pizza', 'Pizza']];
  const items = [
    ['jharkhand', 'Litti Chokha', V, 89, 'Roasted wheat balls stuffed with sattu, served with smoky chokha and chutney.', 'litti-chokha.jpg', 1],
    ['jharkhand', 'Dhuska', V, 59, 'Crispy deep fried rice-and-dal bread with aloo dum.', '', 1],
    ['jharkhand', 'Chilka Roti', V, 49, 'Traditional rice and chana dal flatbread.', '', 0],
    ['jharkhand', 'Dal Pitha', V, 69, 'Steamed rice dumplings stuffed with spiced dal.', '', 0],
    ['jharkhand', 'Thekua', V, 40, 'Crunchy jaggery and wheat cookie, made the festival way.', '', 0],
    ['jharkhand', 'Malpua', V, 60, 'Sweet pancakes fried in ghee and dipped in syrup.', '', 0],
    ['indian', 'Mutton Chawal', N, 249, 'Home style mutton curry served with steamed rice.', '', 1],
    ['indian', 'Chicken Chawal', N, 149, 'Chicken curry with steamed rice and salad.', 'chicken-chawal.jpg', 1],
    ['indian', 'Fish Rice', N, 169, 'Bengali style fish curry with rice.', '', 0],
    ['indian', 'Egg Rice', N, 99, 'Egg curry with rice.', '', 0],
    ['indian', 'Roti Sabji', V, 79, 'Fresh rotis with the sabji of the day.', '', 0],
    ['biryani', 'Chicken Biryani', N, 179, 'Long grain basmati layered with marinated chicken.', 'biryani.jpg', 1],
    ['biryani', 'Mutton Biryani', N, 279, 'Slow cooked dum mutton biryani.', '', 1],
    ['biryani', 'Egg Biryani', N, 119, 'Masala eggs layered with fragrant rice.', '', 0],
    ['biryani', 'Veg Biryani', V, 129, 'Garden vegetables and paneer dum biryani.', '', 0],
    ['chinese', 'Chicken Chowmin', N, 119, 'Wok tossed noodles with chicken.', 'chowmin.jpg', 1],
    ['chinese', 'Egg Chowmin', N, 89, 'Wok tossed noodles with egg.', '', 0],
    ['chinese', 'Paneer Chowmin', V, 109, 'Noodles with paneer and vegetables.', '', 0],
    ['chinese', 'Veg Chowmin', V, 79, 'Classic vegetable chowmin.', '', 0],
    ['chinese', 'Mix Chowmin', N, 139, 'Chicken, egg and vegetables together.', '', 0],
    ['chinese', 'Chilli Chicken', N, 169, 'Spicy Indo-Chinese chilli chicken.', '', 1],
    ['chinese', 'Chilli Paneer', V, 149, 'Crispy paneer tossed in chilli sauce.', '', 0],
    ['rolls', 'Egg Roll', N, 59, 'Paratha roll with egg and onion.', '', 0],
    ['rolls', 'Chicken Roll', N, 89, 'Paratha roll with chicken tikka filling.', '', 0],
    ['rolls', 'Paneer Roll', V, 79, 'Paratha roll with spiced paneer.', '', 0],
    ['rolls', 'Veg Roll', V, 59, 'Paratha roll with vegetable filling.', '', 0],
    ['rolls', 'Veg Burger', V, 69, 'Crispy veg patty burger.', 'burger.jpg', 0],
    ['rolls', 'Chicken Burger', N, 99, 'Juicy chicken patty burger.', '', 1],
    ['rolls', 'Egg Burger', N, 79, 'Egg and cheese burger.', '', 0],
    ['pizza', 'Margherita', V, 129, 'Cheese and tomato classic.', 'pizza.jpg', 0],
    ['pizza', 'Onion Pizza', V, 139, 'Onion and cheese.', '', 0],
    ['pizza', 'Capsicum Pizza', V, 139, 'Capsicum and cheese.', '', 0],
    ['pizza', 'Golden Corn Pizza', V, 159, 'Sweet corn and cheese.', '', 0],
    ['pizza', 'Paneer Pizza', V, 179, 'Paneer tikka topping.', '', 1],
    ['pizza', 'Veg Supreme', V, 199, 'Loaded with vegetables.', '', 0],
    ['pizza', 'Chicken Pizza', N, 209, 'Chicken tikka topping.', '', 0],
    ['pizza', 'Mix Pizza', N, 229, 'Chicken, veggies and extra cheese.', '', 1],
  ];
  const now = Date.now();
  db = {
    users: [], sessions: {}, banners: SEED_BANNERS(), orders: [], enquiries: [], tasks: [], attendance: [], logs: [], seq: {},
    categories: cats.map(([id, name], i) => ({ id, name, order: i })),
    menu: items.map(([cat, name, veg, price, desc, img, pop], i) => ({
      id: 'm' + (i + 1), cat, name, veg, price, desc, img, available: true, popular: !!pop, updatedAt: now })),
    settings: {
      name: 'The Ranchi Kitchen', tagline: 'Real Taste of Jharkhand',
      phone: '7462930244', email: '', website: 'www.theranchiketchen.com',
      address: 'Madhukam Road, Near Ground, Ratu Road, Ranchi, Jharkhand - 834005',
      gst: '20EIBPG1710A1ZI', fssai: '', hours: '10:00 AM - 11:00 PM',
      acceptingOrders: true, deliveryFee: 30, freeDeliveryAbove: 499, minOrder: 99, taxPercent: 0,
      upiId: '', deliveryNote: 'Delivery within Ranchi city limits'
    }
  };
  const pw = crypto.randomBytes(6).toString('base64url');
  db.users.push(mkUser({ name: 'Owner', mobile: '7462930244', role: 'owner', password: pw }));
  fs.writeFileSync(path.join(DATA_DIR, 'FIRST_LOGIN.txt'),
    `Owner login\nMobile: 7462930244\nPassword: ${pw}\n\nLogin karke Dashboard > My Profile me password turant badal lo, phir ye file delete kar do.\n`);
  console.log('\n  FIRST RUN: owner login  mobile 7462930244   password ' + pw + '\n  (saved in data/FIRST_LOGIN.txt)\n');
}
function load() {
  try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); if (!db.banners) { db.banners = SEED_BANNERS(); save(true); } } catch { seed(); save(true); }
}
let saveTimer = null;
function save(now) {
  const w = () => { const t = DB_FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, DB_FILE); };
  if (now) return w();
  clearTimeout(saveTimer); saveTimer = setTimeout(w, 150);
}
process.on('SIGINT', () => { save(true); process.exit(); });
process.on('SIGTERM', () => { save(true); process.exit(); });

/* ------------------------------------------------------------ helpers */
const STAFF_ROLES = ['owner', 'manager', 'head_chef', 'chef', 'helper', 'delivery'];
const ALL_ROLES = ['customer', ...STAFF_ROLES];
const KITCHEN = ['owner', 'manager', 'head_chef', 'chef'];
const MGMT = ['owner', 'manager'];
const uid = (p) => p + crypto.randomBytes(5).toString('hex');
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
function mkUser({ name, email, mobile, role, password, staff }) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { id: uid('u'), name, email: email || '', mobile: mobile || '', role: role || 'customer', salt,
    pass: hash(password, salt), active: true, createdAt: Date.now(), address: '', staff: staff || {} };
}
const pubUser = (u) => ({ id: u.id, name: u.name, email: u.email, mobile: u.mobile, role: u.role, active: u.active,
  createdAt: u.createdAt, address: u.address, staff: u.staff });
function normId(v) {
  v = String(v || '').trim();
  if (v.includes('@')) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? { email: v.toLowerCase() } : null;
  let d = v.replace(/[\s\-()]/g, ''); if (/^(\+91|91|0)\d{10}$/.test(d)) d = d.slice(-10);
  return /^[6-9]\d{9}$/.test(d) ? { mobile: d } : null;
}
const findByIdent = (n) => db.users.find((u) => (n.email && u.email === n.email) || (n.mobile && u.mobile === n.mobile));
const clean = (s, max = 200) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10); // IST date
class HttpErr extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (m) => new HttpErr(400, m), forbid = (m) => new HttpErr(403, m || 'Aapko iski permission nahi hai');

const attempts = new Map();
function throttle(key) {
  const now = Date.now(), a = (attempts.get(key) || []).filter((t) => now - t < 600000);
  if (a.length >= 10) throw new HttpErr(429, 'Bahut zyada koshish. 10 minute baad try karo.');
  a.push(now); attempts.set(key, a);
}

/* ------------------------------------------------------------ http plumbing */
const routes = [];
function route(method, pattern, roles, fn) {
  const keys = []; const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ method, re, keys, roles, fn });
}
function readBody(req) {
  return new Promise((res, rej) => {
    let n = 0; const ch = [];
    req.on('data', (c) => { n += c.length; if (n > 200000) { rej(new HttpErr(413, 'Too large')); req.destroy(); } else ch.push(c); });
    req.on('end', () => { try { res(ch.length ? JSON.parse(Buffer.concat(ch).toString()) : {}); } catch { rej(bad('Invalid JSON')); } });
  });
}
function cookies(req) {
  const o = {}; (req.headers.cookie || '').split(';').forEach((p) => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return o;
}
function sessionUser(req) {
  const t = cookies(req).rk_session; if (!t) return null;
  const s = db.sessions[t]; if (!s) return null;
  if (s.exp < Date.now()) { delete db.sessions[t]; return null; }
  const u = db.users.find((x) => x.id === s.uid);
  return u && u.active ? u : null;
}
const send = (res, code, obj, headers = {}) => {
  const b = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(b);
};
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const PAGES = { '/': 'index.html', '/menu': 'menu.html', '/catering': 'catering.html', '/about': 'about.html',
  '/contact': 'contact.html', '/account': 'account.html', '/dashboard': 'dashboard.html', '/login': 'login.html' };
function serveStatic(req, res, pathname) {
  let rel = PAGES[pathname] || decodeURIComponent(pathname).replace(/^\/+/, '');
  const file = path.normalize(path.join(PUB, rel));
  if (!file.startsWith(PUB + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<meta name=viewport content="width=device-width"><body style="font-family:sans-serif;background:#0C3327;color:#fff;text-align:center;padding:80px"><h1>404</h1><p>Page nahi mila.</p><a style="color:#E2B04A" href="/">Home</a>');
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
    'Cache-Control': path.extname(file) === '.html' ? 'no-cache' : 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'same-origin' });
  fs.createReadStream(file).pipe(res);
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const p = url.pathname;
  if (!p.startsWith('/api/')) return req.method === 'GET' || req.method === 'HEAD' ? serveStatic(req, res, p) : send(res, 405, { error: 'Method not allowed' });
  try {
    const user = sessionUser(req);
    if (req.method !== 'GET' && !(req.headers['content-type'] || '').includes('application/json')) throw bad('JSON required');
    const r = routes.find((x) => x.method === req.method && x.re.test(p));
    if (!r) throw new HttpErr(404, 'Not found');
    if (r.roles) { if (!user) throw new HttpErr(401, 'Pehle login karo'); if (r.roles !== true && !r.roles.includes(user.role)) throw forbid(); }
    const m = r.re.exec(p); const params = {}; r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
    const body = req.method === 'GET' ? {} : await readBody(req);
    const ctx = { user, params, body, query: Object.fromEntries(url.searchParams), res, req };
    const out = await r.fn(ctx);
    if (out && out.__headers) send(res, 200, out.body, out.__headers); else send(res, 200, out === undefined ? { ok: true } : out);
  } catch (e) {
    if (!(e instanceof HttpErr)) console.error(e);
    send(res, e.code || 500, { error: e instanceof HttpErr ? e.message : 'Server error' });
  }
});

/* ------------------------------------------------------------ auth */
function startSession(u) {
  const t = crypto.randomBytes(32).toString('base64url');
  db.sessions[t] = { uid: u.id, exp: Date.now() + 14 * 86400000 }; save();
  return { __headers: { 'Set-Cookie': `rk_session=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${14 * 86400}` }, body: { user: pubUser(u) } };
}
route('POST', '/api/auth/register', null, ({ body, req }) => {
  throttle('reg' + req.socket.remoteAddress);
  const name = clean(body.name, 60), n = normId(body.id), pw = String(body.password || '');
  if (name.length < 2) throw bad('Naam likho');
  if (!n) throw bad('Sahi email ya 10 digit mobile number daalo');
  if (pw.length < 8) throw bad('Password kam se kam 8 character ka ho');
  if (findByIdent(n)) throw bad('Ye email/mobile pehle se registered hai. Login karo.');
  const u = mkUser({ name, ...n, role: 'customer', password: pw });
  if (n.email && body.mobile) { const m2 = normId(body.mobile); if (m2 && m2.mobile && !findByIdent(m2)) u.mobile = m2.mobile; }
  db.users.push(u); return startSession(u);
});
route('POST', '/api/auth/login', null, ({ body, req }) => {
  const n = normId(body.id); throttle('login' + req.socket.remoteAddress + (n ? n.email || n.mobile : ''));
  const u = n && findByIdent(n); const pw = String(body.password || '');
  const ok = u && crypto.timingSafeEqual(Buffer.from(hash(pw, u.salt), 'hex'), Buffer.from(u.pass, 'hex'));
  if (!ok) throw new HttpErr(401, 'Email/mobile ya password galat hai');
  if (!u.active) throw forbid('Ye account band hai. Owner se baat karo.');
  return startSession(u);
});
route('POST', '/api/auth/logout', null, ({ req }) => {
  const t = cookies(req).rk_session; if (t) { delete db.sessions[t]; save(); }
  return { __headers: { 'Set-Cookie': 'rk_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }, body: { ok: true } };
});
route('GET', '/api/me', null, ({ user }) => ({ user: user ? pubUser(user) : null }));
route('PATCH', '/api/me', true, ({ user, body }) => {
  if (body.name !== undefined) { const n = clean(body.name, 60); if (n.length < 2) throw bad('Naam likho'); user.name = n; }
  if (body.address !== undefined) user.address = clean(body.address, 300);
  if (body.mobile !== undefined && body.mobile !== '') { const n = normId(body.mobile); if (!n || !n.mobile) throw bad('Sahi mobile number'); const o = findByIdent(n); if (o && o !== user) throw bad('Ye mobile kisi aur ke account me hai'); user.mobile = n.mobile; }
  save(); return { user: pubUser(user) };
});
route('POST', '/api/me/password', true, ({ user, body, req }) => {
  if (hash(String(body.old || ''), user.salt) !== user.pass) throw bad('Purana password galat hai');
  const pw = String(body.password || ''); if (pw.length < 8) throw bad('Naya password kam se kam 8 character');
  user.salt = crypto.randomBytes(16).toString('hex'); user.pass = hash(pw, user.salt);
  for (const t of Object.keys(db.sessions)) if (db.sessions[t].uid === user.id && t !== cookies(req).rk_session) delete db.sessions[t];
  save();
});

/* ------------------------------------------------------------ public info + menu */
const pubSettings = () => { const s = db.settings; return { name: s.name, tagline: s.tagline, phone: s.phone, email: s.email, website: s.website,
  address: s.address, gst: s.gst, fssai: s.fssai, hours: s.hours, acceptingOrders: s.acceptingOrders, deliveryFee: s.deliveryFee,
  freeDeliveryAbove: s.freeDeliveryAbove, minOrder: s.minOrder, taxPercent: s.taxPercent, upiId: s.upiId, deliveryNote: s.deliveryNote }; };
route('GET', '/api/menu', null, () => ({ categories: db.categories, items: db.menu, settings: pubSettings() }));
route('GET', '/api/settings', null, () => pubSettings());
route('PUT', '/api/settings', ['owner'], ({ body }) => {
  const s = db.settings, str = ['name', 'tagline', 'phone', 'email', 'website', 'address', 'gst', 'fssai', 'hours', 'upiId', 'deliveryNote'];
  str.forEach((k) => { if (body[k] !== undefined) s[k] = clean(body[k], 300); });
  ['deliveryFee', 'freeDeliveryAbove', 'minOrder', 'taxPercent'].forEach((k) => { if (body[k] !== undefined) { const v = +body[k]; if (!(v >= 0 && v < 100000)) throw bad(k + ' galat hai'); s[k] = v; } });
  save(); return pubSettings();
});
route('POST', '/api/shop/open', KITCHEN, ({ body }) => { db.settings.acceptingOrders = !!body.open; save(); return { acceptingOrders: db.settings.acceptingOrders }; });

function itemFrom(body, cur) {
  const o = cur || { id: uid('m'), available: true, popular: false, img: '' };
  if (body.name !== undefined) { o.name = clean(body.name, 80); if (!o.name) throw bad('Item ka naam likho'); }
  if (body.cat !== undefined) { if (!db.categories.find((c) => c.id === body.cat)) throw bad('Category galat hai'); o.cat = body.cat; }
  if (body.price !== undefined) { const p = +body.price; if (!(p >= 0 && p < 100000)) throw bad('Price galat hai'); o.price = Math.round(p * 100) / 100; }
  if (body.veg !== undefined) o.veg = !!body.veg;
  if (body.desc !== undefined) o.desc = clean(body.desc, 300);
  if (body.popular !== undefined) o.popular = !!body.popular;
  if (body.img !== undefined) o.img = /^[\w\-]+\.(jpg|png)$/.test(body.img) ? body.img : '';
  if (!o.name || !o.cat || o.price === undefined || o.veg === undefined) throw bad('Naam, category, price aur veg/non-veg zaroori hain');
  o.updatedAt = Date.now(); return o;
}
route('POST', '/api/menu', MGMT, ({ body }) => { const o = itemFrom(body); db.menu.push(o); save(); return o; });
route('PUT', '/api/menu/:id', MGMT, ({ params, body }) => { const o = db.menu.find((m) => m.id === params.id); if (!o) throw new HttpErr(404, 'Item nahi mila'); itemFrom(body, o); save(); return o; });
route('DELETE', '/api/menu/:id', MGMT, ({ params }) => { const i = db.menu.findIndex((m) => m.id === params.id); if (i < 0) throw new HttpErr(404, 'Item nahi mila'); db.menu.splice(i, 1); save(); });
route('PATCH', '/api/menu/:id/availability', KITCHEN, ({ params, body }) => {
  const o = db.menu.find((m) => m.id === params.id); if (!o) throw new HttpErr(404, 'Item nahi mila');
  o.available = !!body.available; o.updatedAt = Date.now(); save(); return o;
});
route('POST', '/api/menu/bulk-availability', KITCHEN, ({ body }) => {
  let n = 0; db.menu.forEach((m) => { if ((!body.cat || m.cat === body.cat) && (!body.ids || body.ids.includes(m.id))) { m.available = !!body.available; m.updatedAt = Date.now(); n++; } });
  save(); return { updated: n };
});
route('POST', '/api/categories', MGMT, ({ body }) => {
  const name = clean(body.name, 40); if (!name) throw bad('Category ka naam likho');
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || uid('c');
  if (db.categories.find((c) => c.id === id)) throw bad('Ye category pehle se hai');
  db.categories.push({ id, name, order: db.categories.length }); save(); return db.categories;
});

/* ------------------------------------------------------------ orders */
const STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'cancelled'];
function nextOrderId() {
  const d = today().replace(/-/g, '').slice(2); db.seq[d] = (db.seq[d] || 0) + 1;
  return 'RK' + d + '-' + String(db.seq[d]).padStart(3, '0');
}
route('POST', '/api/orders', ['customer', ...STAFF_ROLES], ({ user, body }) => {
  const s = db.settings; if (!s.acceptingOrders) throw bad('Kitchen abhi band hai. Thodi der baad order karo.');
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 40) throw bad('Cart khali hai');
  const lines = []; let sub = 0;
  for (const it of body.items) {
    const m = db.menu.find((x) => x.id === it.id); const q = Math.floor(+it.qty);
    if (!m || !(q >= 1 && q <= 50)) throw bad('Cart me galat item hai');
    if (!m.available) throw bad(m.name + ' abhi available nahi hai. Cart se hata do.');
    lines.push({ id: m.id, name: m.name, veg: m.veg, price: m.price, qty: q }); sub += m.price * q;
  }
  const type = body.type === 'pickup' ? 'pickup' : 'delivery';
  if (sub < s.minOrder) throw bad('Minimum order Rs ' + s.minOrder + ' ka hai');
  const name = clean(body.name || user.name, 60), phone = normId(body.phone || user.mobile);
  if (!phone || !phone.mobile) throw bad('Sahi 10 digit mobile number daalo');
  const address = clean(body.address, 300); if (type === 'delivery' && address.length < 8) throw bad('Poora delivery address likho');
  const fee = type === 'pickup' || sub >= s.freeDeliveryAbove ? 0 : s.deliveryFee;
  const tax = Math.round(sub * s.taxPercent) / 100, total = Math.round((sub + fee + tax) * 100) / 100;
  const o = { id: nextOrderId(), uid: user.id, name, phone: phone.mobile, address, type, items: lines, subtotal: sub, fee, tax, total,
    payment: body.payment === 'upi' ? 'upi' : 'cod', note: clean(body.note, 200), status: 'placed', assignedTo: '',
    createdAt: Date.now(), history: [{ status: 'placed', at: Date.now(), by: user.name }] };
  db.orders.push(o); if (!user.address && address) user.address = address; save(); return o;
});
const orderView = (o) => { const out = { ...o }; return out; };
route('GET', '/api/orders/mine', true, ({ user }) => ({ orders: db.orders.filter((o) => o.uid === user.id).sort((a, b) => b.createdAt - a.createdAt).map(orderView) }));
route('GET', '/api/orders', STAFF_ROLES, ({ user, query }) => {
  let list = db.orders.slice();
  if (user.role === 'delivery') list = list.filter((o) => o.type === 'delivery' && ['ready', 'out_for_delivery', 'delivered'].includes(o.status) && (!o.assignedTo || o.assignedTo === user.id));
  if (query.status) list = list.filter((o) => o.status === query.status);
  if (query.from) list = list.filter((o) => o.createdAt >= +query.from);
  list.sort((a, b) => b.createdAt - a.createdAt);
  return { orders: list.slice(0, 500), now: Date.now() };
});
route('PATCH', '/api/orders/:id/status', true, ({ user, params, body }) => {
  const o = db.orders.find((x) => x.id === params.id); if (!o) throw new HttpErr(404, 'Order nahi mila');
  const st = body.status; if (!STATUSES.includes(st)) throw bad('Status galat hai');
  if (user.role === 'customer') {
    if (o.uid !== user.id) throw forbid(); if (st !== 'cancelled' || o.status !== 'placed') throw forbid('Order ab cancel nahi ho sakta. Kitchen ko call karo.');
  } else if (user.role === 'helper') throw forbid();
  else if (user.role === 'delivery') { if (!['out_for_delivery', 'delivered'].includes(st)) throw forbid(); if (o.assignedTo && o.assignedTo !== user.id) throw forbid(); if (!o.assignedTo) o.assignedTo = user.id; }
  const flow = o.type === 'pickup' ? ['placed', 'accepted', 'preparing', 'ready', 'delivered'] : ['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
  if (o.status === 'delivered' || o.status === 'cancelled') throw bad('Ye order band ho chuka hai');
  if (st !== 'cancelled' && !flow.includes(st)) throw bad('Pickup order me ye status nahi hota');
  if (st !== 'cancelled' && flow.indexOf(st) < flow.indexOf(o.status) && !MGMT.includes(user.role)) throw bad('Peeche ka status nahi ho sakta');
  o.status = st; if (st === 'cancelled') o.cancelReason = clean(body.reason, 150);
  o.history.push({ status: st, at: Date.now(), by: user.name }); save(); return o;
});
route('PATCH', '/api/orders/:id/assign', MGMT, ({ params, body }) => {
  const o = db.orders.find((x) => x.id === params.id); if (!o) throw new HttpErr(404, 'Order nahi mila');
  if (body.userId) { const d = db.users.find((u) => u.id === body.userId && u.role === 'delivery' && u.active); if (!d) throw bad('Delivery staff nahi mila'); o.assignedTo = d.id; } else o.assignedTo = '';
  save(); return o;
});

/* ------------------------------------------------------------ enquiries (catering / events) */
route('POST', '/api/enquiries', null, ({ body, req }) => {
  throttle('enq' + req.socket.remoteAddress);
  const name = clean(body.name, 60), n = normId(body.mobile);
  if (name.length < 2 || !n || !n.mobile) throw bad('Naam aur sahi mobile number likho');
  const e = { id: uid('e'), name, mobile: n.mobile, eventType: clean(body.eventType, 40), date: clean(body.date, 20), guests: Math.max(0, Math.min(100000, +body.guests || 0)),
    cuisine: clean(body.cuisine, 100), venue: clean(body.venue, 100), message: clean(body.message, 600), status: 'new', note: '', createdAt: Date.now() };
  db.enquiries.push(e); save(); return { ok: true, id: e.id };
});
route('GET', '/api/enquiries', MGMT, () => ({ enquiries: db.enquiries.slice().sort((a, b) => b.createdAt - a.createdAt) }));
route('PATCH', '/api/enquiries/:id', MGMT, ({ params, body }) => {
  const e = db.enquiries.find((x) => x.id === params.id); if (!e) throw new HttpErr(404, 'Nahi mila');
  if (body.status && ['new', 'contacted', 'quoted', 'confirmed', 'closed'].includes(body.status)) e.status = body.status;
  if (body.note !== undefined) e.note = clean(body.note, 400); save(); return e;
});

/* ------------------------------------------------------------ users + staff */
const canManage = (actor, target, newRole) => actor.role === 'owner' || (actor.role === 'manager' && !['owner', 'manager'].includes(target.role) && !['owner', 'manager'].includes(newRole || 'x'));
route('GET', '/api/users', MGMT, ({ query }) => {
  let l = db.users; if (query.role === 'staff') l = l.filter((u) => u.role !== 'customer'); else if (query.role) l = l.filter((u) => u.role === query.role);
  return { users: l.map(pubUser) };
});
route('POST', '/api/users', MGMT, ({ user, body }) => {
  const role = body.role; if (!ALL_ROLES.includes(role)) throw bad('Role galat hai');
  if (!canManage(user, {}, role)) throw forbid('Manager sirf chef/helper/delivery bana sakta hai');
  const name = clean(body.name, 60), n = normId(body.id), pw = String(body.password || '');
  if (name.length < 2 || !n) throw bad('Naam aur sahi email/mobile likho'); if (pw.length < 8) throw bad('Password kam se kam 8 character');
  if (findByIdent(n)) throw bad('Ye email/mobile pehle se hai. Users list me jaake uska role badlo.');
  const u = mkUser({ name, ...n, role, password: pw, staff: staffFields(body.staff) }); db.users.push(u); save(); return pubUser(u);
});
function staffFields(s) { s = s || {}; return { designation: clean(s.designation, 40), salary: Math.max(0, +s.salary || 0), shift: clean(s.shift, 40), joinDate: clean(s.joinDate, 20),
  address: clean(s.address, 200), emergency: clean(s.emergency, 60), fostac: clean(s.fostac, 40), medicalDate: clean(s.medicalDate, 20) }; }
route('PATCH', '/api/users/:id', MGMT, ({ user, params, body }) => {
  const t = db.users.find((u) => u.id === params.id); if (!t) throw new HttpErr(404, 'User nahi mila');
  const role = body.role !== undefined ? body.role : t.role; if (!ALL_ROLES.includes(role)) throw bad('Role galat hai');
  if (!canManage(user, t, role)) throw forbid('Is user/role ko sirf owner badal sakta hai');
  if (t.id === user.id && (role !== t.role || body.active === false)) throw bad('Apna role ya account khud band nahi kar sakte');
  if (t.role === 'owner' && role !== 'owner' && db.users.filter((u) => u.role === 'owner' && u.active).length < 2) throw bad('Kam se kam ek owner rehna zaroori hai');
  t.role = role; if (body.active !== undefined) { t.active = !!body.active; if (!t.active) for (const k of Object.keys(db.sessions)) if (db.sessions[k].uid === t.id) delete db.sessions[k]; }
  if (body.name !== undefined && clean(body.name, 60).length >= 2) t.name = clean(body.name, 60);
  if (body.staff) t.staff = { ...t.staff, ...staffFields({ ...t.staff, ...body.staff }) };
  if (body.password) { const pw = String(body.password); if (pw.length < 8) throw bad('Password kam se kam 8 character'); t.salt = crypto.randomBytes(16).toString('hex'); t.pass = hash(pw, t.salt); for (const k of Object.keys(db.sessions)) if (db.sessions[k].uid === t.id) delete db.sessions[k]; }
  save(); return pubUser(t);
});
route('GET', '/api/staff/names', STAFF_ROLES, () => ({ users: db.users.filter((u) => u.role !== 'customer' && u.active).map((u) => ({ id: u.id, name: u.name, role: u.role })) }));

/* attendance */
route('POST', '/api/attendance/in', STAFF_ROLES, ({ user }) => {
  const d = today(); let a = db.attendance.find((x) => x.uid === user.id && x.date === d);
  if (a && !a.out) throw bad('Aap pehle se check-in ho'); if (a && a.out) throw bad('Aaj ka attendance ho chuka hai');
  a = { id: uid('a'), uid: user.id, date: d, in: Date.now(), out: 0 }; db.attendance.push(a); save(); return a;
});
route('POST', '/api/attendance/out', STAFF_ROLES, ({ user }) => {
  const a = db.attendance.find((x) => x.uid === user.id && x.date === today() && !x.out); if (!a) throw bad('Pehle check-in karo');
  a.out = Date.now(); save(); return a;
});
route('GET', '/api/attendance', STAFF_ROLES, ({ user, query }) => {
  const month = /^\d{4}-\d{2}$/.test(query.month || '') ? query.month : today().slice(0, 7);
  let l = db.attendance.filter((a) => a.date.startsWith(month));
  if (!MGMT.includes(user.role)) l = l.filter((a) => a.uid === user.id);
  return { month, today: today(), records: l };
});

/* tasks */
route('GET', '/api/tasks', STAFF_ROLES, ({ user }) => ({ tasks: db.tasks.filter((t) => MGMT.includes(user.role) || user.role === 'head_chef' || t.to === user.id).sort((a, b) => b.createdAt - a.createdAt).slice(0, 300) }));
route('POST', '/api/tasks', ['owner', 'manager', 'head_chef'], ({ user, body }) => {
  const to = db.users.find((u) => u.id === body.to && u.role !== 'customer' && u.active); if (!to) throw bad('Staff chuno');
  const title = clean(body.title, 120); if (!title) throw bad('Kaam likho');
  const t = { id: uid('t'), title, detail: clean(body.detail, 300), to: to.id, toName: to.name, by: user.id, byName: user.name, due: clean(body.due, 20),
    priority: ['low', 'normal', 'high'].includes(body.priority) ? body.priority : 'normal', status: 'todo', createdAt: Date.now() };
  db.tasks.push(t); save(); return t;
});
route('PATCH', '/api/tasks/:id', STAFF_ROLES, ({ user, params, body }) => {
  const t = db.tasks.find((x) => x.id === params.id); if (!t) throw new HttpErr(404, 'Nahi mila');
  if (t.to !== user.id && !['owner', 'manager', 'head_chef'].includes(user.role)) throw forbid();
  if (!['todo', 'doing', 'done'].includes(body.status)) throw bad('Status galat'); t.status = body.status; t.updatedAt = Date.now(); save(); return t;
});
route('DELETE', '/api/tasks/:id', ['owner', 'manager', 'head_chef'], ({ params }) => { db.tasks = db.tasks.filter((t) => t.id !== params.id); save(); });

/* kitchen safety logs (temperature, cleaning, oil, pest...) */
const LOG_TYPES = ['temperature', 'cleaning', 'oil', 'receiving', 'pest', 'other'];
route('POST', '/api/logs', STAFF_ROLES, ({ user, body }) => {
  if (!LOG_TYPES.includes(body.type)) throw bad('Log type galat');
  const l = { id: uid('l'), type: body.type, label: clean(body.label, 80), value: clean(body.value, 40), ok: body.ok !== false, note: clean(body.note, 200), uid: user.id, by: user.name, at: Date.now(), date: today() };
  if (!l.label) throw bad('Kya check kiya wo likho'); db.logs.push(l); save(); return l;
});
route('GET', '/api/logs', STAFF_ROLES, ({ query }) => ({ logs: db.logs.filter((l) => !query.type || l.type === query.type).sort((a, b) => b.at - a.at).slice(0, 300) }));


/* ------------------------------------------------------------ banners (home page slider) */
function bannerFrom(body, cur) {
  const o = cur || { id: uid('b'), active: true, order: db.banners.length };
  const T = ['orange', 'gold', 'green', 'red', 'dark'];
  if (body.title !== undefined) { o.title = clean(body.title, 80); if (!o.title) throw bad('Banner ka title likho'); }
  if (body.subtitle !== undefined) o.subtitle = clean(body.subtitle, 200);
  if (body.badge !== undefined) o.badge = clean(body.badge, 30);
  if (body.cta !== undefined) o.cta = clean(body.cta, 30);
  if (body.link !== undefined) { const l = clean(body.link, 200); if (l && !/^(\/(?!\/)|https:\/\/)/.test(l)) throw bad('Link / se ya https:// se shuru hona chahiye'); o.link = l; }
  if (body.img !== undefined) { const m = clean(body.img, 300); if (m && !/^([\w\-]+(\/[\w\-]+)*\.(jpg|jpeg|png|webp|svg)|https:\/\/\S+)$/i.test(m)) throw bad('Image ka naam (assets folder wali) ya https:// link daalo'); o.img = m; }
  if (body.theme !== undefined) o.theme = T.includes(body.theme) ? body.theme : 'orange';
  if (body.layout !== undefined) o.layout = body.layout === 'image' ? 'image' : 'split';
  if (body.active !== undefined) o.active = !!body.active;
  if (!o.title) throw bad('Banner ka title likho');
  o.theme = o.theme || 'orange'; o.layout = o.layout || 'split'; o.updatedAt = Date.now(); return o;
}
route('GET', '/api/banners', null, ({ user, query }) => {
  const all = query.all && user && MGMT.includes(user.role);
  return { banners: db.banners.filter((b) => all || b.active).sort((a, b) => a.order - b.order) };
});
route('POST', '/api/banners', MGMT, ({ body }) => { const o = bannerFrom(body); db.banners.push(o); save(); return o; });
route('PUT', '/api/banners/:id', MGMT, ({ params, body }) => { const o = db.banners.find((b) => b.id === params.id); if (!o) throw new HttpErr(404, 'Banner nahi mila'); bannerFrom(body, o); save(); return o; });
route('DELETE', '/api/banners/:id', MGMT, ({ params }) => { db.banners = db.banners.filter((b) => b.id !== params.id); db.banners.sort((a, b) => a.order - b.order).forEach((b, i) => (b.order = i)); save(); });
route('POST', '/api/banners/:id/move', MGMT, ({ params, body }) => {
  const l = db.banners.sort((a, b) => a.order - b.order), i = l.findIndex((b) => b.id === params.id); if (i < 0) throw new HttpErr(404, 'Banner nahi mila');
  const j = i + (body.dir === 'up' ? -1 : 1); if (j < 0 || j >= l.length) return { ok: true };
  [l[i], l[j]] = [l[j], l[i]]; l.forEach((b, k) => (b.order = k)); save(); return { ok: true };
});

/* ------------------------------------------------------------ dashboard stats */
route('GET', '/api/stats', STAFF_ROLES, ({ user }) => {
  const mg = MGMT.includes(user.role);
  const t0 = new Date(today() + 'T00:00:00+05:30').getTime(), day = 86400000;
  const live = db.orders.filter((o) => o.status !== 'cancelled');
  const sum = (l) => l.reduce((s, o) => s + o.total, 0);
  const tod = db.orders.filter((o) => o.createdAt >= t0), todLive = tod.filter((o) => o.status !== 'cancelled');
  const days = []; for (let i = 6; i >= 0; i--) { const a = t0 - i * day, l = live.filter((o) => o.createdAt >= a && o.createdAt < a + day); days.push({ date: new Date(a + 19800000).toISOString().slice(0, 10), orders: l.length, revenue: sum(l) }); }
  const cnt = {}; live.filter((o) => o.createdAt >= t0 - 29 * day).forEach((o) => o.items.forEach((i) => (cnt[i.name] = (cnt[i.name] || 0) + i.qty)));
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, qty]) => ({ name, qty }));
  const byStatus = {}; STATUSES.forEach((s) => (byStatus[s] = db.orders.filter((o) => o.status === s && (['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery'].includes(s) || o.createdAt >= t0)).length));
  const out = { today: { orders: todLive.length, revenue: sum(todLive), cancelled: tod.length - todLive.length, avg: todLive.length ? Math.round(sum(todLive) / todLive.length) : 0 },
    month: { orders: live.filter((o) => o.createdAt >= t0 - 29 * day).length, revenue: sum(live.filter((o) => o.createdAt >= t0 - 29 * day)) },
    byStatus, days, top, customers: db.users.filter((u) => u.role === 'customer').length, staff: db.users.filter((u) => u.role !== 'customer' && u.active).length,
    items: { total: db.menu.length, available: db.menu.filter((m) => m.available).length }, newEnquiries: db.enquiries.filter((e) => e.status === 'new').length,
    presentToday: db.attendance.filter((a) => a.date === today()).length, acceptingOrders: db.settings.acceptingOrders };
  if (!mg) { out.today.revenue = null; out.today.avg = null; out.month.revenue = null; out.days = out.days.map((d) => ({ date: d.date, orders: d.orders, revenue: null })); }
  return out;
});

load();
server.listen(PORT, () => console.log(`The Ranchi Kitchen running at http://localhost:${PORT}   (dashboard: /dashboard)`));
setInterval(() => { const n = Date.now(); let ch = false; for (const k of Object.keys(db.sessions)) if (db.sessions[k].exp < n) { delete db.sessions[k]; ch = true; } if (ch) save(); }, 3600000);
