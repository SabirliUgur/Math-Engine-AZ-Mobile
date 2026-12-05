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
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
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
