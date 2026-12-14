import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    Compass,
    Info,
    Loader2,
    MapPin,
    Navigation,
    RefreshCw,
    RotateCcw,
    RotateCw,
    Sun,
} from 'lucide-react';
import { ImpactStyle } from '@capacitor/haptics';
import { Layout } from '../components/Layout';
import { KaabaIcon } from '../components/IslamicIcons';
import { LocationPickerModal, getLocationSourceBadge } from '../components/LocationPickerModal';
import { hapticImpact } from '../native';
import {
    getStoredLocation,
    syncAutoLocation,
    toBengaliDigits,
} from '../services/locationService';
import {
    calculateQiblaBearing,
    calculateSunAzimuth,
    getCardinalDirectionBn,
    normalizeDeg,
    shortestAngleDiff,
    smoothAngle,
} from '../services/qiblaService';

const formatBnNum = (val, decimals = 0) => {
    const fixed = Number(val).toFixed(decimals);
    return toBengaliDigits(fixed);
};

export function QiblaPage() {
    const navigate = useNavigate();

    const [locationData, setLocationData] = useState(() => getStoredLocation());
    const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
    const [nowTime, setNowTime] = useState(() => new Date());

    // Compass sensor states
    const [sensorStatus, setSensorStatus] = useState('detecting'); // 'detecting' | 'active' | 'needs-permission' | 'unavailable'
    const [sensorSource, setSensorSource] = useState('');
    const [declination, setDeclination] = useState(null);
    const [accuracyLevel, setAccuracyLevel] = useState(null); // Android 0..3
    const [iosAccuracyDeg, setIosAccuracyDeg] = useState(null);
    const [displayHeading, setDisplayHeading] = useState(0);
    const [continuousHeading, setContinuousHeading] = useState(0);
    const [manualHeading, setManualHeading] = useState(0);
    const [showCalibrationHelp, setShowCalibrationHelp] = useState(false);

    const smoothedRef = useRef(null);
    const continuousRef = useRef(0);
    const nativeActiveRef = useRef(false);
    const wasAlignedRef = useRef(false);
    const lastHapticMsRef = useRef(0);

    // Keep location synced with SIM/Network/Timezone/GPS
    useEffect(() => {
        const onLocChanged = (e) => {
            setLocationData(e?.detail?.location || getStoredLocation());
        };
        window.addEventListener('hasana-location-changed', onLocChanged);
        syncAutoLocation({ force: false, promptGps: false });
        return () => window.removeEventListener('hasana-location-changed', onLocChanged);
    }, []);

    // Refresh solar verification clock every 30s
    useEffect(() => {
        const timer = setInterval(() => setNowTime(new Date()), 30000);
        return () => clearInterval(timer);
    }, []);

    const qibla = useMemo(
        () => calculateQiblaBearing(locationData.latitude, locationData.longitude),
        [locationData.latitude, locationData.longitude]
    );

    const sun = useMemo(
        () => calculateSunAzimuth(locationData.latitude, locationData.longitude, nowTime),
        [locationData.latitude, locationData.longitude, nowTime]
    );

    const pushHeadingSample = (rawDeg, { alpha = 0.24, source = 'web' } = {}) => {
        if (smoothedRef.current == null) {
            const init = normalizeDeg(rawDeg);
            smoothedRef.current = init;
            continuousRef.current = init;
            setDisplayHeading(init);
            setContinuousHeading(init);
        } else {
            const nextSmooth = smoothAngle(smoothedRef.current, rawDeg, alpha);
            const delta = shortestAngleDiff(smoothedRef.current, nextSmooth);
            smoothedRef.current = nextSmooth;
            continuousRef.current += delta;
            setDisplayHeading(nextSmooth);
            setContinuousHeading(continuousRef.current);
        }
        setSensorStatus('active');
        if (source) setSensorSource(source);
    };

    // Start Android Native True-North compass OR browser orientation listeners
    useEffect(() => {
        let fallbackTimer = null;
        let usingAbsoluteWeb = false;
        let iosPermissionBlocked = false;
        nativeActiveRef.current = false;

        const onNativeCompass = (e) => {
            const detail = e?.detail;
            if (!detail) return;
            if (detail.available === false) {
                nativeActiveRef.current = false;
                return;
            }
            if (typeof detail.heading === 'number') {
                nativeActiveRef.current = true;
                if (typeof detail.declination === 'number') setDeclination(detail.declination);
                if (typeof detail.accuracy === 'number') setAccuracyLevel(detail.accuracy);
                pushHeadingSample(detail.heading, { alpha: 0.28, source: 'native-true-north' });
            }
        };

        const getScreenAngle = () => {
            try {
                if (window.screen?.orientation?.angle != null) return Number(window.screen.orientation.angle) || 0;
                if (typeof window.orientation === 'number') return window.orientation;
            } catch {}
            return 0;
        };

        const handleOrientation = (e, isAbsoluteEvent) => {
            if (nativeActiveRef.current) return;

            let heading = null;
            let src = 'web-orientation';

            if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
                heading = e.webkitCompassHeading;
                src = 'ios-compass';
                if (typeof e.webkitCompassAccuracy === 'number') {
                    setIosAccuracyDeg(e.webkitCompassAccuracy);
                }
            } else if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
                if (isAbsoluteEvent || e.absolute === true) {
                    usingAbsoluteWeb = true;
                    src = 'web-absolute';
                } else if (usingAbsoluteWeb) {
                    return; // Prefer absolute orientation over non-absolute event
                }
                heading = normalizeDeg(360 - e.alpha + getScreenAngle());
            }

            if (heading != null) {
                pushHeadingSample(heading, { alpha: 0.22, source: src });
            }
        };

        const onAbsolute = (e) => handleOrientation(e, true);
        const onStandard = (e) => handleOrientation(e, false);

        window.addEventListener('hasana-native-compass', onNativeCompass);

        // Start native sensor if inside Hasana Android APK
        try {
            if (window.HasanaNative?.startCompass) {
                window.HasanaNative.startCompass(locationData.latitude, locationData.longitude);
            }
        } catch {}

        // Attach web compass listeners (iOS Safari requires user gesture via requestPermission)
        const needsIosGesture =
            typeof window.DeviceOrientationEvent !== 'undefined' &&
            typeof window.DeviceOrientationEvent.requestPermission === 'function';

        if (!needsIosGesture) {
            window.addEventListener('deviceorientationabsolute', onAbsolute, true);
            window.addEventListener('deviceorientation', onStandard, true);
        } else if (!window.HasanaNative?.startCompass) {
            iosPermissionBlocked = true;
            setSensorStatus('needs-permission');
        }

        // If no orientation telemetry arrives quickly (e.g. desktop PC without magnetometer), offer interactive fallback
        fallbackTimer = setTimeout(() => {
            if (!iosPermissionBlocked && !nativeActiveRef.current && smoothedRef.current == null) {
                setSensorStatus((prev) => (prev === 'detecting' ? 'unavailable' : prev));
            }
        }, 1800);

        return () => {
            if (fallbackTimer) clearTimeout(fallbackTimer);
            window.removeEventListener('hasana-native-compass', onNativeCompass);
            window.removeEventListener('deviceorientationabsolute', onAbsolute, true);
            window.removeEventListener('deviceorientation', onStandard, true);
            try {
                window.HasanaNative?.stopCompass?.();
            } catch {}
        };
    }, [locationData.latitude, locationData.longitude]);

    const handleEnableIosCompass = async () => {
        hapticImpact();
        try {
            if (typeof window.DeviceOrientationEvent?.requestPermission === 'function') {
                const state = await window.DeviceOrientationEvent.requestPermission();
                if (state === 'granted') {
                    setSensorStatus('detecting');
                    const onOri = (e) => {
                        if (typeof e.webkitCompassHeading === 'number') {
                            if (typeof e.webkitCompassAccuracy === 'number') setIosAccuracyDeg(e.webkitCompassAccuracy);
                            pushHeadingSample(e.webkitCompassHeading, { alpha: 0.25, source: 'ios-compass' });
                        } else if (typeof e.alpha === 'number') {
                            pushHeadingSample(normalizeDeg(360 - e.alpha), { alpha: 0.25, source: 'web-orientation' });
                        }
                    };
                    window.addEventListener('deviceorientation', onOri, true);
                } else {
                    setSensorStatus('unavailable');
                }
            }
        } catch {
            setSensorStatus('unavailable');
        }
    };

    const effectiveHeading = sensorStatus === 'active' ? displayHeading : manualHeading;
    const dialRotationDeg = sensorStatus === 'active' ? -continuousHeading : -manualHeading;
    const angleDiff = shortestAngleDiff(effectiveHeading, qibla.bearing);
    const absDiff = Math.abs(angleDiff);
    const isAligned = !qibla.nearKaaba && absDiff <= 3;

    // Gentle haptic lock when user points straight to Kaaba
    useEffect(() => {
        if (sensorStatus !== 'active') return;
        const now = Date.now();
        if (isAligned && !wasAlignedRef.current && now - lastHapticMsRef.current > 1500) {
            hapticImpact(ImpactStyle.Medium);
            lastHapticMsRef.current = now;
        }
        wasAlignedRef.current = isAligned;
    }, [isAligned, sensorStatus]);

    const needsCalibration =
        (accuracyLevel !== null && accuracyLevel <= 1) ||
        (iosAccuracyDeg !== null && (iosAccuracyDeg < 0 || iosAccuracyDeg > 25));

    const qiblaFromSun = shortestAngleDiff(sun.azimuth, qibla.bearing);
    const sourceMeta = getLocationSourceBadge(locationData?.source);
    const SourceIcon = sourceMeta.icon;

    // Precompute 72 tick marks for crisp SVG dial
    const dialTicks = useMemo(() => {
        const items = [];
        for (let deg = 0; deg < 360; deg += 5) {
            const major = deg % 30 === 0;
            const medium = !major && deg % 15 === 0;
            items.push({ deg, major, medium });
        }
        return items;
    }, []);

    return (
        <Layout>
            {/* Top Bar */}
            <div className="bg-[#06241a] border-b border-gold/20 py-3 px-4">
                <div className="mx-auto max-w-3xl flex items-center justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            hapticImpact();
                            navigate(-1);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-100 hover:text-gold transition native-press"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>ফিরে যান</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            hapticImpact();
                            setIsLocationModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold/15 border border-gold/35 text-xs font-semibold text-gold hover:bg-gold/25 transition native-press max-w-[65%]"
                    >
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{locationData?.cityName || 'ঢাকা, বাংলাদেশ'}</span>
                        <RefreshCw className="w-3 h-3 shrink-0 opacity-80" />
                    </button>
                </div>
            </div>

            {/* Hero Title Strip */}
            <section className="bg-hero text-primary-foreground relative overflow-hidden py-6 md:py-8 border-b border-gold/20">
                <div className="absolute inset-0 pattern opacity-25 pointer-events-none" />
                <div className="relative mx-auto max-w-3xl px-4 text-center">
                    <p className="font-arabic text-2xl md:text-3xl text-gold font-bold tracking-wide drop-shadow-[0_2px_10px_rgba(212,175,55,0.4)]">
                        اتِّجَاهُ الْقِبْلَةِ
                    </p>
                    <h1 className="mt-1 text-xl md:text-2xl font-extrabold text-white">
                        সঠিক কিবলা দিকনির্দেশনা
                    </h1>
                    <p className="mt-1 text-xs text-emerald-100/80">
                        ফোনটি সমতল রাখুন এবং সোনালী কাবা চিহ্নের দিকে মুখ করুন
                    </p>
                </div>
            </section>

            {/* Main Compass Content */}
            <main className="mx-auto max-w-2xl px-4 py-6 space-y-5">
                {/* Low Accuracy / Calibration Alert */}
                {sensorStatus === 'active' && needsCalibration && (
                    <div className="rounded-2xl bg-amber-500/15 border border-amber-500/40 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                        <div>
                            <p className="font-bold">কম্পাস ক্যালিব্রেশন প্রয়োজন</p>
                            <p className="mt-0.5 opacity-90">
                                সঠিক ফলাফলের জন্য ফোনটি হাত দিয়ে &quot;৮&quot; (Figure-8) আকারে কয়েকবার ঘোরান এবং চুম্বক বা ধাতব কভার থেকে দূরে রাখুন।
                            </p>
                        </div>
                    </div>
                )}

                {/* iOS Permission Button */}
                {sensorStatus === 'needs-permission' && (
                    <div className="rounded-2xl bg-card border-2 border-gold/40 p-5 text-center space-y-3 shadow-sm">
                        <Compass className="w-8 h-8 text-gold mx-auto" />
                        <p className="text-sm font-bold text-foreground">কম্পাস সেন্সরের অনুমতি দিন</p>
                        <p className="text-xs text-muted-foreground">
                            লাইভ কিবলার দিক দেখাতে ডিভাইসের মোশন ও কম্পাস সেন্সরের অনুমতি প্রয়োজন।
                        </p>
                        <button
                            type="button"
                            onClick={handleEnableIosCompass}
                            className="gold-gradient-btn px-5 py-2.5 rounded-full text-xs font-bold native-press shadow-sm"
                        >
                            কম্পাস সেন্সর চালু করুন
                        </button>
                    </div>
                )}

                {/* Main Compass Card */}
                <div
                    className={`rounded-3xl bg-card border-2 p-5 sm:p-7 shadow-lg transition-colors duration-300 ${
                        isAligned
                            ? 'border-emerald-500/80 shadow-emerald-500/15'
                            : 'border-gold/30'
                    }`}
                >
                    {/* Live Alignment Guidance Pill */}
                    <div className="flex justify-center mb-5">
                        {qibla.nearKaaba ? (
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>আপনি পবিত্র কাবা শরীফের একদম নিকটে আছেন</span>
                            </div>
                        ) : isAligned ? (
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-extrabold shadow-xs animate-pulse">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                <span>সঠিক কিবলার দিকে আছেন!</span>
                            </div>
                        ) : sensorStatus === 'detecting' ? (
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted border border-border text-muted-foreground text-xs font-semibold">
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-gold" />
                                <span>কম্পাস সেন্সর যুক্ত হচ্ছে...</span>
                            </div>
                        ) : (
                            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold/15 border border-gold/40 text-primary dark:text-gold text-xs sm:text-sm font-bold">
                                {angleDiff > 0 ? (
                                    <>
                                        <RotateCw className="w-4 h-4 text-gold" />
                                        <span>ডানে ঘোরান {formatBnNum(absDiff, 0)}°</span>
                                    </>
                                ) : (
                                    <>
                                        <RotateCcw className="w-4 h-4 text-gold" />
                                        <span>বামে ঘোরান {formatBnNum(absDiff, 0)}°</span>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Visual Compass Dial */}
                    <div className="relative mx-auto w-64 h-64 sm:w-80 sm:h-80 select-none">
                        {/* Fixed Top Phone Reference Reticle */}
                        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none">
                            <div
                                className={`w-3.5 h-3.5 rotate-45 border-r-2 border-b-2 -mb-1 transition-colors ${
                                    isAligned
                                        ? 'border-emerald-400 bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]'
                                        : 'border-gold bg-gold'
                                }`}
                            />
                        </div>
                        <div
                            className={`absolute top-1 left-1/2 -translate-x-1/2 w-0.5 h-7 z-20 rounded-full pointer-events-none transition-colors ${
                                isAligned
                                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]'
                                    : 'bg-gold/80'
                            }`}
                        />

                        {/* Outer Ring Halo */}
                        <div
                            className={`absolute inset-0 rounded-full border-2 transition-all duration-300 ${
                                isAligned
                                    ? 'border-emerald-400/80 shadow-[0_0_35px_rgba(16,185,129,0.28)]'
                                    : 'border-gold/40 shadow-[inset_0_0_30px_rgba(0,0,0,0.2)]'
                            }`}
                        />

                        {/* Rotating Compass Rose */}
                        <div
                            className="absolute inset-2 rounded-full transition-transform duration-100 ease-out will-change-transform bg-gradient-to-b from-[#0a3c2d] to-[#041d15] border border-gold/30"
                            style={{ transform: `rotate(${dialRotationDeg}deg)` }}
                        >
                            {/* Ticks & Cardinal Markers SVG */}
                            <svg viewBox="0 0 200 200" className="w-full h-full">
                                {dialTicks.map(({ deg, major, medium }) => {
                                    const r1 = 96;
                                    const r2 = major ? 85 : medium ? 89 : 92;
                                    const rad = (deg * Math.PI) / 180;
                                    const x1 = 100 + r1 * Math.sin(rad);
                                    const y1 = 100 - r1 * Math.cos(rad);
                                    const x2 = 100 + r2 * Math.sin(rad);
                                    const y2 = 100 - r2 * Math.cos(rad);
                                    return (
                                        <line
                                            key={deg}
                                            x1={x1}
                                            y1={y1}
                                            x2={x2}
                                            y2={y2}
                                            stroke={deg === 0 ? '#f87171' : major ? '#d4af37' : 'rgba(255,255,255,0.22)'}
                                            strokeWidth={deg === 0 ? '2' : major ? '1.5' : '0.8'}
                                        />
                                    );
                                })}

                                {/* Qibla Beam Wedge */}
                                <g transform={`rotate(${qibla.bearing} 100 100)`}>
                                    <polygon
                                        points="100,14 91,92 109,92"
                                        fill={isAligned ? 'rgba(52, 211, 153, 0.25)' : 'rgba(212, 175, 55, 0.16)'}
                                    />
                                    <line
                                        x1="100"
                                        y1="20"
                                        x2="100"
                                        y2="100"
                                        stroke={isAligned ? '#34d399' : '#f6dc8f'}
                                        strokeWidth="2.5"
                                        strokeLinecap="round"
                                    />
                                    <polygon
                                        points="100,8 94,21 106,21"
                                        fill={isAligned ? '#34d399' : '#f6dc8f'}
                                    />
                                </g>

                                {/* Upright Cardinal Labels (counter-rotated around their centers) */}
                                <text
                                    x="100"
                                    y="22"
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fill="#fca5a5"
                                    fontSize="9.5"
                                    fontWeight="bold"
                                    transform={`rotate(${-dialRotationDeg} 100 22)`}
                                >
                                    উ
                                </text>
                                <text
                                    x="176"
                                    y="100"
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fill="#d1fae5"
                                    fontSize="8.5"
                                    fontWeight="bold"
                                    transform={`rotate(${-dialRotationDeg} 176 100)`}
                                >
                                    পূ
                                </text>
                                <text
                                    x="100"
                                    y="178"
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fill="#d1fae5"
                                    fontSize="8.5"
                                    fontWeight="bold"
                                    transform={`rotate(${-dialRotationDeg} 100 178)`}
                                >
                                    দ
                                </text>
                                <text
                                    x="24"
                                    y="100"
                                    textAnchor="middle"
                                    dominantBaseline="central"
                                    fill="#d1fae5"
                                    fontSize="8.5"
                                    fontWeight="bold"
                                    transform={`rotate(${-dialRotationDeg} 24 100)`}
                                >
                                    প
                                </text>
                            </svg>

                            {/* Kaaba Target Badge Positioned on the Ring at Qibla Bearing */}
                            <div
                                className="absolute inset-0 pointer-events-none"
                                style={{ transform: `rotate(${qibla.bearing}deg)` }}
                            >
                                <div className="absolute top-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center">
                                    <div
                                        className={`w-9 h-9 rounded-full flex items-center justify-center border-2 shadow-lg transition-all ${
                                            isAligned
                                                ? 'bg-emerald-500 border-white text-white scale-110 shadow-[0_0_18px_rgba(16,185,129,0.9)]'
                                                : 'bg-[#06241a] border-gold text-gold'
                                        }`}
                                        style={{ transform: `rotate(${-dialRotationDeg - qibla.bearing}deg)` }}
                                    >
                                        <KaabaIcon className="w-5 h-5" />
                                    </div>
                                </div>
                            </div>

                            {/* Daytime Sun Reference Marker (helps cross-check outdoors) */}
                            {sun.isDaylight && (
                                <div
                                    className="absolute inset-0 pointer-events-none"
                                    style={{ transform: `rotate(${sun.azimuth}deg)` }}
                                >
                                    <div className="absolute top-6 left-1/2 -translate-x-1/2">
                                        <div
                                            className="w-6 h-6 rounded-full bg-amber-400/20 border border-amber-300/70 flex items-center justify-center shadow-xs"
                                            style={{ transform: `rotate(${-dialRotationDeg - sun.azimuth}deg)` }}
                                            title="বর্তমান সূর্যের দিক"
                                        >
                                            <Sun className="w-3.5 h-3.5 text-amber-300" />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Fixed Center Hub */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <div
                                className={`w-20 h-20 rounded-full flex flex-col items-center justify-center border-2 bg-[#06241a]/95 shadow-xl transition-colors ${
                                    isAligned ? 'border-emerald-400' : 'border-gold/50'
                                }`}
                            >
                                <span className="text-lg font-black text-gold tabular-nums leading-none">
                                    {formatBnNum(qibla.bearing, 1)}°
                                </span>
                                <span className="text-[10px] font-semibold text-emerald-100/80 mt-1">
                                    কিবলা
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Manual Interactive Fallback Slider if Device Lacks Magnetometer */}
                    {sensorStatus === 'unavailable' && (
                        <div className="mt-5 rounded-2xl bg-muted/60 border border-border p-4 space-y-2.5">
                            <div className="flex items-start gap-2 text-xs">
                                <Info className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                                <p className="text-muted-foreground leading-relaxed">
                                    এই ডিভাইসে সরাসরি কম্পাস সেন্সর পাওয়া যায়নি। নিচের স্লাইডার দিয়ে উত্তর (উ) দিক মিলিয়ে অথবা সূর্যের অবস্থান দেখে কিবলা যাচাই করুন:
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-[11px] font-bold text-muted-foreground shrink-0">
                                    দিক ({formatBnNum(manualHeading, 0)}°)
                                </span>
                                <input
                                    type="range"
                                    min="0"
                                    max="359"
                                    value={manualHeading}
                                    onChange={(e) => setManualHeading(Number(e.target.value))}
                                    className="w-full accent-amber-500"
                                />
                            </div>
                        </div>
                    )}

                    {/* Telemetry Grid */}
                    <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3 text-center">
                        <div className="rounded-2xl bg-muted/50 border border-border p-3">
                            <p className="text-[11px] text-muted-foreground">কিবলার কোণ</p>
                            <p className="text-sm sm:text-base font-extrabold text-foreground tabular-nums mt-0.5">
                                {formatBnNum(qibla.bearing, 1)}°
                            </p>
                            <p className="text-[10px] font-semibold text-primary dark:text-gold truncate mt-0.5">
                                {qibla.cardinalBn}
                            </p>
                        </div>

                        <div className="rounded-2xl bg-muted/50 border border-border p-3">
                            <p className="text-[11px] text-muted-foreground">কাবার দূরত্ব</p>
                            <p className="text-sm sm:text-base font-extrabold text-foreground tabular-nums mt-0.5">
                                {formatBnNum(qibla.distanceKm)} কি.মি.
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">মক্কা শরীফ</p>
                        </div>

                        <div className="rounded-2xl bg-muted/50 border border-border p-3">
                            <p className="text-[11px] text-muted-foreground">বর্তমান দিক</p>
                            <p className="text-sm sm:text-base font-extrabold text-foreground tabular-nums mt-0.5">
                                {formatBnNum(effectiveHeading, 0)}°
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                                {getCardinalDirectionBn(effectiveHeading)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Sun Cross-Check & Sensor Info Card */}
                <div className="rounded-2xl bg-card border border-border p-4 sm:p-5 space-y-3 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <SourceIcon className="w-4 h-4 text-gold" />
                            <span className="text-xs font-bold text-foreground">
                                অবস্থান: {locationData?.cityName || 'ঢাকা, বাংলাদেশ'}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary dark:text-gold font-bold">
                                {sourceMeta.text}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                hapticImpact();
                                setIsLocationModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-primary dark:text-gold hover:underline"
                        >
                            <Navigation className="w-3.5 h-3.5" />
                            <span>পরিবর্তন</span>
                        </button>
                    </div>

                    {sun.isDaylight && (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
                            <Sun className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-foreground/90 leading-relaxed">
                                <span className="font-bold">সূর্য দিয়ে যাচাই:</span> এখন সূর্য{' '}
                                <span className="font-bold">{formatBnNum(sun.azimuth, 0)}° ({getCardinalDirectionBn(sun.azimuth)})</span> দিকে অবস্থিত।{' '}
                                সূর্যের দিক থেকে{' '}
                                <span className="font-bold text-primary dark:text-gold">
                                    {Math.abs(qiblaFromSun) < 3
                                        ? 'সরাসরি সূর্যের দিকেই'
                                        : qiblaFromSun > 0
                                          ? `${formatBnNum(Math.abs(qiblaFromSun), 0)}° ডানে`
                                          : `${formatBnNum(Math.abs(qiblaFromSun), 0)}° বামে`}
                                </span>{' '}
                                হলো কিবলা।
                            </p>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-muted-foreground">
                        <span>
                            {sensorSource === 'native-true-north' && declination != null
                                ? `True North সমন্বিত (Declination: ${declination >= 0 ? '+' : ''}${formatBnNum(declination, 1)}°)`
                                : 'গ্রেট-সার্কেল (Great-Circle) গাণিতিক হিসাব অনুযায়ী'}
                        </span>
                        <button
                            type="button"
                            onClick={() => setShowCalibrationHelp((v) => !v)}
                            className="font-bold text-primary dark:text-gold hover:underline"
                        >
                            {showCalibrationHelp ? 'গাইড লুকান' : 'সঠিক দিক পাওয়ার টিপস'}
                        </button>
                    </div>

                    {showCalibrationHelp && (
                        <ul className="text-xs text-muted-foreground space-y-1.5 pt-2 border-t border-border/60 list-disc pl-4">
                            <li>ফোনটি মাটির সাথে সমান্তরালে রাখুন।</li>
                            <li>চুম্বকযুক্ত মোবাইল কভার, পাওয়ার ব্যাংক, স্পিকার বা লোহার রড থেকে দূরে থাকুন।</li>
                            <li>সন্দেহ হলে ফোনটি বাতাসে &quot;৮&quot; (Figure-8) আকারে ৩ বার ঘোরান।</li>
                            <li>সঠিক অবস্থানের জন্য লোকেশন চালু রাখুন অথবা উপরে শহর নির্বাচন করুন।</li>
                        </ul>
                    )}
                </div>
            </main>

            <LocationPickerModal
                isOpen={isLocationModalOpen}
                onClose={() => setIsLocationModalOpen(false)}
                locationData={locationData}
            />
        </Layout>
    );
}
