import { syncDeviceWithBackend } from './deviceRegistration';
import { isNative } from '../native';
import {
    MCC_TO_COUNTRY,
    COUNTRY_DEFAULTS,
    TIMEZONE_TO_LOCATION,
    localizePlaceName,
} from '../data/worldLocations';

// Location & Astronomical Prayer Times Engine for Hasana App
// Supports automatic SIM Network / Timezone / IP / GPS detection + offline astronomical calculation.

export const toBengaliDigits = (numOrStr) => {
    const bnDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
    return String(numOrStr).replace(/\d/g, (d) => bnDigits[Number(d)]);
};

export const DEFAULT_LOCATION = {
    latitude: 23.8103,
    longitude: 90.4125,
    cityName: 'ঢাকা, বাংলাদেশ',
    city: 'ঢাকা',
    country: 'বাংলাদেশ',
    countryCode: 'BD',
    ianaTimezone: 'Asia/Dhaka',
    timezone: 6,
    source: 'default',
    isDefault: true,
};

const LOCATION_STORAGE_KEY = 'hasana-user-location';
const LOCATION_MODE_KEY = 'hasana-location-mode'; // 'auto' | 'manual'
const PRAYER_CACHE_KEY = 'hasana-cached-prayer-times';
const DYNAMIC_SCHEDULE_KEY = 'hasana-dynamic-prayer-schedule';
const DYNAMIC_SCHEDULE_META_KEY = 'hasana-dynamic-prayer-meta';

const pad2 = (n) => String(n).padStart(2, '0');
export const localDateString = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const getApiBaseUrl = () => (isNative() ? 'https://hasanaa.com' : '');

const fetchWithTimeout = async (url, options = {}, timeoutMs = 4000) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
};

/**
 * Convert number to 2-digit formatted time string (12h)
 */
export const formatBengaliTime = (hours, minutes) => {
    const h12 = hours % 12 === 0 ? 12 : hours % 12;
    const hStr = h12 < 10 ? `0${h12}` : `${h12}`;
    const mStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
    return toBengaliDigits(`${hStr}:${mStr}`);
};

const radToDeg = (rad) => (rad * 180) / Math.PI;
const degToRad = (deg) => (deg * Math.PI) / 180;

const distanceKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = degToRad(lat2 - lat1);
    const dLon = degToRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(degToRad(lat1)) * Math.cos(degToRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Read SIM / Cellular network / Timezone / Native last-known GPS context.
 * On Android native APK, reads TelephonyManager & LocationManager via HasanaNative JS bridge.
 * In web or older APK builds, reads IANA timezone + browser offsets cleanly.
 */
export const getNetworkLocationSignal = () => {
    let nativeCtx = null;
    try {
        const raw = typeof window !== 'undefined' && window.HasanaNative?.getNetworkContext?.();
        if (raw) {
            nativeCtx = typeof raw === 'string' ? JSON.parse(raw) : raw;
        }
    } catch {
        nativeCtx = null;
    }

    const browserTz = (() => {
        try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        } catch {
            return '';
        }
    })();

    const ianaTimezone = nativeCtx?.ianaTimezone || browserTz || '';
    const offsetHours = nativeCtx?.offsetMinutes != null
        ? nativeCtx.offsetMinutes / 60
        : -(new Date().getTimezoneOffset() / 60);

    const networkCountryIso = String(nativeCtx?.networkCountryIso || '').trim().toUpperCase();
    const simCountryIso = String(nativeCtx?.simCountryIso || '').trim().toUpperCase();
    const networkOperator = String(nativeCtx?.networkOperator || '').trim();
    const networkOperatorName = String(nativeCtx?.networkOperatorName || '').trim();
    const mcc = networkOperator.length >= 3 ? networkOperator.slice(0, 3) : '';
    const mccCountry = MCC_TO_COUNTRY[mcc] || '';
    const tzCountry = TIMEZONE_TO_LOCATION[ianaTimezone]?.countryCode || '';

    // Roaming-safe priority: active cell tower country / MCC -> device NITZ timezone -> home SIM ISO
    const detectedCountryCode = networkCountryIso || mccCountry || tzCountry || simCountryIso || '';

    return {
        networkCountryIso,
        simCountryIso,
        networkOperator,
        networkOperatorName,
        mccCountry,
        tzCountry,
        detectedCountryCode,
        ianaTimezone,
        offsetHours,
        hasLocationPermission: Boolean(nativeCtx?.hasLocationPermission),
        hasNetwork: nativeCtx?.hasNetwork ?? (typeof navigator !== 'undefined' ? navigator.onLine : true),
        lastKnownLat: typeof nativeCtx?.lastKnownLat === 'number' ? nativeCtx.lastKnownLat : null,
        lastKnownLng: typeof nativeCtx?.lastKnownLng === 'number' ? nativeCtx.lastKnownLng : null,
        lastKnownTime: typeof nativeCtx?.lastKnownTime === 'number' ? nativeCtx.lastKnownTime : 0,
    };
};

/**
 * Derive an offline baseline location from SIM network / MCC / device timezone.
 * Guarantees we never get stuck in Dhaka when traveling to China or abroad, even offline.
 */
