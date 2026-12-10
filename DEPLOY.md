# نشر ELMNSY على GitHub Pages — الخطوات بالضبط

الملفات المطلوبة جاهزة في `ELMNSY-site.zip`. كل المسارات نسبية (مفيش أي `src="/..."`)،
فالموقع بيشتغل من غير أي تعديل سواء على دومين رئيسي أو تحت مسار فرعي.

## 1. المستودع

- اسم المستودع: `elmnsy-app.github.io`
- الرؤية: **Public** (GitHub Pages على الحساب المجاني بيخدم بس من مستودعات عامة)
- المالك: organization باسم `elmnsy-app`

## 2. الملفات في جذر المستودع (root، مش داخل فولدر)

```
index.html
bank1.js … bank5.js   (بنك الأسئلة مقسّم على 5 ملفات، بيتحمّلوا مع الصفحة)
manifest.webmanifest
sw.js
icons/icon-192.png
icons/icon-512.png
icons/icon-maskable-512.png
icons/apple-touch-icon.png
README.md
LICENSE
DEPLOY.md
supabase-setup.sql      (مش لازم للنشر، بس مفيد يفضل معاه)
```

الملفات اللي **مش** بتترفع: `index.backup.html`, `build.py`, `append_batch.py`,
`PROGRESS.md`, وكل `*_batch*.json` (البنك مقسّم على bank1-5.js).

## 3. تشغيل Pages

Settings → Pages → Build and deployment:
- Source: **Deploy from a branch**
- Branch: **main** ، Folder: **/ (root)**
- Save

أول نشر بياخد من دقيقة لتلاتة. الحالة بتظهر في نفس الصفحة: "Your site is live at …".

## 4. الرابط النهائي

```
https://elmnsy-app.github.io/
```

المستودع اسمه `elmnsy-app.github.io` (نفس اسم الـ organization + `.github.io`)، فبيخدم على
جذر الدومين من غير أي مسار فرعي. كل المسارات في التطبيق نسبية (`register("sw.js")`،
`start_url: "./index.html"`، `scope: "./"`)، فمفيش أي حاجة محتاجة تعديل.

## 5. التحقق بعد النشر

1. افتح الرابط. اكتب اسم، وفي شاشة اختيار المادة لازم تلاقي أعداد كل مادة
   (الأرقام دي هي بصمة النسخة، وبتتغير مع كل دفعة جديدة).
2. DevTools → Application → Service Workers: لازم يظهر `sw.js` بحالة activated،
   وManifest يظهر الاسم والأيقونات من غير أخطاء.
3. جرّب التثبيت: من الموبايل «إضافة إلى الشاشة الرئيسية»، أو من الكروم على الديسكتوب
   زرار التثبيت في الهيدر.
4. الأوفلاين: افتح الموقع مرة، اقفل النت، اعمل reload — لازم يفتح.
5. وضع التحدي: DevTools → Network → اعمل غرفة، لازم تشوف POST على
   `xkqbpdjehcgrslddpiem.supabase.co/rest/v1/rooms` بيرجع 201، والصف يظهر في
   Table Editor → public.rooms في مشروع `elmnsy-quiz`.

## 6. تحديث النسخة بعدين

1. ارفع `index.html` الجديد (وملفات `bank*.js` اللي اتغيرت).
2. **لازم** تغيّر اسم الكاش في `sw.js` (`elmnsy-v13` → اللي بعده) وترفع `sw.js` معاه،
   وإلا الزوار اللي فتحوا الموقع قبل كده هيفضلوا يشوفوا النسخة القديمة، لأن الـ service
   worker بيجيب `index.html` من الكاش الأول.
3. اللي عنده التطبيق متثبت على الموبايل: يقفل التطبيق ويفتحه مرتين، أو يمسح بيانات
   الموقع ويعيد التثبيت.

## 7. HTTPS

GitHub Pages بيدي HTTPS تلقائي على `*.github.io`، فالـ service worker والتثبيت
والـ clipboard كله هيشتغل من غير أي إعداد إضافي.
