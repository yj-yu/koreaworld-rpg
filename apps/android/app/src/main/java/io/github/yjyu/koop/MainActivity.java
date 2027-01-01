package io.github.yjyu.koop;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * KO-OP for Android. The game opens at the same address as on the web, so its server is the same, but its files come from this phone
 * where they are here (Files). The first start shows the files screen (apps/desktop/ui/packs.html), later starts go straight to the game
 * and bring what changed in the background. Without a network the last version opens.
 */
public final class MainActivity extends Activity {
    private static final String PACKS = "file:///android_asset/packs.html";
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        for (String[] t : new String[][] { { "html", "text/html" }, { "js", "text/javascript" }, { "css", "text/css" }, { "json", "application/json" }, { "webmanifest", "application/manifest+json" },
            { "svg", "image/svg+xml" }, { "txt", "text/plain" }, { "png", "image/png" }, { "jpg", "image/jpeg" }, { "webp", "image/webp" }, { "mp3", "audio/mpeg" }, { "ogg", "audio/ogg" },
            { "wasm", "application/wasm" }, { "woff2", "font/woff2" }, { "glb", "model/gltf-binary" } }) TYPES.put(t[0], t[1]);
    }
    // A link of the page to a file made on the page (a photo, a save) does nothing in a WebView: hand its bytes over.
    private static final String SAVE = "(()=>{const P=HTMLAnchorElement.prototype,c=P.click;if(P.koop)return;P.koop=1;P.click=function(){"
        + "if(!this.download||!/^(blob|data):/.test(this.href))return c.call(this);const n=this.download;"
        + "fetch(this.href).then(r=>r.blob()).then(b=>{const f=new FileReader();f.onload=()=>koopSave.save(n,b.type,f.result.split(',')[1]);f.readAsDataURL(b);});};})()";

    private static Files files; // one for the process: the activity can be made anew
    private FrameLayout root;
    private WebView web;
    private View custom;
    private Chrome chrome;
    private String game, base;
    private volatile boolean onPacks;
    private final ArrayDeque<Long> deaths = new ArrayDeque<>();

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = getString(R.string.launchUrl);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
            String other = getIntent().getStringExtra("url"); // tests: adb shell am start -n ... -e url http://10.0.2.2:4180/
            if (other != null) game = other;
        }
        base = game.substring(0, game.lastIndexOf('/') + 1);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(8, 11, 16));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
        new Thread(() -> { // looks through the kept files, which takes a moment with forty thousand of them
            synchronized (MainActivity.class) { if (files == null) files = new Files(new File(getFilesDir(), "game"), base, Files::fetch); }
            runOnUiThread(() -> { if (!isDestroyed()) { makeWeb(); if (files.chosen()) play(); else packs(); } });
        }).start();
    }

    @SuppressLint("SetJavaScriptEnabled") private void makeWeb() {
        if (web != null) { root.removeView(web); web.destroy(); }
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(8, 11, 16));
        root.addView(web, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false); s.setSupportZoom(false); s.setTextZoom(100); s.setUseWideViewPort(true);
        s.setUserAgentString(s.getUserAgentString() + " KOOPApp/" + version() + " (android; WebView)");
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "koopFiles");
        web.addJavascriptInterface(new Saver(), "koopSave");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(chrome = new Chrome());
        web.requestFocus();
        immersive();
    }

    private void play() { onPacks = false; web.loadUrl(game); if (files.chosen()) files.sync(3); }
    private void packs() { onPacks = true; web.loadUrl(PACKS); }

    private final class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            if (!"GET".equals(q.getMethod())) return null;
            Files.Answer a = files.answer(q.getUrl().toString());
            if (a == null) return null;
            String type = TYPES.get(a.name.substring(a.name.lastIndexOf('.') + 1));
            if (type == null) type = "application/octet-stream";
            boolean text = type.startsWith("text/") || type.endsWith("json");
            Map<String, String> h = new HashMap<>();
            h.put("Cache-Control", "no-cache");
            return new WebResourceResponse(type, text ? "utf-8" : null, 200, "OK", h, a.body);
        }
        // Other sites open in the browser of the phone.
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
            String u = q.getUrl().toString();
            if (!q.isForMainFrame() || u.startsWith(base) || u.equals(PACKS)) return false;
            if (u.startsWith("http:") || u.startsWith("https:") || u.startsWith("mailto:")) try { startActivity(new Intent(Intent.ACTION_VIEW, q.getUrl())); } catch (ActivityNotFoundException ignored) { }
            return true;
        }
        @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) { v.evaluateJavascript(SAVE, null); }
        @Override public void onReceivedError(WebView v, WebResourceRequest q, WebResourceError e) { if (q.isForMainFrame() && !onPacks) packs(); }
        // The phone took the memory of the page. The game goes on where it was (koop.run in index.html). A fourth time in ten minutes: wait on the files screen.
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            long now = System.currentTimeMillis();
            deaths.add(now);
            while (deaths.peek() < now - 600000) deaths.poll();
            custom = null;
            boolean files = onPacks;
            makeWeb();
            if (files || deaths.size() > 3) { packs(); say("메모리가 모자라 게임이 닫혔습니다", "The game was closed because the phone ran out of memory"); }
            else play();
            return true;
        }
    }

    private final class Chrome extends WebChromeClient {
        private CustomViewCallback done;
        @Override public void onShowCustomView(View v, CustomViewCallback c) { if (custom != null) onHideCustomView(); custom = v; done = c; root.addView(v); immersive(); }
        @Override public void onHideCustomView() { if (custom == null) return; root.removeView(custom); custom = null; done.onCustomViewHidden(); immersive(); }
    }

    /** What the files screen may ask for. The page of the game gets no answer. */
    private final class Bridge {
        @JavascriptInterface public String call(String what, String arg) {
            if (!onPacks) return "null";
            try {
                switch (what) {
                    case "state": if (!files.ready()) files.refresh(); break;
                    case "get": files.pause(); files.choose(arg); files.sync(12); break;
                    case "choose": files.choose(arg); break;
                    case "pause": files.pause(); break;
                    case "remove": files.remove(arg); break;
                    case "play": if (!files.chosen()) files.choose(""); runOnUiThread(MainActivity.this::play); break;
                }
            } catch (IOException ignored) { }
            ConnectivityManager c = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            return files.state(c != null && c.isActiveNetworkMetered());
        }
    }

    private final class Saver {
        @JavascriptInterface public void save(String name, String type, String data) {
            String safe = name.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
            if (safe.isEmpty() || safe.startsWith(".")) safe = "KO-OP" + safe;
            try {
                byte[] bytes = Base64.decode(data, Base64.DEFAULT);
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.Downloads.DISPLAY_NAME, safe);
                    if (type != null && !type.isEmpty()) v.put(MediaStore.Downloads.MIME_TYPE, type);
                    Uri to = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (to == null) throw new IOException("no place");
                    try (OutputStream o = getContentResolver().openOutputStream(to)) { o.write(bytes); }
                } else try (OutputStream o = new FileOutputStream(new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), safe))) { o.write(bytes); }
                say("다운로드 폴더에 저장했습니다: " + safe, "Saved to Downloads: " + safe);
            } catch (IOException | RuntimeException e) { say("저장하지 못했습니다", "Could not save the file"); }
        }
    }

    private boolean ko() { return Locale.getDefault().getLanguage().equals("ko"); }
    private void say(String k, String e) { runOnUiThread(() -> Toast.makeText(this, ko() ? k : e, Toast.LENGTH_LONG).show()); }
    private String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "1.0.0"; } }

    private void back() {
        if (custom != null) { chrome.onHideCustomView(); return; }
        if (web == null || onPacks) { finish(); return; }
        new AlertDialog.Builder(this).setTitle("KO-OP")
            .setItems(ko() ? new String[] { "계속하기", "게임 파일 관리", "종료" } : new String[] { "Keep playing", "Game files", "Quit" }, (d, i) -> { if (i == 1) packs(); else if (i == 2) finish(); })
            .setOnDismissListener(d -> immersive()).show();
    }
    @SuppressWarnings("deprecation") @SuppressLint("GestureBackNavigation") @Override public void onBackPressed() { back(); } // Android 12 and older

    @SuppressWarnings("deprecation") private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) { c.hide(WindowInsets.Type.systemBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) immersive(); }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) { root.removeView(web); web.destroy(); web = null; } super.onDestroy(); }
}
