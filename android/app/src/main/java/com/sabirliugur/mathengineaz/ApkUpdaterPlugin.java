package com.sabirliugur.mathengineaz;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    private static final String RELEASE_API_PREFIX =
        "https://api.github.com/repos/SabirliUgur/Math-Engine-AZ-Mobile/releases";
    private static final String WEB_LATEST_RELEASE_URL =
        "https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases/latest";
    private static final String WEB_EXPANDED_ASSETS_PREFIX =
        "https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases/expanded_assets/";
    private static final String WEB_DOWNLOAD_PREFIX =
        "https://github.com/SabirliUgur/Math-Engine-AZ-Mobile/releases/download/";
    private static final String DEFAULT_APK_FILENAME = "app-github-release.apk";
    private static final Pattern APK_HREF_PATTERN =
        Pattern.compile("(?:https://github\\.com)?(/SabirliUgur/Math-Engine-AZ-Mobile/releases/download/[^\"'\\s<>]+?\\.apk)");

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final ExecutorService fetchExecutor = Executors.newSingleThreadExecutor();
    private volatile boolean isCancelled = false;
    private File pendingApkFile = null;

    @PluginMethod
    public void getDistributionInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("otaEnabled", BuildConfig.ENABLE_IN_APP_OTA);
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        isCancelled = true;
        call.resolve();
    }

    @PluginMethod
    public void fetchWebRelease(PluginCall call) {
        Integer requestedTimeout = call.getInt("timeoutMs", 8000);
        final int timeout = Math.max(2000, Math.min(requestedTimeout == null ? 8000 : requestedTimeout, 20000));
        call.setKeepAlive(true);

        fetchExecutor.execute(() -> {
            try {
                String currentUrl = WEB_LATEST_RELEASE_URL;
                String tagUrl = "";
                int status = 0;

                for (int i = 0; i < 6; i++) {
                    HttpURLConnection conn = null;
                    try {
                        URL urlObj = new URL(currentUrl);
                        conn = (HttpURLConnection) urlObj.openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(timeout);
                        conn.setReadTimeout(timeout);
                        conn.setRequestMethod("GET");
                        conn.setRequestProperty("User-Agent", "Math-Engine-AZ-Mobile-Updater");
                        conn.connect();

                        status = conn.getResponseCode();
                        if (status == HttpURLConnection.HTTP_MOVED_PERM ||
                            status == HttpURLConnection.HTTP_MOVED_TEMP ||
                            status == HttpURLConnection.HTTP_SEE_OTHER ||
                            status == 307 || status == 308) {
                            String loc = conn.getHeaderField("Location");
                            if (loc == null || loc.trim().isEmpty()) break;
                            currentUrl = new URL(urlObj, loc.trim()).toString();
                            if (currentUrl.contains("/releases/tag/")) {
                                tagUrl = currentUrl;
                                break;
                            }
                            continue;
                        }
                        if (currentUrl.contains("/releases/tag/")) {
                            tagUrl = currentUrl;
                        }
                        break;
                    } finally {
                        if (conn != null) conn.disconnect();
                    }
                }

                if (tagUrl.isEmpty()) {
                    JSObject ret = new JSObject();
                    ret.put("ok", false);
                    ret.put("status", status == 0 ? 404 : status);
                    ret.put("tag", "");
                    ret.put("apkUrl", "");
                    ret.put("htmlUrl", "");
                    call.resolve(ret);
                    return;
                }

                int tagIdx = tagUrl.indexOf("/releases/tag/");
                String tag = tagUrl.substring(tagIdx + "/releases/tag/".length());
                int qIdx = tag.indexOf('?');
                if (qIdx >= 0) tag = tag.substring(0, qIdx);
                int hIdx = tag.indexOf('#');
                if (hIdx >= 0) tag = tag.substring(0, hIdx);
                tag = tag.trim();

                String apkUrl = "";
                if (!tag.isEmpty()) {
                    apkUrl = findApkUrlInHtml(WEB_EXPANDED_ASSETS_PREFIX + tag, timeout);
                    if (apkUrl.isEmpty()) {
                        apkUrl = findApkUrlInHtml(tagUrl, timeout);
                    }
                    if (apkUrl.isEmpty()) {
                        apkUrl = WEB_DOWNLOAD_PREFIX + tag + "/" + DEFAULT_APK_FILENAME;
                    }
                }

                JSObject ret = new JSObject();
                ret.put("ok", !tag.isEmpty());
                ret.put("status", 200);
                ret.put("tag", tag);
                ret.put("apkUrl", apkUrl);
                ret.put("htmlUrl", tagUrl);
                call.resolve(ret);
            } catch (Exception ex) {
                call.reject("Web release fetch failed: " + ex.getMessage(), ex);
            }
        });
    }

    private static String findApkUrlInHtml(String pageUrl, int timeout) {
        HttpURLConnection conn = null;
        try {
            conn = (HttpURLConnection) new URL(pageUrl).openConnection();
            conn.setInstanceFollowRedirects(true);
            conn.setConnectTimeout(timeout);
            conn.setReadTimeout(timeout);
            conn.setRequestMethod("GET");
            conn.setRequestProperty("Accept", "text/html,application/xhtml+xml");
            conn.setRequestProperty("User-Agent", "Math-Engine-AZ-Mobile-Updater");
            int status = conn.getResponseCode();
            if (status < 200 || status >= 300) return "";
            String html = readStream(conn.getInputStream());
            Matcher m = APK_HREF_PATTERN.matcher(html);
            if (m.find()) {
                return "https://github.com" + m.group(1);
            }
        } catch (Exception ignored) {
        } finally {
            if (conn != null) conn.disconnect();
        }
        return "";
    }

    @PluginMethod
    public void fetchReleaseJson(PluginCall call) {
        String url = call.getString("url", "");
        Integer requestedTimeout = call.getInt("timeoutMs", 8000);

        if (url == null || url.trim().isEmpty()) {
            call.reject("Release API URL is required");
            return;
        }

        final String targetUrl = url.trim();
        if (!targetUrl.startsWith(RELEASE_API_PREFIX)) {
            call.reject("Untrusted release API URL");
            return;
        }

        final int timeout = Math.max(2000, Math.min(requestedTimeout == null ? 8000 : requestedTimeout, 20000));
        call.setKeepAlive(true);

        fetchExecutor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                conn = (HttpURLConnection) new URL(targetUrl).openConnection();
                conn.setInstanceFollowRedirects(true);
                conn.setConnectTimeout(timeout);
                conn.setReadTimeout(timeout);
                conn.setRequestMethod("GET");
                conn.setRequestProperty("Accept", "application/vnd.github+json");
                conn.setRequestProperty("X-GitHub-Api-Version", "2022-11-28");
                conn.setRequestProperty("User-Agent", "Math-Engine-AZ-Mobile-Updater");

                int status = conn.getResponseCode();
                boolean ok = status >= 200 && status < 300;
                String body = readStream(ok ? conn.getInputStream() : conn.getErrorStream());

                JSObject ret = new JSObject();
                ret.put("status", status);
                ret.put("ok", ok);
                ret.put("body", body);
                call.resolve(ret);
            } catch (Exception ex) {
                call.reject("Release fetch failed: " + ex.getMessage(), ex);
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    private static String readStream(InputStream stream) throws Exception {
        if (stream == null) return "";
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            char[] buffer = new char[8192];
            int read;
            while ((read = reader.read(buffer)) != -1) {
                sb.append(buffer, 0, read);
            }
        }
        return sb.toString();
    }

    @PluginMethod
    public void showSystemToast(PluginCall call) {
        String message = call.getString("message", "");
        if (message == null || message.trim().isEmpty()) {
            call.resolve();
            return;
        }
        final String finalMsg = message;
        if (getActivity() != null) {
            getActivity().runOnUiThread(() ->
                Toast.makeText(getContext(), finalMsg, Toast.LENGTH_SHORT).show()
            );
        } else {
            Toast.makeText(getContext(), finalMsg, Toast.LENGTH_SHORT).show();
        }
        call.resolve();
    }

    @PluginMethod
    public void microTick(PluginCall call) {
        try {
            Context ctx = getContext();
            if (ctx != null) {
                Vibrator vibrator = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
                if (vibrator != null && vibrator.hasVibrator()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator.vibrate(VibrationEffect.createOneShot(12, 60));
                    } else {
                        vibrator.vibrate(12);
                    }
                }
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String downloadUrl = call.getString("url", "");
        String fileName = call.getString("fileName", "math-engine-update.apk");
        long expectedBytes = call.getLong("expectedSize", 0L);

        if (downloadUrl == null || downloadUrl.trim().isEmpty()) {
            call.reject("Download URL is required");
            return;
        }

        isCancelled = false;
        File outFile = new File(getContext().getCacheDir(), fileName);

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                String currentUrl = downloadUrl.trim();
                int redirects = 0;

                while (redirects < 10) {
                    URL urlObj = new URL(currentUrl);
                    conn = (HttpURLConnection) urlObj.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("Accept", "application/octet-stream");
                    conn.setRequestProperty("User-Agent", "Math-Engine-AZ-Mobile-Updater");
                    conn.connect();

                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM ||
                        code == HttpURLConnection.HTTP_MOVED_TEMP ||
                        code == HttpURLConnection.HTTP_SEE_OTHER ||
                        code == 307 || code == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.isEmpty()) {
                            throw new Exception("Redirect with empty Location header");
                        }
                        currentUrl = new URL(urlObj, loc).toString();
                        redirects++;
                        continue;
                    }
                    break;
                }

                if (conn == null) {
                    throw new Exception("Could not open HTTP connection");
                }

                int status = conn.getResponseCode();
                if (status < 200 || status >= 300) {
                    throw new Exception("HTTP " + status);
                }

                long contentLength = conn.getContentLengthLong();
                long totalBytes = contentLength > 0 ? contentLength : expectedBytes;

                if (outFile.exists()) {
                    outFile.delete();
                }

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(outFile)) {

                    byte[] buffer = new byte[16384];
                    long downloaded = 0;
                    int lastPercent = -1;
                    long lastEmitBytes = 0;
                    int read;

                    while ((read = in.read(buffer)) != -1) {
                        if (isCancelled) {
                            outFile.delete();
                            call.reject("Download cancelled");
                            return;
                        }
                        out.write(buffer, 0, read);
                        downloaded += read;

                        int percent = totalBytes > 0
                            ? (int) Math.min(100, Math.round((downloaded * 100.0) / totalBytes))
                            : 0;

                        if (percent != lastPercent || (downloaded - lastEmitBytes) >= 65536) {
                            lastPercent = percent;
                            lastEmitBytes = downloaded;
                            emitProgress(percent, downloaded, totalBytes);
                        }
                    }
                    out.flush();
                    emitProgress(100, downloaded, totalBytes > 0 ? totalBytes : downloaded);
                }

                launchApkInstaller(outFile, call);

            } catch (Exception ex) {
                call.reject("OTA update failed: " + ex.getMessage(), ex);
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    private void emitProgress(int percent, long downloadedBytes, long totalBytes) {
        JSObject data = new JSObject();
        data.put("percent", percent);
        data.put("downloadedBytes", downloadedBytes);
        data.put("totalBytes", totalBytes);
        notifyListeners("downloadProgress", data);
    }

    private void launchApkInstaller(File apkFile, PluginCall call) {
        if (apkFile == null || !apkFile.exists()) {
            if (call != null) call.reject("Downloaded APK file not found");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            !getContext().getPackageManager().canRequestPackageInstalls()) {
            pendingApkFile = apkFile;
            Intent permIntent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(permIntent);

            if (call != null) {
                JSObject ret = new JSObject();
                ret.put("awaitingPermission", true);
                ret.put("path", apkFile.getAbsolutePath());
                call.resolve(ret);
            }
            return;
        }

        pendingApkFile = null;
        Uri apkUri = FileProvider.getUriForFile(
            getContext(),
            getContext().getPackageName() + ".fileprovider",
            apkFile
        );

        Intent installIntent = new Intent(Intent.ACTION_VIEW);
        installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
        installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        getActivity().startActivity(installIntent);

        if (call != null) {
            JSObject ret = new JSObject();
            ret.put("launched", true);
            ret.put("path", apkFile.getAbsolutePath());
            call.resolve(ret);
        }
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (pendingApkFile != null && pendingApkFile.exists()) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
                getContext().getPackageManager().canRequestPackageInstalls()) {
                File fileToInstall = pendingApkFile;
                pendingApkFile = null;
                try {
                    launchApkInstaller(fileToInstall, null);
                } catch (Exception ignored) {}
            }
        }
    }
}
