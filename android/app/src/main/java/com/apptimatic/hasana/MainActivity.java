package com.apptimatic.hasana;

import android.Manifest;
import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.graphics.drawable.ShapeDrawable;
import android.graphics.drawable.shapes.RectShape;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.telephony.TelephonyManager;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.animation.AccelerateDecelerateInterpolator;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.TextView;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    // Sane upper bounds (dp) so a bogus inset (e.g. while the screen is locked / turning on) never
    // leaves a huge empty band in the header or footer.
    private static final int MAX_TOP_INSET_DP = 72;
    private static final int MAX_BOTTOM_INSET_DP = 64;
    private static final int MAX_SIDE_INSET_DP = 64;

    private int lastTopPx = -1;
    private int lastBottomPx = -1;
    private int lastLeftPx = -1;
    private int lastRightPx = -1;

    private View splashOverlay;
    private Insets lastSystemBars = Insets.NONE;
    private final Handler splashHandler = new Handler(Looper.getMainLooper());
    private BroadcastReceiver timezoneReceiver;
    private ConnectivityManager.NetworkCallback networkCallback;
    private boolean networkMonitoringStarted = false;

    // Native True-North Qibla compass state
    private SensorManager sensorManager;
    private SensorEventListener compassListener;
    private boolean compassRequested = false;
    private double compassLat = 23.8103;
    private double compassLng = 90.4125;
    private float compassDeclination = 0f;
    private final float[] rotationMatrix = new float[9];
    private final float[] accelData = new float[3];
    private final float[] magnetData = new float[3];
    private boolean hasAccelData = false;
    private boolean hasMagnetData = false;
    private int lastCompassAccuracy = SensorManager.SENSOR_STATUS_ACCURACY_MEDIUM;
    private long lastCompassEmitMs = 0L;

    // Google Play In-App Updates state
    private AppUpdateManager appUpdateManager;
    private ActivityResultLauncher<IntentSenderRequest> inAppUpdateLauncher;
    private InstallStateUpdatedListener inAppUpdateListener;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // 0. System launch splash is only a plain background (see styles.xml); dismiss it on the first frame
        //    and show the full Hasana splash below instead.
        SplashScreen.installSplashScreen(this);

        initInAppUpdateSupport();

        super.onCreate(savedInstanceState);

        // 1-3. True edge-to-edge on every Android version with transparent system bars and light (white) icons,
        //      via the supported androidx API (the old setStatusBarColor / setNavigationBarColor calls are
        //      deprecated since Android 15 and flagged by Play Console).
        EdgeToEdge.enable(
            this,
            SystemBarStyle.dark(Color.TRANSPARENT),
            SystemBarStyle.dark(Color.TRANSPARENT)
        );

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);

        // 4. Dynamic Screen Fit Insets Listener
        View decorView = window.getDecorView();
        ViewCompat.setOnApplyWindowInsetsListener(decorView, (v, insets) -> {
            Insets systemBars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            boolean keyboardVisible = insets.isVisible(WindowInsetsCompat.Type.ime());
            lastSystemBars = systemBars;
            padSplashOverlay();

            // The native decorView never gets padding bars (fixes the double-gap issue); only the keyboard
            // pushes the WebView up so focused inputs stay visible.
            v.setPadding(0, 0, 0, keyboardVisible ? ime.bottom : 0);

            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) {
                density = 1.0f;
            }

            int topPx = clampInset(Math.round(systemBars.top / density), MAX_TOP_INSET_DP);
            int bottomPx = keyboardVisible ? 0 : clampInset(Math.round(systemBars.bottom / density), MAX_BOTTOM_INSET_DP);
            int leftPx = clampInset(Math.round(systemBars.left / density), MAX_SIDE_INSET_DP);
            int rightPx = clampInset(Math.round(systemBars.right / density), MAX_SIDE_INSET_DP);

            applyInsetsToWeb(topPx, bottomPx, leftPx, rightPx);

            // Hand the WebView zeroed system-bar insets: the page already pads itself with the values injected
            // above, so a newer Chromium WebView must not add its own safe-area / padding on top of them
            // (that is what produced the extra header / footer gap on some devices and after screen off/on).
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout(),
                    Insets.of(0, 0, 0, 0)
                )
                .build();
        });

        // 5. Full launch splash (same as the web splash) on top of the WebView until the page is visible
        showSplashOverlay();

        // 6. Re-inject insets whenever a page or SPA route loads
        if (getBridge() != null) {
            if (getBridge().getWebView() != null) {
                getBridge().getWebView().addJavascriptInterface(new HasanaNativeBridge(), "HasanaNative");
            }
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageCommitVisible(WebView view, String url) {
                    super.onPageCommitVisible(view, url);
                    forceRefreshInsets();
                    // The page starts with the identical HTML splash, so the hand-off is seamless
                    hideSplashOverlay(150);
                }

                @Override
                public void onPageLoaded(WebView view) {
                    super.onPageLoaded(view);
                    forceRefreshInsets();
                    notifyWebNetworkContextChanged();
                }
            });
        }

        // 7. Watch timezone & network transitions so travel (e.g. SIM roaming / country switch) updates location automatically
        startNetworkAndTimezoneWatchers();
    }

    @Override
    public void onResume() {
        super.onResume();
        // Screen off/on or returning from another app: the system bars may have been reported differently
        // while locked, so push the real insets to the page again.
        forceRefreshInsets();
        notifyWebNetworkContextChanged();
        if (compassRequested) {
            registerCompassSensors();
        }
        checkPendingInAppUpdateOnResume();
    }

    @Override
    public void onPause() {
        unregisterCompassSensors();
        super.onPause();
    }

    @Override
    public void onDestroy() {
        compassRequested = false;
        unregisterCompassSensors();
        stopNetworkAndTimezoneWatchers();
        if (appUpdateManager != null && inAppUpdateListener != null) {
            try {
                appUpdateManager.unregisterListener(inAppUpdateListener);
            } catch (Exception ignored) {}
        }
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            forceRefreshInsets();
        }
    }

    private static int clampInset(int valueDp, int maxDp) {
        if (valueDp < 0) {
            return 0;
        }
        return Math.min(valueDp, maxDp);
    }

    private void showSplashOverlay() {
        ViewGroup content = findViewById(android.R.id.content);
        if (content == null) {
            return;
        }
        View overlay = getLayoutInflater().inflate(R.layout.splash_overlay, content, false);
        splashOverlay = overlay;
        content.addView(overlay);

        // Same radial gradient as .hs-splash-screen: ellipse at 50% 30%, #0c5c46 -> #07382a (60%) -> #041c14
        ShapeDrawable background = new ShapeDrawable(new RectShape());
        background.setShaderFactory(new ShapeDrawable.ShaderFactory() {
            @Override
            public Shader resize(int width, int height) {
                // CSS farthest-corner ellipse: radii = distance to the corner * sqrt(2) on each axis
                float cx = width * 0.5f;
                float cy = height * 0.3f;
                RadialGradient gradient = new RadialGradient(
                    0, 0, 1f,
                    new int[] { 0xFF0C5C46, 0xFF07382A, 0xFF041C14 },
                    new float[] { 0f, 0.6f, 1f },
                    Shader.TileMode.CLAMP
                );
                Matrix matrix = new Matrix();
                matrix.setScale(Math.max(1f, cx * 1.4142f), Math.max(1f, (height - cy) * 1.4142f));
                matrix.postTranslate(cx, cy);
                gradient.setLocalMatrix(matrix);
                return gradient;
            }
        });
        overlay.setBackground(background);

        // Round the logo to its background shape so its square corners don't cover the gold frame
        // (set here because the android:clipToOutline XML attribute needs Android 12)
        overlay.findViewById(R.id.splash_logo_image).setClipToOutline(true);

        TextView title = overlay.findViewById(R.id.splash_title);
        View logo = overlay.findViewById(R.id.splash_logo);
        View glow = overlay.findViewById(R.id.splash_glow);
        View loader = overlay.findViewById(R.id.splash_loader);
        View bar = overlay.findViewById(R.id.splash_bar);

        // The parents don't clip their children (the logo glow needs that), so the track has to cut off
        // the sliding bar itself, like overflow: hidden on .hs-splash-loader
        loader.setClipToOutline(true);

        title.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
            // Gold gradient title text (white -> #f6dc8f -> #dfab3b)
            title.getPaint().setShader(new LinearGradient(
                0, 0, 0, title.getHeight(),
                new int[] { Color.WHITE, Color.WHITE, 0xFFF6DC8F, 0xFFDFAB3B },
                new float[] { 0f, 0.25f, 0.65f, 1f },
                Shader.TileMode.CLAMP
            ));
            title.invalidate();
        });

        // Keep the splash content clear of the status / navigation bars (like the web safe-area padding).
        // The decorView listener hands children zeroed insets, so the overlay is padded from the raw values.
        splashBasePadTop = overlay.getPaddingTop();
        splashBasePadBottom = overlay.getPaddingBottom();
        padSplashOverlay();

        // Logo glow pulse and indeterminate gold loader bar
        ObjectAnimator pulseX = ObjectAnimator.ofFloat(logo, View.SCALE_X, 0.98f, 1.02f);
        ObjectAnimator pulseY = ObjectAnimator.ofFloat(logo, View.SCALE_Y, 0.98f, 1.02f);
        ObjectAnimator glowAlpha = ObjectAnimator.ofFloat(glow, View.ALPHA, 0.55f, 1f);
        for (ObjectAnimator a : new ObjectAnimator[] { pulseX, pulseY, glowAlpha }) {
            a.setDuration(2400);
            a.setRepeatMode(ValueAnimator.REVERSE);
            a.setRepeatCount(ValueAnimator.INFINITE);
            a.setInterpolator(new AccelerateDecelerateInterpolator());
            a.start();
        }
        loader.post(() -> {
            ObjectAnimator slide = ObjectAnimator.ofFloat(bar, View.TRANSLATION_X, -bar.getWidth(), bar.getWidth() * 3f);
            slide.setDuration(1400);
            slide.setRepeatCount(ValueAnimator.INFINITE);
            slide.setInterpolator(new AccelerateDecelerateInterpolator());
            slide.start();
        });

        // Never block the app if the page never reports itself visible
        hideSplashOverlay(10000);
    }

    private int splashBasePadTop = 0;
    private int splashBasePadBottom = 0;

    private void padSplashOverlay() {
        View overlay = splashOverlay;
        if (overlay == null) {
            return;
        }
        overlay.setPadding(
            overlay.getPaddingLeft(),
            splashBasePadTop + lastSystemBars.top,
            overlay.getPaddingRight(),
            splashBasePadBottom + lastSystemBars.bottom
        );
    }

    private void hideSplashOverlay(long delayMs) {
        splashHandler.postDelayed(() -> {
            View overlay = splashOverlay;
            if (overlay == null) {
                return;
            }
            splashOverlay = null;
            splashHandler.removeCallbacksAndMessages(null);
            overlay.animate().alpha(0f).setDuration(300).withEndAction(() -> {
                if (overlay.getParent() instanceof ViewGroup) {
                    ((ViewGroup) overlay.getParent()).removeView(overlay);
                }
            }).start();
        }, delayMs);
    }

    private void forceRefreshInsets() {
        lastTopPx = -1;
        lastBottomPx = -1;
        lastLeftPx = -1;
        lastRightPx = -1;
        runOnUiThread(() -> {
            if (getWindow() != null && getWindow().getDecorView() != null) {
                getWindow().getDecorView().requestApplyInsets();
            }
        });
    }

    private void applyInsetsToWeb(int topPx, int bottomPx, int leftPx, int rightPx) {
        if (topPx == lastTopPx && bottomPx == lastBottomPx && leftPx == lastLeftPx && rightPx == lastRightPx) {
            return;
        }
        lastTopPx = topPx;
        lastBottomPx = bottomPx;
        lastLeftPx = leftPx;
        lastRightPx = rightPx;

        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                WebView webView = getBridge().getWebView();
                String js = String.format(
                    Locale.US,
                    "(function() {" +
                    "  var r = document.documentElement;" +
                    "  r.classList.add('has-native-insets');" +
                    "  r.style.setProperty('--safe-area-inset-top', '%dpx');" +
                    "  r.style.setProperty('--safe-area-inset-bottom', '%dpx');" +
                    "  r.style.setProperty('--safe-area-inset-left', '%dpx');" +
                    "  r.style.setProperty('--safe-area-inset-right', '%dpx');" +
                    "})();",
                    topPx, bottomPx, leftPx, rightPx
                );
                webView.evaluateJavascript(js, null);
            }
        });
    }

    private void startNetworkAndTimezoneWatchers() {
        if (networkMonitoringStarted) {
            return;
        }
        networkMonitoringStarted = true;

        timezoneReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                notifyWebNetworkContextChanged();
            }
        };
        try {
            IntentFilter filter = new IntentFilter(Intent.ACTION_TIMEZONE_CHANGED);
            ContextCompat.registerReceiver(this, timezoneReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED);
        } catch (Exception ignored) {
            // Safe fallback on OEM ROMs
        }

        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                networkCallback = new ConnectivityManager.NetworkCallback() {
                    @Override
                    public void onAvailable(@NonNull Network network) {
                        notifyWebNetworkContextChanged();
                    }

                    @Override
                    public void onCapabilitiesChanged(@NonNull Network network, @NonNull NetworkCapabilities caps) {
                        notifyWebNetworkContextChanged();
                    }
                };
                cm.registerDefaultNetworkCallback(networkCallback);
            }
        } catch (Exception ignored) {
            // Ignore if network callback unsupported
        }
    }

    private void stopNetworkAndTimezoneWatchers() {
        if (timezoneReceiver != null) {
            try {
                unregisterReceiver(timezoneReceiver);
            } catch (Exception ignored) {}
            timezoneReceiver = null;
        }
        if (networkCallback != null) {
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm != null) {
                    cm.unregisterNetworkCallback(networkCallback);
                }
            } catch (Exception ignored) {}
            networkCallback = null;
        }
        networkMonitoringStarted = false;
    }

    private void notifyWebNetworkContextChanged() {
        final String payloadJson = buildNetworkContextJson();
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                String js = "window.dispatchEvent(new CustomEvent('hasana-native-network-changed', { detail: " + payloadJson + " }));";
                getBridge().getWebView().evaluateJavascript(js, null);
            }
        });
    }

    private String buildNetworkContextJson() {
        JSONObject obj = new JSONObject();
        try {
            String networkCountryIso = "";
            String simCountryIso = "";
            String networkOperator = "";
            String networkOperatorName = "";

            TelephonyManager tm = (TelephonyManager) getSystemService(Context.TELEPHONY_SERVICE);
            if (tm != null) {
                try {
                    String iso = tm.getNetworkCountryIso();
                    if (iso != null) networkCountryIso = iso.trim().toLowerCase(Locale.US);
                } catch (Exception ignored) {}

                // Multi-SIM Android 11+: inspect slots 0 and 1 if primary network ISO is empty
                if (networkCountryIso.isEmpty() && android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
                    for (int slot = 0; slot <= 1; slot++) {
                        try {
                            String slotIso = tm.getNetworkCountryIso(slot);
                            if (slotIso != null && !slotIso.trim().isEmpty()) {
                                networkCountryIso = slotIso.trim().toLowerCase(Locale.US);
                                break;
                            }
                        } catch (Exception ignored) {}
                    }
                }

                try {
                    String simIso = tm.getSimCountryIso();
                    if (simIso != null) simCountryIso = simIso.trim().toLowerCase(Locale.US);
                } catch (Exception ignored) {}

                try {
                    String op = tm.getNetworkOperator();
                    if (op != null) networkOperator = op.trim();
                } catch (Exception ignored) {}

                try {
                    String opName = tm.getNetworkOperatorName();
                    if (opName != null) networkOperatorName = opName.trim();
                } catch (Exception ignored) {}
            }

            TimeZone tz = TimeZone.getDefault();
            String ianaTimezone = tz.getID();
            int offsetMinutes = tz.getOffset(System.currentTimeMillis()) / 60000;

            boolean hasNetwork = false;
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm != null && cm.getActiveNetwork() != null) {
                    NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
                    hasNetwork = caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
                }
            } catch (Exception ignored) {}

            boolean hasLocationPermission =
                ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                    || ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;

            obj.put("networkCountryIso", networkCountryIso);
            obj.put("simCountryIso", simCountryIso);
            obj.put("networkOperator", networkOperator);
            obj.put("networkOperatorName", networkOperatorName);
            obj.put("ianaTimezone", ianaTimezone);
            obj.put("offsetMinutes", offsetMinutes);
            obj.put("hasNetwork", hasNetwork);
            obj.put("hasLocationPermission", hasLocationPermission);

            if (hasLocationPermission) {
                try {
                    LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
                    if (lm != null) {
                        Location best = null;
                        for (String provider : new String[] {
                            LocationManager.GPS_PROVIDER,
                            LocationManager.NETWORK_PROVIDER,
                            LocationManager.PASSIVE_PROVIDER
                        }) {
                            try {
                                Location loc = lm.getLastKnownLocation(provider);
                                if (loc != null && (best == null || loc.getTime() > best.getTime())) {
                                    best = loc;
                                }
                            } catch (SecurityException | IllegalArgumentException ignored) {}
                        }
                        if (best != null) {
                            obj.put("lastKnownLat", best.getLatitude());
                            obj.put("lastKnownLng", best.getLongitude());
                            obj.put("lastKnownAccuracy", best.getAccuracy());
                            obj.put("lastKnownTime", best.getTime());
                        }
                    }
                } catch (Exception ignored) {}
            }
        } catch (Exception ignored) {}
        return obj.toString();
    }

    private void registerCompassSensors() {
        if (sensorManager == null) {
            sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        }
        if (sensorManager == null) {
            return;
        }
        unregisterCompassSensors();

        try {
            GeomagneticField geoField = new GeomagneticField(
                (float) compassLat,
                (float) compassLng,
                0f,
                System.currentTimeMillis()
            );
            compassDeclination = geoField.getDeclination();
        } catch (Exception ignored) {
            compassDeclination = 0f;
        }

        Sensor rotSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        Sensor accelSensor = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        Sensor magSensor = sensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);

        if (rotSensor == null && (accelSensor == null || magSensor == null)) {
            runOnUiThread(() -> {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('hasana-native-compass', { detail: { available: false } }));",
                        null
                    );
                }
            });
            return;
        }

        compassListener = new SensorEventListener() {
            @Override
            public void onSensorChanged(SensorEvent event) {
                boolean ready = false;
                if (event.sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
                    SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values);
                    ready = true;
                } else if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
                    System.arraycopy(event.values, 0, accelData, 0, Math.min(3, event.values.length));
                    hasAccelData = true;
                    if (hasMagnetData) {
                        ready = SensorManager.getRotationMatrix(rotationMatrix, null, accelData, magnetData);
                    }
                } else if (event.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) {
                    System.arraycopy(event.values, 0, magnetData, 0, Math.min(3, event.values.length));
                    hasMagnetData = true;
                    if (hasAccelData) {
                        ready = SensorManager.getRotationMatrix(rotationMatrix, null, accelData, magnetData);
                    }
                }

                if (!ready) {
                    return;
                }

                long now = System.currentTimeMillis();
                if (now - lastCompassEmitMs < 33L) {
                    return;
                }
                lastCompassEmitMs = now;

                // Tilt-compensated projection: works smoothly both flat on a table and tilted at a comfortable reading angle.
                double magDeg;
                boolean isFlat = Math.abs(rotationMatrix[8]) > 0.35f;
                if (isFlat) {
                    magDeg = Math.toDegrees(Math.atan2(rotationMatrix[1], rotationMatrix[4]));
                } else {
                    magDeg = Math.toDegrees(Math.atan2(-rotationMatrix[2], -rotationMatrix[5]));
                }
                double magneticHeading = (magDeg + 360.0) % 360.0;
                double trueHeading = (magneticHeading + compassDeclination + 360.0) % 360.0;

                String js = String.format(
                    Locale.US,
                    "window.dispatchEvent(new CustomEvent('hasana-native-compass', { detail: { available: true, heading: %.2f, magneticHeading: %.2f, declination: %.2f, accuracy: %d } }));",
                    trueHeading,
                    magneticHeading,
                    compassDeclination,
                    lastCompassAccuracy
                );
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().evaluateJavascript(js, null);
                }
            }

            @Override
            public void onAccuracyChanged(Sensor sensor, int accuracy) {
                if (sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD || sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
                    lastCompassAccuracy = accuracy;
                }
            }
        };

        if (rotSensor != null) {
            sensorManager.registerListener(compassListener, rotSensor, SensorManager.SENSOR_DELAY_UI);
        } else {
            sensorManager.registerListener(compassListener, accelSensor, SensorManager.SENSOR_DELAY_UI);
            sensorManager.registerListener(compassListener, magSensor, SensorManager.SENSOR_DELAY_UI);
        }
    }

    private void unregisterCompassSensors() {
        if (sensorManager != null && compassListener != null) {
            try {
                sensorManager.unregisterListener(compassListener);
            } catch (Exception ignored) {}
            compassListener = null;
        }
        hasAccelData = false;
        hasMagnetData = false;
    }

    private void initInAppUpdateSupport() {
        inAppUpdateLauncher = registerForActivityResult(
            new ActivityResultContracts.StartIntentSenderForResult(),
            result -> {
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("event", "flowResult");
                    obj.put("resultCode", result.getResultCode());
                    emitInAppUpdateEvent(obj);
                } catch (Exception ignored) {}
            }
        );

        try {
            appUpdateManager = AppUpdateManagerFactory.create(this);
            inAppUpdateListener = state -> {
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("event", "installState");
                    obj.put("status", state.installStatus());
                    obj.put("bytesDownloaded", state.bytesDownloaded());
                    obj.put("totalBytesToDownload", state.totalBytesToDownload());
                    obj.put("errorCode", state.installErrorCode());
                    emitInAppUpdateEvent(obj);
                } catch (Exception ignored) {}
            };
            appUpdateManager.registerListener(inAppUpdateListener);
        } catch (Exception ignored) {
            appUpdateManager = null;
        }
    }

    private void emitInAppUpdateEvent(JSONObject payload) {
        final String json = payload.toString();
        runOnUiThread(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                String js = "window.dispatchEvent(new CustomEvent('hasana-inapp-update', { detail: " + json + " }));";
                getBridge().getWebView().evaluateJavascript(js, null);
            }
        });
    }

    private void emitInAppUpdateInfo(AppUpdateInfo info) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("event", "info");
            boolean available = info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                || info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS;
            obj.put("available", available);
            obj.put("inProgress", info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS);
            obj.put("availableVersionCode", info.availableVersionCode());
            obj.put("immediateAllowed", info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE));
            obj.put("flexibleAllowed", info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE));
            obj.put("installStatus", info.installStatus());
            emitInAppUpdateEvent(obj);
        } catch (Exception ignored) {}
    }

    private void checkPendingInAppUpdateOnResume() {
        if (appUpdateManager == null) {
            return;
        }
        try {
            appUpdateManager.getAppUpdateInfo().addOnSuccessListener(info -> {
                emitInAppUpdateInfo(info);
                if (info.installStatus() == InstallStatus.DOWNLOADED) {
                    try {
                        JSONObject obj = new JSONObject();
                        obj.put("event", "installState");
                        obj.put("status", InstallStatus.DOWNLOADED);
                        emitInAppUpdateEvent(obj);
                    } catch (Exception ignored) {}
                } else if (info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS
                    && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)
                    && inAppUpdateLauncher != null) {
                    try {
                        appUpdateManager.startUpdateFlowForResult(
                            info,
                            inAppUpdateLauncher,
                            AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build()
                        );
                    } catch (Exception ignored) {}
                }
            });
        } catch (Exception ignored) {}
    }

    private final class HasanaNativeBridge {
        @JavascriptInterface
        public String getNetworkContext() {
            return buildNetworkContextJson();
        }

        @JavascriptInterface
        public void startCompass(double lat, double lng) {
            compassLat = lat;
            compassLng = lng;
            compassRequested = true;
            runOnUiThread(() -> registerCompassSensors());
        }

        @JavascriptInterface
        public void stopCompass() {
            compassRequested = false;
            runOnUiThread(() -> unregisterCompassSensors());
        }

        @JavascriptInterface
        public void checkInAppUpdate() {
            if (appUpdateManager == null) {
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("event", "unavailable");
                    obj.put("reason", "manager-null");
                    emitInAppUpdateEvent(obj);
                } catch (Exception ignored) {}
                return;
            }
            appUpdateManager.getAppUpdateInfo()
                .addOnSuccessListener(this::handleInfoSuccess)
                .addOnFailureListener(err -> {
                    try {
                        JSONObject obj = new JSONObject();
                        obj.put("event", "unavailable");
                        obj.put("reason", err != null ? err.getMessage() : "check-failed");
                        emitInAppUpdateEvent(obj);
                    } catch (Exception ignored) {}
                });
        }

        private void handleInfoSuccess(AppUpdateInfo info) {
            emitInAppUpdateInfo(info);
        }

        @JavascriptInterface
        public void startInAppUpdate(String mode) {
            if (appUpdateManager == null || inAppUpdateLauncher == null) {
                try {
                    JSONObject obj = new JSONObject();
                    obj.put("event", "unavailable");
                    obj.put("reason", "unsupported");
                    emitInAppUpdateEvent(obj);
                } catch (Exception ignored) {}
                return;
            }
            final boolean preferFlexible = "flexible".equalsIgnoreCase(mode);
            appUpdateManager.getAppUpdateInfo()
                .addOnSuccessListener(info -> {
                    boolean canImmediate = info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE);
                    boolean canFlexible = info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE);
                    boolean available = info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                        || info.updateAvailability() == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS;

                    if (info.installStatus() == InstallStatus.DOWNLOADED) {
                        appUpdateManager.completeUpdate();
                        return;
                    }

                    if (available && (canImmediate || canFlexible)) {
                        int chosenType = preferFlexible
                            ? (canFlexible ? AppUpdateType.FLEXIBLE : AppUpdateType.IMMEDIATE)
                            : (canImmediate ? AppUpdateType.IMMEDIATE : AppUpdateType.FLEXIBLE);
                        runOnUiThread(() -> {
                            try {
                                appUpdateManager.startUpdateFlowForResult(
                                    info,
                                    inAppUpdateLauncher,
                                    AppUpdateOptions.newBuilder(chosenType).build()
                                );
                            } catch (Exception ex) {
                                try {
                                    JSONObject obj = new JSONObject();
                                    obj.put("event", "unavailable");
                                    obj.put("reason", ex.getMessage());
                                    emitInAppUpdateEvent(obj);
                                } catch (Exception ignored) {}
                            }
                        });
                    } else {
                        try {
                            JSONObject obj = new JSONObject();
                            obj.put("event", "unavailable");
                            obj.put("reason", "not-available-on-play");
                            emitInAppUpdateEvent(obj);
                        } catch (Exception ignored) {}
                    }
                })
                .addOnFailureListener(err -> {
                    try {
                        JSONObject obj = new JSONObject();
                        obj.put("event", "unavailable");
                        obj.put("reason", err != null ? err.getMessage() : "play-query-failed");
                        emitInAppUpdateEvent(obj);
                    } catch (Exception ignored) {}
                });
        }

        @JavascriptInterface
        public void completeInAppUpdate() {
            if (appUpdateManager != null) {
                runOnUiThread(() -> appUpdateManager.completeUpdate());
            }
        }
    }
}
