package io.github.unirevora.qiushui.preview;

public final class RoutesTest {
    @org.junit.Test public void routes() {
        assert Routes.internal(Routes.HOME);
        assert Routes.api(Routes.ORIGIN + "/api/example");
        assert Routes.api(Routes.ORIGIN + "/chapi/api/v3/users/info");
        assert !Routes.api(Routes.HOME);
        assert !Routes.api(Routes.ORIGIN + "/assets/script.js");
        assert !Routes.api("https://example.org/chapi/api/v3/users/info");
        assert Routes.internal("https://iaaa.pku.edu.cn/iaaa/");
        assert !Routes.internal("https://treehole.pku.edu.cn.invalid/web/");
        assert !Routes.internal("https://iaaa.pku.edu.cn@invalid.example/");
        assert !Routes.internal("https://treehole.pku.edu.cn:8443/web/");
        assert !Routes.internal("http://treehole.pku.edu.cn/web/");
        assert !Routes.internal("javascript:alert(1)");
        assert !Routes.internal("file:///android_asset/index.html");
        assert Routes.home(Routes.HOME + "#section");
        assert !Routes.home(Routes.HOME + "?callback=1");
        assert Routes.home(Routes.HOME + "#login-return");
        assert !Routes.official(Routes.HOME);
        assert !Routes.feed(Routes.HOME);
        assert !Routes.feed(Routes.HOME + "#login-return");
        assert !Routes.feed("https://iaaa.pku.edu.cn/web/");
        assert !Routes.feed("https://treehole.pku.edu.cn.invalid/ch/");
        for (String path : new String[] {"/ch/", "/web/", "/web/#/", "/ch/#/home", "/web/index.html"}) {
            assert Routes.feed(Routes.ORIGIN + path) : path;
        }
        assert !Routes.official("https://example.org/web/");
        assert Routes.official("https://iaaa.pku.edu.cn/iaaa/oauth.jsp");
        for (String path : new String[] {
            "/web/#/login", "/web/?callback=1", "/web/?qiushui_android=1&callback=1",
            "/ch/#/verify", "/chapi/redirect_iaaa_login", "/cas_iaaa_login?plat=web",
            "/verification", "/verification_slide_h5?computer=1", "/agreement", "/web/webscore"
        }) {
            assert Routes.official(Routes.ORIGIN + path) : path;
            assert !Routes.feed(Routes.ORIGIN + path) : path;
            assert !Routes.home(Routes.ORIGIN + path) : path;
        }
    }
}
