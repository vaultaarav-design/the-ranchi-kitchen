THE RANCHI KITCHEN - Website + Order System + Staff Dashboard
=============================================================

KAISE CHALAYE (computer par)
1. Node.js (version 18 ya naya) install karo: https://nodejs.org
2. Is folder me terminal kholo aur chalao:   node server.js
   (Windows par start-windows.bat par double click)
3. Browser me kholo:  http://localhost:3000        Dashboard: http://localhost:3000/dashboard
4. Pehli baar chalane par OWNER ka password terminal me dikhega aur data/FIRST_LOGIN.txt me save hoga.
   Owner login = mobile 7462930244 + wo password. Login ke baad My Profile me password badal lo.

NOTE: koi package install nahi karna padta (zero dependencies). Saara data data/db.json me save hota hai.
Is file ka backup rakhna (copy kar lo) - isi me menu, orders, users sab hai.

ROLES (post)
- Owner        : sab kuch, settings, roles, salary
- Manager      : orders, menu edit, staff (chef/helper/delivery), enquiries, attendance
- Head Chef    : orders, item ON/OFF, tasks assign, kitchen logs
- Chef         : orders (accept / preparing / ready), item ON/OFF, tasks, logs
- Helper       : tasks, kitchen logs, attendance
- Delivery     : sirf ready/delivery orders, out for delivery / delivered
- Customer     : register/login, order, track, cancel (placed hone par)

CUSTOMER KO STAFF BANANA: customer apne mobile/email se website par Register kare. Phir owner
Dashboard > Users & Roles me uska role (Chef, Helper...) select kar de. Ya Dashboard > Staff > Add staff member.

ITEM AVAILABLE / OFFLINE: Dashboard > Menu & Stock me toggle. OFF karte hi website par Sold Out dikhega
aur order nahi hoga (server bhi rok deta hai). Upar "Kitchen open" switch se poori kitchen ke orders band/chalu.

PRICES: menu me abhi andaze ke prices hain. Dashboard > Menu & Stock > Edit se sahi price daalo.

INTERNET PAR LIVE KARNA (domain www.theranchikitchen.com)
- Kisi VPS / Render / Railway / DigitalOcean par ye folder daalo aur "node server.js" chalao (PORT env se port badal sakte ho).
- Domain ke aage nginx ya Caddy lagao jo HTTPS (SSL) de. HTTPS zaroor lagao kyunki login hai.
- Persistent disk rakho taaki data/ folder delete na ho.
- Cookie flag Secure ke liye HTTPS proxy ke peeche chalana best hai.

FILES
server.js            backend (login, roles, menu, orders, staff, attendance, tasks, logs)
public/*.html        website pages + dashboard.html
public/js, css       frontend code
data/db.json         database (apne aap banta hai)
