# تفعيل تسجيل Google (وApple) لقُرب

الحالة المؤكدة 2027-01-01 من `/auth/v1/settings`: `email: true`، `google: false`، `apple: false`.
عشان هيك زر Google كان يودّي لصفحة خطأ. الواجهة هلا بتفحص الحالة قبل التحويل وبتعرض رسالة واضحة، والدخول بالبريد شغال.

ما في «API جاهز من النت»: بيانات OAuth لازم تنعمل بحساب صاحب المشروع نفسه (Google Cloud)، وما بتنفع بيانات حدا ثاني.

## خطوات Google (مرة وحدة، ~10 دقايق)
1. افتح https://console.cloud.google.com/apis/credentials بحسابك، واعمل مشروع (مثلًا `qurb`).
2. **OAuth consent screen**: External، اسم التطبيق «قُرب»، بريدك للدعم، واحفظ. (وضع Testing بيكفي للتجربة؛ للنشر العام اعمل Publish.)
3. **Create credentials → OAuth client ID → Web application**.
4. **Authorized redirect URI** (بالضبط):
   `https://oxbwzhvkjbhvvjjaaznb.supabase.co/auth/v1/callback`
5. انسخ **Client ID** و**Client secret**.
6. Supabase Dashboard → مشروع `oxbwzhvkjbhvvjjaaznb` → **Authentication → Sign In / Providers → Google**: فعّله والصق القيمتين واحفظ.
7. **Authentication → URL Configuration**:
   - Site URL: `https://majestic-strudel-93db6b.netlify.app`
   - Redirect URLs: `https://majestic-strudel-93db6b.netlify.app/**` (وأي دومين نهائي لاحقًا بنفس الشكل).
8. جرّب من `/auth/`: الزر بيتحوّل تلقائيًا من «قريبًا» لشغال — الواجهة بتقرأ الحالة من الخادم، ما بدها تعديل كود.

## Apple
بيحتاج حساب **Apple Developer مدفوع** (99$/سنة) + Services ID + مفتاح .p8، وبعدين نفس مكان التفعيل بـSupabase (Providers → Apple) ونفس redirect URI أعلاه. بدون الحساب المدفوع ما بيشتغل، فالزر معروض «قريبًا» برسالة واضحة.
