import React from 'react';
import {
    RotateCcw,
    Check,
    ArrowUp,
    ArrowDown,
    ArrowRight,
    Undo2,
    Mountain,
    ChevronUp,
    ChevronDown,
    ShieldAlert,
    HelpCircle,
    ListCheck,
} from 'lucide-react';
import { KaabaIcon } from './IslamicIcons';

const toBn = (num) => String(num).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);

function LapStepPills({ total = 7, current, completed }) {
    return (
        <div className="grid grid-cols-7 gap-1.5 w-full">
            {Array.from({ length: total }, (_, idx) => {
                const n = idx + 1;
                const isDone = completed || n < current;
                const isActive = !completed && n === current;
                return (
                    <div
                        key={n}
                        className={`h-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums border transition-all ${
                            isDone
                                ? 'bg-emerald-600/20 dark:bg-emerald-500/20 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                                : isActive
                                  ? 'bg-gold text-[#062319] border-gold shadow-sm scale-[1.04]'
                                  : 'bg-muted/50 border-border text-muted-foreground'
                        }`}
                    >
                        {isDone ? <Check className="w-3.5 h-3.5" /> : toBn(n)}
                    </div>
                );
            })}
        </div>
    );
}

/**
 * Compact, zero-scroll Interactive 2-Lane Mas'a Corridor for Safa & Marwa Sa'i (7 laps)
 */
