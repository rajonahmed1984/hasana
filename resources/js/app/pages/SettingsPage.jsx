import React, { useState, useEffect } from 'react';
import { Moon, Sun, Clock, ShieldCheck, RefreshCw, ExternalLink, Bell, BellRing, BellOff, Check, Send, Sparkles, BookOpen, Volume2, MapPin, Navigation, Radio } from 'lucide-react';
import { Layout } from '../components/Layout';
import { PageHero } from '../components/PageHero';
import { OfflineDownloadsCard } from '../components/OfflineDownloadsCard';
import { LocationPickerModal, getLocationSourceBadge } from '../components/LocationPickerModal';
import { hapticImpact } from '../native';
import { playNotificationSound } from '../services/soundService';
import { resolveAppearance, setThemeMode, subscribeToTheme } from '../services/themeService';
import {
    getLocationMode,
    getNetworkLocationSignal,
    getStoredLocation,
    requestUserLocation,
    setLocationMode,
    toBengaliDigits,
} from '../services/locationService';
import { 
    isPrayerNotificationEnabled, 
    enablePrayerNotifications, 
    disablePrayerNotifications, 
    sendTestPrayerNotification, 
    getPrayerPreferences, 
    getDynamicPrayerSchedule,
    savePrayerPreference, 
    PRAYER_SCHEDULE,
    isDailyAyahNotificationEnabled,
    setDailyAyahNotificationEnabled,
    sendTestDailyAyahNotification,
    requestNotifPermission
} from '../services/prayerNotifications';
import { useModal } from '../context/ModalContext';
import { checkForAppUpdate, completeAppUpdate, startAppUpdate, subscribeToUpdateState } from '../services/appUpdate';
import { App as CapApp } from '@capacitor/app';
import { isNative } from '../native';

