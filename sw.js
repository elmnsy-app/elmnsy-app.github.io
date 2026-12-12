/* ELMNSY service worker
   - بيخزّن كل ملفات التطبيق على الجهاز، وبعدها التطبيق يفتح ويشتغل ١٠٠٪ من غير نت
   - بيتحقق من بصمة SHA-256 لكل ملف قبل تخزينه: لو أي ملف اتغيّر أو اتلعب فيه،
     النسخة الجديدة مش هتتخزن والنسخة السليمة القديمة هي اللي بتفضل شغالة
   - التحديث في الخلفية (stale-while-revalidate) + إعلان للصفحة إن فيه نسخة جديدة
   - طلبات قاعدة بيانات التحدي بتروح على النت مباشرة ومش بتتخزن
   © 2026 ELMNSY — كل الحقوق محفوظة */
const VERSION = "elmnsy-70a36e7405";
const HASHES = {"./index.html":"dMxjq/D/Z/ZL0scKKQKT5lpgQRL7x9h0SyvxKxIEaVg=","./manifest.webmanifest":"ceKnmzvF9LP53rRsaHiIkI7RDvVert1DGOoRK/QNTMQ=","./icons/icon-192.png":"lUZGh9fmI31NrNlAJeLZtYiSMUEtQv94dJJ4ZjXi/R8=","./icons/icon-512.png":"F80Xt/CWoGuQ5vLoL6x6xJPo4BRkj5b0SmfgpcmLdDA=","./icons/icon-maskable-512.png":"7r6sX5ornKRVqrSfNX1ufHfMl1EL6c4M48uCm4Q8PNE=","./icons/apple-touch-icon.png":"rn4NxQNja8zl5qZoTnPi8qU8stopY6B5nQ5br1tfXsQ=","./bank1.js":"9hJiA9k5wbdNyzMiwlMsVkh8oCerf3BVyBHcds4EVJY=","./bank2.js":"kZWQh+jIfpbOdqjOfT55AsOlVZsl81uPFCAjqQbb5OI=","./bank3.js":"1gxctfmY2R0EYpAQHWOxZdPwylA0B+lSRdAK+BzoDw0=","./bank4.js":"ZOuu3qHHGq59amvO/tJZNdis+2JcCPzrbb1y4hAI3rs=","./bank5.js":"NcOzLrYMrLDwGchdlBNoTW0JezBHjSGLBOi81h6qcgs=","./bank10.js":"ZC9BuPxAXELo84xqsmkKmYYnYk9guUT4XyD1iLAIxiQ=","./bank11.js":"ybGlidLMXrAkVUMgQGb6mY8uH/GDnLgxygrv+c+OP+c=","./bank12.js":"CtBhDrYJgOCnu3sk66CeUJ2faa1D3rOa9GIRzgVwl+s=","./bank13.js":"656nRaMHBHSqHWPZP3YF1980UIN9CYQaQAGDmZl2DO0=","./bank14.js":"VSXdsk0lzRjCb7vLJvUbZ2O0ciJUasdPzLLfLWWT3uo=","./bank15.js":"D1dvtqHblZ+BehrONsDOSwVZtMsexx9KMDKAYWe5hVI=","./bank6.js":"eeKEDRkjlX3o0fG1U0gTsAuiua6Sm0kmi5qlDSlPlRE=","./bank7.js":"zFCXGy6ecpepKB+E2j5J9yLehMossf5BhCU0cfiAUN4=","./bank8.js":"OJNnJlPSlh9SNl01gHgS0XIr+8gYXoza8P2aA1Y+Zpk=","./bank9.js":"ynU1YYf1j3GP0OlBiDDQxhHQ3kXYKsmjPnpwytoNmYk=","./shot.html":"cUqYTB5ctLGuwlLOvjtmOo7P5rAewYXgcEZjZhev0lE=","./shot.png":"NLU+PTY6Vmu5zCC8tS7WwwYR9TNt+IwE0qb3oex6IE4=","./shot2.html":"NAVkcErjvaDgPPvB19vc3cJsxQ5p2ffZWao27Wes990=","./shot3.html":"YQozxnP4wBgaV2cS2G5ZSg5YNf3CetJvR/IkSfnVFuY=","./shot4.html":"/Z8bhazyR2Ys4Bl0P9lssxeKgeanTb5qYbknXfzC5t0="};
const FILES = Object.keys(HASHES);
const SCOPE = new URL(self.registration.scope).pathname;
const SIBLING = "/elmnsy-uni";   // موقع مجاور على نفس الدومين — الـSW ده مابيدخلش فيه

