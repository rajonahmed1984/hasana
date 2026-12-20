import React, { useEffect } from 'react';
import { Download, ExternalLink, Sparkles } from 'lucide-react';
import { hapticImpact } from '../native';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.apptimatic.hasana&hl=en';

export function NewAppMigrationModal() {
    useEffect(() => {
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const blockEscape = (e) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        window.addEventListener('keydown', blockEscape, true);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', blockEscape, true);
        };
    }, []);

    return (
        <div
            className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="migration-modal-title"
        >
            <div className="rounded-3xl bg-gradient-to-br from-[#063829] via-[#0a4a37] to-[#042319] border-2 border-gold/55 shadow-[0_20px_60px_rgba(0,0,0,0.55)] p-6 md:p-7 relative overflow-hidden text-white max-w-md w-full text-center animate-in fade-in zoom-in-95 duration-200">
                <div className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-gold/15 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-14 -left-14 w-40 h-40 rounded-full bg-emerald-400/10 blur-3xl pointer-events-none" />
                <div className="absolute inset-0 pattern opacity-20 pointer-events-none" />

                <div className="relative flex flex-col items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-gold/20 border border-gold/55 flex items-center justify-center text-gold shadow-md">
                        <Sparkles className="w-7 h-7 text-gold" />
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/45 text-[11px] font-bold text-amber-200">
                        গুরুত্বপূর্ণ বিজ্ঞপ্তি • নতুন অ্যাপে স্থানান্তর
                    </span>

                    <h2
                        id="migration-modal-title"
                        className="text-lg md:text-xl font-extrabold text-white leading-snug"
                    >
                        বর্তমান অ্যাপটি কিছুদিনের মধ্যেই বন্ধ হয়ে যাবে
                    </h2>

                    <p className="text-xs md:text-sm text-emerald-100/90 leading-relaxed">
                        আলহামদুলিল্লাহ, সম্পূর্ণ কুরআন (১১৪টি সূরা), সহীহ হাদিস, মাসনুন দোয়া, অটো নেটওয়ার্ক লোকেশনসহ নামাজের সঠিক সময়, নতুন কিবলা কম্পাস এবং আরও উন্নত সব ফিচার নিয়ে আমাদের নতুন অ্যাপ{' '}
                        <span className="font-bold text-gold">“Hasana - ইসলামিক অ্যাপ”</span> প্লে-স্টোরে আপডেট করা হয়েছে। নিরবচ্ছিন্ন ইবাদত ও নতুন সব আপডেট পেতে অনুগ্রহ করে আজই নতুন অ্যাপটি ইনস্টল করুন।
                    </p>

                    <div className="w-full pt-2">
                        <a
                            href={PLAY_STORE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => hapticImpact()}
                            className="w-full gold-gradient-btn px-5 py-3.5 rounded-2xl text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_6px_22px_rgba(212,175,55,0.4)] native-press"
                        >
                            <Download className="w-4 h-4 shrink-0" />
                            <span>নতুন অ্যাপ ডাউনলোড করুন</span>
                            <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-80" />
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
