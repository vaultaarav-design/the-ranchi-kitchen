/* Dashboard - role based */
(() => {
const { $, $$, esc, inr, api, toast, S, ROLE, STATUS, STAFF, fmtDT, ago, modal, vegMark } = RK;
const MG = ['owner', 'manager'], KIT = ['owner', 'manager', 'head_chef', 'chef'], TASKERS = ['owner', 'manager', 'head_chef'];
let me, timer = null, sound = true, lastIds = null, view = 'overview';
const I = (d) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const NAVS = [
  ['overview', 'Overview', STAFF, I('<path d="M3 12l9-8 9 8"/><path d="M5 10v10h14V10"/>')],
  ['orders', 'Orders', ['owner', 'manager', 'head_chef', 'chef', 'delivery'], I('<path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6 5 3H2"/>')],
  ['menu', 'Menu & Stock', KIT, I('<path d="M4 4h16v16H4z"/><path d="M8 9h8M8 13h8M8 17h5"/>')],
  ['enquiries', 'Catering Enquiries', MG, I('<path d="M4 5h16v12H8l-4 4z"/>')],
  ['banners', 'Home Banners', MG, I('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h6M7 14h4"/>')],
  ['staff', 'Staff', MG, I('<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6"/><path d="M17 5a3 3 0 0 1 0 6M22 20c0-3-2-5-4-5.5"/>')],
  ['attendance', 'Attendance', STAFF, I('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>')],
  ['tasks', 'Tasks', STAFF, I('<path d="M5 12l4 4 10-10"/>')],
  ['logs', 'Kitchen Logs', STAFF, I('<path d="M12 3v12M8 11a4 4 0 1 0 8 0"/><path d="M9 20h6"/>')],
  ['users', 'Users & Roles', MG, I('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>')],
  ['settings', 'Settings', ['owner'], I('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>')],
  ['profile', 'My Profile', STAFF, I('<circle cx="12" cy="8" r="4"/><path d="M5 21c0-4 3-6 7-6s7 2 7 6"/>')]];
const can = (roles) => roles.includes(me.role);
const dsel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const todayStr = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const tm = (t) => t ? new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) : '-';
function beep() { if (!sound) return; try { const c = new (window.AudioContext || window.webkitAudioContext)(), o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(.001, c.currentTime); g.gain.exponentialRampToValueAtTime(.4, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .7); o.start(); o.stop(c.currentTime + .7); setTimeout(() => { const o2 = c.createOscillator(); o2.connect(g); o2.frequency.value = 1175; g.gain.setValueAtTime(.3, c.currentTime); o2.start(); o2.stop(c.currentTime + .4) }, 300) } catch (e) {} }
const act = async (fn, ok) => { try { const r = await fn(); if (ok) toast(ok, 'ok'); return r; } catch (e) { toast(e.message, 'bad'); return null; } };

/* ------------------------------------------------ boot */
async function boot() {
  await RK.loadMe(); me = S.me;
  if (!me || !STAFF.includes(me.role)) {
    $('#gate').hidden = false; $('#app').hidden = true;
    if (me) { $('#gbox').innerHTML = `<p class="center">Aap <b>${esc(me.name)}</b> (${ROLE[me.role]}) ke roop me login ho. Is account ko staff role nahi mila hai.</p><p class="center muted small" style="margin:10px 0">Owner se bolo ki Dashboard &gt; Users &amp; Roles me aapka role set kar de.</p><a class="btn btn-gold block" href="/">Website par jao</a><button class="btn btn-ghost block" style="margin-top:10px;color:var(--bad);border-color:var(--bad)" id="lo2">Logout</button>`; $('#lo2').onclick = async () => { await api('POST', '/api/auth/logout'); location.reload(); }; }
    else RK.authForm($('#gbox'), () => location.reload());
    return;
  }
  await RK.loadMenu(); $('#gate').hidden = true; $('#app').hidden = false;
  $('#meName').textContent = me.name; $('#meRole').textContent = ROLE[me.role]; $('#av').textContent = me.name[0].toUpperCase();
  $('#snav').innerHTML = NAVS.filter((n) => n[2].includes(me.role)).map((n) => `<a href="#${n[0]}" data-v="${n[0]}">${n[3]}<span>${n[0] === 'orders' && me.role === 'delivery' ? 'Deliveries' : n[1]}</span><em class="nb" id="nb-${n[0]}" hidden></em></a>`).join('');
  $('#logout').onclick = async () => { await api('POST', '/api/auth/logout'); location.reload(); };
  $('#mbtn').onclick = () => { $('#side').classList.toggle('open'); $('#sbg').classList.toggle('open'); }; $('#sbg').onclick = $('#mbtn').onclick;
  $('#snd').onclick = () => { sound = !sound; $('#snd').textContent = sound ? 'Sound on' : 'Sound off'; $('#snd').classList.toggle('off', !sound); if (sound) beep(); };
  if (can(KIT)) { $('#shopSw').hidden = false; const tg = $('#shopTg'); tg.checked = S.settings.acceptingOrders; shopLabel(); tg.onchange = async () => { const r = await act(() => api('POST', '/api/shop/open', { open: tg.checked }), tg.checked ? 'Kitchen OPEN - orders ON' : 'Kitchen CLOSED - orders OFF'); if (r) { S.settings.acceptingOrders = r.acceptingOrders; shopLabel(); } else tg.checked = !tg.checked; }; }
  window.addEventListener('hashchange', route); route(); poll(); setInterval(poll, 5000);
}
function shopLabel() { $('#shopLb').textContent = $('#shopTg').checked ? 'Kitchen open' : 'Kitchen closed'; }
function route() {
  let v = location.hash.slice(1) || 'overview'; const n = NAVS.find((x) => x[0] === v && x[2].includes(me.role)); if (!n) v = 'overview'; view = v;
  $$('#snav a').forEach((a) => a.classList.toggle('on', a.dataset.v === v)); $('#ttl').textContent = (NAVS.find((x) => x[0] === v) || [])[1] || ''; if (v === 'orders' && me.role === 'delivery') $('#ttl').textContent = 'My Deliveries';
  $('#side').classList.remove('open'); $('#sbg').classList.remove('open'); render();
}
function render() { const f = V[view]; $('#view').innerHTML = '<p class="muted">Loading...</p>'; f(); window.scrollTo(0, 0); }
async function poll() {
  if (document.hidden || !can(['owner', 'manager', 'head_chef', 'chef', 'delivery'])) return;
  try {
    const { orders } = await api('GET', '/api/orders'); const ids = new Set(orders.map((o) => o.id));
    const fresh = lastIds ? orders.filter((o) => !lastIds.has(o.id) && o.status === 'placed') : []; lastIds = ids; ORD = orders;
    if (fresh.length) { beep(); toast('New order: ' + fresh.map((o) => o.id).join(', '), 'ok'); document.title = '(' + fresh.length + ') New order! | Dashboard'; setTimeout(() => (document.title = 'Dashboard | The Ranchi Kitchen'), 6000); }
    const n = orders.filter((o) => o.status === 'placed').length, b = $('#nb-orders'); if (b) { b.hidden = !n; b.textContent = n; }
    if (view === 'orders' && !$('.overlay')) drawOrders(); if (view === 'overview' && fresh.length) V.overview();
  } catch (e) { if (e.status === 401) location.reload(); }
}

/* ------------------------------------------------ overview */
let ORD = [];
const V = {};
V.overview = async () => {
  const s = await act(() => api('GET', '/api/stats')); if (!s) return; const m = can(MG);
  const act2 = s.byStatus.placed + s.byStatus.accepted + s.byStatus.preparing + s.byStatus.ready + s.byStatus.out_for_delivery;
  const mx = Math.max(1, ...s.days.map((d) => d.revenue || d.orders));
  $('#view').innerHTML = `<p class="muted" style="margin-bottom:14px">Namaste <b>${esc(me.name)}</b> - ${ROLE[me.role]}. ${s.acceptingOrders ? '<span class="rb" style="background:#d4f2de;color:#116b2f">Kitchen OPEN</span>' : '<span class="rb" style="background:#fbd9d9;color:#8c1414">Kitchen CLOSED</span>'}</p>
  <div class="kpis"><div class="kpi"><small>Orders today</small><b>${s.today.orders}</b></div>${m ? `<div class="kpi g"><small>Sales today</small><b>${inr(s.today.revenue)}</b></div><div class="kpi b"><small>Last 30 days sales</small><b>${inr(s.month.revenue)}</b></div>` : ''}
  <div class="kpi o"><small>Active orders now</small><b>${act2}</b></div><div class="kpi"><small>Items available</small><b>${s.items.available}/${s.items.total}</b></div><div class="kpi b"><small>Staff present today</small><b>${s.presentToday}/${s.staff}</b></div>
  ${m ? `<div class="kpi o"><small>New catering enquiries</small><b>${s.newEnquiries}</b></div><div class="kpi"><small>Registered customers</small><b>${s.customers}</b></div>` : ''}</div>
  <div class="two"><div class="panel"><h2>Last 7 days ${m ? '(sales)' : '(orders)'}</h2><div class="bars">${s.days.map((d) => { const v = m ? d.revenue : d.orders; return `<div title="${d.orders} orders"><b>${m ? (v ? inr(v) : '') : v || ''}</b><i style="height:${Math.round(v / mx * 130)}px"></i><span>${d.date.slice(5)}</span></div>`; }).join('')}</div></div>
  <div class="panel"><h2>Order pipeline</h2>${['placed', 'accepted', 'preparing', 'ready', 'out_for_delivery', 'delivered'].map((k) => `<div class="hb"><span>${STATUS[k]}</span><i style="width:${Math.min(100, s.byStatus[k] * 12)}%;min-width:4px"></i><b>${s.byStatus[k]}</b></div>`).join('')}</div></div>
  <div class="two"><div class="panel"><h2>Top selling (30 days)</h2>${s.top.length ? s.top.map((t) => `<div class="hb"><span>${esc(t.name)}</span><i style="width:${Math.round(t.qty / s.top[0].qty * 100)}%"></i><b>${t.qty}</b></div>`).join('') : '<p class="muted">No sales yet.</p>'}</div>
  <div class="panel"><h2>Quick actions</h2><div style="display:grid;gap:10px">${can(['owner', 'manager', 'head_chef', 'chef', 'delivery']) ? '<a class="bt p" href="#orders">Open orders</a>' : ''}${can(KIT) ? '<a class="bt l" href="#menu">Update item availability</a>' : ''}<a class="bt l" href="#attendance">Check in / out</a><a class="bt l" href="#tasks">My tasks</a><a class="bt l" href="#logs">Add kitchen log</a></div></div></div>`;
};

/* ------------------------------------------------ orders */
let ofilter = 'active', oq = '';
const NEXT = { placed: [['accepted', 'Accept', 's']], accepted: [['preparing', 'Start preparing', 'o']], preparing: [['ready', 'Mark ready', 'p']], ready: [], out_for_delivery: [['delivered', 'Mark delivered', 's']] };
V.orders = async () => {
  const [{ orders }, st] = await Promise.all([act(() => api('GET', '/api/orders')) || { orders: [] }, can(MG) ? api('GET', '/api/staff/names').catch(() => ({ users: [] })) : { users: [] }]).catch(() => [{ orders: [] }, { users: [] }]); ORD = orders || []; V._dboys = (st.users || []).filter((u) => u.role === 'delivery');
  $('#view').innerHTML = `<div class="tabsx" id="otabs"></div><div class="ocards" id="ocards"></div>`; drawOrders();
};
function drawOrders() {
  const F = { active: ['Active', (o) => !['delivered', 'cancelled'].includes(o.status)], placed: ['New', (o) => o.status === 'placed'], kitchen: ['In kitchen', (o) => ['accepted', 'preparing'].includes(o.status)], ready: ['Ready / Out', (o) => ['ready', 'out_for_delivery'].includes(o.status)], delivered: ['Delivered', (o) => o.status === 'delivered'], cancelled: ['Cancelled', (o) => o.status === 'cancelled'], all: ['All', () => true] };
  if (me.role === 'delivery') { delete F.placed; delete F.kitchen; }
  if (!F[ofilter]) ofilter = 'active';
  $('#otabs').innerHTML = Object.entries(F).map(([k, [t, f]]) => `<button class="${k === ofilter ? 'on' : ''}" data-f="${k}">${t}<span class="n">${ORD.filter(f).length}</span></button>`).join('');
  const list = ORD.filter(F[ofilter][1]).sort((a, b) => ofilter === 'delivered' || ofilter === 'all' || ofilter === 'cancelled' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt);
  $('#ocards').innerHTML = list.length ? list.map(oCard).join('') : '<div class="empty2" style="grid-column:1/-1">Koi order nahi.</div>';
}
function oCard(o) {
  const btns = []; const k = can(KIT), d = me.role === 'delivery', mg = can(MG);
  if (k) (NEXT[o.status] || []).forEach(([s, t, c]) => btns.push(`<button class="bt ${c}" data-s="${s}" data-id="${o.id}">${t}</button>`));
  if (o.status === 'ready' && (k || d)) btns.push(o.type === 'pickup' ? (k ? `<button class="bt s" data-s="delivered" data-id="${o.id}">Handed over</button>` : '') : `<button class="bt p" data-s="out_for_delivery" data-id="${o.id}">Out for delivery</button>`);
  if (d && o.status === 'out_for_delivery') btns.push(`<button class="bt s" data-s="delivered" data-id="${o.id}">Mark delivered</button>`);
  if (k && !['delivered', 'cancelled'].includes(o.status)) btns.push(`<button class="bt d" data-x="${o.id}">${o.status === 'placed' ? 'Reject' : 'Cancel'}</button>`);
  if (k) btns.push(`<button class="bt l" data-kot="${o.id}">Print KOT</button>`);
  const asg = mg && o.type === 'delivery' && !['delivered', 'cancelled'].includes(o.status) ? `<select data-as="${o.id}" style="padding:6px;border-radius:8px;border:1px solid #ccd"><option value="">Assign delivery...</option>${(V._dboys || []).map((u) => `<option value="${u.id}" ${o.assignedTo === u.id ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}</select>` : '';
  const who = (V._dboys || []).find((u) => u.id === o.assignedTo);
  return `<article class="oc ${o.status}"><div class="oc-h"><div><b>${esc(o.id)}</b><div class="small muted">${fmtDT(o.createdAt)} (${ago(o.createdAt)})</div></div><span class="badge ${o.status}">${STATUS[o.status]}</span></div>
  <div class="meta"><b>${esc(o.name)}</b> &middot; <a href="tel:+91${esc(o.phone)}" style="color:var(--org);font-weight:700">${esc(o.phone)}</a><br>${o.type === 'pickup' ? '<b>SELF PICKUP</b>' : esc(o.address)}</div>
  <ul>${o.items.map((i) => `<li><span>${i.qty} x ${esc(i.name)}</span><span>${inr(i.price * i.qty)}</span></li>`).join('')}</ul>
  ${o.note ? `<div class="meta"><b>Note:</b> ${esc(o.note)}</div>` : ''}${o.cancelReason ? `<div class="meta" style="color:var(--bad)">Reason: ${esc(o.cancelReason)}</div>` : ''}
  <div style="display:flex;justify-content:space-between"><span class="meta">${o.payment === 'cod' ? 'Cash/UPI on delivery' : 'UPI'}${o.fee ? ' &middot; delivery ' + inr(o.fee) : ''}</span><b>${inr(o.total)}</b></div>${who ? `<div class="meta">Delivery: <b>${esc(who.name)}</b></div>` : ''}
  ${asg}<div class="acts">${btns.join('')}</div></article>`;
}
document.addEventListener('click', async (e) => {
  const t = e.target; if (view !== 'orders') return;
  const f = t.closest('[data-f]'); if (f) { ofilter = f.dataset.f; return drawOrders(); }
  const s = t.closest('[data-s]'); if (s) { s.disabled = true; await act(() => api('PATCH', '/api/orders/' + s.dataset.id + '/status', { status: s.dataset.s })); return V.orders(); }
  const x = t.closest('[data-x]'); if (x) { const r = prompt('Cancel/reject reason (customer ko dikhega):', 'Item not available'); if (r === null) return; await act(() => api('PATCH', '/api/orders/' + x.dataset.x + '/status', { status: 'cancelled', reason: r })); return V.orders(); }
  const k = t.closest('[data-kot]'); if (k) { const o = ORD.find((z) => z.id === k.dataset.kot); const w = window.open('', '_blank', 'width=380,height=600'); if (w) { w.document.write(`<pre style="font:14px monospace;padding:10px">THE RANCHI KITCHEN\nKOT / ORDER ${esc(o.id)}\n${fmtDT(o.createdAt)}\n--------------------------\n${o.items.map((i) => i.qty + ' x ' + esc(i.name)).join('\n')}\n--------------------------\n${o.note ? 'NOTE: ' + esc(o.note) + '\n' : ''}${esc(o.name)} ${esc(o.phone)}\n${o.type === 'pickup' ? 'SELF PICKUP' : esc(o.address)}\nTotal: Rs ${o.total}  (${o.payment === 'cod' ? 'COD' : 'UPI'})</pre><script>print()<\/script>`); w.document.close(); } }
});
document.addEventListener('change', async (e) => { const a = e.target.closest('[data-as]'); if (a) { await act(() => api('PATCH', '/api/orders/' + a.dataset.as + '/assign', { userId: a.value }), 'Delivery partner assigned'); V.orders(); } });

/* ------------------------------------------------ menu & stock */
let mq = '';
V.menu = async () => { await RK.loadMenu(true); drawMenu(); };
function drawMenu() {
  const M = S.menu, ed = can(MG), av = M.items.filter((i) => i.available).length;
  $('#view').innerHTML = `<div class="fl"><b>${av} of ${M.items.length} items available</b><input id="mq" type="search" placeholder="Search item..." value="${esc(mq)}" style="min-width:200px">${ed ? '<button class="bt p" id="addItem">+ Add new item</button><button class="bt l" id="addCat">+ Add category</button>' : ''}</div>
  <div class="panel">${M.categories.map((c) => { const l = M.items.filter((i) => i.cat === c.id && (!mq || i.name.toLowerCase().includes(mq.toLowerCase()))); if (!l.length) return ''; return `<div class="chd"><h3>${esc(c.name)} <span class="muted small">(${l.filter((i) => i.available).length}/${l.length} on)</span></h3><span><button class="bt l" data-bulk="${c.id}" data-v="1">All ON</button> <button class="bt d" data-bulk="${c.id}" data-v="0">All OFF</button></span></div>
  ${l.map((i) => `<div class="mi ${i.available ? '' : 'off'}">${vegMark(i.veg)}<div class="nm"><b>${esc(i.name)}${i.popular ? ' <span class="rb">POPULAR</span>' : ''}</b><small>${esc(i.desc)}</small></div><span class="pr">${inr(i.price)}</span><span class="small" style="min-width:74px;font-weight:700;color:${i.available ? 'var(--ok)' : 'var(--bad)'}">${i.available ? 'Available' : 'Sold out'}</span><button class="tg ${i.available ? 'on' : ''}" data-tg="${i.id}" aria-label="Toggle ${esc(i.name)}"></button>${ed ? `<button class="bt l" data-edit="${i.id}">Edit</button>` : ''}</div>`).join('')}`; }).join('')}</div>`;
  $('#mq').oninput = (e) => { mq = e.target.value; const p = e.target.selectionStart; drawMenu(); const q = $('#mq'); q.focus(); q.setSelectionRange(p, p); };
  if (ed) { $('#addItem').onclick = () => itemForm(); $('#addCat').onclick = async () => { const n = prompt('New category name:'); if (n) { await act(() => api('POST', '/api/categories', { name: n }), 'Category added'); V.menu(); } }; }
}
document.addEventListener('click', async (e) => {
  if (view !== 'menu') return; const t = e.target.closest('[data-tg],[data-bulk],[data-edit]'); if (!t) return;
  if (t.dataset.tg) { const i = S.menu.items.find((x) => x.id === t.dataset.tg), v = !i.available; const r = await act(() => api('PATCH', '/api/menu/' + i.id + '/availability', { available: v })); if (r) { i.available = v; drawMenu(); toast(i.name + (v ? ' is now AVAILABLE' : ' is now SOLD OUT'), v ? 'ok' : 'bad'); } }
  else if (t.dataset.bulk) { await act(() => api('POST', '/api/menu/bulk-availability', { cat: t.dataset.bulk, available: t.dataset.v === '1' }), 'Updated'); V.menu(); }
  else if (t.dataset.edit) itemForm(S.menu.items.find((x) => x.id === t.dataset.edit));
});
function itemForm(i) {
  const M = S.menu, imgs = ['', 'litti-chokha.jpg', 'chicken-chawal.jpg', 'biryani.jpg', 'chowmin.jpg', 'pizza.jpg', 'burger.jpg'];
  const m = modal(`<h2>${i ? 'Edit item' : 'Add new item'}</h2><form id="if" novalidate><div class="frm2"><label>Item name<input name="name" required maxlength="80" value="${esc(i ? i.name : '')}"></label><label>Price (Rs)<input name="price" type="number" min="0" step="1" required value="${i ? i.price : ''}"></label>
  <label>Category<select name="cat">${M.categories.map((c) => `<option value="${c.id}" ${i && i.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label><label>Veg / Non-veg<select name="veg"><option value="1" ${!i || i.veg ? 'selected' : ''}>Veg</option><option value="0" ${i && !i.veg ? 'selected' : ''}>Non-veg</option></select></label>
  <label>Photo<select name="img">${imgs.map((x) => `<option value="${x}" ${i && i.img === x ? 'selected' : ''}>${x || 'Auto design (no photo)'}</option>`).join('')}</select></label><label>Mark as popular<select name="popular"><option value="0">No</option><option value="1" ${i && i.popular ? 'selected' : ''}>Yes - show on home page</option></select></label></div>
  <label>Description<textarea name="desc" rows="2" maxlength="300">${esc(i ? i.desc : '')}</textarea></label><div class="err" id="ie"></div>
  <div style="display:flex;gap:10px"><button class="bt p" type="submit" style="flex:1;padding:13px">Save item</button>${i ? '<button class="bt d" type="button" id="idel">Delete</button>' : ''}</div></form>`);
  $('#if', m.el).onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); f.veg = f.veg === '1'; f.popular = f.popular === '1'; f.price = +f.price;
    try { await (i ? api('PUT', '/api/menu/' + i.id, f) : api('POST', '/api/menu', f)); m.close(); toast('Saved', 'ok'); V.menu(); } catch (x) { $('#ie', m.el).textContent = x.message; } };
  if (i) $('#idel', m.el).onclick = async () => { if (confirm('Delete ' + i.name + ' permanently?')) { await act(() => api('DELETE', '/api/menu/' + i.id), 'Deleted'); m.close(); V.menu(); } };
}

