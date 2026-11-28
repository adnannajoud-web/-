# القشرة (Activity واحدة) صغيرة؛ R8 يعمّي أسماءها. لا واجهة JavaScript للتطبيق.
# إبقاء نقطة الدخول التي يشير إليها الـ Manifest (R8 يبقيها تلقائياً، ونثبّتها احتياطاً):
-keep class com.eaboali.airlink.MainActivity { *; }

# androidx.webkit تحمل قواعدها الخاصة. لا حاجة لإبقاء أي شيء إضافي.
-dontwarn org.chromium.**