export const resolveOfflineLocationFromSignal = (signal = getNetworkLocationSignal()) => {
    const tzEntry = signal.ianaTimezone ? TIMEZONE_TO_LOCATION[signal.ianaTimezone] : null;
    const cc = signal.detectedCountryCode || tzEntry?.countryCode || '';
    const ccEntry = cc ? COUNTRY_DEFAULTS[cc] : null;

    // Prefer exact SIM/network country entry if timezone entry belongs to another country (e.g. TZ not yet switched while roaming)
    const entry = (tzEntry && (!cc || tzEntry.countryCode === cc)) ? tzEntry : (ccEntry || tzEntry);
    if (!entry) return null;

    const localized = localizePlaceName(entry.city, entry.country, cc || entry.countryCode);
    return {
        latitude: entry.latitude,
        longitude: entry.longitude,
        city: localized.city,
        country: localized.country,
        cityName: localized.cityName,
        countryCode: localized.countryCode || cc || entry.countryCode || '',
        ianaTimezone: signal.ianaTimezone || entry.iana || '',
        timezone: signal.offsetHours ?? entry.timezone ?? -(new Date().getTimezoneOffset() / 60),
        networkOperator: signal.networkOperator || '',
        networkOperatorName: signal.networkOperatorName || '',
        source: (signal.networkCountryIso || signal.mccCountry) ? 'sim-network' : 'timezone',
        updatedAt: Date.now(),
        isDefault: false,
    };
};

export const getLocationMode = () => {
    try {
        return localStorage.getItem(LOCATION_MODE_KEY) === 'manual' ? 'manual' : 'auto';
    } catch {
        return 'auto';
    }
};

export const setLocationMode = (mode) => {
    const normalized = mode === 'manual' ? 'manual' : 'auto';
    try {
        localStorage.setItem(LOCATION_MODE_KEY, normalized);
    } catch {}
    if (normalized === 'auto') {
        syncAutoLocation({ force: true, promptGps: false });
    } else {
        window.dispatchEvent(new CustomEvent('hasana-location-changed'));
    }
    return normalized;
};

/**
 * Determine effective UTC offset hours for prayer time calculation.
 * In auto mode, always mirrors the device's current local timezone so prayer times and notifications match the device clock.
 * In manual mode, uses the chosen city's own timezone if present.
 */
export const getEffectiveTimezoneOffset = (location, date = new Date()) => {
    const deviceTz = -(date.getTimezoneOffset() / 60);
    if (location?.source === 'manual' && typeof location.timezone === 'number') {
        return location.timezone;
    }
    return deviceTz;
};

/**
 * High-precision Solar Astronomical Prayer Calculation (Karachi Method / South Asia Hanafi standard)
 * Zero external dependencies, works 100% offline.
 */