/* ------------------------------------------------ enquiries */
V.enquiries = async () => {
  const { enquiries } = await act(() => api('GET', '/api/enquiries')) || { enquiries: [] };
  const sb = $('#nb-enquiries'); if (sb) { const n = enquiries.filter((e) => e.status === 'new').length; sb.hidden = !n; sb.textContent = n; }
  $('#view').innerHTML = enquiries.length ? `<div class="ocards">${enquiries.map((e) => `<article class="oc"><div class="oc-h"><div><b>${esc(e.name)}</b><div class="small muted">${fmtDT(e.createdAt)}</div></div><span class="badge ${e.status === 'new' ? 'placed' : e.status === 'confirmed' ? 'delivered' : e.status === 'closed' ? 'cancelled' : 'accepted'}">${esc(e.status)}</span></div>
  <div class="meta"><a href="tel:+91${esc(e.mobile)}" style="color:var(--org);font-weight:700">${esc(e.mobile)}</a> &middot; <a href="https://wa.me/91${esc(e.mobile)}" target="_blank" rel="noopener" style="color:var(--ok);font-weight:700">WhatsApp</a></div>
  <div class="meta"><b>${esc(e.eventType || 'Enquiry')}</b>${e.date ? ' on ' + esc(e.date) : ''}${e.guests ? ' &middot; ' + e.guests + ' guests' : ''}<br>${e.cuisine ? 'Cuisine: ' + esc(e.cuisine) + '<br>' : ''}${e.venue ? 'Venue: ' + esc(e.venue) + '<br>' : ''}${esc(e.message)}</div>
  <select data-es="${e.id}" style="padding:8px;border-radius:8px">${['new', 'contacted', 'quoted', 'confirmed', 'closed'].map((s) => `<option ${s === e.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
  <input data-en="${e.id}" placeholder="Internal note..." value="${esc(e.note)}" style="padding:8px;border-radius:8px;border:1.5px solid #d3dcd6"></article>`).join('')}</div>` : '<div class="empty2">Abhi koi catering enquiry nahi aayi.</div>';
};
document.addEventListener('change', async (e) => { if (view !== 'enquiries') return; const s = e.target.closest('[data-es]'), n = e.target.closest('[data-en]'); if (s) { await act(() => api('PATCH', '/api/enquiries/' + s.dataset.es, { status: s.value }), 'Status updated'); V.enquiries(); } if (n) await act(() => api('PATCH', '/api/enquiries/' + n.dataset.en, { note: n.value }), 'Note saved'); });


/* ------------------------------------------------ banners (home slider) */
const THEMES = { orange: 'Orange', gold: 'Gold', green: 'Green', red: 'Red', dark: 'Dark green' };
const bsrc = (m) => (/^https:/.test(m) ? m : '/assets/' + m);
V.banners = async () => {
  const { banners } = await act(() => api('GET', '/api/banners?all=1')) || { banners: [] }; V._b = banners;
  $('#view').innerHTML = `<div class="fl"><button class="bt p" id="nb">+ New banner</button><span class="muted small">Ye banners website ke Home page ke slider me upar se neeche order me chalte hain. OFF karne par slider se hat jate hain.</span></div>
  <div class="panel">${banners.map((b, i) => `<div class="mi ${b.active ? '' : 'off'}"><div style="width:120px;height:64px;border-radius:10px;overflow:hidden;flex:none;background:linear-gradient(120deg,var(--org),var(--g2));display:grid;place-items:center">${b.img ? `<img src="${esc(bsrc(b.img))}" alt="" style="width:100%;height:100%;object-fit:cover">` : ''}</div>
  <div class="nm"><b>${esc(b.title)} ${b.layout === 'image' ? '<span class="rb">IMAGE ONLY</span>' : ''}</b><small>${esc(b.badge)} ${b.badge ? '&middot;' : ''} ${esc(b.subtitle)}</small></div>
  <button class="bt l" data-bm="${b.id}" data-d="up" ${i === 0 ? 'disabled' : ''} aria-label="Move up">&uarr;</button><button class="bt l" data-bm="${b.id}" data-d="down" ${i === banners.length - 1 ? 'disabled' : ''} aria-label="Move down">&darr;</button>
  <button class="tg ${b.active ? 'on' : ''}" data-bt="${b.id}" aria-label="Show on website"></button><button class="bt l" data-be="${b.id}">Edit</button></div>`).join('') || '<div class="empty2">Koi banner nahi. Naya banner banao.</div>'}</div>`;
  $('#nb').onclick = () => bannerForm();
};
document.addEventListener('click', async (e) => {
  if (view !== 'banners') return; const m = e.target.closest('[data-bm]'), t = e.target.closest('[data-bt]'), ed = e.target.closest('[data-be]');
  if (m) { await act(() => api('POST', '/api/banners/' + m.dataset.bm + '/move', { dir: m.dataset.d })); V.banners(); }
  if (t) { const b = V._b.find((x) => x.id === t.dataset.bt); await act(() => api('PUT', '/api/banners/' + b.id, { active: !b.active }), b.active ? 'Banner hidden' : 'Banner live on website'); V.banners(); }
  if (ed) bannerForm(V._b.find((x) => x.id === ed.dataset.be));
});
function bannerForm(b) {
  const imgs = ['', 'litti-chokha.jpg', 'chicken-chawal.jpg', 'biryani.jpg', 'chowmin.jpg', 'pizza.jpg', 'burger.jpg']; const cur = b ? b.img : '';
  const m = modal(`<h2>${b ? 'Edit banner' : 'New banner'}</h2><form id="bf" novalidate><div class="frm2"><label>Title<input name="title" required maxlength="80" value="${esc(b ? b.title : '')}" placeholder="e.g. Weekend Biryani Offer"></label><label>Small badge text<input name="badge" maxlength="30" value="${esc(b ? b.badge : '')}" placeholder="e.g. 20% OFF"></label></div>
  <label>Sub text<textarea name="subtitle" rows="2" maxlength="200">${esc(b ? b.subtitle : '')}</textarea></label>
  <div class="frm2"><label>Button text<input name="cta" maxlength="30" value="${esc(b ? b.cta : 'Order now')}"></label><label>Button link<input name="link" maxlength="200" value="${esc(b ? b.link : '/menu')}" placeholder="/menu or /catering"></label>
  <label>Colour<select name="theme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}" ${b && b.theme === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label>Style<select name="layout"><option value="split">Text + round dish photo</option><option value="image" ${b && b.layout === 'image' ? 'selected' : ''}>Full image banner (your own design)</option></select></label>
  <label>Photo (from list)<select name="imgpick">${imgs.map((x) => `<option value="${x}" ${cur === x ? 'selected' : ''}>${x || 'None / use link below'}</option>`).join('')}</select></label><label>Or your own image: file name in assets/banners or https link<input name="imgurl" maxlength="300" value="${esc(cur && !imgs.includes(cur) ? cur : '')}" placeholder="banners/diwali.jpg  or  https://..."></label></div>
  <p class="small muted" style="margin-bottom:10px">Apna banner image lagana ho to use <b>public/assets/banners/</b> folder me daalo (GitHub me upload) aur yaha naam likho, jaise <b>banners/diwali.jpg</b>. Full image banner ke liye size <b>1600 x 600</b> rakho.</p>
  <div class="err" id="be"></div><div style="display:flex;gap:10px"><button class="bt p" type="submit" style="flex:1;padding:13px">Save banner</button>${b ? '<button class="bt d" type="button" id="bd">Delete</button>' : ''}</div></form>`);
  $('#bf', m.el).onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); f.img = (f.imgurl || '').trim() || f.imgpick; delete f.imgurl; delete f.imgpick;
    try { await (b ? api('PUT', '/api/banners/' + b.id, f) : api('POST', '/api/banners', f)); m.close(); toast('Banner saved', 'ok'); V.banners(); } catch (x) { $('#be', m.el).textContent = x.message; } };
  if (b) $('#bd', m.el).onclick = async () => { if (confirm('Delete this banner?')) { await act(() => api('DELETE', '/api/banners/' + b.id), 'Deleted'); m.close(); V.banners(); } };
}

/* ------------------------------------------------ staff */
const staffRoles = () => (me.role === 'owner' ? STAFF : ['head_chef', 'chef', 'helper', 'delivery']);
V.staff = async () => {
  const { users } = await act(() => api('GET', '/api/users?role=staff')) || { users: [] };
  $('#view').innerHTML = `<div class="fl"><button class="bt p" id="ns">+ Add staff member</button><span class="muted small">Staff ko role dene ke liye ya customer ko staff banane ke liye &quot;Users &amp; Roles&quot; page bhi use kar sakte ho.</span></div>
  <div class="panel scroll"><table class="tbl"><thead><tr><th>Name</th><th>Role</th><th>Contact</th><th>Designation</th><th>Shift</th><th>Salary</th><th>Joined</th><th>FoSTaC / Medical</th><th>Status</th><th></th></tr></thead><tbody>${users.map((u) => { const s = u.staff || {}; const old = s.medicalDate && (Date.now() - new Date(s.medicalDate)) > 365 * 86400000;
  return `<tr><td><b>${esc(u.name)}</b></td><td><span class="rb ${u.role}">${ROLE[u.role]}</span></td><td>${esc(u.mobile || '')}<br><small class="muted">${esc(u.email || '')}</small></td><td>${esc(s.designation || '-')}</td><td>${esc(s.shift || '-')}</td><td>${s.salary ? inr(s.salary) : '-'}</td><td>${esc(s.joinDate || '-')}</td><td>${esc(s.fostac || '-')}<br><small style="color:${old ? 'var(--bad)' : 'var(--mut)'}">${s.medicalDate ? 'Medical: ' + esc(s.medicalDate) + (old ? ' (renew)' : '') : 'Medical: -'}</small></td><td>${u.active ? '<span style="color:var(--ok);font-weight:700">Active</span>' : '<span style="color:var(--bad);font-weight:700">Disabled</span>'}</td><td><button class="bt l" data-su="${u.id}">Edit</button></td></tr>`; }).join('')}</tbody></table></div>`;
  V._staff = users; $('#ns').onclick = () => staffForm();
};
document.addEventListener('click', (e) => { if (view !== 'staff') return; const b = e.target.closest('[data-su]'); if (b) staffForm(V._staff.find((u) => u.id === b.dataset.su)); });
function staffForm(u) {
  const s = (u && u.staff) || {}; const locked = u && !staffRoles().includes(u.role);
  const m = modal(`<h2>${u ? 'Edit ' + esc(u.name) : 'Add staff member'}</h2><form id="sf" novalidate><div class="frm2"><label>Full name<input name="name" required value="${esc(u ? u.name : '')}"></label>
  ${u ? `<label>Login<input value="${esc(u.mobile || u.email)}" disabled></label>` : '<label>Mobile or email (login ID)<input name="id" required></label>'}
  <label>Role (post)<select name="role" ${locked ? 'disabled' : ''}>${(locked ? STAFF : staffRoles()).map((r) => `<option value="${r}" ${u && u.role === r ? 'selected' : r === 'chef' && !u ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></label>
  <label>${u ? 'New password (leave blank to keep)' : 'Temporary password (min 8)'}<input name="password" type="text" autocomplete="off" ${u ? '' : 'required'} minlength="8"></label>
  <label>Designation<input name="designation" value="${esc(s.designation || '')}" placeholder="e.g. Tandoor Chef"></label><label>Shift<input name="shift" value="${esc(s.shift || '')}" placeholder="e.g. 10 AM - 7 PM"></label>
  <label>Monthly salary (Rs)<input name="salary" type="number" min="0" value="${s.salary || ''}"></label><label>Joining date<input name="joinDate" type="date" value="${esc(s.joinDate || '')}"></label>
  <label>FoSTaC certificate no.<input name="fostac" value="${esc(s.fostac || '')}"></label><label>Medical fitness date<input name="medicalDate" type="date" value="${esc(s.medicalDate || '')}"></label>
  <label>Emergency contact<input name="emergency" value="${esc(s.emergency || '')}"></label><label>Home address<input name="address" value="${esc(s.address || '')}"></label></div>
  ${u ? `<label>Account<select name="active"><option value="1" ${u.active ? 'selected' : ''}>Active</option><option value="0" ${!u.active ? 'selected' : ''}>Disabled (cannot login)</option></select></label>` : ''}
  <div class="err" id="se"></div><button class="bt p" type="submit" style="width:100%;padding:13px">${u ? 'Save changes' : 'Create staff login'}</button></form>`);
  $('#sf', m.el).onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const st = { designation: f.designation, shift: f.shift, salary: f.salary, joinDate: f.joinDate, fostac: f.fostac, medicalDate: f.medicalDate, emergency: f.emergency, address: f.address };
    try { if (u) { const b = { name: f.name, staff: st }; if (!locked) b.role = f.role; if (f.password) b.password = f.password; b.active = f.active === '1'; await api('PATCH', '/api/users/' + u.id, b); } else await api('POST', '/api/users', { name: f.name, id: f.id, role: f.role, password: f.password, staff: st });
      m.close(); toast('Saved', 'ok'); V.staff(); } catch (x) { $('#se', m.el).textContent = x.message; } };
}

/* ------------------------------------------------ users & roles */
let uq = '', ur = '';
V.users = async () => {
  const { users } = await act(() => api('GET', '/api/users')) || { users: [] }; V._users = users; drawUsers();
};
function drawUsers() {
  const l = V._users.filter((u) => (!ur || u.role === ur) && (!uq || (u.name + u.mobile + u.email).toLowerCase().includes(uq.toLowerCase())));
  const ro = me.role === 'owner' ? ['customer', ...STAFF] : ['customer', 'head_chef', 'chef', 'helper', 'delivery'];
  $('#view').innerHTML = `<div class="fl"><input id="uq" type="search" placeholder="Search name / mobile / email" value="${esc(uq)}" style="min-width:260px"><select id="ur"><option value="">All roles</option>${STAFF.concat('customer').map((r) => `<option value="${r}" ${r === ur ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select><span class="muted small">${l.length} users. Role badalte hi user ko agli baar dashboard me wahi access milega.</span></div>
  <div class="panel scroll"><table class="tbl"><thead><tr><th>Name</th><th>Login</th><th>Registered</th><th>Role (post)</th><th>Status</th></tr></thead><tbody>${l.map((u) => { const lock = !ro.includes(u.role) || u.id === me.id; return `<tr><td><b>${esc(u.name)}</b>${u.id === me.id ? ' <span class="rb">YOU</span>' : ''}</td><td>${esc(u.mobile || '')} ${esc(u.email || '')}</td><td>${fmtDT(u.createdAt)}</td>
  <td><select data-ur="${u.id}" ${lock ? 'disabled' : ''} style="padding:6px;border-radius:8px">${(lock ? [u.role] : ro).map((r) => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${ROLE[r]}</option>`).join('')}</select></td>
  <td><button class="tg ${u.active ? 'on' : ''}" data-ua="${u.id}" ${lock ? 'disabled' : ''} aria-label="Active"></button> <small>${u.active ? 'Active' : 'Disabled'}</small></td></tr>`; }).join('')}</tbody></table></div>`;
  $('#uq').oninput = (e) => { uq = e.target.value; const p = e.target.selectionStart; drawUsers(); const q = $('#uq'); q.focus(); q.setSelectionRange(p, p); }; $('#ur').onchange = (e) => { ur = e.target.value; drawUsers(); };
}
document.addEventListener('change', async (e) => { const s = e.target.closest('[data-ur]'); if (view !== 'users' || !s) return; const r = await act(() => api('PATCH', '/api/users/' + s.dataset.ur, { role: s.value }), 'Role updated'); if (r) { const u = V._users.find((x) => x.id === r.id); u.role = r.role; } else V.users(); });
document.addEventListener('click', async (e) => { const b = e.target.closest('[data-ua]'); if (view !== 'users' || !b || b.disabled) return; const u = V._users.find((x) => x.id === b.dataset.ua); const r = await act(() => api('PATCH', '/api/users/' + u.id, { active: !u.active }), u.active ? 'Account disabled' : 'Account enabled'); if (r) { u.active = r.active; drawUsers(); } });

/* ------------------------------------------------ attendance */
let amonth = '';
V.attendance = async () => {
  const d = await act(() => api('GET', '/api/attendance' + (amonth ? '?month=' + amonth : ''))); if (!d) return; amonth = d.month; const mg = can(MG);
  const mine = d.records.find((r) => r.uid === me.id && r.date === d.today);
  let names = {}; if (mg) { const u = await api('GET', '/api/staff/names'); u.users.forEach((x) => (names[x.id] = x)); }
  const by = {}; d.records.forEach((r) => { (by[r.uid] = by[r.uid] || []).push(r); });
  const hrs = (l) => l.reduce((a, r) => a + (r.out ? (r.out - r.in) / 3600000 : 0), 0);
  $('#view').innerHTML = `<div class="panel" style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><div><h2 style="margin:0">Aaj ki hazri (${d.today})</h2><p class="muted">${mine ? 'Check-in: <b>' + tm(mine.in) + '</b>' + (mine.out ? ' &middot; Check-out: <b>' + tm(mine.out) + '</b>' : ' - abhi kaam par') : 'Aapne abhi check-in nahi kiya.'}</p></div>
  <div style="margin-left:auto">${!mine ? '<button class="bt s" id="ain" style="padding:14px 28px;font-size:1rem">Check IN</button>' : !mine.out ? '<button class="bt d" id="aout" style="padding:14px 28px;font-size:1rem">Check OUT</button>' : '<span class="rb" style="background:#d4f2de;color:#116b2f">Done for today</span>'}</div></div>
  <div class="fl"><label style="margin:0">Month <input type="month" id="am" value="${amonth}"></label></div>
  <div class="panel scroll"><h2>${mg ? 'Staff attendance - ' : 'My attendance - '}${amonth}</h2><table class="tbl"><thead><tr>${mg ? '<th>Name</th>' : ''}<th>${mg ? 'Days present' : 'Date'}</th><th>${mg ? 'Total hours' : 'In'}</th><th>${mg ? 'Today' : 'Out'}</th>${mg ? '' : '<th>Hours</th>'}</tr></thead><tbody>
  ${mg ? Object.values(names).map((n) => { const l = by[n.id] || [], t = l.find((r) => r.date === d.today); return `<tr><td><b>${esc(n.name)}</b> <span class="rb ${n.role}">${ROLE[n.role]}</span></td><td>${l.length}</td><td>${hrs(l).toFixed(1)} h</td><td>${t ? tm(t.in) + (t.out ? ' - ' + tm(t.out) : ' (on duty)') : '<span class="muted">Absent</span>'}</td></tr>`; }).join('') : d.records.sort((a, b) => b.date.localeCompare(a.date)).map((r) => `<tr><td>${r.date}</td><td>${tm(r.in)}</td><td>${tm(r.out)}</td><td>${r.out ? ((r.out - r.in) / 3600000).toFixed(1) + ' h' : '-'}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No records.</td></tr>'}</tbody></table></div>`;
  const a = $('#ain'), o = $('#aout'); if (a) a.onclick = async () => { await act(() => api('POST', '/api/attendance/in'), 'Checked in'); V.attendance(); }; if (o) o.onclick = async () => { await act(() => api('POST', '/api/attendance/out'), 'Checked out'); V.attendance(); }; $('#am').onchange = (e) => { amonth = e.target.value; V.attendance(); };
};

/* ------------------------------------------------ tasks */
V.tasks = async () => {
  const { tasks } = await act(() => api('GET', '/api/tasks')) || { tasks: [] }; const ta = can(TASKERS); let staff = [];
  if (ta) staff = (await api('GET', '/api/staff/names')).users;
  const col = (st, t) => `<div class="kcol"><h4>${t} (${tasks.filter((x) => x.status === st).length})</h4>${tasks.filter((x) => x.status === st).map((k) => `<div class="tk ${k.priority}"><b>${esc(k.title)}</b>${k.detail ? `<small>${esc(k.detail)}</small>` : ''}<small>To: <b>${esc(k.toName)}</b> &middot; By ${esc(k.byName)}${k.due ? ' &middot; Due ' + esc(k.due) : ''}</small><div class="acts">${['todo', 'doing', 'done'].filter((s) => s !== st).map((s) => `<button class="bt l" data-tk="${k.id}" data-st="${s}">${s === 'todo' ? 'To do' : s === 'doing' ? 'Start' : 'Done'}</button>`).join('')}${ta ? `<button class="bt d" data-td="${k.id}">Delete</button>` : ''}</div></div>`).join('') || '<small class="muted">Empty</small>'}</div>`;
  $('#view').innerHTML = `${ta ? `<div class="panel"><h2>Assign a task</h2><form id="tf" class="frm2" novalidate><label>Task<input name="title" required maxlength="120" placeholder="e.g. Deep clean the chimney"></label><label>Assign to<select name="to">${staff.map((u) => `<option value="${u.id}">${esc(u.name)} (${ROLE[u.role]})</option>`).join('')}</select></label><label>Details<input name="detail" maxlength="300"></label><label>Due date<input type="date" name="due"></label><label>Priority<select name="priority"><option value="normal">Normal</option><option value="high">High</option><option value="low">Low</option></select></label><label style="align-self:end"><button class="bt p" type="submit" style="width:100%;padding:13px">Assign task</button></label></form></div>` : ''}
  <div class="kan">${col('todo', 'To do')}${col('doing', 'In progress')}${col('done', 'Done')}</div>`;
  if (ta) $('#tf').onsubmit = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const r = await act(() => api('POST', '/api/tasks', f), 'Task assigned'); if (r) V.tasks(); };
};
document.addEventListener('click', async (e) => { if (view !== 'tasks') return; const b = e.target.closest('[data-tk]'), d = e.target.closest('[data-td]'); if (b) { await act(() => api('PATCH', '/api/tasks/' + b.dataset.tk, { status: b.dataset.st })); V.tasks(); } if (d && confirm('Delete task?')) { await act(() => api('DELETE', '/api/tasks/' + d.dataset.td)); V.tasks(); } });

/* ------------------------------------------------ kitchen logs */
const LT = { temperature: 'Temperature', cleaning: 'Cleaning / Sanitation', oil: 'Frying oil', receiving: 'Receiving / Supplier', pest: 'Pest control', other: 'Other' };
V.logs = async () => {
  const { logs } = await act(() => api('GET', '/api/logs')) || { logs: [] };
  const QUICK = [['temperature', 'Fridge temperature (must be 5 C or below)', '4 C'], ['temperature', 'Freezer temperature (must be -18 C or below)', '-19 C'], ['temperature', 'Cooked food core temperature (75 C or above)', '78 C'], ['temperature', 'Hot holding (60 C or above)', '65 C'], ['cleaning', 'Kitchen cleaned and sanitised', 'Done'], ['cleaning', 'Hand wash station stocked', 'Yes'], ['oil', 'Frying oil checked (TPC under 25%)', 'OK']];
  $('#view').innerHTML = `<div class="panel"><h2>Quick entry</h2><div class="fl">${QUICK.map((q, i) => `<button class="bt l" data-q="${i}">${esc(q[1].split('(')[0])}</button>`).join('')}</div>
  <form id="lf" class="frm2" novalidate><label>Type<select name="type">${Object.entries(LT).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>What was checked<input name="label" required maxlength="80"></label><label>Reading / result<input name="value" maxlength="40" placeholder="e.g. 4 C, Done"></label><label>Result<select name="ok"><option value="1">OK - as per standard</option><option value="0">Problem found</option></select></label><label>Note / action taken<input name="note" maxlength="200"></label><label style="align-self:end"><button class="bt p" type="submit" style="width:100%;padding:13px">Save log</button></label></form></div>
  <div class="panel scroll"><h2>Recent logs (inspector ko dikhane ke liye)</h2><table class="tbl"><thead><tr><th>Time</th><th>Type</th><th>Checked</th><th>Value</th><th>Result</th><th>By</th><th>Note</th></tr></thead><tbody>${logs.map((l) => `<tr><td>${fmtDT(l.at)}</td><td>${LT[l.type]}</td><td>${esc(l.label)}</td><td>${esc(l.value)}</td><td>${l.ok ? '<span style="color:var(--ok);font-weight:700">OK</span>' : '<span style="color:var(--bad);font-weight:700">PROBLEM</span>'}</td><td>${esc(l.by)}</td><td>${esc(l.note)}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">No logs yet.</td></tr>'}</tbody></table></div>`;
  const f = $('#lf'); f.onsubmit = async (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(f)); d.ok = d.ok === '1'; const r = await act(() => api('POST', '/api/logs', d), 'Log saved'); if (r) V.logs(); };
  $$('[data-q]').forEach((b) => (b.onclick = () => { const q = QUICK[b.dataset.q]; f.type.value = q[0]; f.label.value = q[1]; f.value.value = q[2]; f.value.focus(); f.value.select(); }));
};

/* ------------------------------------------------ settings */
V.settings = async () => {
  const s = await api('GET', '/api/settings'); const F = [['name', 'Business name'], ['tagline', 'Tagline'], ['phone', 'Phone'], ['email', 'Email'], ['website', 'Website'], ['gst', 'GST number'], ['fssai', 'FSSAI licence number'], ['hours', 'Opening hours'], ['upiId', 'UPI ID (shown to customers)'], ['deliveryNote', 'Delivery note']];
  const N = [['deliveryFee', 'Delivery fee (Rs)'], ['freeDeliveryAbove', 'Free delivery above (Rs)'], ['minOrder', 'Minimum order (Rs)'], ['taxPercent', 'Tax / GST on orders (%)']];
  $('#view').innerHTML = `<form class="panel" id="stf" novalidate><h2>Business settings</h2><div class="frm2">${F.map(([k, t]) => `<label>${t}<input name="${k}" value="${esc(s[k])}"></label>`).join('')}${N.map(([k, t]) => `<label>${t}<input type="number" min="0" step="any" name="${k}" value="${s[k]}"></label>`).join('')}</div><label>Address<textarea name="address" rows="2">${esc(s.address)}</textarea></label><div class="err" id="ste"></div><button class="bt p" style="padding:13px 30px">Save settings</button></form>`;
  $('#stf').onsubmit = async (e) => { e.preventDefault(); const r = await act(() => api('PUT', '/api/settings', Object.fromEntries(new FormData(e.target))), 'Settings saved'); if (r) S.settings = r; };
};

/* ------------------------------------------------ profile */
V.profile = () => {
  $('#view').innerHTML = `<div class="two"><form class="panel" id="p1" novalidate><h2>My details</h2><label>Name<input name="name" value="${esc(me.name)}"></label><label>Mobile<input name="mobile" value="${esc(me.mobile || '')}"></label><label>Email (login)<input value="${esc(me.email || '-')}" disabled></label><label>Role<input value="${ROLE[me.role]}" disabled></label><div class="err" id="e1"></div><button class="bt p" style="padding:12px 26px">Save</button></form>
  <form class="panel" id="p2" novalidate><h2>Change password</h2><label>Current password<input type="password" name="old" autocomplete="current-password"></label><label>New password (min 8)<input type="password" name="password" autocomplete="new-password"></label><div class="err" id="e2"></div><button class="bt p" style="padding:12px 26px">Update password</button></form></div>`;
  $('#p1').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { const r = await api('PATCH', '/api/me', { name: f.name.value, mobile: f.mobile.value }); me = S.me = r.user; $('#meName').textContent = me.name; toast('Saved', 'ok'); } catch (x) { $('#e1').textContent = x.message; } };
  $('#p2').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { await api('POST', '/api/me/password', { old: f.old.value, password: f.password.value }); f.reset(); toast('Password updated', 'ok'); } catch (x) { $('#e2').textContent = x.message; } };
};

document.addEventListener('DOMContentLoaded', boot);
})();
