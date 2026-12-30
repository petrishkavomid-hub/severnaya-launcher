name: Build Severnaya Launcher APK

on:
  push:
    branches: [ "main" ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Setup Java JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Install dependencies
        run: npm install

      - name: Add Android platform
        run: npx cap add android

      - name: Generate Android icons
        run: |
          mkdir -p resources
          cp app_icon_new.png resources/icon-only.png
          cp app_icon_new.png resources/icon-foreground.png
          cp app_icon_new.png resources/icon-background.png
          npx capacitor-assets generate --android --iconBackgroundColor '#04070d' --iconBackgroundColorDark '#04070d'

      - name: Configure Fullscreen, Cutout and In-App Bridge
        run: |
          python3 - << 'EOF'
          import os, glob

          mf = "android/app/src/main/AndroidManifest.xml"
          mtxt = open(mf, "r", encoding="utf-8").read()
          mtxt = mtxt.replace('android:name=".MainActivity"', 'android:name=".MainActivity" android:screenOrientation="portrait"')
          if "REQUEST_INSTALL_PACKAGES" not in mtxt:
              mtxt = mtxt.replace("<application", '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n    <queries>\n        <package android:name="com.parad1stgames.game" />\n    </queries>\n    <application')
          open(mf, "w", encoding="utf-8").write(mtxt)

          os.makedirs("android/app/src/main/res/values", exist_ok=True)
          open("android/app/src/main/res/values/styles.xml", "w", encoding="utf-8").write("""<?xml version="1.0" encoding="utf-8"?>
          <resources>
              <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
                  <item name="colorPrimary">#04070d</item>
                  <item name="colorPrimaryDark">#04070d</item>
                  <item name="colorAccent">#38bdf8</item>
                  <item name="windowActionBar">false</item>
                  <item name="windowNoTitle">true</item>
                  <item name="android:windowFullscreen">true</item>
                  <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
                  <item name="android:windowBackground">#04070d</item>
              </style>
              <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.NoActionBar">
                  <item name="windowActionBar">false</item>
                  <item name="windowNoTitle">true</item>
                  <item name="android:windowFullscreen">true</item>
                  <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
                  <item name="android:windowBackground">#04070d</item>
              </style>
              <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
                  <item name="android:background">#04070d</item>
              </style>
          </resources>""")

          main_act = glob.glob("android/app/src/main/java/**/MainActivity.java", recursive=True)[0]
          pkg_line = [l for l in open(main_act, "r", encoding="utf-8").read().splitlines() if l.startswith("package ")][0]
          open(main_act, "w", encoding="utf-8").write(pkg_line + """

          import android.content.Intent;
          import android.net.Uri;
          import android.os.Bundle;
          import android.webkit.JavascriptInterface;
          import android.webkit.WebView;
          import android.widget.Toast;
          import androidx.core.content.FileProvider;
          import com.getcapacitor.BridgeActivity;
          import java.io.File;
          import java.io.FileOutputStream;
          import java.io.InputStream;
          import java.net.HttpURLConnection;
          import java.net.URL;

          public class MainActivity extends BridgeActivity {
              @Override
              public void onCreate(Bundle savedInstanceState) {
                  super.onCreate(savedInstanceState);
                  WebView wv = getBridge().getWebView();
                  wv.addJavascriptInterface(new Object() {
                      @JavascriptInterface
                      public void launchGame(final String pkg, final String nickname) {
                          runOnUiThread(() -> {
                              Intent launchIntent = getPackageManager().getLaunchIntentForPackage(pkg);
                              if (launchIntent != null) {
                                  launchIntent.putExtra("nickname", nickname);
                                  launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                  startActivity(launchIntent);
                              } else {
                                  Toast.makeText(MainActivity.this, "Игровой клиент не найден", Toast.LENGTH_LONG).show();
                              }
                          });
                      }

                      @JavascriptInterface
                      public void downloadAndInstall(final String apkUrl) {
                          new Thread(() -> {
                              try {
                                  URL url = new URL(apkUrl);
                                  HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                                  conn.setInstanceFollowRedirects(true);
                                  conn.connect();
                                  int total = conn.getContentLength();
                                  File outFile = new File(getExternalCacheDir(), "update.apk");
                                  if (outFile.exists()) outFile.delete();
                                  InputStream in = conn.getInputStream();
                                  FileOutputStream out = new FileOutputStream(outFile);
                                  byte[] buf = new byte[8192];
                                  long downloaded = 0;
                                  int len;
                                  int lastPct = -1;
                                  while ((len = in.read(buf)) > 0) {
                                      out.write(buf, 0, len);
                                      downloaded += len;
                                      if (total > 0) {
                                          int pct = (int) ((downloaded * 100) / total);
                                          if (pct != lastPct) {
                                              lastPct = pct;
                                              final int fpct = pct;
                                              runOnUiThread(() -> wv.evaluateJavascript("if(window.onApkDownloadProgress)window.onApkDownloadProgress(" + fpct + ");", null));
                                          }
                                      }
                                  }
                                  out.flush();
                                  out.close();
                                  in.close();
                                  runOnUiThread(() -> {
                                      wv.evaluateJavascript("if(window.onApkDownloadProgress)window.onApkDownloadProgress(100);", null);
                                      Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".fileprovider", outFile);
                                      Intent intent = new Intent(Intent.ACTION_VIEW);
                                      intent.setDataAndType(uri, "application/vnd.android.package-archive");
                                      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                                      startActivity(intent);
                                  });
                              } catch (Exception e) {
                                  e.printStackTrace();
                              }
                          }).start();
                      }
                  }, "SevernayaBridge");
              }
          }
          """)
          EOF

      - name: Sync Capacitor
        run: npx cap sync android

      - name: Build Debug APK
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug

      - name: Rename APK
        run: cp android/app/build/outputs/apk/debug/app-debug.apk SevernayaRussia.apk

      - name: Publish to Latest Release
        uses: softprops/action-gh-release@v2
        with:
          tag_name: latest
          name: Severnaya Russia Launcher
          files: SevernayaRussia.apk
          prerelease: false
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
