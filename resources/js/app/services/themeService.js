import { calculateSolarPrayerTimes, getStoredLocation } from './locationService';
import { getCelestialState } from '../components/HeroCelestialSky';

export const THEME_STORAGE_KEY = 'hasana-theme-mode';
export const THEME_EVENT = 'hasana:theme-change';

const VALID_MODES = new Set(['auto', 'light', 'dark']);

export function getThemeMode() {
    try {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        if (stored && VALID_MODES.has(stored)) {
            return stored;
        }
    } catch {
        // ignore storage errors
    }
    return 'auto';
}

function getCurrentPrayerSchedule() {
    try {
        const cached = localStorage.getItem('hasana-dynamic-prayer-schedule');
        if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length === 5 && parsed[0]?.endHour != null) {
                return parsed;
            }
        }
    } catch {
        // fall back to offline solar calculation
    }
    const loc = getStoredLocation();
    return calculateSolarPrayerTimes(loc.latitude, loc.longitude);
}

export function resolveAppearance(mode = getThemeMode(), now = new Date(), schedule = null) {
    const activeSchedule = schedule || getCurrentPrayerSchedule();
    const celestial = getCelestialState(activeSchedule, now);
    const isDark = mode === 'dark' ? true : mode === 'light' ? false : !celestial.isDay;

    return {
        mode,
        isDark,
        isDay: celestial.isDay,
        phase: celestial.phase,
        phaseLabel: celestial.phaseLabel,
        sunriseText: celestial.sunriseText,
        sunsetText: celestial.sunsetText,
    };
}

export function applyThemeToDom(modeOverride = null, now = new Date(), schedule = null) {
    const mode = modeOverride && VALID_MODES.has(modeOverride) ? modeOverride : getThemeMode();
    const resolved = resolveAppearance(mode, now, schedule);

    const root = document.documentElement;
    root.setAttribute('data-time-phase', resolved.phase);

    if (resolved.isDark) {
        root.setAttribute('data-theme', 'dark');
        root.classList.add('dark');
    } else {
        root.removeAttribute('data-theme');
        root.classList.remove('dark');
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
        themeColorMeta.setAttribute('content', resolved.isDark ? '#031812' : '#064e3b');
    }

    window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: resolved }));
    return resolved;
}

export function setThemeMode(mode) {
    const safeMode = VALID_MODES.has(mode) ? mode : 'auto';
    try {
        localStorage.setItem(THEME_STORAGE_KEY, safeMode);
    } catch {
        // ignore
    }
    return applyThemeToDom(safeMode);
}

export function subscribeToTheme(callback) {
    const onThemeEvent = (e) => {
        if (e?.detail) callback(e.detail);
    };
    const onStorage = (e) => {
        if (e.key === THEME_STORAGE_KEY) {
            callback(applyThemeToDom());
        }
    };
    window.addEventListener(THEME_EVENT, onThemeEvent);
    window.addEventListener('storage', onStorage);
    return () => {
        window.removeEventListener(THEME_EVENT, onThemeEvent);
        window.removeEventListener('storage', onStorage);
    };
}
