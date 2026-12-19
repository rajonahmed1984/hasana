import { App as CapApp } from '@capacitor/app';
import { isNative } from '../native';
import { showNativeNotificationNow } from './nativeNotifications';

const DISMISS_KEY = 'hasana-update-dismissed';
const NOTIFIED_KEY = 'hasana-update-notified-version';
const REMIND_AFTER_MS = 24 * 60 * 60 * 1000; // Remind after 24 hours if dismissed
const CHECK_INTERVAL_MS = 60 * 60 * 1000; // Check hourly
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.apptimatic.hasana';
const PLAY_MARKET_URL = 'market://details?id=com.apptimatic.hasana';

// Android Play Core InstallStatus constants
const INSTALL_STATUS_DOWNLOADING = 2;
const INSTALL_STATUS_INSTALLING = 3;
const INSTALL_STATUS_DOWNLOADED = 11;

let lastCheck = 0;
let prompting = false;
let currentUpdateInfo = null;
let nativeBridgeListening = false;
const listeners = new Set();

export const subscribeToUpdateState = (callback) => {
    listeners.add(callback);
    callback(currentUpdateInfo);
    return () => listeners.delete(callback);
};

const notifyListeners = (info) => {
    currentUpdateInfo = info;
    listeners.forEach((cb) => {
        try { cb(info); } catch {}
    });
};

const mergeUpdateState = (patch) => {
    const base = currentUpdateInfo || {
        hasUpdate: true,
        storeUrl: PLAY_STORE_URL,
    };
    notifyListeners({ ...base, ...patch });
};

export const compareVersions = (v1, v2) => {
    if (!v1 || !v2) return 0;
    const clean1 = (v1 + '').replace(/[^0-9.]/g, '').split('.').map((n) => parseInt(n, 10) || 0);
    const clean2 = (v2 + '').replace(/[^0-9.]/g, '').split('.').map((n) => parseInt(n, 10) || 0);
    const len = Math.max(clean1.length, clean2.length);
    for (let i = 0; i < len; i++) {
        const num1 = clean1[i] || 0;
        const num2 = clean2[i] || 0;
        if (num1 > num2) return 1;
        if (num1 < num2) return -1;
    }
    return 0;
};

const triggerOsUpdateNotification = (versionLabel) => {
    try {
        const key = String(versionLabel || 'new');
        const lastNotified = localStorage.getItem(NOTIFIED_KEY);
        if (lastNotified !== key) {
            localStorage.setItem(NOTIFIED_KEY, key);
            showNativeNotificationNow(
                'হাসানা অ্যাপের নতুন আপডেট এসেছে 🎉',
                `নতুন ভার্সন (${key}) তৈরি আছে। ট্যাপ করে সরাসরি অ্যাপের ভেতর থেকেই আপডেট শুরু করুন।`,
                '/?action=inapp-update'
            );
        }
    } catch {}
};

const ensureNativeBridgeListener = () => {
    if (typeof window === 'undefined' || nativeBridgeListening) return;
    nativeBridgeListening = true;

    window.addEventListener('hasana-inapp-update', (e) => {
        const d = e?.detail;
        if (!d) return;

        if (d.event === 'info' && d.available) {
            const label = currentUpdateInfo?.latestVersion || (d.availableVersionCode ? `Build ${d.availableVersionCode}` : 'নতুন');
            mergeUpdateState({
                hasUpdate: true,
                nativePlayAvailable: true,
                availableVersionCode: d.availableVersionCode || currentUpdateInfo?.latestBuild,
                downloadStatus: d.installStatus === INSTALL_STATUS_DOWNLOADED ? 'downloaded' : currentUpdateInfo?.downloadStatus,
            });
            triggerOsUpdateNotification(label);
        } else if (d.event === 'installState') {
            if (d.status === INSTALL_STATUS_DOWNLOADING) {
                const total = Number(d.totalBytesToDownload || 0);
                const bytes = Number(d.bytesDownloaded || 0);
                const progressPct = total > 0 ? Math.min(100, Math.round((bytes / total) * 100)) : 0;
                mergeUpdateState({
                    hasUpdate: true,
                    downloadStatus: 'downloading',
                    progressPct,
                });
            } else if (d.status === INSTALL_STATUS_INSTALLING) {
                mergeUpdateState({
                    hasUpdate: true,
                    downloadStatus: 'installing',
                    progressPct: 100,
                });
            } else if (d.status === INSTALL_STATUS_DOWNLOADED) {
                mergeUpdateState({
                    hasUpdate: true,
                    downloadStatus: 'downloaded',
                    progressPct: 100,
                });
            }
        }
    });
};

