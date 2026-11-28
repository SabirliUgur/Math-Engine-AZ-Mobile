package com.sabirliugur.mathengineaz;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {

    @PluginMethod
    public void installApk(PluginCall call) {
        String fileName = call.getString("fileName", "math-engine-update.apk");
        String fileUriStr = call.getString("uri", null);

        File apkFile;
        if (fileUriStr != null && !fileUriStr.isEmpty()) {
            Uri parsed = Uri.parse(fileUriStr);
            String path = parsed.getPath();
            apkFile = (path != null) ? new File(path) : new File(getContext().getCacheDir(), fileName);
        } else {
            apkFile = new File(getContext().getCacheDir(), fileName);
        }

        if (!apkFile.exists()) {
            call.reject("APK file not found: " + apkFile.getAbsolutePath());
            return;
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
                !getContext().getPackageManager().canRequestPackageInstalls()) {
                Intent permIntent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName())
                );
                permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getActivity().startActivity(permIntent);
            }

            Uri contentUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                apkFile
            );

            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(installIntent);

            JSObject ret = new JSObject();
            ret.put("launched", true);
            ret.put("path", apkFile.getAbsolutePath());
            call.resolve(ret);
        } catch (Exception ex) {
            call.reject("Failed to launch package installer: " + ex.getMessage(), ex);
        }
    }
}