export function SaiInteractiveTracker({
    saiLap,
    saiCompleted,
    onIncrement,
    onDecrement,
    onReset,
}) {
    // Odd laps (1, 3, 5, 7): Safa -> Marwa (Right lane, moving UP)
    // Even laps (2, 4, 6): Marwa -> Safa (Left lane, moving DOWN)
    const goingToMarwa = saiLap % 2 === 1;
    const goingToSafa = !goingToMarwa;

    return (
        <div className="rounded-2xl bg-card border-2 border-emerald-500/30 p-3.5 sm:p-5 shadow-sm flex flex-col gap-2.5">
            {/* Compact Header */}
            <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="text-base sm:text-xl font-extrabold text-foreground leading-tight truncate">
                        সাফা ও মারওয়া সাঈ ({toBn(7)} বার)
                    </h3>
                    <p className="text-[11px] text-muted-foreground truncate">
                        সাফা থেকে শুরু, মারওয়া পাহাড়ে ৭ম বারে সমাপ্তি
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onReset}
                    className="p-2 text-muted-foreground hover:text-foreground rounded-xl bg-muted transition native-press shrink-0"
                    title="কাউন্টার রিসেট করুন"
                    aria-label="সাঈ রিসেট করুন"
                >
                    <RotateCcw className="w-4 h-4" />
                </button>
            </div>

            {/* 7-Lap Progress Pills */}
            <LapStepPills total={7} current={saiLap} completed={saiCompleted} />

            {!saiCompleted ? (
                <>
                    {/* Interactive 2-Lane Mas'a Corridor */}
                    <div className="rounded-2xl bg-muted/35 dark:bg-[#051a13] border border-border p-2.5 flex flex-col justify-between relative overflow-hidden">
                        {/* Top Hill: Marwa */}
                        <div
                            className={`rounded-xl px-3 py-1.5 border flex items-center justify-between transition-all duration-300 ${
                                goingToMarwa
                                    ? 'bg-gold/15 border-gold/60 text-amber-800 dark:text-gold shadow-xs'
                                    : 'bg-card/70 border-border/70 text-muted-foreground'
                            }`}
                        >
                            <div className="flex items-center gap-1.5 text-xs font-bold">
                                <Mountain className="w-3.5 h-3.5 shrink-0" />
                                <span>মারওয়া পাহাড়</span>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/10">
                                {goingToMarwa ? '🎯 গন্তব্য' : 'শুরু ↓'}
                            </span>
                        </div>

                        {/* Dual Walking Lanes + Green-Light Zone + Central Counter */}
                        <div className="relative my-2 h-[142px] sm:h-[160px] grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                            {/* Middle Green-Light Zone (Mīlain Akhdarain) */}
                            <div
                                className="absolute inset-x-0 top-1/3 bottom-1/3 bg-emerald-500/15 dark:bg-emerald-400/15 border-y border-emerald-500/40 pointer-events-none flex items-center justify-between px-1.5"
                                aria-hidden="true"
                            >
                                <span className="w-1 h-4 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                                <span className="w-1 h-4 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                            </div>

                            {/* LEFT LANE: Marwa -> Safa (Downward on Even Laps) */}
                            <div
                                className={`h-full rounded-xl border flex flex-col items-center justify-between py-2 px-1 transition-all duration-300 relative overflow-hidden ${
                                    goingToSafa
                                        ? 'bg-emerald-500/15 border-emerald-500/60 shadow-[inset_0_0_16px_rgba(16,185,129,0.18)]'
                                        : 'bg-muted/30 border-border/50 opacity-45'
                                }`}
                            >
                                <span className="text-[10px] font-bold text-foreground/80">মারওয়া</span>

                                <div className="flex flex-col items-center justify-center relative h-16">
                                    {goingToSafa ? (
                                        <div className="flex flex-col items-center sai-flow-down">
                                            <ChevronDown className="w-4 h-4 text-emerald-600 dark:text-emerald-300 -mb-2 opacity-60" />
                                            <ChevronDown className="w-5 h-5 text-emerald-600 dark:text-emerald-300 -mb-1.5" />
                                            <span className="w-3 h-3 rounded-full bg-gold shadow-[0_0_10px_#d4af37] ring-2 ring-white/80" />
                                        </div>
                                    ) : (
                                        <ArrowDown className="w-4 h-4 text-muted-foreground" />
                                    )}
                                </div>

                                <span className="text-[10px] font-bold text-foreground/80">↓ সাফা</span>
                            </div>

                            {/* CENTER MEDALLION: Live Lap & Green Light Tag */}
                            <div className="flex flex-col items-center justify-center z-10 px-1">
                                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-card border-2 border-gold/60 shadow-lg flex flex-col items-center justify-center relative">
                                    <span className="text-3xl sm:text-4xl font-black text-emerald-700 dark:text-emerald-300 leading-none tabular-nums">
                                        {toBn(saiLap)}
                                    </span>
                                    <span className="text-[10px] font-bold text-muted-foreground mt-0.5">
                                        / {toBn(7)} বার
                                    </span>
                                </div>
                                <span className="mt-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                                    সবুজ বাতি • দ্রুত হাঁটা
                                </span>
                            </div>

                            {/* RIGHT LANE: Safa -> Marwa (Upward on Odd Laps) */}
                            <div
                                className={`h-full rounded-xl border flex flex-col items-center justify-between py-2 px-1 transition-all duration-300 relative overflow-hidden ${
                                    goingToMarwa
                                        ? 'bg-emerald-500/15 border-emerald-500/60 shadow-[inset_0_0_16px_rgba(16,185,129,0.18)]'
                                        : 'bg-muted/30 border-border/50 opacity-45'
                                }`}
                            >
                                <span className="text-[10px] font-bold text-foreground/80">↑ মারওয়া</span>

                                <div className="flex flex-col items-center justify-center relative h-16">
                                    {goingToMarwa ? (
                                        <div className="flex flex-col items-center sai-flow-up">
                                            <span className="w-3 h-3 rounded-full bg-gold shadow-[0_0_10px_#d4af37] ring-2 ring-white/80" />
                                            <ChevronUp className="w-5 h-5 text-emerald-600 dark:text-emerald-300 -mt-1.5" />
                                            <ChevronUp className="w-4 h-4 text-emerald-600 dark:text-emerald-300 -mt-2 opacity-60" />
                                        </div>
                                    ) : (
                                        <ArrowUp className="w-4 h-4 text-muted-foreground" />
                                    )}
                                </div>

                                <span className="text-[10px] font-bold text-foreground/80">সাফা</span>
                            </div>
                        </div>

                        {/* Bottom Hill: Safa */}
                        <div
                            className={`rounded-xl px-3 py-1.5 border flex items-center justify-between transition-all duration-300 ${
                                goingToSafa
                                    ? 'bg-gold/15 border-gold/60 text-amber-800 dark:text-gold shadow-xs'
                                    : 'bg-card/70 border-border/70 text-muted-foreground'
                            }`}
                        >
                            <div className="flex items-center gap-1.5 text-xs font-bold">
                                <Mountain className="w-3.5 h-3.5 shrink-0" />
                                <span>সাফা পাহাড়</span>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/10">
                                {goingToSafa ? '🎯 গন্তব্য' : saiLap === 1 ? 'শুরু ↑' : 'অভিমুখ ↑'}
                            </span>
                        </div>
                    </div>

                    {/* Concise Guidance + Action Row */}
                    <p className="text-[11px] text-center text-muted-foreground leading-snug">
                        <span className="font-bold text-foreground">
                            {goingToMarwa ? 'সাফা ↑ মারওয়া' : 'মারওয়া ↓ সাফা'}
                        </span>
                        {' • '}
                        <span>সবুজ বাতির মাঝে পুরুষদের দ্রুতপায়ে হাঁটা সুন্নত</span>
                    </p>

                    <div className="flex items-center gap-2">
                        {saiLap > 1 && (
                            <button
                                type="button"
                                onClick={onDecrement}
                                className="w-11 h-11 rounded-xl bg-muted hover:bg-muted/80 text-foreground flex items-center justify-center shrink-0 transition native-press border border-border"
                                title="১ ধাপ পেছনে যান"
                                aria-label="১ ধাপ পেছনে যান"
                            >
                                <Undo2 className="w-4 h-4" />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onIncrement}
                            className="native-press flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm sm:text-base font-bold shadow-md transition flex items-center justify-center gap-2"
                        >
                            <span>
                                {goingToMarwa
                                    ? `মারওয়ায় পৌঁছেছি (+১)`
                                    : `সাফায় পৌঁছেছি (+১)`}
                            </span>
                            {goingToMarwa ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                        </button>
                    </div>
                </>
            ) : (
                <div className="text-center py-6 space-y-3">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 mx-auto flex items-center justify-center">
                        <Check className="w-7 h-7" />
                    </div>
                    <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-300">
                        আলহামদুলিল্লাহ! আপনার ৭ বার সাঈ সম্পন্ন হয়েছে।
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                        এখন সর্বশেষ ওয়াজিব ধাপ হলো পুরুষদের মাথা মুণ্ডন (হলক) বা চুল ছোট করা (কসর) এবং নারীদের আঙুলের এক কর পরিমাণ চুল কাটা।
                    </p>
                    <button
                        type="button"
                        onClick={onReset}
                        className="native-press px-5 py-2 text-xs font-semibold rounded-full bg-muted text-foreground hover:bg-muted/80 transition"
                    >
                        পুনরায় গণনা শুরু করুন
                    </button>
                </div>
            )}
        </div>
    );
}

/**
 * Compact, zero-scroll Interactive Kaaba Tawaf Counter (7 rounds counter-clockwise)
 */
export function TawafInteractiveTracker({
    tawafRound,
    tawafCompleted,
    onIncrement,
    onDecrement,
    onReset,
    onGoToSai,
}) {
    const RING_R = 44;
    const RING_C = 2 * Math.PI * RING_R;
    const progress = tawafCompleted ? 1 : (tawafRound - 1) / 7;

    return (
        <div className="rounded-2xl bg-card border-2 border-primary/30 p-3.5 sm:p-5 shadow-sm flex flex-col gap-2.5">
            {/* Compact Header */}
            <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="text-base sm:text-xl font-extrabold text-foreground leading-tight truncate">
                        কাবা শরীফ তাওয়াফ ({toBn(7)} চক্কর)
                    </h3>
                    <p className="text-[11px] text-muted-foreground truncate">
                        হাজরে আসওয়াদ থেকে কাবাকে বামে রেখে প্রদক্ষিণ
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onReset}
                    className="p-2 text-muted-foreground hover:text-foreground rounded-xl bg-muted transition native-press shrink-0"
                    title="কাউন্টার রিসেট করুন"
                    aria-label="তাওয়াফ রিসেট করুন"
                >
                    <RotateCcw className="w-4 h-4" />
                </button>
            </div>

            <LapStepPills total={7} current={tawafRound} completed={tawafCompleted} />

            {!tawafCompleted ? (
                <>
                    {/* Compact Circular Kaaba Progress Ring */}
                    <div className="rounded-2xl bg-muted/35 dark:bg-[#051a13] border border-border py-4 px-3 flex flex-col items-center justify-center text-center gap-3">
                        <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center">
                            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden="true">
                                <circle cx="50" cy="50" r={RING_R} fill="none" stroke="rgba(212,175,55,0.18)" strokeWidth="4" />
                                <circle
                                    cx="50"
                                    cy="50"
                                    r={RING_R}
                                    fill="none"
                                    stroke="#d4af37"
                                    strokeWidth="4.5"
                                    strokeLinecap="round"
                                    strokeDasharray={RING_C}
                                    strokeDashoffset={RING_C * (1 - progress)}
                                    className="transition-[stroke-dashoffset] duration-300"
                                />
                            </svg>
                            <div className="flex flex-col items-center">
                                <KaabaIcon className="w-5 h-5 text-gold mb-0.5" />
                                <span className="text-3xl sm:text-4xl font-black text-primary leading-none tabular-nums">
                                    {toBn(tawafRound)}
                                </span>
                                <span className="text-[11px] font-bold text-muted-foreground mt-0.5">
                                    / {toBn(7)} চক্কর
                                </span>
                            </div>
                        </div>

                        <div className="w-full max-w-md rounded-xl bg-card/80 border border-border/70 px-3 py-2 text-xs leading-snug">
                            {tawafRound <= 3 ? (
                                <p className="font-semibold text-primary">
                                    ⚡ ১ম–৩য় চক্কর: পুরুষদের রমল (দ্রুত চলা) ও ইজতিবা (ডান কাঁধ খোলা) সুন্নত
                                </p>
                            ) : (
                                <p className="font-semibold text-foreground">
                                    🚶 ৪র্থ–৭ম চক্কর: স্বাভাবিক পদক্ষেপে প্রশান্তির সাথে প্রদক্ষিণ করুন
                                </p>
                            )}
                            <p className="text-[11px] text-muted-foreground mt-1">
                                হাজরে আসওয়াদে: <strong className="text-primary font-arabic text-sm">بِسْمِ اللَّهِ وَاللَّهُ أَكْبَرُ</strong>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {tawafRound > 1 && (
                            <button
                                type="button"
                                onClick={onDecrement}
                                className="w-11 h-11 rounded-xl bg-muted hover:bg-muted/80 text-foreground flex items-center justify-center shrink-0 transition native-press border border-border"
                                title="১ ধাপ পেছনে যান"
                                aria-label="১ ধাপ পেছনে যান"
                            >
                                <Undo2 className="w-4 h-4" />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onIncrement}
                            className="native-press flex-1 h-11 rounded-xl bg-primary text-gold text-sm sm:text-base font-bold shadow-md hover:opacity-95 transition flex items-center justify-center gap-2"
                        >
                            <span>চক্কর {toBn(tawafRound)} সম্পন্ন (+১)</span>
                            <ArrowRight className="w-4 h-4" />
                        </button>
                    </div>
                </>
            ) : (
                <div className="text-center py-6 space-y-3">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 mx-auto flex items-center justify-center">
                        <Check className="w-7 h-7" />
                    </div>
                    <h4 className="text-lg font-bold text-emerald-600 dark:text-emerald-300">
                        আলহামদুলিল্লাহ! আপনার ৭ চক্কর তাওয়াফ সম্পন্ন হয়েছে।
                    </h4>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                        এখন ডান কাঁধ ঢেকে মাকামে ইবরাহীমের পেছনে ২ রাকাত সালাত আদায় করুন এবং জমজম পান করে সাঈর জন্য অগ্রসর হোন।
                    </p>
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                        <button
                            type="button"
                            onClick={onReset}
                            className="native-press px-4 py-2 text-xs font-semibold rounded-full bg-muted text-foreground hover:bg-muted/80 transition"
                        >
                            পুনরায় গণনা শুরু করুন
                        </button>
                        {onGoToSai && (
                            <button
                                type="button"
                                onClick={onGoToSai}
                                className="native-press px-4 py-2 text-xs font-bold rounded-full bg-emerald-600 text-white hover:bg-emerald-700 transition inline-flex items-center gap-1"
                            >
                                <span>সাঈ কাউন্টারে যান</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/**
 * Interactive Ihram Preparation Checklist Panel
 */
export function ChecklistPanel({ checklist, checklistProgress, onToggle }) {
    const doneCount = checklist.filter((c) => c.checked).length;

    return (
        <div id="ihram-checklist" className="rounded-2xl bg-card border border-border p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <ListCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-foreground truncate">
                            উমরার প্রস্তুতি চেকলিস্ট ({toBn(doneCount)}/{toBn(checklist.length)})
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            ভ্রমণের পূর্বে প্রয়োজনীয় সামগ্রী প্রস্তুত করে টিকচিহ্ন দিন
                        </p>
                    </div>
                </div>
                <span className="text-base sm:text-lg font-black text-primary tabular-nums shrink-0">
                    {toBn(checklistProgress)}%
                </span>
            </div>

            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                    className="h-full bg-primary transition-all duration-300 rounded-full"
                    style={{ width: `${checklistProgress}%` }}
                />
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
                {checklist.map((item) => (
                    <label
                        key={item.id}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border transition cursor-pointer ${
                            item.checked
                                ? 'bg-primary/5 border-primary/30 text-muted-foreground line-through'
                                : 'bg-muted/25 border-border hover:border-primary/50 text-foreground'
                        }`}
                    >
                        <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() => onToggle(item.id)}
                            className="w-4 h-4 rounded border-border text-primary focus:ring-primary cursor-pointer accent-primary shrink-0"
                        />
                        <span className="text-xs sm:text-sm font-medium leading-snug">{item.text}</span>
                    </label>
                ))}
            </div>
        </div>
    );
}

/**
 * Interactive Ihram Prohibitions (Muharramat al-Ihram) Panel
 */
export function ProhibitionsPanel({ prohibitions }) {
    return (
        <div id="ihram-prohibitions" className="space-y-4">
            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 sm:p-5">
                <div className="flex items-center gap-3 text-amber-700 dark:text-amber-400">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <div>
                        <h3 className="text-base sm:text-lg font-bold">
                            ইহরাম অবস্থায় নিষিদ্ধ বিষয়সমূহ (মুহাররামাতুল ইহরাম)
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            ইহরাম বাঁধার পর থেকে চুল কাটা বা হলকের পূর্ব পর্যন্ত এগুলো থেকে বিরত থাকা ওয়াজিব
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
                {prohibitions.map((p, idx) => (
                    <div
                        key={idx}
                        className="rounded-2xl bg-card border border-border p-4 shadow-xs flex flex-col justify-between"
                    >
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="w-6 h-6 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center text-xs font-bold">
                                    {toBn(idx + 1)}
                                </span>
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                    {p.scope}
                                </span>
                            </div>
                            <h4 className="font-bold text-sm text-foreground mb-1">{p.title}</h4>
                            <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="rounded-2xl bg-card border border-border p-4 text-xs text-muted-foreground space-y-1.5">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-xs sm:text-sm">
                    <HelpCircle className="w-4 h-4 text-primary" /> ভুলবশত কোনো নিষিদ্ধ কাজ হয়ে গেলে করণীয়:
                </span>
                <p className="leading-relaxed">
                    অজ্ঞতাবশত বা ভুলবশত কোনো নিষিদ্ধ কাজ (যেমন আতর লাগানো বা চুল ঝরে যাওয়া) হয়ে গেলে তাৎক্ষণিকভাবে তা বন্ধ করে তওবা ও ইস্তিগফার করবেন। ইচ্ছাকৃত বা অসাবধানতাবশত নিষেধাজ্ঞা ভঙ্গ করলে অপরাধভেদে ফিদইয়া বা দম (একটি ছাগল/ভেড়া কোরবানি অথবা ৬ জন মিসকিনকে খাবার খাওয়ানো) ওয়াজিব হতে পারে।
                </p>
            </div>
        </div>
    );
}