const openPlayStoreExternalFallback = (url) => {
    const webUrl = url || PLAY_STORE_URL;
    if (isNative()) {
        // Prefer launching the native Play Store app directly instead of browser
        window.location.href = PLAY_MARKET_URL;
        setTimeout(() => {
            if (document.visibilityState === 'visible') {
                window.location.href = webUrl;
            }
        }, 1200);
        return;
    }
    window.location.href = webUrl;
};

/**
 * Complete and restart to install a downloaded flexible in-app update.
 */
export const completeAppUpdate = () => {
    try {
        window.HasanaNative?.completeInAppUpdate?.();
    } catch {}
};

/**
 * Start native Google Play In-App Update right inside the app (like Play games/apps).
 * Falls back cleanly to Play Store only when Google Play In-App Update is unavailable (e.g. sideloaded APK).
 */
export const startAppUpdate = (url, mode = 'immediate') => {
    ensureNativeBridgeListener();

    if (currentUpdateInfo?.downloadStatus === 'downloaded') {
        completeAppUpdate();
        return Promise.resolve({ started: true, method: 'complete-downloaded' });
    }

    if (isNative() && typeof window !== 'undefined' && window.HasanaNative?.startInAppUpdate) {
        return new Promise((resolve) => {
            let settled = false;
            const cleanup = () => {
                window.removeEventListener('hasana-inapp-update', onEvent);
                clearTimeout(timer);
            };
            const finish = (res) => {
                if (settled) return;
                settled = true;
                cleanup();
                resolve(res);
            };
            const onEvent = (e) => {
                const d = e?.detail;
                if (!d) return;
                if (d.event === 'unavailable') {
                    openPlayStoreExternalFallback(url);
                    finish({ started: false, method: 'fallback-store', reason: d.reason });
                } else if (d.event === 'installState' || d.event === 'flowResult') {
                    finish({ started: true, method: 'play-in-app-update', detail: d });
                }
            };
            const timer = setTimeout(() => {
                finish({ started: true, method: 'play-in-app-update-launched' });
            }, 3500);

            window.addEventListener('hasana-inapp-update', onEvent);
            try {
                window.HasanaNative.startInAppUpdate(mode);
            } catch {
                openPlayStoreExternalFallback(url);
                finish({ started: false, method: 'fallback-store' });
            }
        });
    }

    openPlayStoreExternalFallback(url);
    return Promise.resolve({ started: false, method: 'external-store' });
};

export const openPlayStore = (url) => startAppUpdate(url, 'immediate');

const wasDismissedRecently = (buildOrVer) => {
    try {
        const saved = JSON.parse(localStorage.getItem(DISMISS_KEY) || 'null');
        return saved && (saved.key === buildOrVer) && Date.now() - saved.at < REMIND_AFTER_MS;
    } catch {
        return false;
    }
};

const queryNativePlayAvailability = () => {
    if (!isNative() || typeof window === 'undefined' || !window.HasanaNative?.checkInAppUpdate) {
        return Promise.resolve(null);
    }
    return new Promise((resolve) => {
        let done = false;
        const cleanup = () => {
            window.removeEventListener('hasana-inapp-update', onEvent);
            clearTimeout(timer);
        };
        const finish = (val) => {
            if (done) return;
            done = true;
            cleanup();
            resolve(val);
        };
        const onEvent = (e) => {
            const d = e?.detail;
            if (!d) return;
            if (d.event === 'info') finish(d);
            else if (d.event === 'unavailable') finish(null);
        };
        const timer = setTimeout(() => finish(null), 2500);
        window.addEventListener('hasana-inapp-update', onEvent);
        try {
            window.HasanaNative.checkInAppUpdate();
        } catch {
            finish(null);
        }
    });
};

/**
 * Compare installed version/build against both Google Play In-App Update API and server /api/app/version.
 * ONLY runs on native Android app.
 */
