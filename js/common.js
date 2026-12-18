/* Shared helpers: API, header/footer, cart, login modal, toast */
const RK = (() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = (n) => '\u20B9' + (Math.round(n * 100) / 100).toLocaleString('en-IN');
  const STAFF = ['owner', 'manager', 'head_chef', 'chef', 'helper', 'delivery'];
  const ROLE = { customer: 'Customer', owner: 'Owner', manager: 'Manager', head_chef: 'Head Chef', chef: 'Chef', helper: 'Helper', delivery: 'Delivery Partner' };
  const STATUS = { placed: 'Order placed', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
  const S = { me: null, settings: null, menu: null };

  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : method === 'GET' ? {} : { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : method === 'GET' ? undefined : '{}', credentials: 'same-origin' });
    let j = {}; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { const e = new Error(j.error || 'Kuch galat hua'); e.status = r.status; throw e; }
    return j;
  }
  function toast(msg, kind) {
    let box = $('#toasts'); if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; box.appendChild(t);
    setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.remove(), 300); }, 3600);
  }
  const fmtDT = (t) => new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' h ago' : Math.floor(m / 1440) + ' d ago'; };

  /* ---------- dish picture (photo or generated art) ---------- */
  const CATCOL = { jharkhand: ['#E8591C', '#7A2A10'], indian: ['#C9962B', '#6B4A0E'], biryani: ['#D97A1E', '#6B3208'], chinese: ['#C62828', '#5A1010'], rolls: ['#2E8B57', '#124428'], pizza: ['#E2B04A', '#8A5A12'] };
  function dishImg(m) {
    if (m.img) return `<img src="/assets/${esc(m.img)}" alt="${esc(m.name)}" loading="lazy">`;
    const c = CATCOL[m.cat] || ['#2E8B57', '#124428'], ini = m.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(m.name)}"><defs><linearGradient id="g${m.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="400" height="300" fill="url(#g${m.id})"/><circle cx="200" cy="150" r="92" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="3"/><circle cx="200" cy="150" r="70" fill="#fff" fill-opacity=".12"/><text x="200" y="172" text-anchor="middle" font-family="Montserrat,Segoe UI,sans-serif" font-weight="800" font-size="62" fill="#fff" fill-opacity=".92">${esc(ini)}</text></svg>`;
  }
  const vegMark = (v) => `<span class="vm ${v ? 'veg' : 'nv'}" title="${v ? 'Veg' : 'Non-veg'}"><i></i></span>`;

  /* ---------- data ---------- */
  async function loadMenu(force) { if (!S.menu || force) { const d = await api('GET', '/api/menu'); S.menu = d; S.settings = d.settings; } return S.menu; }
  async function loadMe() { try { S.me = (await api('GET', '/api/me')).user; } catch (e) { S.me = null; } return S.me; }

  /* ---------- cart ---------- */
  let cart = {}; try { cart = JSON.parse(localStorage.getItem('rk_cart') || '{}'); } catch (e) {}
  const saveCart = () => { try { localStorage.setItem('rk_cart', JSON.stringify(cart)); } catch (e) {} updateCartBadge(); document.dispatchEvent(new Event('cartchange')); };
  const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
  function setQty(id, q) { if (q <= 0) delete cart[id]; else cart[id] = Math.min(50, q); saveCart(); }
  const cartLines = () => { const out = []; for (const id of Object.keys(cart)) { const m = S.menu && S.menu.items.find((x) => x.id === id); if (m) out.push({ m, qty: cart[id] }); } return out; };
  function updateCartBadge() { $$('.cart-count').forEach((e) => { e.textContent = cartCount(); e.hidden = !cartCount(); }); }

  /* ---------- header / footer ---------- */
  const NAV = [['/', 'Home'], ['/menu', 'Order Food'], ['/catering', 'Catering & Events'], ['/about', 'About'], ['/contact', 'Contact']];
  function header() {
    const p = location.pathname.replace(/\/$/, '') || '/';
    const el = $('#hdr'); if (!el) return;
    el.innerHTML = `<header class="hdr"><div class="wrap hdr-in">
      <a class="brand" href="/" aria-label="The Ranchi Kitchen home"><img src="/assets/logo-h.svg" alt="The Ranchi Kitchen"></a>
      <nav class="nav" id="nav">${NAV.map(([h, t]) => `<a href="${h}" class="${p === h ? 'on' : ''}">${t}</a>`).join('')}
        <a href="/dashboard" class="staff-only" id="navDash" hidden>Dashboard</a></nav>
      <div class="hdr-act">
        <button class="btn-ico" id="cartBtn" aria-label="Open cart"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 3H2"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/></svg><span class="cart-count" hidden>0</span></button>
        <a class="btn btn-ghost sm" id="loginBtn" href="/login">Login</a>
        <button class="burger" id="burger" aria-label="Menu"><span></span><span></span><span></span></button>
      </div></div></header>`;
    $('#burger').onclick = () => $('#nav').classList.toggle('open');
    $('#cartBtn').onclick = openCart;
    $('#loginBtn').onclick = (e) => { e.preventDefault(); if (S.me) location.href = STAFF.includes(S.me.role) ? '/dashboard' : '/account'; else openAuth(); };
    updateCartBadge();
  }
  function applyMe() {
    const b = $('#loginBtn'); if (!b) return;
    if (S.me) { b.textContent = S.me.name.split(' ')[0]; b.href = STAFF.includes(S.me.role) ? '/dashboard' : '/account'; } else { b.textContent = 'Login / Register'; b.href = '/login'; }
    const d = $('#navDash'); if (d) d.hidden = !(S.me && STAFF.includes(S.me.role));
    const a = $('#nav'); if (a && S.me && !$('#navAcc')) { const l = document.createElement('a'); l.id = 'navAcc'; l.href = '/account'; l.textContent = 'My Orders'; a.insertBefore(l, $('#navDash')); }
  }
  function footer() {
    const el = $('#ftr'); if (!el) return; const s = S.settings || {};
    el.innerHTML = `<footer class="ftr"><div class="wrap ftr-grid">
      <div><img src="/assets/logo-stacked.svg" alt="The Ranchi Kitchen" class="ftr-logo"><p class="muted">Cloud kitchen, event catering and regional chefs from across India. Cooked fresh in Ranchi, Jharkhand.</p></div>
      <div><h4>Explore</h4>${NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="/account">My Orders</a><a href="/login">Login / Register</a></div>
      <div><h4>Visit &amp; Call</h4><p>${esc(s.address || 'Madhukam Road, Near Ground, Ratu Road, Ranchi, Jharkhand - 834005')}</p>
        <p><a href="tel:+91${esc(s.phone || '7462930244')}">+91 ${esc((s.phone || '7462930244').replace(/(\d{5})(\d{5})/, '$1 $2'))}</a></p><p>${esc(s.hours || '10:00 AM - 11:00 PM')}</p></div>
      <div><h4>Legal</h4><p>GST: ${esc(s.gst || '20EIBPG1710A1ZI')}</p>${s.fssai ? `<p>FSSAI Lic. No: ${esc(s.fssai)}</p>` : ''}<p>We are also on Swiggy and Zomato.</p><p>${esc(s.website || '')}</p></div>
    </div><div class="ftr-bot"><div class="wrap"><span>&copy; ${new Date().getFullYear()} The Ranchi Kitchen. All rights reserved.</span><span>Real Taste of Jharkhand</span></div></div></footer>`;
  }

  /* ---------- modal ---------- */
  function modal(html, cls) {
    const o = document.createElement('div'); o.className = 'overlay'; o.innerHTML = `<div class="modal ${cls || ''}" role="dialog" aria-modal="true"><button class="x" aria-label="Close">&times;</button>${html}</div>`;
    document.body.appendChild(o); document.body.classList.add('noscroll');
    const close = () => { o.remove(); if (!$('.overlay') && !$('.drawer.open')) document.body.classList.remove('noscroll'); };
    o.addEventListener('mousedown', (e) => { if (e.target === o) close(); }); $('.x', o).onclick = close;
    document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
    return { el: o, close };
  }

  /* ---------- auth ---------- */
  function authForm(box, done) {
    let mode = 'login';
    const draw = () => {
      box.innerHTML = `<div class="tabs2"><button class="${mode === 'login' ? 'on' : ''}" data-m="login">Login</button><button class="${mode === 'register' ? 'on' : ''}" data-m="register">New customer? Register</button></div>
      <form id="af" novalidate>${mode === 'register' ? '<label>Your name<input name="name" autocomplete="name" required maxlength="60" placeholder="Full name"></label>' : ''}
      <label>Email or mobile number<input name="id" autocomplete="username" required placeholder="9876543210 or you@email.com"></label>
      ${mode === 'register' ? '<label class="opt">Mobile number (if registering with email)<input name="mobile" inputmode="numeric" maxlength="14" placeholder="Optional"></label>' : ''}
      <label>Password<input name="password" type="password" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" required minlength="8" placeholder="${mode === 'register' ? 'At least 8 characters' : 'Your password'}"></label>
      <div class="err" id="aerr" role="alert"></div><button class="btn btn-gold block" type="submit">${mode === 'login' ? 'Login' : 'Create account'}</button>
      <p class="small muted center">${mode === 'login' ? 'Staff members log in here too. Your role (chef, manager, delivery...) is given by the owner.' : 'Register once and order anytime. Your details stay private.'}</p></form>`;
      $$('.tabs2 button', box).forEach((b) => (b.onclick = () => { mode = b.dataset.m; draw(); }));
      $('#af', box).onsubmit = async (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const er = $('#aerr', box), btn = $('button[type=submit]', box); er.textContent = ''; btn.disabled = true;
        try { const r = await api('POST', '/api/auth/' + mode, f); S.me = r.user; applyMe(); done(r.user); } catch (x) { er.textContent = x.message; btn.disabled = false; }
      };
    };
    draw();
  }
  function openAuth(cb) {
    const m = modal(`<h2>Welcome to The Ranchi Kitchen</h2><div id="authBox"></div>`, 'sm');
    authForm($('#authBox', m.el), (u) => { m.close(); toast('Welcome, ' + u.name.split(' ')[0] + '!', 'ok'); if (cb) cb(u); });
  }

  /* ---------- cart drawer + checkout ---------- */
  function openCart() {
    let d = $('.drawer'); if (d) { d.classList.add('open'); return renderCart(); }
    d = document.createElement('aside'); d.className = 'drawer'; d.setAttribute('aria-label', 'Your cart');
    d.innerHTML = `<div class="drawer-in"><div class="drawer-h"><h3>Your Cart</h3><button class="x2" aria-label="Close cart">&times;</button></div><div id="cartBody"></div></div><div class="drawer-bg"></div>`;
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('open')); document.body.classList.add('noscroll');
    const close = () => { d.classList.remove('open'); document.body.classList.remove('noscroll'); setTimeout(() => d.remove(), 250); };
    $('.x2', d).onclick = close; $('.drawer-bg', d).onclick = close; d._close = close; renderCart();
  }
  async function renderCart() {
    const body = $('#cartBody'); if (!body) return; await loadMenu(true); const s = S.settings;
    let lines = cartLines(), changed = false;
    Object.keys(cart).forEach((id) => { if (!S.menu.items.find((m) => m.id === id)) { delete cart[id]; changed = true; } }); if (changed) saveCart();
    lines = cartLines();
    if (!lines.length) { body.innerHTML = `<div class="empty"><p>Your cart is empty.</p><a class="btn btn-gold" href="/menu">Browse the menu</a></div>`; return; }
    const sub = lines.reduce((a, l) => a + l.m.price * l.qty, 0), unavail = lines.filter((l) => !l.m.available);
    const fee = sub >= s.freeDeliveryAbove ? 0 : s.deliveryFee, tax = Math.round(sub * s.taxPercent) / 100;
    body.innerHTML = `<ul class="cl">${lines.map((l) => `<li class="${l.m.available ? '' : 'na'}"><div>${vegMark(l.m.veg)}<b>${esc(l.m.name)}</b><small>${inr(l.m.price)} each${l.m.available ? '' : ' - currently unavailable'}</small></div>
      <div class="qty" data-id="${l.m.id}"><button data-d="-1" aria-label="Less">-</button><span>${l.qty}</span><button data-d="1" aria-label="More">+</button></div><b class="lt">${inr(l.m.price * l.qty)}</b></li>`).join('')}</ul>
      ${unavail.length ? `<div class="warn">Some items are unavailable right now. Remove them to continue.</div>` : ''}
      <div class="sum"><div><span>Subtotal</span><span>${inr(sub)}</span></div><div class="dfee"><span>Delivery fee</span><span>${fee ? inr(fee) : 'FREE'}</span></div>${tax ? `<div><span>Tax (${s.taxPercent}%)</span><span>${inr(tax)}</span></div>` : ''}<div class="tot"><span>Total</span><span id="ctot">${inr(sub + fee + tax)}</span></div>
      <p class="small muted">Free delivery above ${inr(s.freeDeliveryAbove)}. Minimum order ${inr(s.minOrder)}.</p></div>
      ${!s.acceptingOrders ? '<div class="warn">The kitchen is closed right now. Please come back later.</div>' : ''}
      <button class="btn btn-gold block" id="goCo" ${unavail.length || !s.acceptingOrders ? 'disabled' : ''}>Proceed to checkout</button>`;
    $$('.qty button', body).forEach((b) => (b.onclick = () => { const id = b.parentNode.dataset.id; setQty(id, (cart[id] || 0) + +b.dataset.d); renderCart(); }));
    $('#goCo', body).onclick = () => { if (!S.me) return openAuth(() => renderCart().then(checkout)); checkout(); };
    function checkout() {
      const u = S.me || {}; const pickup = false;
      body.innerHTML = `<form id="co" novalidate><button type="button" class="link" id="bk">&larr; Back to cart</button>
        <div class="seg"><label><input type="radio" name="type" value="delivery" checked><span>Home delivery</span></label><label><input type="radio" name="type" value="pickup"><span>Self pickup</span></label></div>
        <label>Name<input name="name" required maxlength="60" value="${esc(u.name || '')}"></label>
        <label>Mobile number<input name="phone" required inputmode="numeric" maxlength="14" value="${esc(u.mobile || '')}" placeholder="10 digit mobile"></label>
        <label id="adl">Delivery address<textarea name="address" rows="3" maxlength="300" placeholder="House no, street, landmark, area, Ranchi">${esc(u.address || '')}</textarea></label>
        <label>Cooking note (optional)<input name="note" maxlength="200" placeholder="Less spicy, no onion..."></label>
        <div class="seg"><label><input type="radio" name="payment" value="cod" checked><span>Pay on delivery (cash/UPI)</span></label><label><input type="radio" name="payment" value="upi"><span>UPI ${s.upiId ? '(' + esc(s.upiId) + ')' : 'on delivery'}</span></label></div>
        <div class="sum"><div class="tot"><span>Total payable</span><span id="ptot"></span></div></div><div class="err" id="coerr" role="alert"></div>
        <button class="btn btn-gold block" type="submit">Place order</button></form>`;
      const upd = () => { const p = $('input[name=type]:checked', body).value === 'pickup'; $('#adl', body).hidden = p; const f = p || sub >= s.freeDeliveryAbove ? 0 : s.deliveryFee; $('#ptot', body).textContent = inr(sub + f + tax); };
      $$('input[name=type]', body).forEach((r) => (r.onchange = upd)); upd(); $('#bk', body).onclick = renderCart;
      $('#co', body).onsubmit = async (e) => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const er = $('#coerr', body), bt = $('button[type=submit]', body); er.textContent = ''; bt.disabled = true;
        f.items = Object.keys(cart).map((id) => ({ id, qty: cart[id] }));
        try { const o = await api('POST', '/api/orders', f); cart = {}; saveCart();
          body.innerHTML = `<div class="done"><div class="tick">&#10003;</div><h3>Order placed!</h3><p>Your order number is <b>${esc(o.id)}</b></p><p class="muted">Total ${inr(o.total)} &middot; ${o.payment === 'cod' ? 'Pay at delivery' : 'UPI'}</p><a class="btn btn-gold" href="/account">Track my order</a></div>`; }
        catch (x) { er.textContent = x.message; bt.disabled = false; }
      };
    }
  }

  /* ---------- boot ---------- */
  async function init() {
    header(); await Promise.all([loadMe(), loadMenu().catch(() => {})]); applyMe(); footer(); updateCartBadge();
    $$('[data-phone]').forEach((e) => { const p = S.settings ? S.settings.phone : '7462930244'; e.textContent = '+91 ' + p.replace(/(\d{5})(\d{5})/, '$1 $2'); e.href = 'tel:+91' + p; });
    const st = $$('.shop-status'); if (st.length && S.settings) st.forEach((e) => { e.className = 'shop-status pill ' + (S.settings.acceptingOrders ? 'ok' : 'off'); e.textContent = S.settings.acceptingOrders ? 'Kitchen is open - taking orders' : 'Kitchen closed right now'; });
    document.dispatchEvent(new Event('rkready'));
  }
  document.addEventListener('DOMContentLoaded', init);
  return { $, $$, esc, inr, api, toast, S, STAFF, ROLE, STATUS, dishImg, vegMark, loadMenu, loadMe, setQty, cart: () => cart, openCart, openAuth, authForm, modal, fmtDT, ago, applyMe };
})();
