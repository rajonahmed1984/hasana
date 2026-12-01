import React from 'react';
import { Play, Square } from 'lucide-react';

const HERO_STARS = [
    { x: 6, y: 12, r: 0.9, delay: '0s', dur: '2.9s' },
    { x: 14, y: 26, r: 1.2, delay: '0.7s', dur: '3.4s' },
    { x: 22, y: 9, r: 0.8, delay: '1.3s', dur: '2.6s' },
    { x: 31, y: 20, r: 1.1, delay: '0.4s', dur: '3.8s' },
    { x: 40, y: 7, r: 1.0, delay: '1.6s', dur: '3.1s' },
    { x: 51, y: 16, r: 0.8, delay: '0.2s', dur: '3.5s' },
    { x: 62, y: 8, r: 1.3, delay: '1.1s', dur: '2.8s' },
    { x: 71, y: 22, r: 0.9, delay: '0.8s', dur: '4.0s' },
    { x: 80, y: 11, r: 1.1, delay: '1.5s', dur: '3.0s' },
    { x: 89, y: 25, r: 1.0, delay: '0.5s', dur: '3.3s' },
    { x: 95, y: 13, r: 0.8, delay: '1.8s', dur: '2.7s' },
    { x: 10, y: 42, r: 0.9, delay: '1.0s', dur: '3.6s' },
    { x: 86, y: 40, r: 1.0, delay: '0.3s', dur: '3.2s' },
];

