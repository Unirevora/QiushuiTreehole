package io.github.unirevora.qiushui.preview;

import java.net.URI;

final class Routes {
    static final String ORIGIN = "https://treehole.pku.edu.cn";
    // Keep the official /web/ (including SPA fragments and login callbacks) untouched.
    static final String HOME = ORIGIN + "/web/?qiushui_android=1";

    static boolean internal(String url) {
        if (url == null) return false;
        try {
            URI uri = URI.create(url);
            return "https".equals(uri.getScheme()) && uri.getRawUserInfo() == null
                && (uri.getPort() == -1 || uri.getPort() == 443)
                && ("treehole.pku.edu.cn".equals(uri.getHost()) || "iaaa.pku.edu.cn".equals(uri.getHost()));
        } catch (IllegalArgumentException malformed) {
            return false;
        }
    }

    static boolean home(String url) {
        return HOME.equals(url) || (url != null && url.startsWith(HOME + "#"));
    }

    static boolean official(String url) {
        return internal(url) && !home(url);
    }

    static boolean api(String url) {
        return url.startsWith(ORIGIN + "/api/") || url.startsWith(ORIGIN + "/chapi/");
    }

    // Only start on a feed landing page. Never run on IAAA, callbacks, verification or the APK itself.
    static boolean feed(String url) {
        if (url == null || !url.startsWith(ORIGIN + "/")) return false;
        return url.substring(ORIGIN.length()).matches(
            "/(web|ch)(/(index\\.html|index|home|feed|latest))?/?(#/?(index|home|feed|latest)?/?)?");
    }
}