export const calculateSolarPrayerTimes = (latitude, longitude, date = new Date(), timezoneOffsetHours = null) => {
    const lat = latitude;
    const lng = longitude;

    const tz = timezoneOffsetHours !== null && timezoneOffsetHours !== undefined
        ? timezoneOffsetHours
        : -(date.getTimezoneOffset() / 60);

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    const startOfYear = new Date(Date.UTC(year, 0, 1));
    const currentUTC = new Date(Date.UTC(year, month - 1, day));
    const dayOfYear = Math.floor((currentUTC - startOfYear) / 86400000) + 1;

    const gamma = (2 * Math.PI / 365) * (dayOfYear - 1);

    const eqtime = 229.18 * (
        0.000075 +
        0.001868 * Math.cos(gamma) -
        0.032077 * Math.sin(gamma) -
        0.014615 * Math.cos(2 * gamma) -
        0.040849 * Math.sin(2 * gamma)
    );

    const decl =
        0.006918 -
        0.399912 * Math.cos(gamma) +
        0.070257 * Math.sin(gamma) -
        0.006758 * Math.cos(2 * gamma) +
        0.000907 * Math.sin(2 * gamma) -
        0.002697 * Math.cos(3 * gamma) +
        0.00148 * Math.sin(3 * gamma);

    const timeOffset = eqtime + 4 * lng - 60 * tz;
    const solarNoon = 12 - timeOffset / 60;

    const getHourAngle = (angleDeg) => {
        const latRad = degToRad(lat);
        const angleRad = degToRad(angleDeg);
        const cosHA = (Math.sin(angleRad) - Math.sin(latRad) * Math.sin(decl)) /
                      (Math.cos(latRad) * Math.cos(decl));

        if (cosHA > 1 || cosHA < -1) return null;
        return radToDeg(Math.acos(cosHA));
    };

    // 1. Fajr (Karachi angle: -18°)
    const fajrHA = getHourAngle(-18) || 108;
    const fajrHours = solarNoon - fajrHA / 15;

    // 2. Sunrise (Angle: -0.833°)
    const sunriseHA = getHourAngle(-0.833) || 90;
    const sunriseHours = solarNoon - sunriseHA / 15;

    // 3. Dhuhr (Solar noon + 2 min buffer)
    const dhuhrHours = solarNoon + (2 / 60);

    // 4. Asr (Hanafi shadow factor = 2.0)
    const latRad = degToRad(lat);
    const asrAngleRad = Math.atan(1 / (2 + Math.tan(Math.abs(latRad - decl))));
    const asrAngleDeg = radToDeg(asrAngleRad);
    const asrHA = getHourAngle(asrAngleDeg) || 55;
    const asrHours = solarNoon + asrHA / 15;

    // 5. Maghrib (Sunset: -0.833° + 2 min safety buffer)
    const sunsetHA = getHourAngle(-0.833) || 90;
    const maghribHours = solarNoon + sunsetHA / 15 + (2 / 60);

    // 6. Isha (Karachi angle: -18°)
    const ishaHA = getHourAngle(-18) || 108;
    const ishaHours = solarNoon + ishaHA / 15;

    const parseHoursToObj = (timeDecimal) => {
        const t = ((timeDecimal % 24) + 24) % 24;
        const h = Math.floor(t);
        const m = Math.floor((t - h) * 60);
        return { hour: h, minute: m, formatted: formatBengaliTime(h, m) };
    };

    const fajr = parseHoursToObj(fajrHours);
    const sunrise = parseHoursToObj(sunriseHours);
    const dhuhr = parseHoursToObj(dhuhrHours);
    const asr = parseHoursToObj(asrHours);
    const maghrib = parseHoursToObj(maghribHours);
    const isha = parseHoursToObj(ishaHours);

    return [
        {
            id: 'fajr',
            name: 'ফজর',
            nameEn: 'Fajr',
            startHour: fajr.hour,
            startMin: fajr.minute,
            start: fajr.formatted,
            end: sunrise.formatted,
            endHour: sunrise.hour,
            endMin: sunrise.minute,
            title: 'ফজরের নামাজের সময় হয়েছে 🌅',
            body: 'আস-সালাতু খাইরুম মিনান নাওম — ঘুম থেকে নামাজ উত্তম। আসুন জামায়াতে নামাজ আদায় করি।',
        },
        {
            id: 'dhuhr',
            name: 'যোহর',
            nameEn: 'Dhuhr',
            startHour: dhuhr.hour,
            startMin: dhuhr.minute,
            start: dhuhr.formatted,
            end: asr.formatted,
            title: 'যোহরের নামাজের সময় হয়েছে ☀️',
            body: 'যোহরের নামাজের ওয়াক্ত শুরু হয়েছে। দুনিয়াবী ব্যস্ততা ছেড়ে রবের ডাকে সাড়া দিন।',
        },
        {
            id: 'asr',
            name: 'আসর',
            nameEn: 'Asr',
            startHour: asr.hour,
            startMin: asr.minute,
            start: asr.formatted,
            end: maghrib.formatted,
            title: 'আসরের নামাজের সময় হয়েছে ⛅',
            body: 'আসরের নামাজের ওয়াক্ত শুরু হয়েছে। সময়মতো নামাজ আদায় করে অপরিসীম সওয়াব অর্জন করুন।',
        },
        {
            id: 'maghrib',
            name: 'মাগরিব',
            nameEn: 'Maghrib',
            startHour: maghrib.hour,
            startMin: maghrib.minute,
            start: maghrib.formatted,
            end: isha.formatted,
            title: 'মাগরিবের নামাজের সময় হয়েছে 🌇',
            body: 'সূর্যাস্তের সাথে সাথে মাগরিবের ওয়াক্ত শুরু হয়েছে। বিলম্ব না করে দ্রুত নামাজ আদায় করুন।',
        },
        {
            id: 'isha',
            name: 'ইশা',
            nameEn: 'Isha',
            startHour: isha.hour,
            startMin: isha.minute,
            start: isha.formatted,
            end: fajr.formatted,
            title: 'ইশার নামাজের সময় হয়েছে 🌙',
            body: 'ইশার নামাজের ওয়াক্ত শুরু হয়েছে। জামায়াতে নামাজ ও রাতের বিতর সালাত আদায় করুন।',
        },
    ];
};

/**
 * Fetch online prayer times with AlAdhan API, fallback to local astronomical calculator.
 * Uses local calendar date & explicit timezone so cross-timezone travel never hits stale caches.
 */