export function SettingsPage() {
    const { confirm, alert: customAlert } = useModal();
    const [themeState, setThemeState] = useState(() => resolveAppearance());
    const isDark = themeState.isDark;

    const [notificationsActive, setNotificationsActive] = useState(false);
    const [dailyAyahActive, setDailyAyahActive] = useState(false);
    const [prayerPrefs, setPrayerPrefs] = useState(() => getPrayerPreferences());
    const [isTestingNotification, setIsTestingNotification] = useState(false);
    const [isTestingAyah, setIsTestingAyah] = useState(false);
    const [notificationMsg, setNotificationMsg] = useState(null);
    const [checkingUpdate, setCheckingUpdate] = useState(false);
    const [updateStatusMsg, setUpdateStatusMsg] = useState(null);
    const [installedVer, setInstalledVer] = useState('1.0');
    const [liveUpdateState, setLiveUpdateState] = useState(null);
    const [locationData, setLocationData] = useState(() => getStoredLocation());
    const [locationMode, setLocationModeState] = useState(() => getLocationMode());
    const [locationLoading, setLocationLoading] = useState(false);
    const [locationMsg, setLocationMsg] = useState('');
    const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
    const [dynamicSchedule, setDynamicSchedule] = useState(() => getDynamicPrayerSchedule());

    useEffect(() => {
        const unsubTheme = subscribeToTheme(setThemeState);
        const unsubUpdate = subscribeToUpdateState(setLiveUpdateState);
        setNotificationsActive(isPrayerNotificationEnabled());
        setDailyAyahActive(isDailyAyahNotificationEnabled());
        if (isNative()) {
            CapApp.getInfo().then((info) => setInstalledVer(info.version || '1.0')).catch(() => {});
        }
        const onLocChange = (e) => {
            setLocationData(e?.detail?.location || getStoredLocation());
            setLocationModeState(getLocationMode());
            setDynamicSchedule(e?.detail?.schedule || getDynamicPrayerSchedule());
        };
        window.addEventListener('hasana-location-changed', onLocChange);
        return () => {
            unsubTheme();
            unsubUpdate();
            window.removeEventListener('hasana-location-changed', onLocChange);
        };
    }, []);

    const handleToggleAutoLocation = async () => {
        hapticImpact();
        const nextMode = locationMode === 'auto' ? 'manual' : 'auto';
        setLocationModeState(nextMode);
        setLocationMsg('');
        if (nextMode === 'auto') {
            setLocationLoading(true);
            try {
                const res = await requestUserLocation();
                if (res.success && res.location) {
                    setLocationData(res.location);
                    setDynamicSchedule(res.schedule || getDynamicPrayerSchedule());
                    setLocationMsg(`SIM নেটওয়ার্ক ও GPS সিঙ্ক সম্পন্ন: ${res.location.cityName}`);
                } else if (res.error) {
                    setLocationMsg(res.error);
                }
            } finally {
                setLocationLoading(false);
            }
        } else {
            setLocationMode('manual');
            setLocationMsg('ম্যানুয়াল মোড চালু আছে — শহর পরিবর্তন করতে নিচে ট্যাপ করুন।');
        }
    };

    const handleRefreshLocationNow = async () => {
        hapticImpact();
        setLocationLoading(true);
        setLocationModeState('auto');
        setLocationMsg('');
        try {
            const res = await requestUserLocation();
            if (res.success && res.location) {
                setLocationData(res.location);
                setDynamicSchedule(res.schedule || getDynamicPrayerSchedule());
                setLocationMsg(`লোকেশন ও নোটিফিকেশন আপডেট হয়েছে: ${res.location.cityName}`);
            } else {
                setLocationMsg(res.error || 'লোকেশন আপডেট করা যায়নি।');
            }
        } finally {
            setLocationLoading(false);
        }
    };

    const handleManualUpdateCheck = async () => {
        hapticImpact();
        setCheckingUpdate(true);
        setUpdateStatusMsg(null);
        try {
            if (!isNative()) {
                setUpdateStatusMsg({
                    type: 'up-to-date',
                    text: 'আলহামদুলিল্লাহ! হাসানা ওয়েব সংস্করণ সর্বদা সর্বশেষ আপ-টু-ডেট থাকে।',
                });
                return;
            }
            const res = await checkForAppUpdate(null, { force: true, silent: true });
            if (res.status === 'update-available' && res.details) {
                setUpdateStatusMsg({
                    type: 'available',
                    text: `নতুন সংস্করণ v${res.details.latestVersion} পাওয়া যাচ্ছে!`,
                    storeUrl: res.details.storeUrl,
                });
            } else {
                setUpdateStatusMsg({
                    type: 'up-to-date',
                    text: 'আলহামদুলিল্লাহ! আপনার অ্যাপটি লেটেস্ট সংস্করণে রয়েছে (আপ-টু-ডেট)।',
                });
            }
        } catch {
            setUpdateStatusMsg({
                type: 'error',
                text: 'আপডেট চেক করতে ব্যর্থ হয়েছে। ইন্টারনেট কানেকশন পরীক্ষা করুন।',
            });
        } finally {
            setCheckingUpdate(false);
        }
    };

    const handleSelectTheme = (mode) => {
        hapticImpact();
        setThemeState(setThemeMode(mode));
    };

    const handleToggleNotification = async () => {
        hapticImpact();
        setNotificationMsg(null);
        if (notificationsActive) {
            disablePrayerNotifications();
            setNotificationsActive(false);
            setNotificationMsg('নামাজের নোটিফিকেশন বন্ধ করা হয়েছে।');
        } else {
            const res = await enablePrayerNotifications();
            if (res.success) {
                setNotificationsActive(true);
                setNotificationMsg('আলহামদুলিল্লাহ! নামাজের নোটিফিকেশন সফলভাবে চালু হয়েছে।');
            } else {
                setNotificationMsg(res.error || 'নোটিফিকেশনের অনুমতি প্রদান করা সম্ভব হয়নি।');
            }
        }
    };

    const handleToggleDailyAyah = async () => {
        hapticImpact();
        setNotificationMsg(null);
        if (dailyAyahActive) {
            setDailyAyahNotificationEnabled(false);
            setDailyAyahActive(false);
            setNotificationMsg('প্রতিদিনের আয়াত নোটিফিকেশন বন্ধ করা হয়েছে।');
        } else {
            const res = await requestNotifPermission();
            if (res.success) {
                setDailyAyahNotificationEnabled(true);
                setDailyAyahActive(true);
                setNotificationMsg('আলহামদুলিল্লাহ! প্রতিদিনের আয়াত নোটিফিকেশন চালু হয়েছে।');
            } else {
                setNotificationMsg(res.error || 'নোটিফিকেশনের অনুমতি প্রদান করা সম্ভব হয়নি।');
            }
        }
    };

    const handleTestNotification = async () => {
        hapticImpact();
        setIsTestingNotification(true);
        setNotificationMsg(null);
        const res = await sendTestPrayerNotification();
        setIsTestingNotification(false);
        setNotificationMsg(res.message);
        if (res.success) {
            setNotificationsActive(true);
        }
    };

    const handleTestDailyAyah = async () => {
        hapticImpact();
        setIsTestingAyah(true);
        setNotificationMsg(null);
        const res = await sendTestDailyAyahNotification();
        setIsTestingAyah(false);
        setNotificationMsg(res.message);
        if (res.success) {
            setDailyAyahActive(true);
        }
    };

    const handlePrayerPrefChange = (prayerId) => {
        hapticImpact();
        const updated = !prayerPrefs[prayerId];
        const next = savePrayerPreference(prayerId, updated);
        setPrayerPrefs({ ...next });
    };

    const handleClearStorage = async () => {
        hapticImpact();
        const ok = await confirm({
            title: 'সংরক্ষিত ডাটা রিসেট',
            arabic: 'إِعَادَةُ ضَبْطِ الْبَيَانَاتِ',
            message: 'আপনি কি নিশ্চিত যে সকল সংরক্ষিত বুকমার্ক ও লোকাল ক্যাশ মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা যাবে না।',
            iconType: 'trash',
            confirmText: 'হ্যাঁ, ডাটা মুছুন',
            cancelText: 'বাতিল',
            variant: 'danger',
        });

        if (ok) {
            localStorage.removeItem('hasana-bookmarks');
            localStorage.removeItem('hasana-hadith-bookmarks');
            localStorage.removeItem('hasana-dua-bookmarks');
            await customAlert({
                title: 'ডাটা সফলভাবে পরিষ্কার হয়েছে',
                arabic: 'تَمَّ الْحَذْفُ بِنَجَاح',
                message: 'আপনার সংরক্ষিত সকল বুকমার্ক ও লোকাল ক্যাশ মুছে ফেলা হয়েছে।',
                iconType: 'success',
                buttonText: 'আলহামদুলিল্লাহ, ঠিক আছে',
            });
        }
    };

    return (
        <Layout>
            <PageHero 
                ar="الإعدادات" 
                title="অ্যাপ সেটিংস" 
                sub="আপনার পছন্দ অনুযায়ী অ্যাপের প্রদর্শন ও কার্যকারিতা নিয়ন্ত্রণ করুন" 
            />

            <div className="mx-auto max-w-2xl px-4 py-8 space-y-6">
                {/* Theme Setting */}
                <div className="rounded-2xl bg-card border border-border p-5 shadow-sm space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            {themeState.mode === 'auto'
                                ? <Clock className="w-5 h-5 text-gold" />
                                : isDark
                                  ? <Moon className="w-5 h-5 text-gold" />
                                  : <Sun className="w-5 h-5 text-gold" />}
                        </div>
                        <div>
                            <h3 className="font-bold text-base">অ্যাপের থিম (Appearance)</h3>
                            <p className="text-xs text-muted-foreground">
                                {themeState.mode === 'auto'
                                    ? `সময়ের সাথে স্বয়ংক্রিয় (${themeState.phaseLabel} • সূর্যোদয় ${themeState.sunriseText}, সূর্যাস্ত ${themeState.sunsetText})`
                                    : isDark
                                      ? 'ডার্ক মোড সক্রিয় আছে'
                                      : 'লাইট মোড সক্রিয় আছে'}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        {[
                            { id: 'auto', label: 'সময়ের সাথে', icon: Clock },
                            { id: 'light', label: 'লাইট', icon: Sun },
                            { id: 'dark', label: 'ডার্ক', icon: Moon },
                        ].map((opt) => {
                            const Icon = opt.icon;
                            const active = themeState.mode === opt.id;
                            return (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => handleSelectTheme(opt.id)}
                                    className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold border transition native-press ${
                                        active
                                            ? 'bg-primary text-gold border-primary shadow-sm'
                                            : 'bg-muted/40 text-foreground/80 border-border hover:bg-muted'
                                    }`}
                                >
                                    <Icon className="w-3.5 h-3.5 shrink-0" />
                                    <span>{opt.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Auto Location & SIM/Network Sync Card */}
                {(() => {
                    const sourceMeta = getLocationSourceBadge(locationData?.source);
                    const SourceIcon = sourceMeta.icon;
                    const netSignal = getNetworkLocationSignal();
                    const tzOff = locationData?.timezone ?? -(new Date().getTimezoneOffset() / 60);
                    return (
                        <div className="rounded-2xl bg-card border-2 border-gold/30 p-5 shadow-sm space-y-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                        locationMode === 'auto'
                                            ? 'bg-primary text-gold shadow-xs'
                                            : 'bg-muted text-muted-foreground'
                                    }`}>
                                        <Radio className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="font-bold text-base">অটো লোকেশন ও SIM নেটওয়ার্ক</h3>
                                            <span className="inline-flex items-center gap-1 text-[10px] bg-primary/10 text-primary dark:text-gold border border-primary/20 dark:border-gold/30 px-2 py-0.5 rounded-full font-bold">
                                                <SourceIcon className="w-3 h-3" />
                                                {sourceMeta.text}
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                            বর্তমান অবস্থান: <span className="font-bold text-foreground">{locationData?.cityName || 'ঢাকা, বাংলাদেশ'}</span> · UTC{tzOff >= 0 ? '+' : ''}{toBengaliDigits(tzOff)}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleToggleAutoLocation}
                                    disabled={locationLoading}
                                    aria-label="অটো লোকেশন চালু বা বন্ধ"
                                    className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                                        locationMode === 'auto' ? 'bg-primary' : 'bg-muted'
                                    }`}
                                >
                                    <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                        locationMode === 'auto' ? 'translate-x-5' : 'translate-x-0'
                                    }`} />
                                </button>
                            </div>

                            <p className="text-xs text-muted-foreground leading-relaxed">
                                বিদেশ ভ্রমণ বা সিম/মোবাইল নেটওয়ার্ক ও টাইমজোন পরিবর্তনের সাথে সাথে অ্যাপ স্বয়ংক্রিয়ভাবে লোকেশন, নামাজের সময়সূচী এবং নোটিফিকেশন আপডেট করবে।
                            </p>

                            {(netSignal.networkOperatorName || netSignal.detectedCountryCode || netSignal.ianaTimezone) && (
                                <div className="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                                    {netSignal.networkOperatorName && (
                                        <span className="px-2.5 py-1 rounded-lg bg-muted/60 border border-border">
                                            SIM নেটওয়ার্ক: {netSignal.networkOperatorName}
                                        </span>
                                    )}
                                    {netSignal.detectedCountryCode && (
                                        <span className="px-2.5 py-1 rounded-lg bg-muted/60 border border-border">
                                            দেশ: {netSignal.detectedCountryCode}
                                        </span>
                                    )}
                                    {netSignal.ianaTimezone && (
                                        <span className="px-2.5 py-1 rounded-lg bg-muted/60 border border-border">
                                            টাইমজোন: {netSignal.ianaTimezone}
                                        </span>
                                    )}
                                </div>
                            )}

                            {locationMsg && (
                                <div className="text-xs px-3.5 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary dark:text-gold font-medium">
                                    {locationMsg}
                                </div>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={handleRefreshLocationNow}
                                    disabled={locationLoading}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl gold-gradient-btn font-bold text-xs transition native-press shadow-xs"
                                >
                                    <Navigation className={`w-3.5 h-3.5 ${locationLoading ? 'animate-spin' : ''}`} />
                                    <span>{locationLoading ? 'আপডেট হচ্ছে...' : 'নেটওয়ার্ক ও GPS আপডেট'}</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        hapticImpact();
                                        setIsLocationModalOpen(true);
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-muted/60 hover:bg-muted text-foreground font-bold text-xs border border-border transition native-press"
                                >
                                    <MapPin className="w-3.5 h-3.5 text-gold" />
                                    <span>শহর পরিবর্তন</span>
                                </button>
                            </div>
                        </div>
                    );
                })()}

                {/* Namaz Notification Setting (Firebase FCM) */}
                <div className="rounded-2xl bg-card border-2 border-gold/30 p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                notificationsActive 
                                    ? 'bg-primary text-gold shadow-xs' 
                                    : 'bg-muted text-muted-foreground'
                            }`}>
                                {notificationsActive ? <BellRing className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-base">নামাজের নোটিফিকেশন</h3>
                                    <span className="text-[10px] bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded-full font-semibold">
                                        Firebase
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">প্রতিটি নামাজের ওয়াক্ত শুরু হলে অটোমেটিক নোটিফিকেশন পান</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleToggleNotification}
                            aria-label="নামাজের নোটিফিকেশন চালু বা বন্ধ"
                            className={`w-12 h-7 rounded-full p-1 transition-colors ${
                                notificationsActive ? 'bg-primary' : 'bg-muted'
                            }`}
                        >
                            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                notificationsActive ? 'translate-x-5' : 'translate-x-0'
                            }`} />
                        </button>
                    </div>

                    {notificationMsg && (
                        <div className="text-xs px-3.5 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-primary font-medium flex items-center justify-between">
                            <span>{notificationMsg}</span>
                            <button 
                                type="button" 
                                onClick={() => setNotificationMsg(null)}
                                className="text-muted-foreground hover:text-foreground text-[10px] ml-2"
                            >
                                বন্ধ করুন
                            </button>
                        </div>
                    )}

                    {/* Prayer Time Selector Pills */}
                    <div className="pt-2 border-t border-border/60">
                        <p className="text-xs font-semibold text-muted-foreground mb-2.5">
                            কোন কোন নামাজের নোটিফিকেশন পেতে চান নির্বাচন করুন:
                        </p>
                        <div className="grid grid-cols-5 gap-1.5">
                            {(dynamicSchedule?.length === 5 ? dynamicSchedule : PRAYER_SCHEDULE).map((p) => {
                                const active = prayerPrefs[p.id];
                                return (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => handlePrayerPrefChange(p.id)}
                                        className={`p-2 rounded-xl text-center border transition-all ${
                                            active
                                                ? 'bg-primary text-primary-foreground border-primary shadow-xs font-bold'
                                                : 'bg-muted/50 text-muted-foreground border-border/50 hover:bg-muted font-medium'
                                        }`}
                                    >
                                        <p className="text-xs">{p.name}</p>
                                        <p className="text-[10px] opacity-80 tabular-nums mt-0.5">{p.start || p.displayTime}</p>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Actions and Status */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                            <span className={`w-2 h-2 rounded-full ${notificationsActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/50'}`} />
                            <span>{notificationsActive ? 'নোটিফিকেশন সক্রিয়' : 'নোটিফিকেশন বন্ধ'}</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    hapticImpact();
                                    playNotificationSound();
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 font-bold text-xs transition border border-primary/25 native-press"
                                title="প্রশান্তিদায়ক নোটিফিকেশন সাউন্ড শুনুন"
                            >
                                <Volume2 className="w-3.5 h-3.5 text-gold" />
                                <span>সাউন্ড শুনুন</span>
                            </button>

                            <button
                                type="button"
                                onClick={handleTestNotification}
                                disabled={isTestingNotification}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gold/15 text-primary hover:bg-gold/25 font-bold text-xs transition border border-gold/40 native-press"
                            >
                                <Send className="w-3.5 h-3.5" />
                                <span>{isTestingNotification ? 'পাঠানো হচ্ছে...' : 'টেস্ট নোটিফিকেশন'}</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Daily Ayah Notification Setting */}
                <div className="rounded-2xl bg-card border-2 border-gold/30 p-5 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                dailyAyahActive 
                                    ? 'bg-primary text-gold shadow-xs' 
                                    : 'bg-muted text-muted-foreground'
                            }`}>
                                <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-base">প্রতিদিনের আয়াত নোটিফিকেশন</h3>
                                    <span className="text-[10px] bg-gold/15 text-primary border border-gold/40 px-1.5 py-0.5 rounded-full font-bold">
                                        কোরআনের বাণী
                                    </span>
                                </div>
                                <p className="text-xs text-muted-foreground">প্রতিদিন সকালে কোরআনুল কারীমের একটি অনুপ্রেরণামূলক আয়াত নোটিফিকেশন পান</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleToggleDailyAyah}
                            aria-label="প্রতিদিনের আয়াত নোটিফিকেশন চালু বা বন্ধ"
                            className={`w-12 h-7 rounded-full p-1 transition-colors ${
                                dailyAyahActive ? 'bg-primary' : 'bg-muted'
                            }`}
                        >
                            <div className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                dailyAyahActive ? 'translate-x-5' : 'translate-x-0'
                            }`} />
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                            <span className={`w-2 h-2 rounded-full ${dailyAyahActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/50'}`} />
                            <span>{dailyAyahActive ? 'আয়াত নোটিফিকেশন সচল' : 'আয়াত নোটিফিকেশন বন্ধ'}</span>
                        </div>

                        <button
                            type="button"
                            onClick={handleTestDailyAyah}
                            disabled={isTestingAyah}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gold/15 text-primary hover:bg-gold/25 font-bold text-xs transition border border-gold/40"
                        >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>{isTestingAyah ? 'পাঠানো হচ্ছে...' : 'আজকের আয়াত টেস্ট করুন'}</span>
                        </button>
                    </div>
                </div>

                {/* Offline reading: download Quran / duas / hadith */}
                <OfflineDownloadsCard />

                {/* Cache & Data Setting */}
                <div className="rounded-2xl bg-card border border-border p-5 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center">
                            <RefreshCw className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="font-bold text-base">সংরক্ষিত ডাটা রিসেট</h3>
                            <p className="text-xs text-muted-foreground">বুকমার্ক ও স্থানীয় ক্যাশ ডাটা পরিষ্কার করুন</p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleClearStorage}
                        className="px-4 py-2 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500 hover:text-white font-bold text-xs transition"
                    >
                        ডাটা মুছুন
                    </button>
                </div>

                {/* Official Facebook Page Card */}
                <div className="rounded-2xl bg-card border border-border p-5 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center shrink-0">
                            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                            </svg>
                        </div>
                        <div>
                            <h3 className="font-bold text-base">অফিসিয়াল ফেসবুক পেজ</h3>
                            <p className="text-xs text-muted-foreground">facebook.com/page.hasana</p>
                        </div>
                    </div>

                    <a
                        href="https://www.facebook.com/page.hasana"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold text-xs transition shadow-xs shrink-0"
                    >
                        <span>যুক্ত হোন</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                </div>

                {/* App Version & Check Updates Card */}
                <div className="rounded-2xl bg-card border-2 border-gold/40 p-5 shadow-sm space-y-3">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gold/15 border border-gold/30 text-gold flex items-center justify-center shrink-0">
                                <RefreshCw className={`w-5 h-5 text-gold ${checkingUpdate ? 'animate-spin' : ''}`} />
                            </div>
                            <div>
                                <h3 className="font-bold text-base text-foreground">অ্যাপ সংস্করণ ও আপডেট</h3>
                                <p className="text-xs text-muted-foreground">
                                    {isNative() ? `বর্তমান ইনস্টলড সংস্করণ: v${installedVer}` : `ওয়েব সংস্করণ — ক্লাউড সিঙ্কড (v${installedVer})`}
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleManualUpdateCheck}
                            disabled={checkingUpdate}
                            className="px-4 py-2 rounded-xl gold-gradient-btn text-primary font-bold text-xs transition active:scale-95 flex items-center gap-1.5 shadow-md shrink-0 cursor-pointer"
                        >
                            {checkingUpdate ? (
                                <>
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                    <span>চেক হচ্ছে...</span>
                                </>
                            ) : (
                                <>
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>আপডেট চেক</span>
                                </>
                            )}
                        </button>
                    </div>

                    {updateStatusMsg && (
                        <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 animate-fade-scale ${
                            updateStatusMsg.type === 'available'
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
                                : updateStatusMsg.type === 'error'
                                ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30'
                                : 'bg-muted text-foreground border border-border'
                        }`}>
                            {updateStatusMsg.type === 'available' ? (
                                <div className="flex items-center justify-between w-full gap-2">
                                    <span>
                                        {liveUpdateState?.downloadStatus === 'downloading'
                                            ? `আপডেট ডাউনলোড হচ্ছে (${liveUpdateState.progressPct ?? 0}%)...`
                                            : liveUpdateState?.downloadStatus === 'downloaded'
                                              ? 'আপডেট ডাউনলোড সম্পন্ন! রিস্টার্ট করে ইনস্টল করুন।'
                                              : updateStatusMsg.text}
                                    </span>
                                    {liveUpdateState?.downloadStatus === 'downloaded' ? (
                                        <button
                                            type="button"
                                            onClick={() => completeAppUpdate()}
                                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 active:scale-95 shadow-xs shrink-0"
                                        >
                                            ইনস্টল করুন
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => startAppUpdate(updateStatusMsg.storeUrl, 'immediate')}
                                            disabled={liveUpdateState?.downloadStatus === 'downloading'}
                                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 active:scale-95 shadow-xs shrink-0 disabled:opacity-60"
                                        >
                                            {liveUpdateState?.downloadStatus === 'downloading' ? 'চলছে...' : 'এখনই আপডেট করুন'}
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <span>{updateStatusMsg.text}</span>
                            )}
                        </div>
                    )}
                </div>

                {/* App Info Card */}
                <div className="rounded-2xl bg-muted/60 border border-border p-5 text-center text-xs text-muted-foreground space-y-1">
                    <p className="font-semibold text-primary text-sm">হাসানা ইসলামিক অ্যাপ্লিকেশন</p>
                    <p>ভার্সন: 2.5</p>
                    <p className="pt-1">
                        Developed by{' '}
                        <a
                            href="https://apptimatic.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-primary hover:underline"
                        >
                            Apptimatic
                        </a>
                    </p>
                    <p className="pt-1 text-[11px] text-muted-foreground/80">সকল প্রশংসা একমাত্র মহান আল্লাহ রব্বুল আলামীনের জন্য।</p>
                </div>
            </div>

            <LocationPickerModal
                isOpen={isLocationModalOpen}
                onClose={() => setIsLocationModalOpen(false)}
                locationData={locationData}
            />
        </Layout>
    );
}
