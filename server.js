const express = require("express");
const { Pool } = require("pg");

const app = express();
app.use(express.json({ limit: "32kb" }));
const PORT = process.env.PORT || 3000;
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes("localhost")
        ? false
        : { rejectUnauthorized: false }
    })
  : null;

const demoOrders = [];
const options = [
  { countryCode: "ID", countryName: "Indonesia", service: "QA Demo", available: true },
  { countryCode: "US", countryName: "Amerika Serikat", service: "QA Demo", available: true },
  { countryCode: "GB", countryName: "Britania Raya", service: "QA Demo", available: true },
  { countryCode: "JP", countryName: "Jepang", service: "QA Demo", available: true }
];

async function initDatabase() {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS novirtual_orders (
      id BIGSERIAL PRIMARY KEY,
      email TEXT NOT NULL,
      country_code VARCHAR(2) NOT NULL,
      service TEXT NOT NULL,
      purpose TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      phone_masked TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

const page = `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#080812"><title>Novirtual.com</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600;700&display=swap');
:root{color-scheme:dark;--bg:#080812;--panel:#111120;--line:#303052;--text:#f5f3ff;--muted:#a3a0bd;--violet:#a78bfa;--cyan:#67e8f9}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 70% -10%,#28204e 0,transparent 42%),var(--bg);color:var(--text);font-family:'Space Grotesk',sans-serif;min-height:100vh}
.shell{max-width:1120px;margin:auto;padding:26px 20px 64px}.topbar{display:flex;align-items:center;justify-content:space-between;gap:14px;border:1px solid var(--line);background:#10101ddd;padding:15px 18px;border-radius:18px}.brand{font-size:21px;font-weight:700;letter-spacing:1.3px}.brand span{color:var(--violet);text-shadow:0 0 20px #a78bfa99}.pill{font:11px 'DM Mono',monospace;color:#c4b5fd;border:1px solid #514477;border-radius:99px;padding:7px 11px}.hero{padding:55px 4px 30px}.eyebrow{font:12px 'DM Mono',monospace;color:var(--cyan);letter-spacing:2px}.hero h1{font-size:clamp(39px,7vw,66px);line-height:1.02;letter-spacing:-2px;margin:13px 0}.hero h1 span{color:var(--violet);text-shadow:0 0 34px #a78bfa66}.hero p{max-width:690px;color:var(--muted);line-height:1.7}.layout{display:grid;grid-template-columns:1.35fr .8fr;gap:18px}.card{border:1px solid var(--line);background:linear-gradient(145deg,#151528,#0e0e19);border-radius:19px;padding:22px;box-shadow:0 12px 45px #0005}.card h2{font-size:19px;margin:0 0 8px}.muted{color:var(--muted);font-size:13px;line-height:1.6}.field{display:grid;gap:7px;margin:17px 0}.field label{font-size:12px;color:#c4c1da}.field select,.field input{width:100%;padding:13px 14px;background:#0b0b16;color:var(--text);border:1px solid #39395d;border-radius:11px;outline:none}.btn{border:0;border-radius:11px;padding:13px 17px;background:linear-gradient(100deg,#7c3aed,#4f46e5);color:white;font-weight:700;cursor:pointer}.btn:disabled{opacity:.55}.notice{margin-top:13px;padding:12px;border:1px solid #3a365d;background:#17152a;border-radius:10px;color:#c4b5fd;font-size:13px}.stat{padding:15px;background:#0d0d19;border:1px solid #292944;border-radius:13px}.stat strong{display:block;font-size:22px;color:var(--cyan)}.list{display:grid;gap:10px;margin-top:15px}.item{display:flex;justify-content:space-between;gap:10px;padding:13px;border-radius:12px;background:#0c0c18;border:1px solid #292944;font-size:13px}.footer{margin-top:25px;color:#77758f;font:11px 'DM Mono',monospace;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}
@media(max-width:760px){.layout{grid-template-columns:1fr}.hero{padding-top:40px}.topbar{align-items:flex-start;flex-direction:column}}
</style></head><body><main class="shell">
<header class="topbar"><div class="brand">NO<span>VIRTUAL</span>.COM</div><div class="pill">● DARK NEON / DEMO MODE</div></header>
<section class="hero"><div class="eyebrow">VIRTUAL NUMBER MANAGEMENT PLATFORM</div><h1>Kelola nomor.<br><span>Dengan cara yang aman.</span></h1><p>Dashboard untuk mengelola nomor yang dimiliki atau penggunaan pengujian yang diizinkan. Provider resmi dapat diintegrasikan setelah dipilih dan ketentuan layanannya ditinjau.</p></section>
<section class="layout"><div class="card"><h2>Ajukan nomor demo</h2><p class="muted">Saat ini simulasi alur aplikasi. Tidak membeli nomor dan tidak menerima SMS sungguhan.</p>
<div class="field"><label>Email akun</label><input id="email" type="email" placeholder="nama@email.com"></div>
<div class="field"><label>Negara</label><select id="country"><option value="ID">Indonesia (ID)</option><option value="US">Amerika Serikat (US)</option><option value="GB">Britania Raya (GB)</option><option value="JP">Jepang (JP)</option></select></div>
<div class="field"><label>Layanan pengujian</label><select id="service"><option>QA Demo</option></select></div>
<div class="field"><label>Tujuan penggunaan</label><select id="purpose"><option value="authorized_testing">Pengujian aplikasi yang diizinkan</option><option value="owned_number">Nomor yang dimiliki sendiri</option></select></div>
<button class="btn" id="submit" onclick="createOrder()">Buat permintaan demo →</button><div class="notice" id="notice" role="status">Memuat status sistem...</div>
</div><aside class="card"><h2>Ringkasan platform</h2><p class="muted">Status lingkungan aplikasi</p><div class="list"><div class="stat"><strong>DEMO</strong><span class="muted">Provider belum dihubungkan</span></div><div class="stat"><strong>4</strong><span class="muted">Pilihan negara contoh</span></div><div class="stat"><strong id="count">0</strong><span class="muted">Permintaan terbaru</span></div></div><h2 style="margin-top:24px">Permintaan terbaru</h2><div class="list" id="orders"><p class="muted">Belum ada permintaan.</p></div></aside></section>
<footer class="footer"><span>NOVIRTUAL.COM · BUILD 1.1.0</span><span>Gunakan hanya nomor dan layanan yang berhak Anda gunakan.</span></footer></main>
<script>
async function load(){try{let r=await fetch('/api/orders');let d=await r.json();document.getElementById('count').textContent=d.orders.length;document.getElementById('orders').innerHTML=d.orders.length?d.orders.slice(0,5).map(o=>'<div class="item"><span>'+o.countryCode+' · '+o.service+'<br><small class="muted">'+(o.phoneMasked||'Nomor belum dialokasikan')+'</small></span><span>'+o.status+'</span></div>').join(''):'<p class="muted">Belum ada permintaan.</p>';document.getElementById('notice').textContent='Dashboard aktif. Provider nomor belum dihubungkan.'}catch(e){document.getElementById('notice').textContent='Server belum siap.'}}
async function createOrder(){let b=document.getElementById('submit'),email=document.getElementById('email').value;b.disabled=true;try{let r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,countryCode:document.getElementById('country').value,service:document.getElementById('service').value,purpose:document.getElementById('purpose').value})});let d=await r.json();if(!r.ok)throw Error(d.error||'Permintaan gagal');document.getElementById('notice').textContent=d.message;await load()}catch(e){document.getElementById('notice').textContent=e.message}finally{b.disabled=false}}
load();
</script></body></html>`;

app.get("/", (_req, res) => res.type("html").send(page));
app.get("/api/health", (_req, res) => res.json({ ok: true, app: "novirtual.com", database: pool ? "postgres-configured" : "memory-demo" }));
app.get("/api/options", (_req, res) => res.json({ options }));
app.get("/api/orders", async (_req, res) => {
  try {
    if (!pool) return res.json({ orders: demoOrders });
    const result = await pool.query("SELECT id, country_code AS \"countryCode\", service, status, phone_masked AS \"phoneMasked\", created_at AS \"createdAt\" FROM novirtual_orders ORDER BY created_at DESC LIMIT 20");
    return res.json({ orders: result.rows });
  } catch {
    return res.status(503).json({ orders: [], error: "Database belum siap." });
  }
});
app.post("/api/orders", async (req, res) => {
  const { email, countryCode, service, purpose } = req.body || {};
  if (typeof email !== "string" || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) ||
      !["ID","US","GB","JP"].includes(countryCode) || service !== "QA Demo" ||
      !["owned_number","authorized_testing"].includes(purpose)) {
    return res.status(400).json({ error: "Data tidak valid. Periksa email dan pilihan layanan." });
  }
  const order = { id: String(Date.now()), email: email.toLowerCase(), countryCode, service, purpose, status: "ACTIVE", phoneMasked: null, createdAt: new Date().toISOString() };
  try {
    if (pool) {
      const result = await pool.query(
        "INSERT INTO novirtual_orders (email,country_code,service,purpose,status) VALUES ($1,$2,$3,$4,'ACTIVE') RETURNING id",
        [order.email, countryCode, service, purpose]
      );
      order.id = String(result.rows[0].id);
    } else {
      demoOrders.unshift(order);
      if (demoOrders.length > 20) demoOrders.pop();
    }
    return res.json({ orderId: order.id, message: "Permintaan demo berhasil dibuat. Nomor dan SMS sungguhan tidak disediakan dalam mode demo." });
  } catch {
    return res.status(503).json({ error: "Database belum siap. Periksa DATABASE_URL." });
  }
});
app.get("/api/orders/:id/messages", (_req, res) => res.json({ messages: [] }));

initDatabase().then(() => {
  app.listen(PORT, () => console.log(`Novirtual running on port ${PORT}`));
}).catch((error) => {
  console.error("Database initialization failed:", error);
  process.exit(1);
});