export const getAccuratePrayerTimes = async (
    latitude,
    longitude,
    date = new Date(),
    timezoneOffsetHours = null,
    ianaTimezone = null
) => {
    const loc = getStoredLocation();
    const lat = latitude ?? loc.latitude ?? DEFAULT_LOCATION.latitude;
    const lng = longitude ?? loc.longitude ?? DEFAULT_LOCATION.longitude;
    const tzOffset = timezoneOffsetHours ?? getEffectiveTimezoneOffset(loc, date);
    const tzString = ianaTimezone || loc.ianaTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const dateStr = localDateString(date);
    const cacheKey = `${PRAYER_CACHE_KEY}_${lat.toFixed(2)}_${lng.toFixed(2)}_${dateStr}_tz${tzOffset}`;

    try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
            const schedule = JSON.parse(cached);
            if (Array.isArray(schedule) && schedule.length === 5 && schedule?.[0]?.endHour != null) {
                return schedule;
            }
        }
    } catch {
        // Continue
    }

    // Try AlAdhan API (Method 1 = Karachi; pass explicit timezonestring when available)
    try {
        const timestamp = Math.floor(date.getTime() / 1000);
        const tzParam = tzString ? `&timezonestring=${encodeURIComponent(tzString)}` : '';
        const url = `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${lat}&longitude=${lng}&method=1${tzParam}`;

        const res = await fetchWithTimeout(url, {}, 3500);
        if (res.ok) {
            const json = await res.json();
            const timings = json?.data?.timings;
            if (timings) {
                const parseTimeStr = (timeStr) => {
                    const [hStr, mStr] = timeStr.split(' ')[0].split(':');
                    const h = parseInt(hStr, 10);
                    const m = parseInt(mStr, 10);
                    return { hour: h, minute: m, formatted: formatBengaliTime(h, m) };
                };

                const fajr = parseTimeStr(timings.Fajr);
                const sunrise = parseTimeStr(timings.Sunrise);
                const dhuhr = parseTimeStr(timings.Dhuhr);
                const asr = parseTimeStr(timings.Asr);
                const maghrib = parseTimeStr(timings.Maghrib);
                const isha = parseTimeStr(timings.Isha);

                const schedule = [
                    {
                        id: 'fajr',
                        name: 'ফজর',
                        nameEn: 'Fajr',
                        startHour: fajr.hour,
                        startMin: fajr.minute,
                        start: fajr.formatted,
                        end: sunrise.formatted,
                        endHour: sunrise.hour,
                        endMin: sunrise.minute,
                        title: 'ফজরের নামাজের সময় হয়েছে 🌅',
                        body: 'আস-সালাতু খাইরুম মিনান নাওম — ঘুম থেকে নামাজ উত্তম। আসুন জামায়াতে নামাজ আদায় করি।',
                    },
                    {
                        id: 'dhuhr',
                        name: 'যোহর',
                        nameEn: 'Dhuhr',
                        startHour: dhuhr.hour,
                        startMin: dhuhr.minute,
                        start: dhuhr.formatted,
                        end: asr.formatted,
                        title: 'যোহরের নামাজের সময় হয়েছে ☀️',
                        body: 'যোহরের নামাজের ওয়াক্ত শুরু হয়েছে। দুনিয়াবী ব্যস্ততা ছেড়ে রবের ডাকে সাড়া দিন।',
                    },
                    {
                        id: 'asr',
                        name: 'আসর',
                        nameEn: 'Asr',
                        startHour: asr.hour,
                        startMin: asr.minute,
                        start: asr.formatted,
                        end: maghrib.formatted,
                        title: 'আসরের নামাজের সময় হয়েছে ⛅',
                        body: 'আসরের নামাজের ওয়াক্ত শুরু হয়েছে। সময়মতো নামাজ আদায় করে অপরিসীম সওয়াব অর্জন করুন।',
                    },
                    {
                        id: 'maghrib',
                        name: 'মাগরিব',
                        nameEn: 'Maghrib',
                        startHour: maghrib.hour,
                        startMin: maghrib.minute,
                        start: maghrib.formatted,
                        end: isha.formatted,
                        title: 'মাগরিবের নামাজের সময় হয়েছে 🌇',
                        body: 'সূর্যাস্তের সাথে সাথে মাগরিবের ওয়াক্ত শুরু হয়েছে। বিলম্ব না করে দ্রুত নামাজ আদায় করুন।',
                    },
                    {
                        id: 'isha',
                        name: 'ইশা',
                        nameEn: 'Isha',
                        startHour: isha.hour,
                        startMin: isha.minute,
                        start: isha.formatted,
                        end: fajr.formatted,
                        title: 'ইশার নামাজের সময় হয়েছে 🌙',
                        body: 'ইশার নামাজের ওয়াক্ত শুরু হয়েছে। জামায়াতে নামাজ ও রাতের বিতর সালাত আদায় করুন।',
                    },
                ];

                try {
                    localStorage.setItem(cacheKey, JSON.stringify(schedule));
                } catch {}

                return schedule;
            }
        }
    } catch {
        // Fallback to local offline astronomical calculator
    }

    const offlineSchedule = calculateSolarPrayerTimes(lat, lng, date, tzOffset);
    try {
        localStorage.setItem(cacheKey, JSON.stringify(offlineSchedule));
    } catch {}
    return offlineSchedule;
};

/**
 * Get current stored location, smartly resolving from SIM network / timezone if none stored yet
 * or if auto mode detects a country/timezone change on read.
 */
export const getStoredLocation = () => {
    try {
        const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            if (getLocationMode() === 'auto') {
                const signal = getNetworkLocationSignal();
                const countryMismatch =
                    Boolean(signal.detectedCountryCode && parsed.countryCode && parsed.countryCode !== signal.detectedCountryCode);
                const tzMismatch =
                    Boolean(signal.ianaTimezone && parsed.ianaTimezone && parsed.ianaTimezone !== signal.ianaTimezone);

                if (countryMismatch || tzMismatch) {
                    const fallback = resolveOfflineLocationFromSignal(signal);
                    if (fallback) return fallback;
                }
            }
            return parsed;
        }
    } catch {
        // Ignore
    }
    return resolveOfflineLocationFromSignal() || DEFAULT_LOCATION;
};

const getRawStoredLocation = () => {
    try {
        const saved = localStorage.getItem(LOCATION_STORAGE_KEY);
        return saved ? JSON.parse(saved) : null;
    } catch {
        return null;
    }
};

/**
 * Reverse geocode latitude & longitude into localized Bengali City Name
 */
