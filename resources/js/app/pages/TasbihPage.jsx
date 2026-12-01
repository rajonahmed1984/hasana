import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ArrowLeft,
    RotateCcw,
    Volume2,
    VolumeX,
    Smartphone,
    Sparkles,
    ChevronDown,
    MoonStar,
    Trees,
    Info,
    X,
} from 'lucide-react';
import { Layout } from '../components/Layout';
import { TasbihAtmosphere, CelestialStage, GardenStage } from '../components/TasbihScenes';
import { hapticImpact } from '../native';

const DHIKR_PRESETS = [
    {
        id: 'subhanallah',
        title_bn: 'সুবহানাল্লাহ',
        title_ar: 'سُبْحَانَ اللَّهِ',
        transliteration: 'SubhanAllah',
        pronunciation_bn: 'সুবহানাল্লাহ',
        meaning: 'আল্লাহ অতি পবিত্র ও সকল ত্রুটিমুক্ত।',
        virtue: 'মিজানের পাল্লায় অত্যন্ত ভারী এবং আল্লাহর সবচেয়ে প্রিয় বাক্য।',
        target: 33,
    },
    {
        id: 'alhamdulillah',
        title_bn: 'আলহামদুলিল্লাহ',
        title_ar: 'الْحَمْدُ لِلَّهِ',
        transliteration: 'Alhamdulillah',
        pronunciation_bn: 'আলহামদুলিল্লাহ',
        meaning: 'সকল প্রশংসা কেবল আল্লাহর জন্য।',
        virtue: 'মিজানের পাল্লাকে নেকি দ্বারা পূর্ণ করে দেয়।',
        target: 33,
    },
    {
        id: 'allahuakbar',
        title_bn: 'আল্লাহু আকবার',
        title_ar: 'اللَّهُ أَكْبَرُ',
        transliteration: 'Allahu Akbar',
        pronunciation_bn: 'আল্লাহু আকবার',
        meaning: 'আল্লাহ সর্বশ্রেষ্ঠ ও মহান।',
        virtue: 'আসমান ও জমিনের মধ্যবর্তী শূন্যস্থানকে সওয়াবে পূর্ণ করে।',
        target: 34,
    },
    {
        id: 'la_ilaha_illallah',
        title_bn: 'লা ইলাহা ইল্লাল্লাহ',
        title_ar: 'لَا إِلَهَ إِلَّا اللَّهُ',
        transliteration: 'La ilaha illallah',
        pronunciation_bn: 'লা ইলাহা ইল্লাল্লাহ',
        meaning: 'আল্লাহ ছাড়া কোনো সত্য উপাস্য নেই।',
        virtue: 'সর্বোত্তম জিকির এবং জান্নাতের চাবিকাঠি।',
        target: 100,
    },
    {
        id: 'astaghfirullah',
        title_bn: 'আস্তাগফিরুল্লাহ',
        title_ar: 'أَسْتَغْفِرُ اللَّهَ',
        transliteration: 'Astaghfirullah',
        pronunciation_bn: 'আস্তাগফিরুল্লাহ',
        meaning: 'আমি আল্লাহর কাছে ক্ষমা প্রার্থনা করছি।',
        virtue: 'রিজিকে বরকত, দুশ্চিন্তা মুক্তি এবং গুনাহ মাফের শ্রেষ্ঠ মাধ্যম।',
        target: 100,
    },
    {
        id: 'darood',
        title_bn: 'দরূদ শরীফ',
        title_ar: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
        transliteration: 'Allahumma Salli Ala Muhammad',
        pronunciation_bn: 'আল্লাহুম্মা সাল্লি আলা মুহাম্মাদ',
        meaning: 'হে আল্লাহ! হযরত মুহাম্মাদ (সা.)-এর ওপর শান্তি ও রহমত বর্ষণ করুন।',
        virtue: 'একবার পাঠে ১০টি রহমত বর্ষিত হয়, ১০টি গুনাহ মাফ হয় এবং ১০টি মর্যাদা বৃদ্ধি পায়।',
        target: 100,
    },
    {
        id: 'subhanallahi_bihamdihi',
        title_bn: 'সুবহানাল্লাহি ওয়া বিহামদিহি',
        title_ar: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ',
        transliteration: 'SubhanAllahi wa bihamdihi, SubhanAllahil Azeem',
        pronunciation_bn: 'সুবহানাল্লাহি ওয়া বিহামদিহি, সুবহানাল্লাহিল আযীম',
        meaning: 'আল্লাহর প্রশংসাসহ তাঁর পবিত্রতা ঘোষণা করছি, মহান আল্লাহ পরম পবিত্র।',
        virtue: 'জিহ্বায় উচ্চারণে সহজ কিন্তু কিয়ামতের পাল্লায় অত্যন্ত ভারী দুটি বাক্য।',
        target: 100,
    },
    {
        id: 'la_hawla',
        title_bn: 'লা হাওলা ওয়ালা কুওয়াতা ইল্লা বিল্লাহ',
        title_ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
        transliteration: 'La hawla wa la quwwata illa billah',
        pronunciation_bn: 'লা হাওলা ওয়ালা কুওয়াতা ইল্লা বিল্লাহ',
        meaning: 'আল্লাহর সাহায্য ছাড়া অনিষ্ট থেকে বাঁচার বা সৎকাজ করার কোনো শক্তি নেই।',
        virtue: 'জান্নাতের অমূল্য রত্নভাণ্ডারের অন্যতম একটি রত্ন।',
        target: 33,
    },
    {
        id: 'hasbunallah',
        title_bn: 'হাসবুনাল্লাহু ওয়া নি\'মাল ওয়াকিল',
        title_ar: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
        transliteration: 'Hasbunallahu wa ni\'mal wakeel',
        pronunciation_bn: 'হাসবুনাল্লাহু ওয়া নি\'মাল ওয়াকীল',
        meaning: 'আল্লাহই আমাদের জন্য যথেষ্ট এবং তিনি উত্তম কর্মবিধায়ক।',
        virtue: 'বিপদ, শঙ্কা ও কঠিন সময়ে মুমিনের সর্বশ্রেষ্ঠ ভরসা।',
        target: 100,
    },
];

