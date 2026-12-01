import React from 'react';
import { Droplets, Trees, Waves } from 'lucide-react';

// Deterministic starfield so stars never jump on re-renders
const STARS = [
    { cx: 12, cy: 10, r: 1.1, delay: '0s', dur: '2.8s' },
    { cx: 24, cy: 18, r: 0.8, delay: '0.6s', dur: '3.4s' },
    { cx: 38, cy: 8, r: 1.3, delay: '1.1s', dur: '2.5s' },
    { cx: 52, cy: 15, r: 0.9, delay: '0.3s', dur: '3.9s' },
    { cx: 67, cy: 7, r: 1.2, delay: '1.7s', dur: '3.1s' },
    { cx: 81, cy: 14, r: 1.0, delay: '0.9s', dur: '2.7s' },
    { cx: 91, cy: 9, r: 1.4, delay: '0.2s', dur: '3.6s' },
    { cx: 8, cy: 28, r: 0.9, delay: '1.4s', dur: '3.2s' },
    { cx: 19, cy: 36, r: 1.2, delay: '0.5s', dur: '2.9s' },
    { cx: 31, cy: 27, r: 0.8, delay: '1.9s', dur: '4.1s' },
    { cx: 46, cy: 23, r: 1.0, delay: '0.8s', dur: '3.3s' },
    { cx: 60, cy: 31, r: 1.3, delay: '1.2s', dur: '2.6s' },
    { cx: 74, cy: 25, r: 0.9, delay: '0.4s', dur: '3.7s' },
    { cx: 88, cy: 29, r: 1.1, delay: '1.6s', dur: '3.0s' },
    { cx: 15, cy: 48, r: 1.0, delay: '0.7s', dur: '3.5s' },
    { cx: 42, cy: 42, r: 0.8, delay: '1.3s', dur: '2.8s' },
    { cx: 70, cy: 44, r: 1.1, delay: '0.1s', dur: '3.8s' },
    { cx: 94, cy: 41, r: 0.9, delay: '1.0s', dur: '3.1s' },
];

