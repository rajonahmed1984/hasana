import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    Check,
    Globe,
    Loader2,
    MapPin,
    Navigation,
    Radio,
    Search,
    Wifi,
    X,
} from 'lucide-react';
import { PRESET_CITIES } from '../data/worldLocations';
import {
    getLocationMode,
    getNetworkLocationSignal,
    requestUserLocation,
    selectManualLocation,
    setLocationMode,
    toBengaliDigits,
} from '../services/locationService';
import { hapticImpact } from '../native';
import { useCloseOnBack } from '../services/backHandler';

const SOURCE_LABELS = {
    'gps': { text: 'GPS লোকেশন', icon: Navigation },
    'sim-network': { text: 'SIM নেটওয়ার্ক', icon: Radio },
    'network-ip': { text: 'নেটওয়ার্ক IP', icon: Wifi },
    'timezone': { text: 'ডিভাইস টাইমজোন', icon: Globe },
    'manual': { text: 'ম্যানুয়াল নির্বাচন', icon: MapPin },
    'default': { text: 'ডিফল্ট (ঢাকা)', icon: MapPin },
};

export const getLocationSourceBadge = (source) => SOURCE_LABELS[source] || SOURCE_LABELS.default;

export function LocationPickerModal({ isOpen, onClose, locationData }) {
    const [mode, setMode] = useState(() => getLocationMode());
    const [query, setQuery] = useState('');
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState('');

    useCloseOnBack(isOpen, onClose);

    useEffect(() => {
        if (isOpen) {
            setMode(getLocationMode());
            setStatusMsg('');
        }
    }, [isOpen]);

    const signal = useMemo(() => (isOpen ? getNetworkLocationSignal() : null), [isOpen]);

    const filteredCities = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return PRESET_CITIES;
        return PRESET_CITIES.filter((c) =>
            `${c.city} ${c.country} ${c.keywords}`.toLowerCase().includes(q)
        );
    }, [query]);

    if (!isOpen) return null;

    const handleToggleAuto = async () => {
        hapticImpact();
        const nextMode = mode === 'auto' ? 'manual' : 'auto';
        setMode(nextMode);
        if (nextMode === 'auto') {
            setLoading(true);
            setStatusMsg('');
            try {
                const res = await requestUserLocation();
                if (res.success && res.location) {
                    setStatusMsg(`অটো লোকেশন সিঙ্ক সম্পন্ন: ${res.location.cityName}`);
                } else {
                    setStatusMsg(res.error || 'অটো লোকেশন চালু করা হয়েছে।');
                }
            } finally {
                setLoading(false);
            }
        } else {
            setLocationMode('manual');
            setStatusMsg('ম্যানুয়াল মোড চালু — নিচ থেকে শহর নির্বাচন করুন।');
        }
    };

    const handleRefreshNow = async () => {
        hapticImpact();
        setLoading(true);
        setMode('auto');
        setStatusMsg('');
        try {
            const res = await requestUserLocation();
            if (res.success && res.location) {
                setStatusMsg(`আপডেট সম্পন্ন: ${res.location.cityName}`);
            } else {
                setStatusMsg(res.error || 'অবস্থান আপডেট করা যায়নি।');
            }
        } finally {
            setLoading(false);
        }
    };

    const handlePickCity = async (city) => {
        hapticImpact();
        setLoading(true);
        setMode('manual');
        setStatusMsg('');
        try {
            const res = await selectManualLocation(city);
            if (res.success) {
                onClose?.();
            }
        } finally {
            setLoading(false);
        }
    };

    const sourceMeta = getLocationSourceBadge(locationData?.source);
    const SourceIcon = sourceMeta.icon;
    const tzOffset = locationData?.timezone ?? -(new Date().getTimezoneOffset() / 60);
    const tzSign = tzOffset >= 0 ? '+' : '';

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-fade-in"
            onClick={onClose}
        >
            <div
                className="w-full max-w-md max-h-[85dvh] flex flex-col rounded-3xl bg-card border border-gold/35 shadow-2xl overflow-hidden text-foreground my-auto"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-5 py-4 border-b border-border flex items-center justify-between bg-primary/5 dark:bg-primary/15">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-gold/15 border border-gold/35 flex items-center justify-center text-gold shrink-0">
                            <MapPin className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="font-bold text-sm sm:text-base truncate">অবস্থান ও নেটওয়ার্ক সেটিংস</h3>
                            <p className="text-[11px] text-muted-foreground truncate">
                                {locationData?.cityName || 'ঢাকা, বাংলাদেশ'} · UTC{tzSign}{toBengaliDigits(tzOffset)}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="বন্ধ করুন"
                        className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
                    {/* Auto SIM/Network/GPS Toggle Card */}
                    <div className="rounded-2xl border border-gold/30 bg-primary/5 dark:bg-emerald-950/35 p-3.5 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                            <div className="space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-xs font-bold text-foreground">
                                        SIM নেটওয়ার্ক ও অটো লোকেশন
                                    </span>
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gold/15 text-primary dark:text-gold border border-gold/30">
                                        <SourceIcon className="w-3 h-3" />
                                        {sourceMeta.text}
                                    </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                    দেশ বা SIM নেটওয়ার্ক পরিবর্তন হলেই নামাজের সময়সূচী ও নোটিফিকেশন স্বয়ংক্রিয়ভাবে আপডেট হবে।
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={handleToggleAuto}
                                disabled={loading}
                                aria-label="অটো লোকেশন চালু বা বন্ধ"
                                className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                                    mode === 'auto' ? 'bg-primary' : 'bg-muted'
                                }`}
                            >
                                <div
                                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                                        mode === 'auto' ? 'translate-x-5' : 'translate-x-0'
                                    }`}
                                />
                            </button>
                        </div>

                        {/* Live SIM / Timezone Signal Readout */}
                        {signal && (
                            <div className="flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
                                {signal.networkOperatorName && (
                                    <span className="px-2 py-0.5 rounded-md bg-background/70 border border-border">
                                        নেটওয়ার্ক: {signal.networkOperatorName}
                                    </span>
                                )}
                                {signal.detectedCountryCode && (
                                    <span className="px-2 py-0.5 rounded-md bg-background/70 border border-border">
                                        দেশ কোড: {signal.detectedCountryCode}
                                    </span>
                                )}
                                {signal.ianaTimezone && (
                                    <span className="px-2 py-0.5 rounded-md bg-background/70 border border-border">
                                        টাইমজোন: {signal.ianaTimezone}
                                    </span>
                                )}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={handleRefreshNow}
                            disabled={loading}
                            className="w-full gold-gradient-btn py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 native-press shadow-xs"
                        >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
                            <span>{loading ? 'লোকেশন আপডেট হচ্ছে...' : 'এখনই নেটওয়ার্ক ও GPS দিয়ে আপডেট করুন'}</span>
                        </button>

                        {statusMsg && (
                            <p className="text-[11px] font-semibold text-primary dark:text-gold bg-primary/10 dark:bg-gold/10 border border-primary/20 dark:border-gold/25 rounded-xl px-3 py-2">
                                {statusMsg}
                            </p>
                        )}
                    </div>

                    {/* Manual City Picker */}
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                            <p className="text-xs font-bold text-foreground">অথবা ম্যানুয়ালি শহর নির্বাচন করুন</p>
                            {mode === 'manual' && (
                                <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                    ম্যানুয়াল লক সক্রিয়
                                </span>
                            )}
                        </div>

                        <div className="relative">
                            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="শহর বা দেশের নাম লিখুন (যেমন: Beijing, ঢাকা, Makkah)..."
                                className="w-full pl-9 pr-3 py-2 rounded-xl bg-muted/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-gold"
                            />
                        </div>

                        <div className="max-h-52 overflow-y-auto divide-y divide-border/60 rounded-2xl border border-border">
                            {filteredCities.length === 0 ? (
                                <p className="p-4 text-center text-xs text-muted-foreground">কোনো শহর পাওয়া যায়নি।</p>
                            ) : (
                                filteredCities.map((c) => {
                                    const selected =
                                        locationData?.city === c.city &&
                                        locationData?.countryCode === c.countryCode;
                                    return (
                                        <button
                                            key={`${c.countryCode}-${c.city}`}
                                            type="button"
                                            onClick={() => handlePickCity(c)}
                                            className={`w-full px-3.5 py-2.5 flex items-center justify-between text-left transition hover:bg-muted/60 ${
                                                selected ? 'bg-primary/10 dark:bg-gold/15' : ''
                                            }`}
                                        >
                                            <div>
                                                <p className="text-xs font-bold text-foreground">{c.city}</p>
                                                <p className="text-[11px] text-muted-foreground">{c.country}</p>
                                            </div>
                                            {selected && <Check className="w-4 h-4 text-primary dark:text-gold shrink-0" />}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
}