export const checkForAppUpdate = async (modal = null, { force = false, silent = false } = {}) => {
    if (!isNative()) {
        notifyListeners(null);
        return { status: 'web-platform-no-update' };
    }

    ensureNativeBridgeListener();

    if (prompting) return { status: 'prompting' };
    if (!force && Date.now() - lastCheck < CHECK_INTERVAL_MS) {
        return { status: 'throttled', info: currentUpdateInfo };
    }
    lastCheck = Date.now();

    try {
        let installedBuild = 1;
        let installedVersion = '1.0';

        try {
            const info = await CapApp.getInfo();
            if (info?.build) installedBuild = parseInt(info.build, 10) || installedBuild;
            if (info?.version) installedVersion = info.version || installedVersion;
        } catch (e) {
            console.warn('[AppUpdate] Failed getting CapApp info:', e);
        }

        const [playInfo, apiRes] = await Promise.all([
            queryNativePlayAvailability(),
            fetch('/api/app/version', { headers: { Accept: 'application/json' }, cache: 'no-store' })
                .then((r) => (r.ok ? r.json() : null))
                .catch(() => null),
        ]);

        const latest = apiRes || {};
        const isPlayAvailable = Boolean(playInfo?.available);
        const isBuildOutdated = Boolean(latest.latest_build && installedBuild > 0 && installedBuild < latest.latest_build);
        const isVersionOutdated = Boolean(latest.latest_version && compareVersions(installedVersion, latest.latest_version) < 0);
        const hasUpdate = isPlayAvailable || isBuildOutdated || isVersionOutdated;

        const latestVersionLabel = latest.latest_version
            || (playInfo?.availableVersionCode ? `Build ${playInfo.availableVersionCode}` : installedVersion);

        const updateDetails = {
            hasUpdate,
            installedVersion,
            installedBuild,
            latestVersion: latestVersionLabel,
            latestBuild: playInfo?.availableVersionCode || latest.latest_build,
            minBuild: latest.min_build,
            message: latest.message,
            storeUrl: latest.store_url || PLAY_STORE_URL,
            isRequired: Boolean(installedBuild > 0 && latest.min_build && installedBuild < latest.min_build),
            nativePlayAvailable: isPlayAvailable,
            downloadStatus: playInfo?.installStatus === INSTALL_STATUS_DOWNLOADED ? 'downloaded' : undefined,
        };

        notifyListeners(hasUpdate ? updateDetails : null);

        if (!hasUpdate) {
            return { status: 'up-to-date', installedVersion };
        }

        triggerOsUpdateNotification(updateDetails.latestVersion);

        if (silent || !modal) {
            return { status: 'update-available', details: updateDetails };
        }

        // If Play In-App Update API is directly ready and this is an explicit or required update, launch native sheet immediately!
        if (isPlayAvailable && (updateDetails.isRequired || force)) {
            await startAppUpdate(updateDetails.storeUrl, updateDetails.isRequired ? 'immediate' : 'flexible');
            return { status: 'prompted-native', details: updateDetails };
        }

        const dismissId = `${updateDetails.latestVersion}-${updateDetails.latestBuild}`;
        if (!force && wasDismissedRecently(dismissId) && !updateDetails.isRequired) {
            return { status: 'dismissed', details: updateDetails };
        }

        prompting = true;
        const displayMessage = [
            latest.message,
            `আপনার ভার্সন: v${installedVersion} ➔ নতুন ভার্সন: v${updateDetails.latestVersion}`,
        ].filter(Boolean).join('\n\n');

        if (updateDetails.isRequired) {
            await modal.alert({
                title: 'আপডেট করা আবশ্যক',
                arabic: 'تَحْدِيثٌ جَدِيد',
                message: `${displayMessage}\n\nঅ্যাপটি ব্যবহার চালিয়ে যেতে নতুন ভার্সনে আপডেট করুন।`,
                iconType: 'bell',
                buttonText: 'এখনই আপডেট করুন',
                dismissible: false,
            });
            await startAppUpdate(updateDetails.storeUrl, 'immediate');
        } else {
            const confirmed = await modal.confirm({
                title: 'নতুন ভার্সন এসেছে 🎉',
                arabic: 'تَحْدِيثٌ جَدِيد',
                message: displayMessage,
                iconType: 'bell',
                confirmText: 'এখনই আপডেট করুন',
                cancelText: 'পরে',
                variant: 'primary',
            });

            if (confirmed) {
                await startAppUpdate(updateDetails.storeUrl, isPlayAvailable ? 'flexible' : 'immediate');
            } else {
                localStorage.setItem(DISMISS_KEY, JSON.stringify({ key: dismissId, at: Date.now() }));
            }
        }

        return { status: 'prompted', details: updateDetails };
    } catch (err) {
        console.warn('[AppUpdate] Version check error:', err);
        return { status: 'error', error: err };
    } finally {
        prompting = false;
    }
};

let initialized = false;

/**
 * Initializes automatic background version & Play In-App Update checks.
 * ONLY executes on native Android app.
 */
export const initAppUpdateChecks = (modal) => {
    if (!isNative() || initialized) return;
    initialized = true;

    ensureNativeBridgeListener();

    setTimeout(() => {
        checkForAppUpdate(modal);
    }, 3000);

    CapApp.addListener('resume', () => {
        checkForAppUpdate(modal);
    });
};