const TARGET_PRESETS = [33, 99, 100, 300, 1000, 0]; // 0 = unlimited

const SCENES = [
    { id: 'celestial', label: 'নূরানী চক্র', icon: MoonStar },
    { id: 'garden', label: 'রহমতের বাগান', icon: Trees },
];

// ── Sound ──
// One AudioContext for the whole page. Creating a new one per tap hits the
// browser / WebView limit after a few taps and the sound drops out.
let audioCtx = null;

const getAudioCtx = () => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx || audioCtx.state === 'closed') audioCtx = new AudioCtx();
    // Suspended after backgrounding / autoplay policy; a tap is a user gesture so resume works
    if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
    return audioCtx;
};

const playTone = (ctx, freq, start, duration, volume, type = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    // Short attack avoids the click a hard start makes
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
};

const playTapSound = () => {
    try {
        const ctx = getAudioCtx();
        if (!ctx) return;
        playTone(ctx, 880, ctx.currentTime, 0.06, 0.14);
    } catch {
        // ignore audio error
    }
};

// Rising four-note chime for a completed round
const playCompleteSound = () => {
    try {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const t = ctx.currentTime;
        [1046.5, 1318.5, 1568, 2093].forEach((freq, i) => {
            playTone(ctx, freq, t + i * 0.13, 0.7, 0.16, 'triangle');
        });
    } catch {
        // ignore audio error
    }
};

