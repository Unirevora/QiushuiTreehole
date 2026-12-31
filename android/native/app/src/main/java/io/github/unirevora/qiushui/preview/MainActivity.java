package io.github.unirevora.qiushui.preview;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public final class MainActivity extends BridgeActivity {
    private final ActivityResultLauncher<Intent> official = registerForActivityResult(
        new ActivityResultContracts.StartActivityForResult(), result -> {
            if (result.getResultCode() == RESULT_OK && bridge != null) {
                bridge.getWebView().evaluateJavascript(
                    "location.hash='login-return';location.reload()", null);
            }
        });

    @Override protected void onCreate(Bundle state) {
        registerPlugin(SystemBarsPlugin.class);
        super.onCreate(state);
        if (bridge == null) return;
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                // Only API subrequests use the network on this origin. Capacitor serves the UI.
                if (!request.isForMainFrame() && Routes.api(request.getUrl().toString())) return null;
                return super.shouldInterceptRequest(view, request);
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (!request.isForMainFrame()) return true;
                if (Routes.home(url)) return false;
                if (Routes.official(url)) {
                    // No native bridge in the separate authentication/verification window.
                    official.launch(new Intent(MainActivity.this, LoginActivity.class)
                        .putExtra(LoginActivity.TARGET, url));
                    return true;
                }
                if (!request.hasGesture() || !"https".equals(request.getUrl().getScheme())) return true;
                return super.shouldOverrideUrlLoading(view, request);
            }
        });
    }
}