const CARD_STARS = [
    { x: 15, y: 22, r: 0.8, delay: '0s' },
    { x: 28, y: 14, r: 1.0, delay: '0.6s' },
    { x: 42, y: 26, r: 0.7, delay: '1.2s' },
    { x: 58, y: 16, r: 0.9, delay: '0.4s' },
    { x: 72, y: 24, r: 1.1, delay: '1.0s' },
    { x: 84, y: 18, r: 0.8, delay: '0.8s' },
    { x: 22, y: 46, r: 0.7, delay: '1.5s' },
    { x: 78, y: 44, r: 0.7, delay: '0.2s' },
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const toBnDigits = (num) => String(num).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

const formatBnClock = (date) => {
    const h = date.getHours();
    const m = date.getMinutes();
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${toBnDigits(String(h12).padStart(2, '0'))}:${toBnDigits(String(m).padStart(2, '0'))}`;
};

/**
 * Computes real-time solar / lunar cycle state from today's prayer schedule and current clock.
 */
export function getCelestialState(prayerTimes, nowTime) {
    const fajr = prayerTimes?.[0];
    const maghrib = prayerTimes?.[3];

    const sunriseMin =
        fajr?.endHour != null && fajr?.endMin != null
            ? fajr.endHour * 60 + fajr.endMin
            : 6 * 60;
    const sunsetMin =
        maghrib?.startHour != null && maghrib?.startMin != null
            ? maghrib.startHour * 60 + maghrib.startMin
            : 18 * 60;

    const nowMin =
        nowTime.getHours() * 60 + nowTime.getMinutes() + nowTime.getSeconds() / 60;

    const isDay = nowMin >= sunriseMin && nowMin < sunsetMin;

    let progress = 0;
    if (isDay) {
        const span = Math.max(1, sunsetMin - sunriseMin);
        progress = clamp01((nowMin - sunriseMin) / span);
    } else {
        const nightSpan = Math.max(1, 1440 - sunsetMin + sunriseMin);
        const elapsed =
            nowMin >= sunsetMin ? nowMin - sunsetMin : 1440 - sunsetMin + nowMin;
        progress = clamp01(elapsed / nightSpan);
    }

    let phase = 'night';
    let phaseLabel = 'রাত';
    if (isDay) {
        if (progress < 0.14) {
            phase = 'dawn';
            phaseLabel = 'প্রভাত';
        } else if (progress < 0.38) {
            phase = 'morning';
            phaseLabel = 'সকাল';
        } else if (progress < 0.65) {
            phase = 'noon';
            phaseLabel = 'দুপুর';
        } else if (progress < 0.86) {
            phase = 'afternoon';
            phaseLabel = 'বিকাল';
        } else {
            phase = 'sunset';
            phaseLabel = 'গোধূলি';
        }
    } else {
        if (progress < 0.14) {
            phase = 'evening';
            phaseLabel = 'সন্ধ্যা';
        } else if (progress < 0.78) {
            phase = 'night';
            phaseLabel = 'রাত';
        } else {
            phase = 'predawn';
            phaseLabel = 'ভোর';
        }
    }

    return {
        isDay,
        progress,
        phase,
        phaseLabel,
        clockText: formatBnClock(nowTime),
        sunriseText: fajr?.end || '০৬:০০',
        sunsetText: maghrib?.start || '০৬:০০',
    };
}

/**
 * Ambient time-aware sky layer behind the Home Hero section.
 */
export function HeroSkyBackdrop({ celestial, inForbidden }) {
    const { isDay, progress, phase } = celestial;

    const warmHorizonOpacity = isDay
        ? phase === 'dawn'
            ? 0.68
            : phase === 'sunset'
              ? 0.9
              : phase === 'afternoon'
                ? 0.52
                : 0.2
        : phase === 'evening'
          ? 0.55
          : phase === 'predawn'
            ? 0.5
            : 0;

    const nightDepthOpacity = isDay ? 0 : clamp01(0.58 + Math.sin(progress * Math.PI) * 0.38);
    const starsOpacity = isDay ? 0 : clamp01(0.35 + Math.sin(progress * Math.PI) * 0.65);

    const glowLeftPct = 10 + progress * 80;

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {/* Nighttime / Twilight deep sky veil */}
            <div
                className="absolute inset-0 transition-opacity duration-700"
                style={{
                    opacity: nightDepthOpacity,
                    background:
                        phase === 'evening'
                            ? 'linear-gradient(180deg, rgba(14, 18, 52, 0.82) 0%, rgba(25, 29, 68, 0.56) 55%, rgba(6, 36, 32, 0.35) 100%)'
                            : 'linear-gradient(180deg, rgba(2, 8, 24, 0.85) 0%, rgba(5, 22, 34, 0.55) 60%, rgba(2, 16, 14, 0.35) 100%)',
                }}
            />

            {/* Golden Sunrise / Sunset / Twilight Horizon Glow */}
            <div
                className="absolute inset-x-0 bottom-0 h-[75%] transition-opacity duration-700"
                style={{
                    opacity: inForbidden ? 0 : warmHorizonOpacity,
                    background: isDay
                        ? phase === 'sunset' || phase === 'afternoon'
                            ? 'radial-gradient(ellipse at 65% 95%, rgba(249, 115, 22, 0.32) 0%, rgba(245, 158, 11, 0.16) 45%, transparent 75%)'
                            : 'radial-gradient(ellipse at 35% 95%, rgba(251, 191, 36, 0.28) 0%, rgba(16, 185, 129, 0.12) 45%, transparent 75%)'
                        : 'radial-gradient(ellipse at 25% 95%, rgba(244, 114, 182, 0.2) 0%, rgba(251, 146, 60, 0.12) 40%, transparent 72%)',
                }}
            />

            {/* Twinkling Stars across the Hero Sky at Night */}
            <svg
                viewBox="0 0 100 55"
                preserveAspectRatio="xMidYMin slice"
                className="absolute inset-x-0 top-0 w-full h-full transition-opacity duration-700"
                style={{ opacity: starsOpacity * 0.95 }}
            >
                {HERO_STARS.map((s, idx) => (
                    <circle
                        key={idx}
                        cx={s.x}
                        cy={s.y}
                        r={s.r * 0.26}
                        fill="#fef3c7"
                        className="tasbih-star"
                        style={{ animationDelay: s.delay, animationDuration: s.dur }}
                    />
                ))}
            </svg>

            {/* Ambient Celestial Spotlight tracking current time */}
            <div
                className="absolute -top-14 w-[24rem] h-52 -translate-x-1/2 rounded-full blur-3xl transition-all duration-700"
                style={{
                    left: `${glowLeftPct}%`,
                    background: inForbidden
                        ? 'rgba(244, 63, 94, 0.22)'
                        : isDay
                          ? 'rgba(251, 191, 36, 0.24)'
                          : 'rgba(186, 230, 253, 0.16)',
                }}
            />
        </div>
    );
}

/**
 * Dedicated Celestial Sky Arc band at the top of the Live Prayer Card.
 * Renders the Sun (day) or Crescent Moon & Stars (night) gliding across
 * a clear horizon curve with sunrise/sunset anchors and a 24h timelapse preview toggle.
 */
export function PrayerCardCelestialArc({
    celestial,
    inForbidden,
    isPreviewing,
    onTogglePreview,
}) {
    const { isDay, progress, phase, phaseLabel, clockText, sunriseText, sunsetText } = celestial;
    const t = clamp01(progress);

    // Quadratic Bézier spanning flush edge-to-edge (0%..100%), cleanly above the bottom label strip
    const p0x = 0;
    const p0y = 70;
    const p1x = 50;
    const p1y = -30;
    const p2x = 100;
    const p2y = 70;

    // De Casteljau subdivision for exact traveled arc 0..t
    const q0x = (1 - t) * p0x + t * p1x;
    const q0y = (1 - t) * p0y + t * p1y;
    const q1x = (1 - t) * p1x + t * p2x;
    const q1y = (1 - t) * p1y + t * p2y;
    const rx = (1 - t) * q0x + t * q1x;
    const ry = (1 - t) * q0y + t * q1y;

    const fullPath = `M ${p0x} ${p0y} Q ${p1x} ${p1y} ${p2x} ${p2y}`;
    const traveledPath = `M ${p0x} ${p0y} Q ${q0x.toFixed(2)} ${q0y.toFixed(2)} ${rx.toFixed(2)} ${ry.toFixed(2)}`;

    const isGoldenEdge = isDay && (phase === 'dawn' || phase === 'sunset' || phase === 'afternoon');
    const leftTimeLabel = isDay ? `সূর্যোদয় ${sunriseText}` : `সূর্যাস্ত ${sunsetText}`;
    const rightTimeLabel = isDay ? `সূর্যাস্ত ${sunsetText}` : `সূর্যোদয় ${sunriseText}`;

    const skyBandBg = inForbidden
        ? 'linear-gradient(180deg, rgba(127, 29, 29, 0.28) 0%, rgba(127, 29, 29, 0.12) 42%, rgba(127, 29, 29, 0.03) 75%, transparent 100%)'
        : isDay
          ? isGoldenEdge
              ? 'linear-gradient(180deg, rgba(120, 53, 15, 0.26) 0%, rgba(180, 83, 9, 0.11) 40%, rgba(180, 83, 9, 0.03) 74%, transparent 100%)'
              : 'linear-gradient(180deg, rgba(6, 95, 70, 0.25) 0%, rgba(16, 185, 129, 0.10) 40%, rgba(16, 185, 129, 0.02) 74%, transparent 100%)'
          : phase === 'evening'
            ? 'linear-gradient(180deg, rgba(30, 27, 75, 0.42) 0%, rgba(49, 46, 129, 0.18) 38%, rgba(49, 46, 129, 0.04) 72%, transparent 100%)'
            : 'linear-gradient(180deg, rgba(2, 6, 23, 0.48) 0%, rgba(15, 23, 42, 0.20) 38%, rgba(15, 23, 42, 0.04) 72%, transparent 100%)';

    return (
        <div className="relative w-full h-24 sm:h-[6.5rem]">
            {/* Unclipped sky wash fading smoothly into the prayer card below */}
            <div
                className="absolute inset-x-0 top-0 h-44 sm:h-48 pointer-events-none"
                style={{ background: skyBandBg }}
                aria-hidden="true"
            />

            {/* Soft ambient sky illumination following the Sun/Moon without bottom clipping */}
            <div
                className={`absolute -top-4 w-72 h-44 -translate-x-1/2 pointer-events-none ${
                    isPreviewing ? '' : 'transition-all duration-1000 ease-out'
                }`}
                style={{
                    left: `${rx}%`,
                    background: inForbidden
                        ? 'radial-gradient(ellipse at center, rgba(251, 113, 133, 0.16) 0%, rgba(251, 113, 133, 0.05) 45%, transparent 74%)'
                        : isDay
                          ? 'radial-gradient(ellipse at center, rgba(253, 224, 71, 0.16) 0%, rgba(212, 175, 55, 0.06) 45%, transparent 75%)'
                          : 'radial-gradient(ellipse at center, rgba(186, 230, 253, 0.15) 0%, rgba(253, 230, 138, 0.05) 45%, transparent 75%)',
                }}
                aria-hidden="true"
            />
            {/* Subtle Night Stars inside the Sky Band */}
            {!isDay && (
                <svg
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                >
                    {CARD_STARS.map((s, idx) => (
                        <circle
                            key={idx}
                            cx={s.x}
                            cy={s.y * 0.85}
                            r={s.r * 0.45}
                            fill="#fef3c7"
                            className="tasbih-star"
                            style={{ animationDelay: s.delay }}
                        />
                    ))}
                </svg>
            )}

            {/* Orbital Arc & Horizon Line */}
            <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
            >
                <defs>
                    <linearGradient id="cardArcTraveled" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor={isDay ? 'rgba(245, 158, 11, 0.04)' : 'rgba(125, 211, 252, 0.04)'} />
                        <stop offset="55%" stopColor={isDay ? 'rgba(251, 191, 36, 0.35)' : 'rgba(186, 230, 253, 0.32)'} />
                        <stop offset="100%" stopColor={isDay ? 'rgba(253, 224, 71, 0.68)' : 'rgba(253, 230, 138, 0.62)'} />
                    </linearGradient>
                    <linearGradient id="cardHorizonFade" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor={isDay ? 'rgba(251, 191, 36, 0.03)' : 'rgba(186, 230, 253, 0.03)'} />
                        <stop offset="50%" stopColor={isDay ? 'rgba(251, 191, 36, 0.22)' : 'rgba(186, 230, 253, 0.18)'} />
                        <stop offset="100%" stopColor={isDay ? 'rgba(251, 191, 36, 0.03)' : 'rgba(186, 230, 253, 0.03)'} />
                    </linearGradient>
                </defs>

                {/* Full-width horizon line melting cleanly into both edges */}
                <line
                    x1="0"
                    y1={p0y}
                    x2="100"
                    y2={p2y}
                    stroke="url(#cardHorizonFade)"
                    strokeWidth="0.55"
                />

                {/* Full dashed celestial track edge-to-edge */}
                <path
                    d={fullPath}
                    fill="none"
                    stroke={isDay ? 'rgba(251, 191, 36, 0.18)' : 'rgba(186, 230, 253, 0.16)'}
                    strokeWidth="0.6"
                    strokeDasharray="1.6 2.4"
                />

                {/* Softly feathered traversed path up to live Sun/Moon */}
                {t > 0.01 && (
                    <path
                        d={traveledPath}
                        fill="none"
                        stroke={inForbidden ? 'rgba(251, 113, 133, 0.5)' : 'url(#cardArcTraveled)'}
                        strokeWidth="0.85"
                        strokeLinecap="round"
                    />
                )}
            </svg>

            {/* Ultra-soft feathered horizon edge glows */}
            <span
                className="absolute w-7 h-7 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                    left: '0%',
                    top: `${p0y}%`,
                    background: isDay
                        ? 'radial-gradient(circle, rgba(251, 191, 36, 0.35) 0%, transparent 70%)'
                        : 'radial-gradient(circle, rgba(186, 230, 253, 0.3) 0%, transparent 70%)',
                }}
                aria-hidden="true"
            />
            <span
                className="absolute w-7 h-7 rounded-full -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{
                    left: '100%',
                    top: `${p2y}%`,
                    background: isDay
                        ? 'radial-gradient(circle, rgba(251, 191, 36, 0.25) 0%, transparent 70%)'
                        : 'radial-gradient(circle, rgba(186, 230, 253, 0.22) 0%, transparent 70%)',
                }}
                aria-hidden="true"
            />

            {/* Live Sun or Crescent Moon Orb */}
            <div
                className={`absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none ${
                    isPreviewing ? '' : 'transition-all duration-1000 ease-out'
                }`}
                style={{ left: `${rx}%`, top: `${ry}%` }}
                aria-hidden="true"
            >
                {isDay ? (
                    <div className="relative w-12 h-12 flex items-center justify-center">
                        {/* Outer wide feathered solar atmosphere */}
                        <div
                            className="absolute w-32 h-32 rounded-full pointer-events-none hero-sun-pulse"
                            style={{
                                background: isGoldenEdge
                                    ? 'radial-gradient(circle, rgba(251, 146, 60, 0.24) 0%, rgba(245, 158, 11, 0.08) 42%, transparent 72%)'
                                    : 'radial-gradient(circle, rgba(253, 224, 71, 0.24) 0%, rgba(212, 175, 55, 0.08) 42%, transparent 72%)',
                            }}
                        />
                        {/* Soft inner corona */}
                        <div
                            className="absolute w-16 h-16 rounded-full pointer-events-none"
                            style={{
                                background: isGoldenEdge
                                    ? 'radial-gradient(circle, rgba(253, 186, 116, 0.32) 0%, transparent 70%)'
                                    : 'radial-gradient(circle, rgba(254, 240, 138, 0.32) 0%, transparent 70%)',
                            }}
                        />
                        <svg viewBox="0 0 48 48" className="relative w-8 h-8 sm:w-9 sm:h-9 overflow-visible">
                            <defs>
                                <radialGradient id="heroSunCore" cx="40%" cy="35%" r="65%">
                                    <stop offset="0%" stopColor="#fffbeb" />
                                    <stop offset="55%" stopColor={isGoldenEdge ? '#fbbf24' : '#fde047'} />
                                    <stop offset="100%" stopColor={isGoldenEdge ? '#ea580c' : '#d97706'} />
                                </radialGradient>
                            </defs>
                            <g
                                className="tasbih-slow-spin"
                                style={{ transformBox: 'view-box', transformOrigin: '24px 24px' }}
                            >
                                {Array.from({ length: 8 }, (_, idx) => (
                                    <line
                                        key={idx}
                                        x1="24"
                                        y1="4.5"
                                        x2="24"
                                        y2="10"
                                        stroke={isGoldenEdge ? '#fdba74' : '#fef08a'}
                                        strokeWidth="1.75"
                                        strokeLinecap="round"
                                        opacity="0.85"
                                        transform={`rotate(${idx * 45} 24 24)`}
                                    />
                                ))}
                            </g>
                            <circle
                                cx="24"
                                cy="24"
                                r="9.5"
                                fill="url(#heroSunCore)"
                                style={{ filter: 'drop-shadow(0 0 5px rgba(251, 191, 36, 0.55))' }}
                            />
                        </svg>
                    </div>
                ) : (
                    <div className="relative w-12 h-12 flex items-center justify-center hero-moon-float">
                        {/* Outer wide feathered lunar atmosphere */}
                        <div
                            className="absolute w-32 h-32 rounded-full pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(186, 230, 253, 0.2) 0%, rgba(253, 230, 138, 0.07) 42%, transparent 72%)',
                            }}
                        />
                        {/* Soft inner moonlight halo */}
                        <div
                            className="absolute w-16 h-16 rounded-full pointer-events-none"
                            style={{
                                background:
                                    'radial-gradient(circle, rgba(254, 243, 199, 0.26) 0%, transparent 70%)',
                            }}
                        />
                        <svg viewBox="0 0 40 40" className="relative w-7 h-7 sm:w-8 sm:h-8">
                            <defs>
                                <linearGradient id="heroMoonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stopColor="#ffffff" />
                                    <stop offset="55%" stopColor="#fde68a" />
                                    <stop offset="100%" stopColor="#cbd5e1" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M25.5 7.5A12.2 12.2 0 1 0 32.8 27.2 9.8 9.8 0 0 1 25.5 7.5Z"
                                fill="url(#heroMoonGrad)"
                                style={{ filter: 'drop-shadow(0 0 4px rgba(253, 230, 138, 0.5))' }}
                            />
                            <circle cx="31" cy="11" r="1.3" fill="#fef3c7" className="tasbih-star" />
                        </svg>
                    </div>
                )}
            </div>

            {/* Horizon Time Anchors + Phase Badge (cleanly below the 70% horizon line) */}
            <div className="absolute inset-x-3 bottom-1 h-5 flex items-center justify-between text-[10px] leading-none font-medium pointer-events-none">
                <span className={isDay ? 'text-amber-200/85' : 'text-sky-200/80'}>{leftTimeLabel}</span>
                <span className="px-2 py-0.5 rounded-full bg-black/35 border border-white/10 text-[10px] leading-none font-semibold text-emerald-50/90 backdrop-blur-xs">
                    {phaseLabel}{isPreviewing ? ` • ${clockText}` : ''}
                </span>
                <span className={isDay ? 'text-amber-200/85' : 'text-sky-200/80'}>{rightTimeLabel}</span>
            </div>

            {/* 24-hour Timelapse Preview Toggle */}
            {onTogglePreview && (
                <button
                    type="button"
                    onClick={onTogglePreview}
                    title={isPreviewing ? 'লাইভ সময়ে ফিরুন' : '২৪ ঘণ্টার সূর্য-চাঁদ প্রিভিউ দেখুন'}
                    aria-label={isPreviewing ? 'প্রিভিউ থামান' : '২৪ ঘণ্টার অ্যানিমেশন প্রিভিউ'}
                    className={`absolute top-2 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border backdrop-blur-xs transition native-press ${
                        isPreviewing
                            ? 'bg-gold text-[#062319] border-gold shadow-sm'
                            : 'bg-black/30 border-white/15 text-emerald-100/80 hover:text-white hover:bg-black/45'
                    }`}
                >
                    {isPreviewing ? <Square className="w-2.5 h-2.5 fill-current" /> : <Play className="w-2.5 h-2.5 fill-current" />}
                    <span>{isPreviewing ? 'থামান' : '২৪ঘণ্টা'}</span>
                </button>
            )}
        </div>
    );
}
