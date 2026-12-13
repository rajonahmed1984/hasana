import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
    Home, 
    BookOpen, 
    ScrollText, 
    Bookmark, 
    Moon, 
    Sun, 
    Menu, 
    X, 
    Settings, 
    Info, 
    Share2,
    ExternalLink,
    LogOut,
    WifiOff,
    Search,
    Clock,
    Sparkles,
    Compass
} from 'lucide-react';
import { DuaHandsIcon, KaabaIcon, TasbihIcon } from './IslamicIcons';
import { hapticImpact, isNative } from '../native';
import { trackPageView } from '../services/analytics';
import { useModal } from '../context/ModalContext';
import { useCloseOnBack } from '../services/backHandler';
import { applyThemeToDom, setThemeMode, subscribeToTheme } from '../services/themeService';

const navItems = [
    { to: '/', label: 'হোম', icon: Home },
    { to: '/quran', label: 'কুরআন', icon: BookOpen },
    { to: '/hadith', label: 'হাদিস', icon: ScrollText },
    { to: '/duas', label: 'দোয়া', icon: DuaHandsIcon },
    { to: '/umrah-guide', label: 'উমরা', icon: KaabaIcon },
];

// Logo uploaded from Admin → Settings (separate ones for the app / website and light / dark mode);
// falls back to the Arabic wordmark when none is set or it can't load (e.g. offline).
// `children` (e.g. the site name) is shown only with the fallback, since the logo already has it.
function BrandLogo({ isDark, size, fallbackClass, children }) {
    const brand = window.HasanaConfig?.brand || {};
    const logoUrl = isNative()
        ? (isDark ? brand.app_logo_dark : brand.app_logo)
        : (isDark ? brand.logo_dark : brand.logo);
    const [failedUrl, setFailedUrl] = useState(null);

    if (!logoUrl || failedUrl === logoUrl) {
        return (
            <>
                <span className={`font-arabic text-gold font-bold ${fallbackClass}`}>حسنة</span>
                {children}
            </>
        );
    }
    return (
        <img
            src={logoUrl}
            alt="হাসানা"
            className={`${size} w-auto max-w-[120px] object-contain shrink-0 transition-transform group-hover:scale-105`}
            onError={() => setFailedUrl(logoUrl)}
        />
    );
}