// Deterministic fireflies / noor motes for higher progress
const FIREFLIES = [
    { left: '14%', bottom: '28%', delay: '0s', dur: '4.2s', size: 4 },
    { left: '26%', bottom: '18%', delay: '0.8s', dur: '3.6s', size: 3 },
    { left: '35%', bottom: '34%', delay: '1.5s', dur: '4.8s', size: 5 },
    { left: '64%', bottom: '32%', delay: '0.4s', dur: '4.0s', size: 4 },
    { left: '75%', bottom: '20%', delay: '1.2s', dur: '3.8s', size: 3 },
    { left: '86%', bottom: '29%', delay: '2.0s', dur: '4.5s', size: 4 },
    { left: '48%', bottom: '24%', delay: '0.9s', dur: '3.5s', size: 3 },
    { left: '20%', bottom: '42%', delay: '1.8s', dur: '5.0s', size: 3 },
    { left: '80%', bottom: '40%', delay: '0.6s', dur: '4.3s', size: 4 },
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function CelebrationSparks({ count = 12, className = 'absolute inset-0 pointer-events-none' }) {
    return (
        <div className={className} aria-hidden="true">
            {Array.from({ length: count }, (_, idx) => (
                <span
                    key={idx}
                    className="absolute left-1/2 top-1/2 w-2 h-2 -ml-1 -mt-1 rounded-full bg-amber-300 shadow-[0_0_10px_#fde68a] tasbih-celebrate-spark"
                    style={{ '--spark-angle': `${(idx * 360) / count}deg` }}
                />
            ))}
        </div>
    );
}

function DatePalm({ x, y, palmScale, canopyScale, fruitScale, flip = false, delay = '0s' }) {
    const crownX = flip ? -5 : 5;
    const crownY = -77;
    const trunkPath = flip
        ? 'M-4 0 Q1 -38 -3 -77 L-7 -77 Q-4 -38 4 0 Z'
        : 'M-4 0 Q-1 -38 3 -77 L7 -77 Q4 -38 4 0 Z';

    return (
        <g
            transform={`translate(${x}, ${y}) scale(${palmScale})`}
            className="transition-transform duration-500 ease-out"
        >
            <path d={trunkPath} fill="#3f2718" />
            <g transform={`translate(${crownX}, ${crownY})`}>
                <g className="tasbih-palm-sway" style={{ transformOrigin: '0px 0px', animationDelay: delay }}>
                    <g
                        transform={`scale(${0.25 + canopyScale * 0.75})`}
                        opacity={0.3 + canopyScale * 0.7}
                    >
                        <path d="M0 0 Q-26 -16 -42 4 Q-20 -4 0 0 Z" fill="#15803d" />
                        <path d="M0 0 Q-22 -28 -34 -14 Q-16 -14 0 0 Z" fill="#22c55e" />
                        <path d="M0 0 Q-4 -32 -12 -34 Q-2 -18 0 0 Z" fill="#16a34a" />
                        <path d="M0 0 Q22 -28 36 -12 Q16 -14 0 0 Z" fill="#22c55e" />
                        <path d="M0 0 Q28 -14 42 6 Q20 -4 0 0 Z" fill="#15803d" />
                        <g opacity={fruitScale}>
                            <circle cx="-6" cy="5" r="2.2" fill="#f59e0b" />
                            <circle cx="-3" cy="7" r="2.2" fill="#d97706" />
                            <circle cx="6" cy="5" r="2.2" fill="#f59e0b" />
                        </g>
                    </g>
                </g>
            </g>
        </g>
    );
}

/**
 * Full-bleed sky & horizon atmosphere that evolves seamlessly from
 * Tahajjud Night (0%) -> Sahri Twilight (50%) -> Fajr Golden Dawn (100%).
 */
export function TasbihAtmosphere({ progress, scene }) {
    const p = clamp01(progress);
    const twilightOpacity = clamp01((p - 0.12) / 0.45);
    const dawnOpacity = clamp01((p - 0.48) / 0.52);
    const starsOpacity = clamp01(1 - (p - 0.35) / 0.5);
    const moonOpacity = clamp01(1 - (p - 0.55) / 0.4);
    const sunAuraOpacity = clamp01((p - 0.52) / 0.48);
    const noorOpacity = clamp01((p - 0.42) / 0.45);

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {/* Layer 1: Deep Tahajjud Night */}
            <div
                className="absolute inset-0"
                style={{
                    background: 'linear-gradient(180deg, #031510 0%, #06281d 52%, #02120c 100%)',
                }}
            />

            {/* Layer 2: Mystic Emerald-Teal Twilight */}
            <div
                className="absolute inset-0 transition-opacity duration-500 ease-out"
                style={{
                    opacity: twilightOpacity,
                    background:
                        scene === 'garden'
                            ? 'linear-gradient(180deg, #041d17 0%, #0c3b2f 46%, #16503b 78%, #072219 100%)'
                            : 'linear-gradient(180deg, #041918 0%, #10353b 45%, #284245 78%, #081e17 100%)',
                }}
            />

            {/* Layer 3: Radiant Fajr / Golden Horizon (keeps top dark for crisp text contrast) */}
            <div
                className="absolute inset-0 transition-opacity duration-500 ease-out"
                style={{
                    opacity: dawnOpacity,
                    background:
                        scene === 'garden'
                            ? 'linear-gradient(180deg, #05221a 0%, #0d4434 32%, #2c6443 60%, #a9863a 86%, #092c1e 100%)'
                            : 'linear-gradient(180deg, #052019 0%, #0d3c32 34%, #4f4b32 64%, #c89635 88%, #082018 100%)',
                }}
            />

            {/* Starfield */}
            <svg
                viewBox="0 0 100 60"
                preserveAspectRatio="xMidYMin slice"
                className="absolute inset-x-0 top-0 w-full h-[65%] transition-opacity duration-700"
                style={{ opacity: starsOpacity * 0.9 }}
            >
                {STARS.map((s, idx) => (
                    <circle
                        key={idx}
                        cx={s.cx}
                        cy={s.cy}
                        r={s.r * 0.28}
                        fill="#fef3c7"
                        className="tasbih-star"
                        style={{ animationDelay: s.delay, animationDuration: s.dur }}
                    />
                ))}
            </svg>

            {/* Crescent Moon (glides gently and fades as Fajr sun rises) */}
            <div
                className="absolute right-6 top-20 sm:right-12 sm:top-24 transition-all duration-700 ease-out"
                style={{
                    opacity: moonOpacity * 0.9,
                    transform: `translateY(${p * 18}px) scale(${1 - p * 0.12})`,
                }}
            >
                <div className="relative w-11 h-11 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-amber-200/20 blur-lg" />
                    <svg viewBox="0 0 40 40" className="w-9 h-9 drop-shadow-[0_0_10px_rgba(253,230,138,0.55)]">
                        <path
                            d="M25.5 7.5A12.5 12.5 0 1 0 33 27.2 10.2 10.2 0 0 1 25.5 7.5Z"
                            fill="#fef3c7"
                        />
                    </svg>
                </div>
            </div>

            {/* Horizon Dawn Sunburst Glow (Celestial & Garden) */}
            <div
                className="absolute inset-x-0 bottom-0 h-[55%] transition-opacity duration-700 ease-out"
                style={{ opacity: sunAuraOpacity }}
            >
                <div
                    className="absolute left-1/2 bottom-10 -translate-x-1/2 w-[36rem] h-[22rem] rounded-full blur-3xl"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(253, 224, 130, 0.5) 0%, rgba(212, 175, 55, 0.22) 45%, transparent 72%)',
                    }}
                />
            </div>

            {/* Ambient Noor / Firefly Motes */}
            <div
                className="absolute inset-0 transition-opacity duration-700"
                style={{ opacity: noorOpacity }}
            >
                {FIREFLIES.map((f, idx) => (
                    <span
                        key={idx}
                        className="absolute rounded-full bg-amber-200 tasbih-firefly"
                        style={{
                            left: f.left,
                            bottom: f.bottom,
                            width: f.size,
                            height: f.size,
                            boxShadow: '0 0 8px 2px rgba(253, 230, 138, 0.75)',
                            animationDelay: f.delay,
                            animationDuration: f.dur,
                        }}
                    />
                ))}
            </div>

            {/* Bottom Skyline Silhouette (Mosque Dome & Minarets for Celestial mode) */}
            {scene === 'celestial' && (
                <svg
                    viewBox="0 0 400 110"
                    preserveAspectRatio="xMidYMax slice"
                    className="absolute inset-x-0 bottom-0 w-full h-28 sm:h-32 transition-all duration-700"
                    style={{ opacity: 0.45 + p * 0.45 }}
                >
                    <defs>
                        <linearGradient id="skylineFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={p > 0.6 ? '#0a3326' : '#031710'} />
                            <stop offset="100%" stopColor="#020d09" />
                        </linearGradient>
                    </defs>
                    {/* Distant soft dune */}
                    <path
                        d="M0 88 Q100 68 200 84 T400 80 L400 110 L0 110 Z"
                        fill="rgba(6, 36, 26, 0.65)"
                    />
                    {/* Masjid Skyline + Minarets */}
                    <path
                        d="M0 110 L0 92 L58 92 L62 64 L64 52 L66 64 L70 92 L115 92
                           L118 76 Q135 66 152 76 L155 92 L170 92
                           L173 42 L175 26 L177 42 L180 92
                           L184 74 Q200 44 216 74 L220 92
                           L223 42 L225 26 L227 42 L230 92
                           L245 92 L248 76 Q265 66 282 76 L285 92
                           L328 92 L332 64 L334 52 L336 64 L340 92 L400 92 L400 110 Z"
                        fill="url(#skylineFill)"
                        stroke={p > 0.55 ? 'rgba(245, 208, 108, 0.35)' : 'rgba(212, 175, 55, 0.12)'}
                        strokeWidth="0.7"
                    />
                    {/* Tiny glowing crescent finials */}
                    <circle cx="200" cy="48" r="1.4" fill="#f7e499" opacity={0.3 + p * 0.7} />
                    <circle cx="175" cy="23" r="1.1" fill="#f7e499" opacity={0.3 + p * 0.7} />
                    <circle cx="225" cy="23" r="1.1" fill="#f7e499" opacity={0.3 + p * 0.7} />
                </svg>
            )}

            {/* Top Dark Vignette so header controls & Arabic Dhikr stay razor-sharp */}
            <div
                className="absolute inset-x-0 top-0 h-44"
                style={{
                    background:
                        'linear-gradient(180deg, rgba(2, 15, 10, 0.85) 0%, rgba(2, 15, 10, 0.42) 60%, transparent 100%)',
                }}
            />
        </div>
    );
}