const OFFLINE_HTML = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ELMNSY</title>
<body style="font-family:Tahoma,sans-serif;background:#0b1020;color:#eef1ff;padding:48px 20px;text-align:center;line-height:1.9">
<h1 style="letter-spacing:3px">ELMNSY</h1>
<p>التطبيق لسه بيحمّل ملفاته. افتحه من الأيقونة على الشاشة، أو وصّل النت مرة واحدة.</p>
<p style="opacity:.6;font-size:12px">© ELMNSY</p>
</body></html>`;

async function sha256(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  let s = "";
  const b = new Uint8Array(d);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}
function relOf(url) {
  if (url.origin !== self.location.origin) return null;
  if (!url.pathname.startsWith(SCOPE)) return null;
  const rest = url.pathname.slice(SCOPE.length);
  return rest ? "./" + rest : "./";
}
function expectedFor(rel) {
  if (rel === "./") return HASHES["./index.html"];
  return HASHES[rel];
}
async function fetchVerified(rel) {
  const res = await fetch(new Request(rel, { cache: "reload" }));
  if (!res || !res.ok) throw new Error("ELMNSY: fetch " + rel);
  const buf = await res.arrayBuffer();
  const want = expectedFor(rel);
  if (want) {
    const got = await sha256(buf);
    if (got !== want) throw new Error("ELMNSY: integrity " + rel);
  }
  return new Response(buf, { status: 200, statusText: "OK", headers: res.headers });
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    for (const f of FILES) await cache.put(f, await fetchVerified(f));
    const shell = await cache.match("./index.html");
    if (shell) await cache.put("./", shell.clone());
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type === "SKIP_WAITING") self.skipWaiting();
  if (data.type === "VERSION" && event.source) event.source.postMessage({ type: "VERSION", version: VERSION });
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;      // Supabase وغيره: نت مباشر
  if (/\/rest\/v1\//.test(url.pathname)) return;
  // أي طلب للموقع المجاور: شبكة مباشرة، من غير ما نرجّع index.html بتاع الأسئلة ومن غير ما نلمس كاش الأسئلة
  if (url.pathname === SIBLING || url.pathname.startsWith(SIBLING + "/")) {
    if (req.mode === "navigate") event.respondWith(fetch(req));
    return;
  }
  const rel = relOf(url);
  if (!rel) return;

  const cacheP = caches.open(VERSION);

  if (req.mode === "navigate") {
    const netP = fetch(req).then(async res => {
      if (!res || !res.ok) return res;
      try {
        const buf = await res.clone().arrayBuffer();
        const want = HASHES["./index.html"];
        if (!want || (await sha256(buf)) === want) {
          const c = await cacheP;
          const copy = new Response(buf, { status: 200, statusText: "OK", headers: res.headers });
          await c.put("./index.html", copy.clone());
          await c.put("./", copy);
        }
      } catch (e) {}
      return res;
    }).catch(() => null);
    event.waitUntil(netP.catch(() => null));
    event.respondWith((async () => {
      const cache = await cacheP;
      const hit = (await cache.match(req, { ignoreSearch: true }))
        || (await cache.match("./index.html"))
        || (await cache.match("./"));
      if (hit) return hit;
      const fresh = await netP;
      return fresh || new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    })());
    return;
  }

  const netP = fetch(req).then(async res => {
    if (!res || !res.ok) return res;
    try {
      const want = expectedFor(rel);
      if (want) {
        const buf = await res.clone().arrayBuffer();
        if ((await sha256(buf)) !== want) return res;   // ملف متغيّر: مايتخزنش
      }
      const c = await cacheP;
      await c.put(req, res.clone());
    } catch (e) {}
    return res;
  }).catch(() => null);
  event.waitUntil(netP.catch(() => null));
  event.respondWith((async () => {
    const cache = await cacheP;
    const hit = await cache.match(req);
    if (hit) return hit;
    const fresh = await netP;
    return fresh || new Response("", { status: 504, statusText: "offline" });
  })());
});