export function Layout({ children }) {
    const { confirmExit } = useModal();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    useCloseOnBack(sidebarOpen, () => setSidebarOpen(false));
    const [themeState, setThemeState] = useState(() => applyThemeToDom());
    const isDark = themeState.isDark;

    const location = useLocation();
    const navigate = useNavigate();
    const [isOffline, setIsOffline] = useState(() => typeof navigator !== 'undefined' && !navigator.onLine);
    const [isHomeSearchOpen, setIsHomeSearchOpen] = useState(false);

    const handleSearchClick = () => {
        hapticImpact();
        if (location.pathname === '/') {
            window.dispatchEvent(new CustomEvent('hasana:toggle-search'));
        } else {
            navigate('/explore');
        }
    };

    useEffect(() => {
        const handleSearchState = (e) => {
            if (e?.detail?.open !== undefined) {
                setIsHomeSearchOpen(Boolean(e.detail.open));
            }
        };
        window.addEventListener('hasana:search-state', handleSearchState);
        return () => window.removeEventListener('hasana:search-state', handleSearchState);
    }, []);

    useEffect(() => {
        if (location.pathname !== '/') {
            setIsHomeSearchOpen(false);
        }
    }, [location.pathname]);

    useEffect(() => {
        const update = () => setIsOffline(!navigator.onLine);
        window.addEventListener('online', update);
        window.addEventListener('offline', update);
        return () => {
            window.removeEventListener('online', update);
            window.removeEventListener('offline', update);
        };
    }, []);

    useEffect(() => {
        setSidebarOpen(false);
        window.scrollTo(0, 0);
        trackPageView(location);
    }, [location.pathname, location.search]);

    useEffect(() => {
        const unsub = subscribeToTheme(setThemeState);
        // Re-evaluate solar phase & auto Light/Dark every 30s
        const timer = setInterval(() => {
            setThemeState(applyThemeToDom());
        }, 30000);
        return () => {
            unsub();
            clearInterval(timer);
        };
    }, []);

    const toggleTheme = () => {
        hapticImpact();
        setThemeState(setThemeMode(isDark ? 'light' : 'dark'));
    };

    const handleSelectThemeMode = (nextMode) => {
        hapticImpact();
        setThemeState(setThemeMode(nextMode));
    };

    return (
        <div className="min-h-screen min-h-[100dvh] flex flex-col bg-background text-foreground pb-bottom-nav">
            {/* Sticky Top Header (extends under the status bar in the edge-to-edge app) */}
            <header className="sticky top-0 z-40 app-header-themed text-primary-foreground border-b border-gold/30 shadow-[0_2px_15px_rgba(0,0,0,0.25)] transition-colors pt-safe">
                <div className="app-header-bar mx-auto max-w-6xl flex items-center justify-between px-3 sm:px-4 py-1.5">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            aria-label="মেনু খুলুন"
                            onClick={() => { hapticImpact(); setSidebarOpen(true); }}
                            className="p-2 rounded-xl hover:bg-primary-foreground/10 active:scale-95 transition"
                        >
                            <Menu className="w-5 h-5 text-gold" />
                        </button>
                        <Link 
                            to="/" 
                            className="flex items-center gap-2 select-none group"
                            onClick={() => hapticImpact()}
                        >
                            <span className="font-bold text-xl text-gold tracking-wide transition-transform group-hover:scale-105 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">হাসানা</span>
                        </Link>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-1.5 text-sm font-medium">
                        {navItems.map((item) => (
                            <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.to === '/'}
                                onClick={() => hapticImpact()}
                                className={({ isActive }) =>
                                    `px-4 py-1.5 rounded-full transition-all ${
                                        isActive
                                            ? 'gold-gradient-btn text-primary font-bold shadow-sm'
                                            : 'text-primary-foreground/85 hover:bg-primary-foreground/10 hover:text-primary-foreground'
                                    }`
                                }
                            >
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    {/* Header Right Actions */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                        <Link
                            to="/tasbih"
                            onClick={() => hapticImpact()}
                            aria-label="তসবিহ কাউন্টার"
                            className="p-2 rounded-xl text-gold hover:bg-primary-foreground/10 active:scale-95 transition"
                            title="তসবিহ কাউন্টার"
                        >
                            <TasbihIcon className="w-5 h-5 text-gold" />
                        </Link>
                        <button
                            type="button"
                            aria-label="অনুসন্ধান"
                            onClick={handleSearchClick}
                            className={`p-2 rounded-xl text-gold hover:bg-primary-foreground/10 active:scale-95 transition ${
                                isHomeSearchOpen && location.pathname === '/' ? 'bg-gold/25 ring-1 ring-gold shadow-xs' : ''
                            }`}
                            title="অনুসন্ধান (কুরআন, হাদিস ও দোয়া)"
                        >
                            <Search className="w-5 h-5 text-gold" />
                        </button>
                        <button
                            type="button"
                            aria-label="ডার্ক মোড পরিবর্তন"
                            onClick={toggleTheme}
                            className="relative p-2 rounded-xl text-gold hover:bg-primary-foreground/10 active:scale-95 transition"
                            title={themeState.mode === 'auto' ? `স্বয়ংক্রিয় (${themeState.phaseLabel})` : isDark ? 'লাইট মোড' : 'ডার্ক মোড'}
                        >
                            {isDark ? <Sun className="w-5 h-5 text-gold animate-spin-slow" /> : <Moon className="w-5 h-5 text-gold" />}
                            {themeState.mode === 'auto' && (
                                <span
                                    className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-emerald-300 ring-1 ring-[#063b2c]"
                                    aria-hidden="true"
                                />
                            )}
                        </button>
                        <Link
                            to="/bookmarks"
                            onClick={() => hapticImpact()}
                            aria-label="বুকমার্ক"
                            className="p-2 rounded-xl text-primary-foreground/90 hover:bg-primary-foreground/10 active:scale-95 transition"
                            title="বুকমার্ক"
                        >
                            <Bookmark className="w-5 h-5" />
                        </Link>
                    </div>
                </div>
            </header>

            {/* Offline notice */}
            {isOffline && (
                <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-300 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2" role="status">
                    <WifiOff className="w-3.5 h-3.5 shrink-0" />
                    <span>আপনি অফলাইনে আছেন — ডাউনলোড করা কুরআন, হাদিস ও দোয়া পড়তে পারবেন</span>
                </div>
            )}

            {/* Main Content with native page motion */}
            <main key={location.pathname} className="flex-1 w-full animate-page-enter">
                {children}
            </main>

            {/* Mobile Bottom Navigation Bar with Ultra-Clean Native Capsule UI/UX */}
            <nav className="bottom-nav md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#06241a]/95 dark:bg-[#03150e]/95 backdrop-blur-2xl text-primary-foreground border-t border-gold/30 grid grid-cols-5 shadow-[0_-8px_25px_rgba(0,0,0,0.4)]" aria-label="প্রধান নেভিগেশন">
                {navItems.map(({ to, label, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/'}
                        onClick={() => hapticImpact()}
                        className={({ isActive }) =>
                            `relative flex flex-col items-center justify-center select-none native-press h-full min-h-[3rem] transition-all duration-300 ${
                                isActive
                                    ? 'text-gold'
                                    : 'text-emerald-100/65 dark:text-emerald-200/55 hover:text-white'
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <div className="flex flex-col items-center gap-0.5 w-full">
                                {/* Elevated Frosted Pill Capsule for Active Tab */}
                                <div className={`relative px-3.5 py-1 rounded-full transition-all duration-300 flex items-center justify-center ${
                                    isActive
                                        ? 'bg-gradient-to-b from-gold/30 to-gold/10 border border-gold/55 shadow-[0_2px_14px_rgba(212,175,55,0.4)] -translate-y-0.5 scale-105'
                                        : 'bg-transparent border border-transparent'
                                }`}>
                                    <Icon className={`w-5 h-5 transition-transform duration-300 ${
                                        isActive 
                                            ? 'text-gold scale-110 drop-shadow-[0_1px_6px_rgba(212,175,55,0.6)]' 
                                            : 'text-emerald-100/65 dark:text-emerald-200/55'
                                    }`} />
                                </div>

                                {/* Label */}
                                <span className={`text-[11px] tracking-tight transition-all duration-200 ${
                                    isActive
                                        ? 'font-bold text-gold drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]'
                                        : 'font-medium text-emerald-100/70 dark:text-emerald-200/60'
                                }`}>
                                    {label}
                                </span>
                            </div>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* Desktop Footer */}
            <footer className="hidden md:block bg-primary text-primary-foreground/80 text-center py-8 text-sm mt-12 border-t border-gold/20">
                <p className="font-arabic text-2xl text-gold mb-2 font-bold">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>

                <p className="text-primary-foreground/75 text-xs">© 2026 হাসানা — ইসলামিক অ্যাপ্লিকেশন • সর্বস্বত্ব সংরক্ষিত</p>
            </footer>

            {/* Offcanvas Drawer Menu */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 flex">
                    <div 
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                        onClick={() => setSidebarOpen(false)}
                    />
                    <div
                        className="relative w-80 max-w-[85vw] bg-card text-card-foreground shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200"
                        style={{ paddingBottom: 'var(--safe-bottom)' }}
                    >
                        {/* Drawer Header (extends under the status bar) */}
                        <div
                            className="bg-hero p-5 text-primary-foreground relative overflow-hidden"
                            style={{ paddingTop: 'calc(1.25rem + var(--safe-top))' }}
                        >
                            <div className="absolute inset-0 pattern opacity-30" />
                            <div className="relative flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <BrandLogo isDark={isDark} size="h-12" fallbackClass="text-4xl" />
                                    <div>
                                        <h2 className="font-bold text-lg leading-tight">হাসানা</h2>
                                        <p className="text-xs text-primary-foreground/80">ইসলামিক গাইড ও কুরআন</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setSidebarOpen(false)}
                                    className="p-1.5 rounded-lg bg-black/20 text-white hover:bg-black/40"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Drawer Links */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground uppercase px-3 py-2">মূল পেজ সমূহ</p>
                            <Link
                                to="/prayer-times"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <Clock className="w-5 h-5 text-primary" />
                                <span>নামাজের সময়সূচী</span>
                            </Link>
                            <Link
                                to="/qibla"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <Compass className="w-5 h-5 text-primary" />
                                <span>কিবলা কম্পাস</span>
                            </Link>
                            <Link
                                to="/tasbih"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <TasbihIcon className="w-5 h-5 text-primary" />
                                <span>তসবিহ কাউন্টার</span>
                            </Link>
                            {navItems.map(({ to, label, icon: Icon }) => (
                                <Link
                                    key={to}
                                    to={to}
                                    onClick={() => setSidebarOpen(false)}
                                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                                >
                                    <Icon className="w-5 h-5 text-primary" />
                                    <span>{label}</span>
                                </Link>
                            ))}

                            <div className="my-3 border-t border-border" />
                            <p className="text-xs font-semibold text-muted-foreground uppercase px-3 py-2">অন্যান্য ও সোশ্যাল</p>
                            <Link
                                to="/explore"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <Search className="w-5 h-5 text-primary" />
                                <span>জানুন (প্রশ্ন করুন)</span>
                            </Link>
                            <Link
                                to="/bookmarks"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <Bookmark className="w-5 h-5 text-primary" />
                                <span>বুকমার্কস</span>
                            </Link>
                            <Link
                                to="/features"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <Sparkles className="w-5 h-5 text-primary" />
                                <span>অ্যাপ্লিকেশন বৈশিষ্ট্য</span>
                            </Link>
                            <Link
                                to="/settings"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <Settings className="w-5 h-5 text-primary" />
                                <span>সেটিংস</span>
                            </Link>
                            <Link
                                to="/about"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition"
                            >
                                <Info className="w-5 h-5 text-primary" />
                                <span>অ্যাপ পরিচিতি</span>
                            </Link>

                            {/* Official Facebook Page Link */}
                            <a
                                href="https://www.facebook.com/page.hasana"
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setSidebarOpen(false)}
                                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-muted font-medium text-sm transition group"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-5 h-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0 shadow-xs">
                                        <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
                                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                                        </svg>
                                    </div>
                                    <span className="text-[#1877F2] font-semibold">ফেসবুক পেজ</span>
                                </div>
                                <ExternalLink className="w-3.5 h-3.5 text-muted-foreground group-hover:text-[#1877F2]" />
                            </a>

                            {/* Exit App Button */}
                            <button
                                type="button"
                                onClick={() => {
                                    setSidebarOpen(false);
                                    confirmExit();
                                }}
                                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-red-500/10 text-red-600 dark:text-red-400 font-medium text-sm transition"
                            >
                                <LogOut className="w-5 h-5 text-red-600 dark:text-red-400" />
                                <span>অ্যাপ থেকে প্রস্থান</span>
                            </button>
                        </div>

                        {/* Drawer Footer */}
                        <div className="p-4 border-t border-border bg-muted/30 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                <span>ভার্সন: 2.5</span>
                                <div className="inline-flex items-center rounded-full bg-background border border-border p-0.5 text-[11px] font-semibold">
                                    {[
                                        { id: 'auto', label: 'অটো' },
                                        { id: 'light', label: 'লাইট' },
                                        { id: 'dark', label: 'ডার্ক' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.id}
                                            type="button"
                                            onClick={() => handleSelectThemeMode(opt.id)}
                                            className={`px-2 py-0.5 rounded-full transition ${
                                                themeState.mode === opt.id
                                                    ? 'bg-primary text-gold shadow-xs'
                                                    : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="pt-2 border-t border-border/50 text-center">
                                <a
                                    href="https://apptimatic.com"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-muted-foreground hover:text-primary transition font-medium inline-flex items-center gap-1"
                                >
                                    <span>Developed by</span>
                                    <strong className="text-primary font-bold">Apptimatic</strong>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
