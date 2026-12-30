package io.github.unirevora.qiushui.preview;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import java.io.IOException;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

import org.json.JSONObject;

public final class LoginActivity extends Activity {
    static final String TARGET = "officialUrl";
    private WebView web;
    private LinearLayout officialBar;
    private TextView domain;
    private Button enter;

    private AlertDialog failure;
    private String autoLogin;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        frame.addView(column);
        createOfficialBar(column);
        web = new WebView(this);
        column.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        setContentView(frame);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setBackgroundColor(0xfff7f3ee);
            getWindow().getInsetsController().setSystemBarsAppearance(
                android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            frame.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient());
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::finish);
        }
        String url = getIntent().getStringExtra(TARGET);
        if (Routes.official(url)) web.loadUrl(url);
        else finish();
    }

    private void complete() {
        setResult(RESULT_OK);
        finish();
    }

    private void createOfficialBar(LinearLayout column) {
        officialBar = new LinearLayout(this);
        officialBar.setBackgroundColor(0xfff7f3ee);
        officialBar.setGravity(Gravity.CENTER_VERTICAL);
        officialBar.setVisibility(View.GONE);
        int inset = Math.round(16 * getResources().getDisplayMetrics().density);
        officialBar.setPadding(inset, 0, inset / 2, 0);
        domain = new TextView(this);
        domain.setTextColor(0xff60554c);
        officialBar.addView(domain, new LinearLayout.LayoutParams(0, -2, 1));
        enter = new Button(this, null, android.R.attr.borderlessButtonStyle);
        enter.setTextColor(0xffa43125);
        enter.setText("进入秋水");
        enter.setOnClickListener(v -> complete());
        officialBar.addView(enter);
        column.addView(officialBar, -1, -2);
    }

    private void updateOfficialBar(String url) {
        boolean official = Routes.official(url);
        officialBar.setVisibility(official ? View.VISIBLE : View.GONE);
        if (!official) return;
        domain.setText(Uri.parse(url).getHost());
        enter.setVisibility(url.startsWith(Routes.ORIGIN + "/") ? View.VISIBLE : View.GONE);
    }

    private final class Client extends WebViewClient {
        private void checkLogin(WebView view, String url) {
            if (failure != null || !Routes.feed(url) || !url.equals(view.getUrl())) return;
            if (autoLogin == null) {
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                        getAssets().open("auto-login.js"), StandardCharsets.UTF_8))) {
                    StringBuilder script = new StringBuilder();
                    String line;
                    while ((line = reader.readLine()) != null) script.append(line).append('\n');
                    autoLogin = script.toString();
                } catch (IOException unavailable) {
                    return; // The manual button remains available.
                }
            }
            // Navigation can race evaluation. Keep the entire session check inside this document.
            view.evaluateJavascript("if(location.href===" + JSONObject.quote(url) + "){\n"
                + autoLogin + "\n}", null);
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (!request.isForMainFrame()) return false;
            Uri uri = request.getUrl();
            if (Routes.home(uri.toString())) {
                complete();
                return true;
            }
            if (Routes.internal(uri.toString())) return false;
            if (request.hasGesture() && ("https".equals(uri.getScheme()) || "http".equals(uri.getScheme()))) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException unavailable) {
                    Toast.makeText(LoginActivity.this, "没有可用的浏览器", Toast.LENGTH_SHORT).show();
                }
            } else {
                Toast.makeText(LoginActivity.this, "未打开外部跳转", Toast.LENGTH_SHORT).show();
            }
            return true;
        }

        @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap icon) {
            updateOfficialBar(url);
        }

        @Override public void onPageFinished(WebView view, String url) {
            if (!url.equals(view.getUrl())) return;
            updateOfficialBar(url);
            // Loading a document does not imply login or verification has finished.
            if (Routes.home(url)) complete();
            else checkLogin(view, url);
        }

        @Override public void doUpdateVisitedHistory(WebView view, String url, boolean reload) {
            // A single-page transition after verification may not finish a new document.
            checkLogin(view, url);
        }

        @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) showFailure();
        }

        @Override public void onReceivedHttpError(WebView view, WebResourceRequest request,
                                                  WebResourceResponse response) {
            if (request.isForMainFrame() && response.getStatusCode() >= 400) showFailure();
        }
    }

    private void showFailure() {
        if (failure != null || isFinishing() || isDestroyed()) return;
        failure = new AlertDialog.Builder(this)
            .setTitle("页面暂时无法打开")
            .setMessage("请检查网络连接，再回到秋水重试。")
            .setPositiveButton("回到秋水", (dialog, id) -> finish())
            .setNegativeButton("重试", (dialog, id) -> web.reload())
            .setOnDismissListener(dialog -> failure = null)
            .setCancelable(false).show();
    }

    @Override protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override protected void onDestroy() {
        ((LinearLayout) web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
}
