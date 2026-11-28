package com.eaboali.airlink;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.appcompat.app.AppCompatActivity;
import androidx.webkit.WebViewAssetLoader;

/**
 * قشرة رقيقة: WebView واحدة تُحمّل ملف التطبيق المشفّر من داخل التطبيق.
 *
 * مهم: يُقدَّم الملف عبر النطاق الآمن https://appassets.androidinternal.com وليس file://،
 * لأن فكّ التشفير يستعمل window.crypto.subtle، وهذا لا يعمل إلا في "سياق آمن" (secure context).
 * WebViewAssetLoader يوفّر هذا النطاق الآمن للملفات المحلية.
 *
 * كلمة المرور لا تُخزَّن هنا ولا في أي مكان: المستخدم يكتبها في شاشة الدخول داخل الملف نفسه.
 * كلمة خاطئة ← لا يُفكّ أي جزء ولا يُرسَل أي طلب شبكة (سلوك الملف المشفّر نفسه).
 */
public class MainActivity extends AppCompatActivity {

    private static final String APP_URL =
            "https://appassets.androidinternal.com/assets/airlink.html";

    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // الملفات المحلية تُقدَّم من assets؛ أي طلب خارجي (بلاطات الخرائط) يمرّ للشبكة كالعادة
                return loader.shouldInterceptRequest(request.getUrl());
            }
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);        // localStorage و IndexedDB (مخبّأ البلاطات المشفّر)
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); // كل الطلبات الخارجية https فقط

        setContentView(web);

        if (savedInstanceState == null) {
            web.loadUrl(APP_URL);
        } else {
            web.restoreState(savedInstanceState);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null && web.canGoBack()) {
            web.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
