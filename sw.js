/* ELMNSY service worker
   - بيخزّن كل ملفات التطبيق على الجهاز، وبعدها التطبيق يفتح ويشتغل ١٠٠٪ من غير نت
   - بيتحقق من بصمة SHA-256 لكل ملف قبل تخزينه: لو أي ملف اتغيّر أو اتلعب فيه،
     النسخة الجديدة مش هتتخزن والنسخة السليمة القديمة هي اللي بتفضل شغالة
   - التحديث في الخلفية (stale-while-revalidate) + إعلان للصفحة إن فيه نسخة جديدة
   - طلبات قاعدة بيانات التحدي بتروح على النت مباشرة ومش بتتخزن
   © 2026 ELMNSY — كل الحقوق محفوظة */
const VERSION = "elmnsy-f6048f9210";
const HASHES = {"./index.html":"Ss2LNtMXwAKL7UWbJWwlRIvNlQT6W/vHq0MWQMh5wE4=","./manifest.webmanifest":"ceKnmzvF9LP53rRsaHiIkI7RDvVert1DGOoRK/QNTMQ=","./icons/icon-192.png":"lUZGh9fmI31NrNlAJeLZtYiSMUEtQv94dJJ4ZjXi/R8=","./icons/icon-512.png":"F80Xt/CWoGuQ5vLoL6x6xJPo4BRkj5b0SmfgpcmLdDA=","./icons/icon-maskable-512.png":"7r6sX5ornKRVqrSfNX1ufHfMl1EL6c4M48uCm4Q8PNE=","./icons/apple-touch-icon.png":"rn4NxQNja8zl5qZoTnPi8qU8stopY6B5nQ5br1tfXsQ=","./bank1.js":"GO2JvURrPvFkBVxGsSbePX75fGCpSB77gejqZP34AjQ=","./bank2.js":"PZ/iyVvHr0ckZl3E2wT1Z53CToNMWRWW45OnS7jzAZM=","./bank3.js":"R40zfJTsvM231vQapWjmAGFnbOgz70TR3O/C4YI9wX8=","./bank4.js":"Ptkll1qepTQ6QHuvj2d+rCmSaAxkMTBeoPm/8QzBZrM=","./bank5.js":"p0eUQkhOJ4JJPx58iOZBIn7YGNiFpKfDnQM2yZ0mqr8=","./bank10.js":"Eu5WSy65oSmose+u9FhI/dguS+tWU1p5LSNPWwTZaZM=","./bank11.js":"R2BMKus2sUZ9kjKt+qyN7cty+rfu5MZYInCCKCd+C84=","./bank12.js":"p9eZIxuwdTPTq9AQuQ5DxhQY3ONMMdG4mqNziDI6MhI=","./bank13.js":"rdR9g6JfRdomFf9K8Bpu9sB5ruc15iEa01LAr2ePhlA=","./bank14.js":"FyLXyMzApHBJFaX17eDohJY9Fz61WbJBZH2VeawB1bo=","./bank15.js":"9LYVhTunAeERg/6GcaY0psuVhzgOO7h6BKzC7VkvWfY=","./bank16.js":"pBRIon9xmiXBzrekuN12wB6lfumodNaeC1FLHr7ORWE=","./bank17.js":"tTIcSmXquepGcPcuB36vf5hJaEG5aL2+UAaKOLj9UBs=","./bank18.js":"EDjMJX4elVHSN0MRO80wQssknYwksprNPkrMKqH5/Ww=","./bank19.js":"ZwwVNU+/CRYbQHWEZJenA06tdUr91fHgw3aNa4RM31w=","./bank20.js":"7eawm2mlFc1YseSIoH9IqtM61Zc5p7M7ZZQq4/LA3LA=","./bank21.js":"fNo9QBlZshwuWv+Ic5TYQV+Nj02igA+VhuluK8i18A0=","./bank22.js":"eMxvBo0A09gPtjuws5efdD8Jdfyo1ISJjEg9wi1EQqk=","./bank23.js":"lYegNsgM1XJ4qLM/lM6I5gA9gtPI9J+GYbpb7wa6KbE=","./bank24.js":"0tymYEnpp5QHD9exea+YYa9DIy+3U6iE8uGES9Ksod0=","./bank25.js":"6cFNxPl6cRmF0c/dSGFQmVqmWx2B2OMZGFZcXv+yRW0=","./bank26.js":"q4HY95kMO3IYcEGV4YeVkRsbQKh0VOsCcewf/5CCS8w=","./bank27.js":"BiSivQZHNrGKbqU+9GvxHkmDghpidVgLiHXTXb/CRyE=","./bank28.js":"rukFHIh7QccKSjgYWXIbCxJSy3gz0SV6yDnorTynWa0=","./bank29.js":"U33b53xRQjJaFW8G99BNw8AsglXdeyMq3xvuImz+kxA=","./bank30.js":"scVAadm6TzTBmoXoexI9P9na4DFicR+BnN1uJ8JP6ZU=","./bank31.js":"jqJxK0Si/x3vp40WkvvPPfLwKEoWbxCbPbiCV6DS+co=","./bank6.js":"YYieYlc/VhZ5cts8zfCASPgBBWTQzqyrI4RcOLF10GA=","./bank7.js":"pGYo6nvMZdJmxAidS/6ZmnC342SFyPspYVwRg0qZGHw=","./bank8.js":"0kcJEq6aSEPr9znRX/ZvauvV6ah/6UzVhff0DmekiTU=","./bank9.js":"OFeUTylzSY6AqYcA2HElu8kkqBv3rwtPopwA1qtFxQs="};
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
    // صفحة مش جزء من التطبيق (مش في HASHES): شبكة مباشرة، ما نرجّعش التطبيق مكانها
    if (!expectedFor(rel)) { event.respondWith(fetch(req)); return; }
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