export function TasbihPage() {
    const navigate = useNavigate();

    // Visual animation scene ('celestial' or 'garden')
    const [scene, setScene] = useState(() => {
        try {
            const saved = localStorage.getItem('hasana-tasbih-scene');
            return saved === 'garden' ? 'garden' : 'celestial';
        } catch {
            return 'celestial';
        }
    });

    // Selected Dhikr index
    const [selectedDhikrIndex, setSelectedDhikrIndex] = useState(() => {
        try {
            return parseInt(localStorage.getItem('hasana-tasbih-dhikr-idx') || '0', 10);
        } catch {
            return 0;
        }
    });

    const currentDhikr = DHIKR_PRESETS[selectedDhikrIndex] || DHIKR_PRESETS[0];

    // Current Count
    const [count, setCount] = useState(() => {
        try {
            return parseInt(localStorage.getItem(`hasana-tasbih-count-${currentDhikr.id}`) || '0', 10);
        } catch {
            return 0;
        }
    });

    // Target (33, 99, 100, etc. or 0 for unlimited)
    const [target, setTarget] = useState(() => {
        try {
            const saved = localStorage.getItem(`hasana-tasbih-target-${currentDhikr.id}`);
            return saved !== null ? parseInt(saved, 10) : currentDhikr.target;
        } catch {
            return currentDhikr.target;
        }
    });

    // Completed Laps/Cycles
    const [laps, setLaps] = useState(() => {
        try {
            return parseInt(localStorage.getItem(`hasana-tasbih-laps-${currentDhikr.id}`) || '0', 10);
        } catch {
            return 0;
        }
    });

    // Sound and vibration toggles
    const [soundEnabled, setSoundEnabled] = useState(() => {
        try {
            return localStorage.getItem('hasana-tasbih-sound') === 'true';
        } catch {
            return false;
        }
    });

    const [vibrationEnabled, setVibrationEnabled] = useState(() => {
        try {
            return localStorage.getItem('hasana-tasbih-vibrate') !== 'false';
        } catch {
            return true;
        }
    });

    // Virtue drawer & animation states
    const [showVirtue, setShowVirtue] = useState(false);
    const [celebrating, setCelebrating] = useState(false);
    const [buttonActive, setButtonActive] = useState(false);
    const [tapPopKey, setTapPopKey] = useState(0);
    const [effects, setEffects] = useState([]);

    // Save count & preferences
    useEffect(() => {
        try {
            localStorage.setItem(`hasana-tasbih-count-${currentDhikr.id}`, String(count));
            localStorage.setItem(`hasana-tasbih-laps-${currentDhikr.id}`, String(laps));
            localStorage.setItem(`hasana-tasbih-target-${currentDhikr.id}`, String(target));
            localStorage.setItem('hasana-tasbih-dhikr-idx', String(selectedDhikrIndex));
        } catch {
            // ignore
        }
    }, [count, laps, target, currentDhikr.id, selectedDhikrIndex]);

    const handleSceneChange = (nextScene) => {
        if (nextScene === scene) return;
        hapticImpact();
        setScene(nextScene);
        try {
            localStorage.setItem('hasana-tasbih-scene', nextScene);
        } catch {
            // ignore
        }
    };

    // Handle Dhikr Change
    const handleSelectDhikr = (idx) => {
        hapticImpact();
        setSelectedDhikrIndex(idx);
        setCelebrating(false);
        const dhikr = DHIKR_PRESETS[idx];
        const savedCount = parseInt(localStorage.getItem(`hasana-tasbih-count-${dhikr.id}`) || '0', 10);
        const savedLaps = parseInt(localStorage.getItem(`hasana-tasbih-laps-${dhikr.id}`) || '0', 10);
        const savedTarget = localStorage.getItem(`hasana-tasbih-target-${dhikr.id}`);
        setCount(savedCount);
        setLaps(savedLaps);
        setTarget(savedTarget !== null ? parseInt(savedTarget, 10) : dhikr.target);
    };

    // Latest count for fast taps; side effects stay out of the state updater
    const countRef = useRef(count);
    useEffect(() => { countRef.current = count; }, [count]);
    const celebrateTimer = useRef(null);
    const pressTimer = useRef(null);
    const effectTimers = useRef(new Set());
    const fxIdRef = useRef(0);

    useEffect(() => () => {
        clearTimeout(celebrateTimer.current);
        clearTimeout(pressTimer.current);
        effectTimers.current.forEach((t) => clearTimeout(t));
        effectTimers.current.clear();
    }, []);

    const spawnTapEffect = useCallback(() => {
        const id = ++fxIdRef.current;
        const dx = ((id % 5) - 2) * 10;
        setEffects((prev) => [...prev.slice(-6), { id, dx }]);
        const timer = setTimeout(() => {
            effectTimers.current.delete(timer);
            setEffects((prev) => prev.filter((item) => item.id !== id));
        }, 850);
        effectTimers.current.add(timer);
    }, []);

    // Increment count on tap
    const handleTapCount = useCallback(() => {
        setButtonActive(true);
        setTapPopKey((k) => k + 1);
        spawnTapEffect();
        clearTimeout(pressTimer.current);
        pressTimer.current = setTimeout(() => setButtonActive(false), 120);

        if (vibrationEnabled) {
            hapticImpact();
        }

        const next = countRef.current + 1;
        if (target > 0 && next >= target) {
            // Round complete: chime plays and celebration holds full visual bloom briefly
            countRef.current = 0;
            setCount(0);
            setLaps((l) => l + 1);
            playCompleteSound();
            setCelebrating(true);
            clearTimeout(celebrateTimer.current);
            celebrateTimer.current = setTimeout(() => setCelebrating(false), 1800);
            return;
        }

        // If user taps quickly before celebration ends, start fresh immediately
        if (celebrating) {
            clearTimeout(celebrateTimer.current);
            setCelebrating(false);
        }

        countRef.current = next;
        setCount(next);
        if (soundEnabled) playTapSound();
    }, [target, vibrationEnabled, soundEnabled, celebrating, spawnTapEffect]);

    // Keyboard support (Space bar to count)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
                e.preventDefault();
                handleTapCount();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [handleTapCount]);

    // Reset current count
    const handleReset = () => {
        hapticImpact();
        if (window.confirm('আপনি কি বর্তমান তসবিহ গণনা রিসেট করতে চান?')) {
            countRef.current = 0;
            setCount(0);
            setLaps(0);
            setCelebrating(false);
        }
    };

    // Toggle Sound
    const toggleSound = () => {
        hapticImpact();
        const next = !soundEnabled;
        setSoundEnabled(next);
        try { localStorage.setItem('hasana-tasbih-sound', String(next)); } catch {}
    };

    // Toggle Vibration
    const toggleVibration = () => {
        hapticImpact();
        const next = !vibrationEnabled;
        setVibrationEnabled(next);
        try { localStorage.setItem('hasana-tasbih-vibrate', String(next)); } catch {}
    };

    // Smooth visual progress (0..1); holds at 1 during round-complete celebration
    const visualProgress = celebrating
        ? 1
        : target > 0
          ? Math.min(1, count / target)
          : (count % 100) / 100;

    // Convert number to Bengali digits
    const toBn = (num) => {
        const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
        return String(num).replace(/\d/g, (d) => bnDigits[Number(d)]);
    };

    const iconBtn = (active) => `w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition native-press backdrop-blur-sm border ${
        active
            ? 'bg-gold/25 border-gold/40 text-gold'
            : 'bg-black/25 border-white/10 text-emerald-100/70 hover:text-white'
    }`;

    return (
        <Layout>
            {/* Full-bleed living atmospheric canvas between header and bottom nav */}
            <main className="tasbih-screen relative bg-[#031510] text-white select-none overflow-hidden">
                <TasbihAtmosphere progress={visualProgress} scene={scene} />

                <div className="relative z-10 mx-auto max-w-md h-full flex flex-col px-4 py-2.5 gap-2">
                    {/* Controls: back, dhikr selector, sound, vibration, reset */}
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            aria-label="ফিরে যান"
                            onClick={() => { hapticImpact(); navigate(-1); }}
                            className={`${iconBtn(false)} !text-emerald-100/90`}
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </button>
                        <div className="relative flex-1 min-w-0">
                            <select
                                value={selectedDhikrIndex}
                                onChange={(e) => handleSelectDhikr(Number(e.target.value))}
                                aria-label="জিকির নির্বাচন করুন"
                                className="w-full h-9 bg-black/30 backdrop-blur-sm border border-gold/35 text-gold font-semibold text-sm rounded-xl pl-3 pr-8 appearance-none outline-none truncate cursor-pointer"
                            >
                                {DHIKR_PRESETS.map((d, i) => (
                                    <option key={d.id} value={i} className="bg-[#052016] text-emerald-100">
                                        {d.title_bn}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="w-4 h-4 text-gold absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                        <button type="button" onClick={toggleSound} aria-label={soundEnabled ? 'সাউন্ড বন্ধ করুন' : 'সাউন্ড চালু করুন'} className={iconBtn(soundEnabled)}>
                            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                        </button>
                        <button type="button" onClick={toggleVibration} aria-label={vibrationEnabled ? 'ভাইব্রেশন বন্ধ করুন' : 'ভাইব্রেশন চালু করুন'} className={iconBtn(vibrationEnabled)}>
                            <Smartphone className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={handleReset} aria-label="গণনা রিসেট করুন" className={`${iconBtn(false)} !text-red-300/85`}>
                            <RotateCcw className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Current dhikr */}
                    <div className="text-center shrink-0">
                        <p className="font-arabic text-2xl font-bold text-gold leading-relaxed line-clamp-2 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]" dir="rtl">
                            {currentDhikr.title_ar}
                        </p>
                        <p className="text-base font-semibold text-white mt-0.5 line-clamp-1">
                            {currentDhikr.pronunciation_bn}
                        </p>
                        <p className="text-xs sm:text-sm text-emerald-100/75 mt-0.5 line-clamp-1">
                            {currentDhikr.meaning}
                        </p>
                    </div>

                    {/* Scene Switcher & Virtue Pill */}
                    <div className="flex items-center justify-center gap-2 shrink-0">
                        <div
                            className="inline-flex items-center p-0.5 rounded-full bg-black/30 backdrop-blur-sm border border-white/10"
                            role="tablist"
                            aria-label="তাসবিহ অ্যানিমেশন থিম"
                        >
                            {SCENES.map((s) => {
                                const Icon = s.icon;
                                const active = scene === s.id;
                                return (
                                    <button
                                        key={s.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => handleSceneChange(s.id)}
                                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all native-press ${
                                            active
                                                ? 'bg-gold text-[#06241a] shadow-sm'
                                                : 'text-emerald-100/75 hover:text-white'
                                        }`}
                                    >
                                        <Icon className="w-3 h-3" />
                                        <span>{s.label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            type="button"
                            onClick={() => { hapticImpact(); setShowVirtue((v) => !v); }}
                            aria-label="জিকিরের ফজিলত দেখুন"
                            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition native-press backdrop-blur-sm ${
                                showVirtue
                                    ? 'bg-gold/25 border-gold/45 text-amber-100'
                                    : 'bg-black/30 border-white/10 text-emerald-100/75 hover:text-white'
                            }`}
                        >
                            <Info className="w-3 h-3" />
                            <span>ফজিলত</span>
                        </button>
                    </div>

                    {/* Interactive Stage: Tap anywhere inside to count */}
                    <div className="tasbih-stage flex-1 min-h-0 flex items-center justify-center relative">
                        {showVirtue && (
                            <div className="absolute top-1 inset-x-2 z-30 rounded-2xl bg-[#052319]/90 backdrop-blur-md border border-gold/35 px-3.5 py-2.5 text-center shadow-xl animate-fade-scale">
                                <button
                                    type="button"
                                    onClick={() => setShowVirtue(false)}
                                    aria-label="বন্ধ করুন"
                                    className="absolute right-2 top-2 text-emerald-100/60 hover:text-white"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                                <p className="text-[11px] font-bold text-gold mb-0.5">ফজিলত</p>
                                <p className="text-xs text-emerald-50/95 leading-relaxed pr-4">
                                    {currentDhikr.virtue}
                                </p>
                            </div>
                        )}

                        {celebrating && (
                            <div className="absolute top-1 px-3.5 py-1 rounded-full bg-gold text-[#06241a] font-bold text-xs shadow-[0_0_20px_rgba(212,175,55,0.6)] flex items-center gap-1.5 z-30 animate-scale-in pointer-events-none">
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>মাশাআল্লাহ! {toBn(laps)} চক্র সম্পন্ন</span>
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleTapCount}
                            aria-label="গণনা করুন"
                            className="w-full h-full flex items-center justify-center cursor-pointer touch-manipulation focus:outline-none relative"
                        >
                            {scene === 'garden' ? (
                                <GardenStage
                                    progress={visualProgress}
                                    count={count}
                                    target={target}
                                    laps={laps}
                                    toBn={toBn}
                                    buttonActive={buttonActive}
                                    celebrating={celebrating}
                                    tapPopKey={tapPopKey}
                                    effects={effects}
                                />
                            ) : (
                                <CelestialStage
                                    progress={visualProgress}
                                    count={count}
                                    target={target}
                                    laps={laps}
                                    toBn={toBn}
                                    buttonActive={buttonActive}
                                    celebrating={celebrating}
                                    tapPopKey={tapPopKey}
                                    effects={effects}
                                />
                            )}
                        </button>
                    </div>

                    {/* Target presets */}
                    <div className="flex items-center justify-center gap-1.5 flex-wrap shrink-0">
                        {TARGET_PRESETS.map((t) => (
                            <button
                                key={t}
                                type="button"
                                onClick={() => { hapticImpact(); setTarget(t); setCelebrating(false); }}
                                className={`min-w-[2.75rem] px-2.5 py-1 rounded-lg text-sm sm:text-base font-bold transition native-press backdrop-blur-sm border ${
                                    target === t
                                        ? 'bg-gold border-gold text-[#06241a] shadow-[0_0_12px_rgba(212,175,55,0.4)]'
                                        : 'bg-black/30 border-white/10 text-emerald-100/80 hover:text-white'
                                }`}
                            >
                                {t === 0 ? '∞' : toBn(t)}
                            </button>
                        ))}
                    </div>
                </div>
            </main>
        </Layout>
    );
}
