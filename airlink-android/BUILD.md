# AirLink — تطبيق أندرويد (كيف تبنيه)

هذا مشروع أندرويد كامل جاهز للبناء. التطبيق عبارة عن **قشرة رقيقة (WebView واحدة)** تفتح ملف
AirLink المشفّر نفسه الموجود في `app/src/main/assets/airlink.html`.

## الأهم باختصار — عن الحماية
- كود التطبيق كله داخل `assets/airlink.html`، وهو **مشفّر AES‑256‑GCM** (PBKDF2، 600 ألف دورة).
- لو حدا فكّ ضغط ملف الـ APK، بيطلعلو **نفس الكتلة المشفّرة** — ما بتنفتح بلا كلمة المرور.
- كلمة المرور **مو مخزّنة بأي مكان** بالمشروع ولا بالـ APK. المستخدم بيكتبها بشاشة الدخول لما يفتح التطبيق.
  كلمة خاطئة ← ما بيتفكّ أي جزء ولا بينبعت أي طلب شبكة (نفس سلوك ملف الـ HTML).
- يعني الحماية بالـ APK **مطابقة تماماً** لحماية ملف الـ HTML. تغليفه بتطبيق ما بيضعّفها، بس كمان
  ما بيزيدها: مستحيل تخلّي أي برنامج طرفي (HTML أو APK) غير قابل للفتح نهائياً لمن يملك كلمة المرور ويشغّله.
- الأسماء بقشرة الـ Java بتتعمّى تلقائياً بإصدار Release (R8). القشرة تافهة أصلاً، فالتعمية شكلية — الحماية الحقيقية هي تشفير الـ HTML.

## المتطلبات
- **Android Studio** (أحدث إصدار) على جهاز فيه إنترنت عادي.
  أول مزامنة بتنزّل من خوادم Google و Gradle: Gradle 8.9، إضافة أندرويد 8.7.3، SDK (android‑35)، و androidx.
  (هالخوادم محجوبة بالبيئة اللي بنيت فيها المشروع، لهيك ما قدرت أطلّعلك APK جاهز من هون — بس على جهازك بتشتغل عادي.)
- أقل إصدار أندرويد مدعوم: **8.0 (API 26)**. ولازم يكون **Android System WebView** محدّث من Google Play
  (التطبيق بيستعمل crypto.subtle و OffscreenCanvas و Web Workers).

## 1) بناء سريع — نسخة تجريبية (Debug) تنصّب فوراً
1. افتح Android Studio ← **Open** ← اختر مجلّد `airlink-android`.
2. استنى المزامنة تخلص (Gradle Sync).
3. من القائمة: **Build ← Build Bundle(s) / APK(s) ← Build APK(s)**.
4. الملف بيطلع هون:
   `app/build/outputs/apk/debug/app-debug.apk`
5. انقلو عالهاتف ونصّبو (لازم تفعّل "تثبيت من مصادر غير معروفة"). بيفتح على طول — موقّع بمفتاح التجربة.

أو من سطر الأوامر داخل المجلّد:
```
./gradlew assembleDebug
```

## 2) نسخة الإصدار المحميّة (Release) — مُعمّاة وموقّعة بمفتاحك
### أ. اعمل مفتاح التوقيع (مرة وحدة)، واحفظو **برّا المشروع**:
```
keytool -genkeypair -v -keystore airlink-release.jks -alias airlink \
        -keyalg RSA -keysize 4096 -validity 10000
```
بيسألك عن كلمة مرور للمخزن وللمفتاح — اختار كلمات قوية واحفظها عندك. **لا تحطّ الملف ولا كلماتو داخل المشروع.**

### ب. مرّر القيم عبر متغيّرات البيئة (ما بتنكتب بأي ملف مُسلَّم):
```
export AIRLINK_KEYSTORE=/المسار/airlink-release.jks
export AIRLINK_STORE_PW=كلمة_مرور_المخزن
export AIRLINK_KEY_ALIAS=airlink
export AIRLINK_KEY_PW=كلمة_مرور_المفتاح
```

### ج. بملف `app/build.gradle` أزل التعليق عن قسم `signingConfigs { release { … } }`
وعن السطر `signingConfig signingConfigs.release` تحت `buildTypes.release`.

### د. ابنِ:
```
./gradlew assembleRelease
```
الناتج: `app/build/outputs/apk/release/app-release.apk` — مُصغّر ومُعمّى (R8) وموقّع بمفتاحك.

(أو من Android Studio: **Build ← Generate Signed App Bundle / APK ← APK** واتبع الخطوات.)

## تحديث التطبيق لاحقاً
لما يتغيّر ملف AirLink، بدّل `app/src/main/assets/airlink.html` بالنسخة المشفّرة الجديدة، وزوّد
`versionCode` و `versionName` بملف `app/build.gradle`، وابنِ من جديد.

## إذا صار خطأ نسخ (Gradle/AGP)
Android Studio أحياناً بيقترح يرفع إصدار إضافة أندرويد — وافق إذا طلب. الإعداد الحالي:
إضافة أندرويد **8.7.3** مع Gradle **8.9** و compileSdk **35**. إذا استوديو عندك أقدم، خلّيه يحدّث نفسو أو
نزّل آخر Android Studio.

## الصلاحيات
صلاحية واحدة: **الإنترنت** (لبلاطات الخرائط وبيانات المباني). ما في موقع ولا تخزين ولا كاميرا ولا غيرو.
