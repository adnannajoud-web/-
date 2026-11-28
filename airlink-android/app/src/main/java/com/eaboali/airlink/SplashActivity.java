package com.eaboali.airlink;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.SpannableString;
import android.text.Spannable;
import android.text.style.ForegroundColorSpan;
import android.view.View;
import android.view.animation.DecelerateInterpolator;
import android.view.animation.OvershootInterpolator;
import android.widget.TextView;

import androidx.appcompat.app.AppCompatActivity;

/**
 * شاشة البداية: هوية AirLink + توقيع E.aboali، ثم تنتقل تلقائياً للتطبيق.
 */
public class SplashActivity extends AppCompatActivity {

    private static final long HOLD_MS = 1650;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_splash);

        // "AirLink": تلوين "Link" بالأخضر
        TextView word = findViewById(R.id.wordmark);
        String s = getString(R.string.app_name);
        int cut = s.toLowerCase().indexOf("link");
        if (cut >= 0) {
            SpannableString sp = new SpannableString(s);
            sp.setSpan(new ForegroundColorSpan(0xFF00E676), cut, cut + 4,
                    Spannable.SPAN_EXCLUSIVE_EXCLUSIVE);
            word.setText(sp);
        }

        View badge = findViewById(R.id.badge);
        View accent = findViewById(R.id.accent);
        View t1 = findViewById(R.id.tagline1);
        View t2 = findViewById(R.id.tagline2);
        View dots = findViewById(R.id.dots);
        View sign = findViewById(R.id.signature);

        // دخول الشعار: تكبير + تلاشٍ
        badge.setAlpha(0f);
        badge.setScaleX(0.82f);
        badge.setScaleY(0.82f);
        badge.animate().alpha(1f).scaleX(1f).scaleY(1f)
                .setDuration(520).setInterpolator(new OvershootInterpolator(1.4f)).start();

        // صعود متدرّج للنص
        View[] ups = {word, accent, t1, t2, dots};
        long delay = 180;
        for (View v : ups) {
            v.setAlpha(0f);
            v.setTranslationY(14f);
            v.animate().alpha(1f).translationY(0f)
                    .setStartDelay(delay).setDuration(420)
                    .setInterpolator(new DecelerateInterpolator()).start();
            delay += 85;
        }
        sign.setAlpha(0f);
        sign.animate().alpha(1f).setStartDelay(560).setDuration(600).start();

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (isFinishing()) return;
            startActivity(new Intent(SplashActivity.this, MainActivity.class));
            overridePendingTransition(android.R.anim.fade_in, android.R.anim.fade_out);
            finish();
        }, HOLD_MS);
    }
}