/**
 * Scene 1: Celestial Noor & 33-Bead Glowing Tasbih Ring
 */
export function CelestialStage({
    progress,
    count,
    target,
    laps,
    toBn,
    buttonActive,
    celebrating,
    tapPopKey,
    effects,
}) {
    const p = clamp01(progress);
    const CX = 110;
    const CY = 110;
    const R_ARC = 98;
    const CIRC = 2 * Math.PI * R_ARC;

    // 33 tactile beads arranged from bottom tassel (101 deg) clockwise to (439 deg)
    const BEAD_COUNT = 33;
    const litFloat = p * BEAD_COUNT;
    const litCount = Math.floor(litFloat);
    const activeIndex = p > 0 ? Math.min(BEAD_COUNT - 1, Math.max(0, litCount - 1)) : -1;

    const beads = Array.from({ length: BEAD_COUNT }, (_, i) => {
        const angleDeg = 101 + (i * 338) / (BEAD_COUNT - 1);
        const rad = (angleDeg * Math.PI) / 180;
        const x = CX + 85 * Math.cos(rad);
        const y = CY + 85 * Math.sin(rad);
        const isLit = i < litCount || (p >= 1 && i === BEAD_COUNT - 1);
        const isHead = i === activeIndex;
        return { i, x, y, isLit, isHead };
    });

    return (
        <div className="tasbih-circle relative flex items-center justify-center">
            {/* Soft Ambient Halo */}
            <div
                className={`absolute inset-3 rounded-full transition-all duration-300 pointer-events-none ${
                    celebrating ? 'scale-110' : buttonActive ? 'scale-95' : 'scale-100'
                }`}
                style={{
                    background: `radial-gradient(circle, rgba(212, 175, 55, ${
                        celebrating ? 0.42 : 0.1 + p * 0.22
                    }) 0%, transparent 70%)`,
                }}
            />

            {/* Tap Ripples */}
            {effects.map((fx) => (
                <React.Fragment key={fx.id}>
                    <span
                        className="absolute inset-4 rounded-full border border-gold/70 tasbih-ripple pointer-events-none"
                        aria-hidden="true"
                    />
                    <span
                        className="absolute left-1/2 top-1/3 text-sm font-bold text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] tasbih-float-up pointer-events-none"
                        style={{ marginLeft: `${fx.dx}px` }}
                        aria-hidden="true"
                    >
                        +১
                    </span>
                </React.Fragment>
            ))}

            {/* Celebration Starburst Petals */}
            {celebrating && <CelebrationSparks count={12} />}

            {/* Main Circular SVG (Geometry + Progress Ring + 33 Tasbih Beads + Tassel) */}
            <svg
                viewBox="0 0 220 220"
                className={`w-full h-full transition-transform duration-100 ${
                    buttonActive ? 'scale-[0.96]' : 'scale-100'
                }`}
                aria-hidden="true"
            >
                <defs>
                    <radialGradient id="tasbihCoreBg" cx="50%" cy="40%" r="60%">
                        <stop offset="0%" stopColor="rgba(13, 66, 49, 0.86)" />
                        <stop offset="100%" stopColor="rgba(4, 24, 18, 0.94)" />
                    </radialGradient>
                    <radialGradient id="beadLitGrad" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="#fffbeb" />
                        <stop offset="55%" stopColor="#f4cf6d" />
                        <stop offset="100%" stopColor="#b8860b" />
                    </radialGradient>
                    <radialGradient id="beadHeadGrad" cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="50%" stopColor="#fde68a" />
                        <stop offset="100%" stopColor="#d97706" />
                    </radialGradient>
                    <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation="2.2" result="blur" />
                        <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                {/* Subtle rotating Rub el Hizb (Islamic 8-point star) */}
                <g
                    className="tasbih-slow-spin"
                    style={{ transformBox: 'view-box', transformOrigin: '110px 110px' }}
                >
                    <rect
                        x="60"
                        y="60"
                        width="100"
                        height="100"
                        rx="6"
                        fill="none"
                        stroke={`rgba(212, 175, 55, ${0.12 + p * 0.2})`}
                        strokeWidth="0.9"
                    />
                    <rect
                        x="60"
                        y="60"
                        width="100"
                        height="100"
                        rx="6"
                        fill="none"
                        stroke={`rgba(212, 175, 55, ${0.12 + p * 0.2})`}
                        strokeWidth="0.9"
                        transform="rotate(45 110 110)"
                    />
                </g>

                {/* Inner Glass Disc */}
                <circle
                    cx={CX}
                    cy={CY}
                    r="69"
                    fill="url(#tasbihCoreBg)"
                    stroke="rgba(212, 175, 55, 0.22)"
                    strokeWidth="1"
                />

                {/* Outer Progress Track & Glowing Arc */}
                <circle
                    cx={CX}
                    cy={CY}
                    r={R_ARC}
                    fill="none"
                    stroke="rgba(212, 175, 55, 0.14)"
                    strokeWidth="2.5"
                    strokeDasharray="2 4"
                />
                {target > 0 && (
                    <circle
                        cx={CX}
                        cy={CY}
                        r={R_ARC}
                        fill="none"
                        stroke="#e5c365"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={CIRC}
                        strokeDashoffset={CIRC * (1 - p)}
                        transform={`rotate(90 ${CX} ${CY})`}
                        filter="url(#goldGlow)"
                        className="transition-[stroke-dashoffset] duration-200 ease-out"
                    />
                )}

                {/* Bead Thread Circle */}
                <circle
                    cx={CX}
                    cy={CY}
                    r="85"
                    fill="none"
                    stroke="rgba(212, 175, 55, 0.18)"
                    strokeWidth="0.8"
                />

                {/* 33 Tasbih Beads */}
                {beads.map((b) => (
                    <g key={b.i}>
                        {b.isHead && (
                            <circle
                                cx={b.x}
                                cy={b.y}
                                r="6.8"
                                fill="rgba(253, 230, 138, 0.28)"
                                className="animate-pulse"
                            />
                        )}
                        <circle
                            cx={b.x}
                            cy={b.y}
                            r={b.isHead ? 4.3 : b.isLit ? 3.2 : 2.5}
                            fill={
                                b.isHead
                                    ? 'url(#beadHeadGrad)'
                                    : b.isLit
                                      ? 'url(#beadLitGrad)'
                                      : 'rgba(13, 58, 44, 0.85)'
                            }
                            stroke={
                                b.isLit
                                    ? 'rgba(255, 248, 220, 0.8)'
                                    : 'rgba(212, 175, 55, 0.28)'
                            }
                            strokeWidth={b.isLit ? '0.6' : '0.7'}
                            filter={b.isHead ? 'url(#goldGlow)' : undefined}
                        />
                    </g>
                ))}

                {/* Bottom Imam Bead & Delicate Golden Tassel */}
                <g transform="translate(110, 195)">
                    <ellipse cx="0" cy="0" rx="4.2" ry="3.2" fill="url(#beadLitGrad)" stroke="#fef3c7" strokeWidth="0.5" />
                    <path
                        d="M0 3 L-4.5 14 M0 3 L0 16 M0 3 L4.5 14"
                        stroke="#d4af37"
                        strokeWidth="1.15"
                        strokeLinecap="round"
                        opacity="0.85"
                    />
                </g>
            </svg>

            {/* Center Digital Counter Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span
                    key={tapPopKey}
                    className="text-6xl sm:text-7xl font-black tabular-nums text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)] tasbih-num-pop"
                >
                    {toBn(count)}
                </span>
                <span className="text-sm sm:text-base font-semibold text-gold/90 mt-1">
                    {target > 0 ? `/ ${toBn(target)}` : 'অসীম গণনা'}
                </span>
                {laps > 0 && (
                    <span className="mt-2 px-2.5 py-0.5 rounded-full bg-gold/15 border border-gold/30 text-xs font-semibold text-amber-100">
                        চক্র: {toBn(laps)}
                    </span>
                )}
            </div>
        </div>
    );
}

/**
 * Scene 2: Living Oasis of Mercy (Milestones + Counter Medallion + Fountain + Flowing River + Blooming Garden)
 */
export function GardenStage({
    progress,
    count,
    target,
    laps,
    toBn,
    buttonActive,
    celebrating,
    tapPopKey,
    effects,
}) {
    const p = clamp01(progress);

    // 3 spiritual growth stages
    const stageIdx = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
    const milestones = [
        { label: 'রহমতের বৃষ্টি', icon: Droplets },
        { label: 'সবুজ বাগিচা', icon: Trees },
        { label: 'জান্নাতের নহর', icon: Waves },
    ];

    // Smooth botanical growth curves
    const palmScale = 0.42 + clamp01(p / 0.72) * 0.62;
    const canopyScale = clamp01((p - 0.16) / 0.45);
    const fruitScale = clamp01((p - 0.42) / 0.38);
    const branchRiverOpacity = clamp01((p - 0.5) / 0.3);
    const grassScale = 0.25 + clamp01(p / 0.65) * 0.8;
    const flowerScale = clamp01((p - 0.38) / 0.4);

    const RING_R = 44;
    const RING_C = 2 * Math.PI * RING_R;

    return (
        <div className="w-full h-full flex flex-col items-center justify-between relative">
            {/* Milestone Progress Strip */}
            <div className="w-full max-w-xs shrink-0 pt-0.5 z-10 pointer-events-none">
                <div className="flex items-center justify-between text-[11px] font-semibold mb-1 px-0.5">
                    {milestones.map((m, idx) => {
                        const Icon = m.icon;
                        const active = idx <= stageIdx;
                        const current = idx === stageIdx;
                        return (
                            <span
                                key={m.label}
                                className={`flex items-center gap-1 transition-colors duration-300 ${
                                    current
                                        ? 'text-amber-200'
                                        : active
                                          ? 'text-emerald-200/85'
                                          : 'text-emerald-100/40'
                                }`}
                            >
                                <Icon className="w-3 h-3" />
                                <span>{m.label}</span>
                            </span>
                        );
                    })}
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden backdrop-blur-xs border border-white/10">
                    <div
                        className="h-full rounded-full transition-all duration-300 ease-out"
                        style={{
                            width: `${Math.max(4, p * 100)}%`,
                            background: 'linear-gradient(90deg, #38bdf8 0%, #34d399 48%, #f4cf6d 100%)',
                            boxShadow: '0 0 10px rgba(244, 207, 109, 0.5)',
                        }}
                    />
                </div>
            </div>

            {/* Frosted Glass Counter Medallion */}
            <div
                className={`relative z-20 mt-1 flex items-center justify-center transition-transform duration-100 pointer-events-none ${
                    buttonActive ? 'scale-95' : 'scale-100'
                }`}
            >
                <div className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-full flex flex-col items-center justify-center bg-[#042117]/70 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
                    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
                        <circle
                            cx="50"
                            cy="50"
                            r={RING_R}
                            fill="none"
                            stroke="rgba(212, 175, 55, 0.18)"
                            strokeWidth="3"
                        />
                        {target > 0 && (
                            <circle
                                cx="50"
                                cy="50"
                                r={RING_R}
                                fill="none"
                                stroke="#f4cf6d"
                                strokeWidth="3.2"
                                strokeLinecap="round"
                                strokeDasharray={RING_C}
                                strokeDashoffset={RING_C * (1 - p)}
                                className="transition-[stroke-dashoffset] duration-200"
                            />
                        )}
                    </svg>

                    <span
                        key={tapPopKey}
                        className="text-5xl sm:text-6xl font-black tabular-nums text-white drop-shadow tasbih-num-pop"
                    >
                        {toBn(count)}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-gold/90 mt-0.5">
                        {target > 0 ? `/ ${toBn(target)}` : 'ট্যাপ করুন'}
                    </span>
                    {laps > 0 && (
                        <span className="mt-1 px-2 py-0.5 rounded-full bg-gold/15 border border-gold/30 text-[10px] font-semibold text-amber-100">
                            চক্র: {toBn(laps)}
                        </span>
                    )}
                </div>

                {/* Floating +1 spawned per tap */}
                {effects.map((fx) => (
                    <span
                        key={fx.id}
                        className="absolute -top-1 text-xs font-bold text-amber-200 tasbih-float-up"
                        style={{ marginLeft: `${fx.dx}px` }}
                    >
                        +১
                    </span>
                ))}
            </div>

            {/* Celebration Sparkles */}
            {celebrating && (
                <CelebrationSparks
                    count={10}
                    className="absolute inset-x-0 top-1/3 h-10 pointer-events-none z-30"
                />
            )}

            {/* Living Oasis & Octagonal Fountain SVG */}
            <div className="w-full flex-1 min-h-0 flex items-end justify-center relative pointer-events-none -mt-4">
                <svg
                    viewBox="0 0 400 220"
                    preserveAspectRatio="xMidYMax meet"
                    className="w-full h-full max-h-64 overflow-visible"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="oasisGround" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={p > 0.4 ? '#0f4c36' : '#07241a'} />
                            <stop offset="100%" stopColor={p > 0.4 ? '#082b1e' : '#03130d'} />
                        </linearGradient>
                        <linearGradient id="riverWater" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#67e8f9" />
                            <stop offset="50%" stopColor="#22d3ee" />
                            <stop offset="100%" stopColor="#0891b2" />
                        </linearGradient>
                        <radialGradient id="fountainWater" cx="50%" cy="45%" r="55%">
                            <stop offset="0%" stopColor="#ecfeff" />
                            <stop offset="55%" stopColor="#38bdf8" />
                            <stop offset="100%" stopColor="#0369a1" />
                        </radialGradient>
                        <radialGradient id="fountainGlow" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.55)" />
                            <stop offset="100%" stopColor="transparent" />
                        </radialGradient>
                    </defs>

                    {/* Rolling Oasis Terrain */}
                    <path
                        d="M-30 120 Q90 95 200 112 T430 108 L430 230 L-30 230 Z"
                        fill="url(#oasisGround)"
                        className="transition-colors duration-700"
                    />
                    <path
                        d="M-30 142 Q120 122 220 138 T430 130 L430 230 L-30 230 Z"
                        fill={p > 0.45 ? '#0b3d2b' : '#051c14'}
                        opacity="0.85"
                    />

                    {/* Ambient Glow under Fountain */}
                    <ellipse cx="200" cy="112" rx="95" ry="38" fill="url(#fountainGlow)" opacity={0.35 + p * 0.65} />

                    {/* Secondary Tributary River (emerges in second half) */}
                    <path
                        d="M210 122 C245 135, 305 132, 415 118 L415 134 C308 150, 250 155, 204 136 Z"
                        fill="url(#riverWater)"
                        opacity={branchRiverOpacity * 0.85}
                        className="transition-opacity duration-700"
                    />

                    {/* Main Flowing River from Fountain */}
                    <path
                        d="M192 118 C184 145, 224 162, 198 188 C178 206, 186 218, 192 225 L226 225 C220 212, 212 200, 232 182 C254 162, 212 142, 208 118 Z"
                        fill="url(#riverWater)"
                        opacity={0.45 + p * 0.55}
                    />
                    {/* Animated Flow Shimmer Lines inside River */}
                    <path
                        d="M200 122 C196 146, 226 162, 210 186 C198 202, 203 214, 206 224"
                        fill="none"
                        stroke="rgba(236, 254, 255, 0.65)"
                        strokeWidth="1.6"
                        strokeDasharray="6 10"
                        className="tasbih-river-flow"
                    />

                    {/* Central Islamic Marble Fountain (Hawd) */}
                    <g transform="translate(200, 108)">
                        {/* Stone outer rim */}
                        <ellipse cx="0" cy="4" rx="34" ry="15" fill="#334155" stroke="#94a3b8" strokeWidth="1" />
                        <ellipse cx="0" cy="0" rx="34" ry="14" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.2" />
                        {/* Gold trim */}
                        <ellipse cx="0" cy="0" rx="30" ry="11.5" fill="none" stroke="rgba(244, 207, 109, 0.65)" strokeWidth="0.9" />
                        {/* Water basin */}
                        <ellipse cx="0" cy="0.5" rx="28" ry="10.5" fill="url(#fountainWater)" />
                        {/* Spillway */}
                        <path d="M-5 8 Q0 14 5 8 L7 15 Q0 17 -7 15 Z" fill="#67e8f9" opacity="0.85" />

                        {/* Falling Mercy Droplets landing right in the center of the fountain */}
                        {effects.map((fx) => (
                            <g key={fx.id}>
                                <path
                                    d="M0 -8 C2.5 -4 4 -1 4 1.5 A4 4 0 1 1 -4 1.5 C-4 -1 -2.5 -4 0 -8 Z"
                                    fill="#bae6fd"
                                    stroke="#ffffff"
                                    strokeWidth="0.6"
                                    className="tasbih-svg-droplet"
                                />
                                <ellipse
                                    cx="0"
                                    cy="0"
                                    rx="18"
                                    ry="7"
                                    fill="none"
                                    stroke="#ecfeff"
                                    strokeWidth="1.5"
                                    className="tasbih-water-ripple"
                                    style={{ transformOrigin: '0px 0px' }}
                                />
                            </g>
                        ))}
                    </g>

                    {/* Left & Right Date Palms */}
                    <DatePalm x={62} y={132} palmScale={palmScale} canopyScale={canopyScale} fruitScale={fruitScale} />
                    <DatePalm x={338} y={128} palmScale={palmScale} canopyScale={canopyScale} fruitScale={fruitScale} flip delay="1.2s" />

                    {/* Midground Fruit / Olive Trees */}
                    {[
                        { x: 118, y: 112, s: 0.78 },
                        { x: 284, y: 110, s: 0.82 },
                    ].map((tree, idx) => (
                        <g
                            key={idx}
                            transform={`translate(${tree.x}, ${tree.y}) scale(${(0.35 + canopyScale * 0.65) * tree.s})`}
                            opacity={0.25 + canopyScale * 0.75}
                        >
                            <rect x="-2" y="-14" width="4" height="16" rx="1.5" fill="#4a2e1d" />
                            <circle cx="0" cy="-22" r="13" fill="#15803d" />
                            <circle cx="-7" cy="-18" r="9" fill="#16a34a" />
                            <circle cx="7" cy="-18" r="9" fill="#22c55e" />
                            <g opacity={fruitScale}>
                                <circle cx="-4" cy="-21" r="1.7" fill="#fbbf24" />
                                <circle cx="5" cy="-17" r="1.7" fill="#fbbf24" />
                                <circle cx="1" cy="-26" r="1.7" fill="#fbbf24" />
                            </g>
                        </g>
                    ))}

                    {/* Grass Tufts & Blooming Oasis Flowers */}
                    {[
                        { x: 96, y: 158 },
                        { x: 138, y: 175 },
                        { x: 155, y: 146 },
                        { x: 256, y: 168 },
                        { x: 298, y: 152 },
                        { x: 325, y: 180 },
                        { x: 76, y: 184 },
                    ].map((g, idx) => (
                        <g key={idx} transform={`translate(${g.x}, ${g.y}) scale(${grassScale})`}>
                            <path
                                d="M0 0 Q-4 -8 -7 -11 M0 0 Q0 -10 1 -13 M0 0 Q5 -8 8 -10"
                                fill="none"
                                stroke="#34d399"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                opacity={0.35 + p * 0.65}
                            />
                            {flowerScale > 0.05 && (
                                <circle
                                    cx="1"
                                    cy="-13"
                                    r={2.2 * flowerScale}
                                    fill={idx % 2 === 0 ? '#fde68a' : '#f9a8d4'}
                                    opacity={flowerScale}
                                />
                            )}
                        </g>
                    ))}
                </svg>
            </div>
        </div>
    );
}
