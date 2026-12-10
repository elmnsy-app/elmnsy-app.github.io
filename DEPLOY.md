# نشر ELMNSY على GitHub Pages — الخطوات بالضبط

الملفات المطلوبة جاهزة في `ELMNSY-site.zip`. كل المسارات نسبية (مفيش أي `src="/..."`)،
فالموقع بيشتغل من غير أي تعديل سواء على دومين رئيسي أو تحت مسار فرعي.

## 1. المستودع

- الاسم المقترح: `elmnsy`
- الرؤية: **Public** (GitHub Pages على الحساب المجاني بيخدم بس من مستودعات عامة)
- الحساب: `mhmwdalshryf363-spec`

## 2. الملفات في جذر المستودع (root، مش داخل فولدر)

```
index.html
manifest.webmanifest
sw.js
icons/icon-192.png
icons/icon-512.png
icons/icon-maskable-512.png
icons/apple-touch-icon.png
README.md
supabase-setup.sql      (مش لازم للنشر، بس مفيد يفضل معاه)
```

الملفات اللي **مش** بتترفع: `index.backup.html`, `build.py`, `append_batch.py`,
`PROGRESS.md`, وكل `*_batch*.json`, و`questions.json` (البنك جوه index.html نفسه).

## 3. تشغيل Pages

Settings → Pages → Build and deployment:
- Source: **Deploy from a branch**
- Branch: **main** ، Folder: **/ (root)**
- Save

أول نشر بياخد من دقيقة لتلاتة. الحالة بتظهر في نفس الصفحة: "Your site is live at …".

## 4. الرابط النهائي

```
https://mhmwdalshryf363-spec.github.io/elmnsy/
```

الرابط بيفضل شغال على المسار الفرعي لأن `sw.js` مسجل بـ `register("sw.js")` والـ
manifest بـ `start_url: "./index.html"` و`scope: "./"`، كله نسبي.

لو عايز الموقع على `https://mhmwdalshryf363-spec.github.io/` نفسه من غير `/elmnsy/`،
يبقى اسم المستودع لازم يكون `mhmwdalshryf363-spec.github.io` بالظبط، والملفات في الـ root برضه.

## 5. التحقق بعد النشر

1. افتح الرابط. اكتب اسم، وفي شاشة الأوضاع لازم تلاقي «كل أسئلة البنك (2755 سؤالًا)»
   (الرقم بيتغير مع كل دفعة جديدة — هو بصمة النسخة).
2. DevTools → Application → Service Workers: لازم يظهر `sw.js` بحالة activated،
   وManifest يظهر الاسم والأيقونات من غير أخطاء.
3. جرّب التثبيت: من الموبايل «إضافة إلى الشاشة الرئيسية»، أو من الكروم على الديسكتوب
   زرار التثبيت في الهيدر.
4. الأوفلاين: افتح الموقع مرة، اقفل النت، اعمل reload — لازم يفتح.
5. وضع التحدي: DevTools → Network → اعمل غرفة، لازم تشوف POST على
   `xkqbpdjehcgrslddpiem.supabase.co/rest/v1/rooms` بيرجع 201، والصف يظهر في
   Table Editor → public.rooms في مشروع `elmnsy-quiz`.

## 6. تحديث النسخة بعدين

1. ارفع `index.html` الجديد.
2. **لازم** تغيّر اسم الكاش في `sw.js` (`elmnsy-v3` → `elmnsy-v4`) وترفع `sw.js` معاه،
   وإلا الزوار اللي فتحوا الموقع قبل كده هيفضلوا يشوفوا النسخة القديمة، لأن الـ service
   worker بيجيب `index.html` من الكاش الأول.
3. اللي عنده التطبيق متثبت على الموبايل: يقفل التطبيق ويفتحه مرتين، أو يمسح بيانات
   الموقع ويعيد التثبيت.

## 7. HTTPS

GitHub Pages بيدي HTTPS تلقائي على `*.github.io`، فالـ service worker والتثبيت
والـ clipboard كله هيشتغل من غير أي إعداد إضافي.