export const reverseGeocodeBengali = async (lat, lng, fallbackCountryCode = '') => {
    const base = getApiBaseUrl();

    // 1. Try our own backend proxy first (reliable in China & restricted networks)
    try {
        const res = await fetchWithTimeout(`${base}/api/location/detect?lat=${lat}&lng=${lng}`, {}, 3500);
        if (res.ok) {
            const data = await res.json();
            if (data?.success && (data.city || data.country)) {
                return localizePlaceName(data.city, data.country, data.country_code || fallbackCountryCode);
            }
        }
    } catch {
        // Continue to direct client lookup
    }

    // 2. Direct BigDataCloud reverse geocode
    try {
        const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=bn`;
        const res = await fetchWithTimeout(url, {}, 3500);
        if (res.ok) {
            const data = await res.json();
            const rawCity = data.city || data.locality || data.principalSubdivision || '';
            const rawCountry = data.countryName || '';
            const cc = String(data.countryCode || fallbackCountryCode || '').toUpperCase();
            if (rawCity || rawCountry) {
                return localizePlaceName(rawCity, rawCountry, cc);
            }
        }
    } catch (err) {
        console.warn('[LocationService] Reverse geocode error:', err);
    }

    // 3. Fallback matching the actual detected country (never wrongly default to Bangladesh!)
    const signal = getNetworkLocationSignal();
    const cc = String(fallbackCountryCode || signal.detectedCountryCode || '').toUpperCase();
    const fallback = cc ? COUNTRY_DEFAULTS[cc] : null;
    if (fallback) {
        return localizePlaceName(fallback.city, fallback.country, cc);
    }
    return {
        city: 'বর্তমান অবস্থান',
        country: '',
        cityName: 'বর্তমান অবস্থান',
        countryCode: cc,
    };
};

/**
 * Detect approximate city/coordinates from network IP via first-party backend, then client fallbacks.
 */
export const detectLocationByNetworkIp = async () => {
    const base = getApiBaseUrl();

    try {
        const res = await fetchWithTimeout(`${base}/api/location/detect`, { headers: { Accept: 'application/json' } }, 3500);
        if (res.ok) {
            const data = await res.json();
            if (data?.success && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
                const localized = localizePlaceName(data.city, data.country, data.country_code);
                return {
                    latitude: data.latitude,
                    longitude: data.longitude,
                    ...localized,
                    ianaTimezone: data.timezone || '',
                    source: 'network-ip',
                };
            }
        }
    } catch {}

    try {
        const res = await fetchWithTimeout('https://ipwho.is/', {}, 3500);
        if (res.ok) {
            const data = await res.json();
            if (data?.success && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
                const localized = localizePlaceName(data.city || data.region, data.country, data.country_code);
                return {
                    latitude: data.latitude,
                    longitude: data.longitude,
                    ...localized,
                    ianaTimezone: data.timezone?.id || '',
                    source: 'network-ip',
                };
            }
        }
    } catch {}

    try {
        const res = await fetchWithTimeout('https://get.geojs.io/v1/ip/geo.json', {}, 3500);
        if (res.ok) {
            const data = await res.json();
            const lat = parseFloat(data.latitude);
            const lng = parseFloat(data.longitude);
            if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
                const localized = localizePlaceName(data.city || data.region, data.country, data.country_code);
                return {
                    latitude: lat,
                    longitude: lng,
                    ...localized,
                    ianaTimezone: data.timezone || '',
                    source: 'network-ip',
                };
            }
        }
    } catch {}

    return null;
};

/**
 * Check if browser geolocation permission is already granted (without triggering prompt).
 */
const isSilentGeolocationAllowed = async (signal) => {
    if (signal?.hasLocationPermission) return true;
    try {
        if (navigator.permissions?.query) {
            const status = await navigator.permissions.query({ name: 'geolocation' });
            return status.state === 'granted';
        }
    } catch {}
    return false;
};

const getBrowserPosition = (options) =>
    new Promise((resolve) => {
        if (typeof window === 'undefined' || !navigator.geolocation) {
            resolve(null);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => resolve(pos),
            () => resolve(null),
            options
        );
    });

/**
 * Commit a resolved location: save, recompute prayer schedule, sync backend & notify subscribers.
 */
export const commitLocationUpdate = async (locInput) => {
    const now = new Date();
    const signal = getNetworkLocationSignal();
    const ianaTimezone = locInput.ianaTimezone || signal.ianaTimezone || '';
    const timezone = typeof locInput.timezone === 'number'
        ? locInput.timezone
        : -(now.getTimezoneOffset() / 60);

    const locObj = {
        latitude: Number(locInput.latitude),
        longitude: Number(locInput.longitude),
        city: locInput.city,
        country: locInput.country || '',
        cityName: locInput.cityName || (locInput.country ? `${locInput.city}, ${locInput.country}` : locInput.city),
        countryCode: String(locInput.countryCode || '').toUpperCase(),
        ianaTimezone,
        timezone,
        networkOperator: signal.networkOperator || locInput.networkOperator || '',
        networkOperatorName: signal.networkOperatorName || locInput.networkOperatorName || '',
        source: locInput.source || 'auto',
        updatedAt: Date.now(),
        isDefault: false,
    };

    try {
        localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(locObj));
    } catch {}

    const effTz = getEffectiveTimezoneOffset(locObj, now);
    const schedule = await getAccuratePrayerTimes(locObj.latitude, locObj.longitude, now, effTz, locObj.ianaTimezone);

    try {
        localStorage.setItem(DYNAMIC_SCHEDULE_KEY, JSON.stringify(schedule));
        localStorage.setItem(DYNAMIC_SCHEDULE_META_KEY, JSON.stringify({
            lat: Number(locObj.latitude.toFixed(3)),
            lng: Number(locObj.longitude.toFixed(3)),
            tz: effTz,
            date: localDateString(now),
        }));
    } catch {}

    syncLocationWithBackend(locObj);
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hasana-location-changed', {
            detail: { location: locObj, schedule },
        }));
    }

    return {
        success: true,
        location: locObj,
        schedule,
    };
};

/**
 * Manually select a city (locks location mode to 'manual' so SIM/network changes won't override it
 * until the user switches Auto Mode back on).
 */
export const selectManualLocation = async (cityEntry) => {
    try {
        localStorage.setItem(LOCATION_MODE_KEY, 'manual');
    } catch {}

    const localized = localizePlaceName(cityEntry.city, cityEntry.country, cityEntry.countryCode);
    const ccDefault = COUNTRY_DEFAULTS[localized.countryCode];
    return commitLocationUpdate({
        latitude: cityEntry.latitude,
        longitude: cityEntry.longitude,
        city: localized.city,
        country: localized.country,
        cityName: localized.cityName,
        countryCode: localized.countryCode,
        ianaTimezone: cityEntry.iana || ccDefault?.iana || '',
        timezone: cityEntry.timezone ?? ccDefault?.timezone ?? -(new Date().getTimezoneOffset() / 60),
        source: 'manual',
    });
};

let autoSyncInFlight = null;
let lastAutoSyncAttemptAt = 0;

/**
 * Automatically keep location synchronized with SIM Network, Device Timezone, IP GeoIP, and GPS.
 * Runs forcefully whenever SIM country, mobile carrier, or device timezone changes, or on manual sync.
 */
export const syncAutoLocation = async ({ force = false, promptGps = false } = {}) => {
    if (typeof window === 'undefined') return { success: false, location: DEFAULT_LOCATION };

    if (!force && getLocationMode() === 'manual') {
        return { success: false, skipped: 'manual-mode', location: getStoredLocation() };
    }

    const signal = getNetworkLocationSignal();
    const rawStored = getRawStoredLocation();

    const countryMismatch = Boolean(
        signal.detectedCountryCode &&
        (!rawStored?.countryCode || rawStored.countryCode !== signal.detectedCountryCode)
    );
    const tzMismatch = Boolean(
        signal.ianaTimezone &&
        rawStored?.ianaTimezone &&
        rawStored.ianaTimezone !== signal.ianaTimezone
    );
    const operatorMismatch = Boolean(
        signal.networkOperator &&
        rawStored?.networkOperator &&
        rawStored.networkOperator !== signal.networkOperator
    );
    const signalChanged = !rawStored || rawStored.isDefault || countryMismatch || tzMismatch || operatorMismatch;

    const nowMs = Date.now();
    const staleAge = !rawStored?.updatedAt || (nowMs - rawStored.updatedAt) > 30 * 60 * 1000;
    const coarseStored = rawStored?.source === 'timezone' || rawStored?.source === 'sim-network' || rawStored?.source === 'default';

    if (!force && !signalChanged && !staleAge && !coarseStored) {
        return { success: true, unchanged: true, location: rawStored };
    }

    if (!force && !signalChanged && (nowMs - lastAutoSyncAttemptAt) < 120000) {
        return { success: true, throttled: true, location: rawStored || getStoredLocation() };
    }

    if (autoSyncInFlight && !promptGps) {
        return autoSyncInFlight;
    }

    lastAutoSyncAttemptAt = nowMs;

    const run = (async () => {
        // Phase 1: If SIM network / country / timezone changed, IMMEDIATELY force off old/Dhaka location
        let workingLoc = rawStored;
        if (signalChanged) {
            const offlineFallback = resolveOfflineLocationFromSignal(signal);
            if (offlineFallback) {
                const immediate = await commitLocationUpdate(offlineFallback);
                workingLoc = immediate.location;
            }
        }

        // Phase 2: Try accurate coordinates via GPS (prompt if user explicitly tapped, else silent if permitted)
        const allowGps = promptGps || await isSilentGeolocationAllowed(signal);
        let gpsCoords = null;

        if (allowGps) {
            const pos = await getBrowserPosition({
                enableHighAccuracy: promptGps,
                timeout: promptGps ? 9000 : 4500,
                maximumAge: force ? 0 : 300000,
            });
            if (pos?.coords) {
                gpsCoords = {
                    lat: pos.coords.latitude,
                    lng: pos.coords.longitude,
                    source: 'gps',
                };
            } else if (
                signal.lastKnownLat != null &&
                signal.lastKnownLng != null &&
                (!signal.lastKnownTime || (Date.now() - signal.lastKnownTime) < 6 * 3600 * 1000)
            ) {
                gpsCoords = {
                    lat: signal.lastKnownLat,
                    lng: signal.lastKnownLng,
                    source: 'gps',
                };
            }
        } else if (signal.hasLocationPermission && signal.lastKnownLat != null && signal.lastKnownLng != null) {
            gpsCoords = {
                lat: signal.lastKnownLat,
                lng: signal.lastKnownLng,
                source: 'gps',
            };
        }

        if (gpsCoords) {
            const geo = await reverseGeocodeBengali(gpsCoords.lat, gpsCoords.lng, signal.detectedCountryCode);
            const movedEnough = !workingLoc || distanceKm(workingLoc.latitude, workingLoc.longitude, gpsCoords.lat, gpsCoords.lng) > 5;
            if (force || signalChanged || movedEnough || workingLoc?.source !== 'gps') {
                return commitLocationUpdate({
                    latitude: gpsCoords.lat,
                    longitude: gpsCoords.lng,
                    city: geo.city,
                    country: geo.country,
                    cityName: geo.cityName,
                    countryCode: geo.countryCode || signal.detectedCountryCode || '',
                    ianaTimezone: signal.ianaTimezone,
                    timezone: signal.offsetHours,
                    source: 'gps',
                });
            }
            return { success: true, location: workingLoc };
        }

        // Phase 3: Network IP GeoIP (works without GPS permission, including inside China via our backend proxy)
        if (signal.hasNetwork !== false) {
            const ipLoc = await detectLocationByNetworkIp();
            if (ipLoc) {
                // VPN guard: if cell tower explicitly confirms country (e.g. CN) and IP says another country (e.g. SG/US VPN),
                // keep the physical SIM country instead of letting VPN spoof prayer times!
                const simExplicitCountry = signal.networkCountryIso || signal.mccCountry;
                const vpnConflict = Boolean(simExplicitCountry && ipLoc.countryCode && ipLoc.countryCode !== simExplicitCountry);

                if (!vpnConflict) {
                    const movedEnough = !workingLoc || distanceKm(workingLoc.latitude, workingLoc.longitude, ipLoc.latitude, ipLoc.longitude) > 20;
                    const upgradingFromCoarse = workingLoc?.source === 'timezone' || workingLoc?.source === 'sim-network' || workingLoc?.source === 'default';
                    if (force || signalChanged || movedEnough || upgradingFromCoarse) {
                        return commitLocationUpdate({
                            ...ipLoc,
                            ianaTimezone: signal.ianaTimezone || ipLoc.ianaTimezone,
                            timezone: signal.offsetHours,
                        });
                    }
                    return { success: true, location: workingLoc };
                }
            }
        }

        // Phase 4: Fallback if nothing better succeeded during a forced manual tap
        if (workingLoc && !workingLoc.isDefault) {
            return { success: true, location: workingLoc };
        }

        const offlineFallback = resolveOfflineLocationFromSignal(signal);
        if (offlineFallback) {
            return commitLocationUpdate(offlineFallback);
        }

        return {
            success: false,
            error: 'অবস্থান নির্ণয় করা যায়নি। ইন্টারনেট বা জিপিএস (GPS) চালু করে পুনরায় চেষ্টা করুন।',
            location: getStoredLocation(),
        };
    })().finally(() => {
        autoSyncInFlight = null;
    });

    autoSyncInFlight = run;
    return run;
};

/**
 * Request user GPS Location (manual tap): switches to auto mode and force-updates with GPS/Network/SIM.
 */
export const requestUserLocation = async () => {
    try {
        localStorage.setItem(LOCATION_MODE_KEY, 'auto');
    } catch {}
    return syncAutoLocation({ force: true, promptGps: true });
};

/**
 * Sync location with backend (if this device has a push token)
 */
export const syncLocationWithBackend = (location) => syncDeviceWithBackend({
    latitude: location.latitude,
    longitude: location.longitude,
    city_name: location.cityName,
    timezone: location.ianaTimezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka',
});

// On Fridays the Dhuhr waqt is prayed as Jumu'ah (জুমা)
export const isJumuahDay = (date = new Date()) => date.getDay() === 5;

export const dhuhrNameFor = (date = new Date()) => (isJumuahDay(date) ? 'জুমা' : 'যোহর');

export const JUMUAH_REMINDER = 'গোসল করে পরিচ্ছন্ন পোশাক ও সুগন্ধি নিয়ে আগে আগে মসজিদে যান। মনোযোগ দিয়ে খুতবা শুনুন।';

/**
 * Same schedule with Dhuhr renamed to Jumu'ah when `date` is a Friday.
 */
export const withJumuah = (schedule, date = new Date()) => {
    if (!schedule || !isJumuahDay(date)) return schedule;
    return schedule.map((p) => (p.id === 'dhuhr'
        ? { ...p, name: 'জুমা', nameEn: "Jumu'ah", title: 'জুমার নামাজের সময় হয়েছে 🕌', body: JUMUAH_REMINDER }
        : p));
};

/**
 * Calculates live real-time countdown to the next prayer / end of current waqt.
 */
export const calculatePrayerCountdown = (prayerTimes, now = new Date()) => {
    if (!prayerTimes || prayerTimes.length < 5) {
        return {
            currentPrayerName: 'নামাজ',
            nextPrayerName: '',
            nextPrayerTime: '',
            remainingSeconds: 0,
            formattedCountdown: '00:00:00',
            label: 'পরবর্তী ওয়াক্তের বাকি সময়',
        };
    }

    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const currentDate = now.getDate();

    const getPrayerDate = (prayer, dayOffset = 0) => {
        return new Date(currentYear, currentMonth, currentDate + dayOffset, prayer.startHour, prayer.startMin, 0, 0);
    };

    const fajrStart = getPrayerDate(prayerTimes[0]);
    const sunriseEnd = new Date(
        currentYear,
        currentMonth,
        currentDate,
        prayerTimes[0].endHour ?? prayerTimes[0].startHour + 1,
        prayerTimes[0].endMin ?? prayerTimes[0].startMin + 20,
        0, 0
    );
    const dhuhrStart = getPrayerDate(prayerTimes[1]);
    const asrStart = getPrayerDate(prayerTimes[2]);
    const maghribStart = getPrayerDate(prayerTimes[3]);
    const ishaStart = getPrayerDate(prayerTimes[4]);
    const nextFajrStart = getPrayerDate(prayerTimes[0], 1);

    const dhuhrName = dhuhrNameFor(now);
    let currentPrayerName = '';
    let nextPrayerName = '';
    let nextPrayerTime = '';
    let targetEndDate = null;
    let label = 'ওয়াক্ত শেষ হতে বাকি';

    if (now < fajrStart) {
        currentPrayerName = 'ইশা / তাহাজ্জুদ';
        nextPrayerName = 'ফজর';
        nextPrayerTime = prayerTimes[0].start;
        targetEndDate = fajrStart;
        label = 'ফজর ওয়াক্ত শুরু হতে বাকি';
    } else if (now >= fajrStart && now < sunriseEnd) {
        currentPrayerName = 'ফজর';
        nextPrayerName = 'সূর্যোদয়';
        nextPrayerTime = prayerTimes[0].end;
        targetEndDate = sunriseEnd;
        label = 'ফজর ওয়াক্ত শেষ হতে বাকি';
    } else if (now >= sunriseEnd && now < dhuhrStart) {
        currentPrayerName = 'ইশরাক / চাশত';
        nextPrayerName = dhuhrName;
        nextPrayerTime = prayerTimes[1].start;
        targetEndDate = dhuhrStart;
        label = `${dhuhrName} ওয়াক্ত শুরু হতে বাকি`;
    } else if (now >= dhuhrStart && now < asrStart) {
        currentPrayerName = dhuhrName;
        nextPrayerName = 'আসর';
        nextPrayerTime = prayerTimes[2].start;
        targetEndDate = asrStart;
        label = `${dhuhrName} ওয়াক্ত শেষ হতে বাকি`;
    } else if (now >= asrStart && now < maghribStart) {
        currentPrayerName = 'আসর';
        nextPrayerName = 'মাগরিব';
        nextPrayerTime = prayerTimes[3].start;
        targetEndDate = maghribStart;
        label = 'আসর ওয়াক্ত শেষ হতে বাকি';
    } else if (now >= maghribStart && now < ishaStart) {
        currentPrayerName = 'মাগরিব';
        nextPrayerName = 'ইশা';
        nextPrayerTime = prayerTimes[4].start;
        targetEndDate = ishaStart;
        label = 'মাগরিব ওয়াক্ত শেষ হতে বাকি';
    } else {
        currentPrayerName = 'ইশা';
        nextPrayerName = 'ফজর';
        nextPrayerTime = prayerTimes[0].start;
        targetEndDate = nextFajrStart;
        label = 'ইশা ওয়াক্ত শেষ হতে বাকি';
    }

    const diffMs = Math.max(0, targetEndDate.getTime() - now.getTime());
    const totalSec = Math.floor(diffMs / 1000);
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;

    const pad = (n) => String(n).padStart(2, '0');
    const formattedCountdown = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

    return {
        currentPrayerName,
        nextPrayerName,
        nextPrayerTime,
        remainingSeconds: totalSec,
        formattedCountdown,
        label,
    };
};

// ── Forbidden prayer times (মাকরূহ ওয়াক্ত) ──
const FORBIDDEN_WINDOWS = [
    { key: 'sunrise', name: 'সূর্যোদয়ের সময়', note: 'সূর্য পুরোপুরি ওঠা পর্যন্ত কোনো নামাজ পড়া যাবে না।' },
    { key: 'zawal', name: 'ঠিক দ্বিপ্রহর (যাওয়াল)', note: 'সূর্য পশ্চিমে হেলে পড়া পর্যন্ত নামাজ থেকে বিরত থাকুন।' },
    { key: 'sunset', name: 'সূর্যাস্তের সময়', note: 'নামাজ নিষেধ; তবে আজকের আসর বাকি থাকলে দ্রুত পড়ে নিন।' },
];

const formatDuration = (totalSec) => {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    return `${pad2(h)}:${pad2(m)}:${pad2(totalSec % 60)}`;
};

/** The day's three forbidden windows as { key, name, note, start, end } with Date bounds. */
export const getForbiddenWindows = (prayerTimes, day = new Date()) => {
    if (!prayerTimes || prayerTimes.length < 5) return [];
    const at = (h, m, addMin = 0) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m + addMin, 0, 0);
    const [fajr, dhuhr, , maghrib] = prayerTimes;
    const bounds = {
        sunrise: fajr.endHour != null ? [at(fajr.endHour, fajr.endMin), at(fajr.endHour, fajr.endMin, 15)] : null,
        zawal: [at(dhuhr.startHour, dhuhr.startMin, -12), at(dhuhr.startHour, dhuhr.startMin)],
        sunset: [at(maghrib.startHour, maghrib.startMin, -15), at(maghrib.startHour, maghrib.startMin)],
    };
    return FORBIDDEN_WINDOWS
        .filter((w) => bounds[w.key])
        .map((w) => ({ ...w, start: bounds[w.key][0], end: bounds[w.key][1] }));
};

/**
 * Live forbidden-time status: the window running now (or null), the next one, and a countdown.
 */
export const getForbiddenStatus = (prayerTimes, now = new Date()) => {
    const today = getForbiddenWindows(prayerTimes, now);
    if (!today.length) return null;

    const active = today.find((w) => now >= w.start && now < w.end) || null;
    let next = today.find((w) => w.start > now);
    if (!next) {
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        next = getForbiddenWindows(prayerTimes, tomorrow)[0];
    }

    const target = active ? active.end : next.start;
    const remainingSeconds = Math.max(0, Math.floor((target.getTime() - now.getTime()) / 1000));

    return {
        active,
        next,
        remainingSeconds,
        formatted: formatDuration(remainingSeconds),
    };
};
