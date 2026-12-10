/* ELMNSY service worker
   - بيخزّن كل ملفات التطبيق على الجهاز، وبعدها التطبيق يفتح ويشتغل ١٠٠٪ من غير نت
   - بيتحقق من بصمة SHA-256 لكل ملف قبل تخزينه: لو أي ملف اتغيّر أو اتلعب فيه،
     النسخة الجديدة مش هتتخزن والنسخة السليمة القديمة هي اللي بتفضل شغالة
   - التحديث في الخلفية (stale-while-revalidate) + إعلان للصفحة إن فيه نسخة جديدة
   - طلبات قاعدة بيانات التحدي بتروح على النت مباشرة ومش بتتخزن
   © 2026 محمود الشريف — كل الحقوق محفوظة */
const VERSION = "elmnsy-2ca0474f9b";
const HASHES = {"./index.html":"Tu//O1mXXj3LupNB/cy78IDXsENVeyL5GrhfGoIM2AY=","./manifest.webmanifest":"dYCATONI+sn8/KD8c/qVBfPLwwipPvYCiZP+745ss6E=","./icons/icon-192.png":"lUZGh9fmI31NrNlAJeLZtYiSMUEtQv94dJJ4ZjXi/R8=","./icons/icon-512.png":"F80Xt/CWoGuQ5vLoL6x6xJPo4BRkj5b0SmfgpcmLdDA=","./icons/icon-maskable-512.png":"7r6sX5ornKRVqrSfNX1ufHfMl1EL6c4M48uCm4Q8PNE=","./icons/apple-touch-icon.png":"rn4NxQNja8zl5qZoTnPi8qU8stopY6B5nQ5br1tfXsQ=","./bank1.js":"XY8Rxt4YklJQ1aBuwy9+LjVaRgfLl2zYa/x/6a3N0bg=","./bank2.js":"mySHA8Y0pgp9lr7fTKIoW5S2ACfhdHVEeGd1x1DD5+U=","./bank3.js":"4lYJt8gdnEuVzezS83KJOnzEOvpgXPWStoHFLn/yzT4=","./bank4.js":"XdSMciUMOmHF6+ULjNjNbpcNH44DS5TDFhsRtQ6jDFA=","./bank5.js":"rCP7Aek1YDb7vXQAy7Zh9RfB3KNWYdhxK0ZdkWbSCXQ="};
const FILES = Object.keys(HASHES);
const SCOPE = new URL(self.registration.scope).pathname;

const OFFLINE_HTML = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ELMNSY</title>
<body style="font-family:Tahoma,sans-serif;background:#0b1020;color:#eef1ff;padding:48px 20px;text-align:center;line-height:1.9">
<h1 style="letter-spacing:3px">ELMNSY</h1>
<p>التطبيق لسه بيحمّل ملفاته. افتحه من الأيقونة على الشاشة، أو وصّل النت مرة واحدة.</p>
<p style="opacity:.6;font-size:12px">© محمود الشريف</p>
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
