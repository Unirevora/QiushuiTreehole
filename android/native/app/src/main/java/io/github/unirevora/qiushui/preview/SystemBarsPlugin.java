package io.github.unirevora.qiushui.preview;

import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "QiushuiBars")
public final class SystemBarsPlugin extends Plugin {
    private int top;
    private boolean keyboard;

    @Override @SuppressWarnings("deprecation")
    public void load() {
        Window window = getActivity().getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams layout = window.getAttributes();
            layout.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(layout);
        }
        if (Build.VERSION.SDK_INT >= 29) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }

        // The wallpaper fills the top inset. Reserve only the sides and keyboard here.
        View web = getBridge().getWebView();
        ViewCompat.setOnApplyWindowInsetsListener(web, (view, insets) -> {
            Insets safe = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            ViewGroup.MarginLayoutParams margins = (ViewGroup.MarginLayoutParams) view.getLayoutParams();
            if (margins.leftMargin != safe.left || margins.rightMargin != safe.right
                    || margins.bottomMargin != safe.bottom) {
                margins.setMargins(safe.left, 0, safe.right, safe.bottom);
                view.setLayoutParams(margins);
            }
            boolean ime = insets.isVisible(WindowInsetsCompat.Type.ime());
            if (top != safe.top || keyboard != ime) {
                top = safe.top;
                keyboard = ime;
                notifyListeners("insetsChanged", currentInsets());
            }
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(web);
    }

    private JSObject currentInsets() {
        JSObject result = new JSObject();
        result.put("top", top);
        result.put("keyboard", keyboard);
        return result;
    }

    @PluginMethod public void getInsets(PluginCall call) {
        getActivity().runOnUiThread(() -> call.resolve(currentInsets()));
    }

    @PluginMethod public void setTheme(PluginCall call) {
        boolean dark = call.getBoolean("dark", false);
        String surface = call.getString("surface", "");
        getActivity().runOnUiThread(() -> {
            View web = getBridge().getWebView();
            WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getActivity().getWindow(), web);
            controller.setAppearanceLightStatusBars(!dark);
            controller.setAppearanceLightNavigationBars(!dark);
            if (surface.matches("#[a-fA-F0-9]{6}") && web.getParent() instanceof View parent) {
                parent.setBackgroundColor(Color.parseColor(surface));
            }
            call.resolve();
        });
    }
}
