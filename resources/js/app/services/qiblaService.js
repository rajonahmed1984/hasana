// Geodesic Qibla Bearing, Solar Azimuth Reference, and Compass Smoothing Utilities

export const KAABA_COORDS = {
    latitude: 21.422487,
    longitude: 39.826206,
};

const degToRad = (d) => (d * Math.PI) / 180;
const radToDeg = (r) => (r * 180) / Math.PI;
export const normalizeDeg = (d) => ((d % 360) + 360) % 360;

const CARDINALS_16_BN = [
    'উত্তর',
    'উত্তর-উত্তর-পূর্ব',
    'উত্তর-পূর্ব',
    'পূর্ব-উত্তর-পূর্ব',
    'পূর্ব',
    'পূর্ব-দক্ষিণ-পূর্ব',
    'দক্ষিণ-পূর্ব',
    'দক্ষিণ-দক্ষিণ-পূর্ব',
    'দক্ষিণ',
    'দক্ষিণ-দক্ষিণ-পশ্চিম',
    'দক্ষিণ-পশ্চিম',
    'পশ্চিম-দক্ষিণ-পশ্চিম',
    'পশ্চিম',
    'পশ্চিম-উত্তর-পশ্চিম',
    'উত্তর-পশ্চিম',
    'উত্তর-উত্তর-পশ্চিম',
];

export const getCardinalDirectionBn = (deg) => {
    const idx = Math.round(normalizeDeg(deg) / 22.5) % 16;
    return CARDINALS_16_BN[idx];
};

/**
 * Exact Great-Circle True-North Qibla bearing & distance to the Holy Kaaba (Makkah).
 */
export const calculateQiblaBearing = (latitude, longitude) => {
    const lat1 = Number(latitude);
    const lng1 = Number(longitude);

    if (!Number.isFinite(lat1) || !Number.isFinite(lng1)) {
        return {
            bearing: 277.6,
            distanceKm: 5168,
            cardinalBn: 'পশ্চিম',
            nearKaaba: false,
        };
    }

    const phi1 = degToRad(lat1);
    const phi2 = degToRad(KAABA_COORDS.latitude);
    const dPhi = degToRad(KAABA_COORDS.latitude - lat1);
    const dLambda = degToRad(KAABA_COORDS.longitude - lng1);

    // Great-circle distance (Haversine)
    const a =
        Math.sin(dPhi / 2) ** 2 +
        Math.cos(phi1) * Math.cos(phi2) * Math.sin(dLambda / 2) ** 2;
    const distanceKm = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    // Bearing from True North (0°=N, 90°=E, 180°=S, 270°=W)
    const y = Math.sin(dLambda) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
    const bearing = normalizeDeg(radToDeg(Math.atan2(y, x)));

    return {
        bearing,
        distanceKm: Math.round(distanceKm),
        cardinalBn: getCardinalDirectionBn(bearing),
        nearKaaba: distanceKm < 0.25,
    };
};

/**
 * Signed shortest angle difference in [-180, 180]:
 * positive = target is clockwise (turn right), negative = counter-clockwise (turn left).
 */
export const shortestAngleDiff = (fromDeg, toDeg) => {
    let diff = normalizeDeg(toDeg - fromDeg);
    if (diff > 180) diff -= 360;
    return diff;
};

/**
 * Circular exponential smoothing across the 0°/360° boundary so the compass needle
 * never snaps backwards when passing North.
 */
export const smoothAngle = (prevDeg, targetDeg, factor = 0.24) => {
    if (prevDeg == null || !Number.isFinite(prevDeg)) return normalizeDeg(targetDeg);
    const diff = shortestAngleDiff(prevDeg, targetDeg);
    return normalizeDeg(prevDeg + diff * factor);
};

/**
 * Astronomical True-North Solar Azimuth & Elevation at a given location and instant.
 * Gives users an interference-free daytime sun reference even near steel/magnets or without a compass sensor.
 */
export const calculateSunAzimuth = (latitude, longitude, date = new Date()) => {
    const phi = degToRad(latitude);
    const daysSinceJ2000 = (date.getTime() - 946728000000) / 86400000; // 2000-01-01T12:00:00Z

    const L = normalizeDeg(280.460 + 0.9856474 * daysSinceJ2000);
    const g = degToRad(normalizeDeg(357.528 + 0.9856003 * daysSinceJ2000));
    const eclipticLon = degToRad(L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g));
    const obliquity = degToRad(23.439 - 0.0000004 * daysSinceJ2000);

    const ra = Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLon), Math.cos(eclipticLon));
    const decl = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLon));

    const gmstHours = ((18.697374558 + 24.06570982441908 * daysSinceJ2000) % 24 + 24) % 24;
    const lstDeg = gmstHours * 15 + longitude;
    const hourAngle = degToRad(normalizeDeg(lstDeg - normalizeDeg(radToDeg(ra))));

    const sinAlt = Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(hourAngle);
    const altitudeDeg = radToDeg(Math.asin(Math.max(-1, Math.min(1, sinAlt))));

    const y = -Math.cos(decl) * Math.sin(hourAngle);
    const x = Math.sin(decl) * Math.cos(phi) - Math.cos(decl) * Math.sin(phi) * Math.cos(hourAngle);
    const azimuth = normalizeDeg(radToDeg(Math.atan2(y, x)));

    return {
        azimuth,
        altitudeDeg,
        isDaylight: altitudeDeg > 0.5,
    };
};
