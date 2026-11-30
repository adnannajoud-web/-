package com.eaboali.airlink;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;

import androidx.appcompat.app.AppCompatActivity;

/** شاشة البداية: صورة AirLink بملء الشاشة، ثم تنتقل للتطبيق. */
public class SplashActivity extends AppCompatActivity {

    private static final long HOLD_MS = 2000;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_splash);

        View bg = findViewById(R.id.bg);
        bg.setAlpha(0f);
        bg.animate().alpha(1f).setDuration(500).start();

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (isFinishing()) return;
            startActivity(new Intent(SplashActivity.this, MainActivity.class));
            overridePendingTransition(android.R.anim.fade_in, android.R.anim.fade_out);
            finish();
        }, HOLD_MS);
    }
}
