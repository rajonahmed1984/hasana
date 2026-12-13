// Offline SIM MCC, Country ISO, IANA Timezone, and Bengali City Localization Reference
// Used to instantaneously detect location changes when roaming or switching networks (even offline or where GMS is blocked).

export const MCC_TO_COUNTRY = {
    '470': 'BD', // Bangladesh
    '460': 'CN', '461': 'CN', // China
    '454': 'HK', // Hong Kong
    '455': 'MO', // Macau
    '466': 'TW', // Taiwan
    '420': 'SA', // Saudi Arabia
    '424': 'AE', '430': 'AE', '431': 'AE', // UAE
    '427': 'QA', // Qatar
    '419': 'KW', // Kuwait
    '422': 'OM', // Oman
    '426': 'BH', // Bahrain
    '502': 'MY', // Malaysia
    '525': 'SG', // Singapore
    '510': 'ID', // Indonesia
    '404': 'IN', '405': 'IN', '406': 'IN', // India
    '410': 'PK', // Pakistan
    '429': 'NP', // Nepal
    '413': 'LK', // Sri Lanka
    '286': 'TR', // Turkey
    '234': 'GB', '235': 'GB', // United Kingdom
    '310': 'US', '311': 'US', '312': 'US', '313': 'US', '314': 'US', '315': 'US', '316': 'US', // USA
    '302': 'CA', // Canada
    '505': 'AU', // Australia
    '262': 'DE', // Germany
    '208': 'FR', // France
    '222': 'IT', // Italy
    '214': 'ES', // Spain
    '204': 'NL', // Netherlands
    '240': 'SE', // Sweden
    '440': 'JP', '441': 'JP', // Japan
    '450': 'KR', // South Korea
    '520': 'TH', // Thailand
    '452': 'VN', // Vietnam
    '515': 'PH', // Philippines
    '602': 'EG', // Egypt
    '416': 'JO', // Jordan
    '418': 'IQ', // Iraq
    '432': 'IR', // Iran
    '250': 'RU', // Russia
    '530': 'NZ', // New Zealand
};

export const COUNTRY_DEFAULTS = {
    BD: { city: 'ঢাকা', country: 'বাংলাদেশ', latitude: 23.8103, longitude: 90.4125, timezone: 6, iana: 'Asia/Dhaka' },
    CN: { city: 'বেইজিং', country: 'চীন', latitude: 39.9042, longitude: 116.4074, timezone: 8, iana: 'Asia/Shanghai' },
    HK: { city: 'হংকং', country: 'হংকং', latitude: 22.3193, longitude: 114.1694, timezone: 8, iana: 'Asia/Hong_Kong' },
    MO: { city: 'ম্যাকাও', country: 'ম্যাকাও', latitude: 22.1987, longitude: 113.5439, timezone: 8, iana: 'Asia/Macau' },
    TW: { city: 'তাইপে', country: 'তাইওয়ান', latitude: 25.033, longitude: 121.5654, timezone: 8, iana: 'Asia/Taipei' },
    SA: { city: 'মক্কা', country: 'সৌদি আরব', latitude: 21.3891, longitude: 39.8579, timezone: 3, iana: 'Asia/Riyadh' },
    AE: { city: 'দুবাই', country: 'সংযুক্ত আরব আমিরাত', latitude: 25.2048, longitude: 55.2708, timezone: 4, iana: 'Asia/Dubai' },
    QA: { city: 'দোহা', country: 'কাতার', latitude: 25.2854, longitude: 51.531, timezone: 3, iana: 'Asia/Qatar' },
    KW: { city: 'কুয়েত সিটি', country: 'কুয়েত', latitude: 29.3759, longitude: 47.9774, timezone: 3, iana: 'Asia/Kuwait' },
    OM: { city: 'মাস্কাট', country: 'ওমান', latitude: 23.588, longitude: 58.3829, timezone: 4, iana: 'Asia/Muscat' },
    BH: { city: 'মানামা', country: 'বাহরাইন', latitude: 26.2285, longitude: 50.586, timezone: 3, iana: 'Asia/Bahrain' },
    MY: { city: 'কুয়ালালামপুর', country: 'মালয়েশিয়া', latitude: 3.139, longitude: 101.6869, timezone: 8, iana: 'Asia/Kuala_Lumpur' },
    SG: { city: 'সিঙ্গাপুর', country: 'সিঙ্গাপুর', latitude: 1.3521, longitude: 103.8198, timezone: 8, iana: 'Asia/Singapore' },
    ID: { city: 'জাকার্তা', country: 'ইন্দোনেশিয়া', latitude: -6.2088, longitude: 106.8456, timezone: 7, iana: 'Asia/Jakarta' },
    IN: { city: 'কলকাতা', country: 'ভারত', latitude: 22.5726, longitude: 88.3639, timezone: 5.5, iana: 'Asia/Kolkata' },
    PK: { city: 'করাচি', country: 'পাকিস্তান', latitude: 24.8607, longitude: 67.0011, timezone: 5, iana: 'Asia/Karachi' },
    NP: { city: 'কাঠমান্ডু', country: 'নেপাল', latitude: 27.7172, longitude: 85.324, timezone: 5.75, iana: 'Asia/Kathmandu' },
    LK: { city: 'কলম্বো', country: 'শ্রীলঙ্কা', latitude: 6.9271, longitude: 79.8612, timezone: 5.5, iana: 'Asia/Colombo' },
    TR: { city: 'ইস্তানবুল', country: 'তুরস্ক', latitude: 41.0082, longitude: 28.9784, timezone: 3, iana: 'Europe/Istanbul' },
    GB: { city: 'লন্ডন', country: 'যুক্তরাজ্য', latitude: 51.5074, longitude: -0.1278, timezone: 0, iana: 'Europe/London' },
    US: { city: 'নিউ ইয়র্ক', country: 'যুক্তরাষ্ট্র', latitude: 40.7128, longitude: -74.006, timezone: -5, iana: 'America/New_York' },
    CA: { city: 'টরন্টো', country: 'কানাডা', latitude: 43.6532, longitude: -79.3832, timezone: -5, iana: 'America/Toronto' },
    AU: { city: 'সিডনি', country: 'অস্ট্রেলিয়া', latitude: -33.8688, longitude: 151.2093, timezone: 10, iana: 'Australia/Sydney' },
    DE: { city: 'বার্লিন', country: 'জার্মানি', latitude: 52.52, longitude: 13.405, timezone: 1, iana: 'Europe/Berlin' },
    FR: { city: 'প্যারিস', country: 'ফ্রান্স', latitude: 48.8566, longitude: 2.3522, timezone: 1, iana: 'Europe/Paris' },
    IT: { city: 'রোম', country: 'ইতালি', latitude: 41.9028, longitude: 12.4964, timezone: 1, iana: 'Europe/Rome' },
    ES: { city: 'মাদ্রিদ', country: 'স্পেন', latitude: 40.4168, longitude: -3.7038, timezone: 1, iana: 'Europe/Madrid' },
    NL: { city: 'আমস্টারডাম', country: 'নেদারল্যান্ডস', latitude: 52.3676, longitude: 4.9041, timezone: 1, iana: 'Europe/Amsterdam' },
    SE: { city: 'স্টকহোম', country: 'সুইডেন', latitude: 59.3293, longitude: 18.0686, timezone: 1, iana: 'Europe/Stockholm' },
    JP: { city: 'টোকিও', country: 'জাপান', latitude: 35.6762, longitude: 139.6503, timezone: 9, iana: 'Asia/Tokyo' },
    KR: { city: 'সিউল', country: 'দক্ষিণ কোরিয়া', latitude: 37.5665, longitude: 126.978, timezone: 9, iana: 'Asia/Seoul' },
    TH: { city: 'ব্যাংকক', country: 'থাইল্যান্ড', latitude: 13.7563, longitude: 100.5018, timezone: 7, iana: 'Asia/Bangkok' },
    VN: { city: 'হ্যানয়', country: 'ভিয়েতনাম', latitude: 21.0278, longitude: 105.8342, timezone: 7, iana: 'Asia/Ho_Chi_Minh' },
    PH: { city: 'ম্যানিলা', country: 'ফিলিপাইন', latitude: 14.5995, longitude: 120.9842, timezone: 8, iana: 'Asia/Manila' },
    EG: { city: 'কায়রো', country: 'মিশর', latitude: 30.0444, longitude: 31.2357, timezone: 2, iana: 'Africa/Cairo' },
    JO: { city: 'আম্মান', country: 'জর্ডান', latitude: 31.9454, longitude: 35.9284, timezone: 3, iana: 'Asia/Amman' },
    IQ: { city: 'বাগদাদ', country: 'ইরাক', latitude: 33.3152, longitude: 44.3661, timezone: 3, iana: 'Asia/Baghdad' },
    IR: { city: 'তেহরান', country: 'ইরান', latitude: 35.6892, longitude: 51.389, timezone: 3.5, iana: 'Asia/Tehran' },
    RU: { city: 'মস্কো', country: 'রাশিয়া', latitude: 55.7558, longitude: 37.6173, timezone: 3, iana: 'Europe/Moscow' },
    NZ: { city: 'অকল্যান্ড', country: 'নিউজিল্যান্ড', latitude: -36.8485, longitude: 174.7633, timezone: 12, iana: 'Pacific/Auckland' },
};

export const TIMEZONE_TO_LOCATION = {
    'Asia/Dhaka': { countryCode: 'BD', ...COUNTRY_DEFAULTS.BD },
    'Asia/Dacca': { countryCode: 'BD', ...COUNTRY_DEFAULTS.BD },
    'Asia/Shanghai': { countryCode: 'CN', city: 'সাংহাই / বেইজিং', country: 'চীন', latitude: 31.2304, longitude: 121.4737 },
    'Asia/Chongqing': { countryCode: 'CN', city: 'চংকিং', country: 'চীন', latitude: 29.563, longitude: 106.5516 },
    'Asia/Harbin': { countryCode: 'CN', city: 'হারবিন', country: 'চীন', latitude: 45.8038, longitude: 126.535 },
    'Asia/Urumqi': { countryCode: 'CN', city: 'উরুমচি', country: 'চীন', latitude: 43.8256, longitude: 87.6168 },
    'Asia/Kashgar': { countryCode: 'CN', city: 'কাশগর', country: 'চীন', latitude: 39.4704, longitude: 75.9898 },
    'Asia/Hong_Kong': { countryCode: 'HK', ...COUNTRY_DEFAULTS.HK },
    'Asia/Macau': { countryCode: 'MO', ...COUNTRY_DEFAULTS.MO },
    'Asia/Taipei': { countryCode: 'TW', ...COUNTRY_DEFAULTS.TW },
    'Asia/Riyadh': { countryCode: 'SA', city: 'রিয়াদ', country: 'সৌদি আরব', latitude: 24.7136, longitude: 46.6753 },
    'Asia/Dubai': { countryCode: 'AE', ...COUNTRY_DEFAULTS.AE },
    'Asia/Qatar': { countryCode: 'QA', ...COUNTRY_DEFAULTS.QA },
    'Asia/Kuwait': { countryCode: 'KW', ...COUNTRY_DEFAULTS.KW },
    'Asia/Muscat': { countryCode: 'OM', ...COUNTRY_DEFAULTS.OM },
    'Asia/Bahrain': { countryCode: 'BH', ...COUNTRY_DEFAULTS.BH },
    'Asia/Kuala_Lumpur': { countryCode: 'MY', ...COUNTRY_DEFAULTS.MY },
    'Asia/Kuching': { countryCode: 'MY', city: 'কুচিং', country: 'মালয়েশিয়া', latitude: 1.5533, longitude: 110.3592 },
    'Asia/Singapore': { countryCode: 'SG', ...COUNTRY_DEFAULTS.SG },
    'Asia/Jakarta': { countryCode: 'ID', ...COUNTRY_DEFAULTS.ID },
    'Asia/Makassar': { countryCode: 'ID', city: 'মাকাসার', country: 'ইন্দোনেশিয়া', latitude: -5.1477, longitude: 119.4327 },
    'Asia/Kolkata': { countryCode: 'IN', ...COUNTRY_DEFAULTS.IN },
    'Asia/Calcutta': { countryCode: 'IN', ...COUNTRY_DEFAULTS.IN },
    'Asia/Karachi': { countryCode: 'PK', ...COUNTRY_DEFAULTS.PK },
    'Asia/Kathmandu': { countryCode: 'NP', ...COUNTRY_DEFAULTS.NP },
    'Asia/Colombo': { countryCode: 'LK', ...COUNTRY_DEFAULTS.LK },
    'Europe/Istanbul': { countryCode: 'TR', ...COUNTRY_DEFAULTS.TR },
    'Asia/Istanbul': { countryCode: 'TR', ...COUNTRY_DEFAULTS.TR },
    'Europe/London': { countryCode: 'GB', ...COUNTRY_DEFAULTS.GB },
    'Europe/Paris': { countryCode: 'FR', ...COUNTRY_DEFAULTS.FR },
    'Europe/Berlin': { countryCode: 'DE', ...COUNTRY_DEFAULTS.DE },
    'Europe/Rome': { countryCode: 'IT', ...COUNTRY_DEFAULTS.IT },
    'Europe/Madrid': { countryCode: 'ES', ...COUNTRY_DEFAULTS.ES },
    'Europe/Amsterdam': { countryCode: 'NL', ...COUNTRY_DEFAULTS.NL },
    'Europe/Stockholm': { countryCode: 'SE', ...COUNTRY_DEFAULTS.SE },
    'Europe/Moscow': { countryCode: 'RU', ...COUNTRY_DEFAULTS.RU },
    'Asia/Tokyo': { countryCode: 'JP', ...COUNTRY_DEFAULTS.JP },
    'Asia/Seoul': { countryCode: 'KR', ...COUNTRY_DEFAULTS.KR },
    'Asia/Bangkok': { countryCode: 'TH', ...COUNTRY_DEFAULTS.TH },
    'Asia/Ho_Chi_Minh': { countryCode: 'VN', ...COUNTRY_DEFAULTS.VN },
    'Asia/Saigon': { countryCode: 'VN', ...COUNTRY_DEFAULTS.VN },
    'Asia/Manila': { countryCode: 'PH', ...COUNTRY_DEFAULTS.PH },
    'Africa/Cairo': { countryCode: 'EG', ...COUNTRY_DEFAULTS.EG },
    'Asia/Amman': { countryCode: 'JO', ...COUNTRY_DEFAULTS.JO },
    'Asia/Baghdad': { countryCode: 'IQ', ...COUNTRY_DEFAULTS.IQ },
    'Asia/Tehran': { countryCode: 'IR', ...COUNTRY_DEFAULTS.IR },
    'America/New_York': { countryCode: 'US', city: 'নিউ ইয়র্ক', country: 'যুক্তরাষ্ট্র', latitude: 40.7128, longitude: -74.006 },
    'America/Chicago': { countryCode: 'US', city: 'শিকাগো', country: 'যুক্তরাষ্ট্র', latitude: 41.8781, longitude: -87.6298 },
    'America/Denver': { countryCode: 'US', city: 'ডেনভার', country: 'যুক্তরাষ্ট্র', latitude: 39.7392, longitude: -104.9903 },
    'America/Los_Angeles': { countryCode: 'US', city: 'লস অ্যাঞ্জেলেস', country: 'যুক্তরাষ্ট্র', latitude: 34.0522, longitude: -118.2437 },
    'America/Toronto': { countryCode: 'CA', ...COUNTRY_DEFAULTS.CA },
    'America/Vancouver': { countryCode: 'CA', city: 'ভ্যাঙ্কুভার', country: 'কানাডা', latitude: 49.2827, longitude: -123.1207 },
    'Australia/Sydney': { countryCode: 'AU', ...COUNTRY_DEFAULTS.AU },
    'Australia/Melbourne': { countryCode: 'AU', city: 'মেলবোর্ন', country: 'অস্ট্রেলিয়া', latitude: -37.8136, longitude: 144.9631 },
    'Australia/Perth': { countryCode: 'AU', city: 'পার্থ', country: 'অস্ট্রেলিয়া', latitude: -31.9505, longitude: 115.8605 },
    'Pacific/Auckland': { countryCode: 'NZ', ...COUNTRY_DEFAULTS.NZ },
};

const CITY_BN_NAMES = {
    dhaka: 'ঢাকা',
    chattogram: 'চট্টগ্রাম',
    chittagong: 'চট্টগ্রাম',
    sylhet: 'সিলেট',
    rajshahi: 'রাজশাহী',
    khulna: 'খুলনা',
    barishal: 'বরিশাল',
    barisal: 'বরিশাল',
    rangpur: 'রংপুর',
    mymensingh: 'ময়মনসিংহ',
    cumilla: 'কুমিল্লা',
    comilla: 'কুমিল্লা',
    cox: 'কক্সবাজার',
    "cox's bazar": 'কক্সবাজার',
    beijing: 'বেইজিং',
    peking: 'বেইজিং',
    shanghai: 'সাংহাই',
    guangzhou: 'গুয়াংজু',
    shenzhen: 'শেনজেন',
    yiwu: 'ইয়ু',
    hangzhou: 'হাংজু',
    kunming: 'কুনমিং',
    chengdu: 'চেংদু',
    chongqing: 'চংকিং',
    nanjing: 'নানজিং',
    wuhan: 'উহান',
    tianjin: 'তিয়ানজিন',
    suzhou: 'সুজু',
    xian: 'শিআন',
    "xi'an": 'শিআন',
    dongguan: 'ডংগুয়ান',
    foshan: 'ফোশান',
    ningbo: 'নিংবো',
    xiamen: 'শিয়ামেন',
    harbin: 'হারবিন',
    urumqi: 'উরুমচি',
    'hong kong': 'হংকং',
    macau: 'ম্যাকাও',
    makkah: 'মক্কা',
    mecca: 'মক্কা',
    madinah: 'মদিনা',
    medina: 'মদিনা',
    riyadh: 'রিয়াদ',
    jeddah: 'জেদ্দা',
    dammam: 'দাম্মাম',
    dubai: 'দুবাই',
    'abu dhabi': 'আবুধাবি',
    sharjah: 'শারজাহ',
    doha: 'দোহা',
    'kuala lumpur': 'কুয়ালালামপুর',
    singapore: 'সিঙ্গাপুর',
    jakarta: 'জাকার্তা',
    kolkata: 'কলকাতা',
    delhi: 'দিল্লি',
    'new delhi': 'নয়াদিল্লি',
    mumbai: 'মুম্বাই',
    karachi: 'করাচি',
    lahore: 'লাহোর',
    islamabad: 'ইসলামাবাদ',
    istanbul: 'ইস্তানবুল',
    ankara: 'আঙ্কারা',
    london: 'লন্ডন',
    manchester: 'ম্যানচেস্টার',
    birmingham: 'বার্মিংহাম',
    'new york': 'নিউ ইয়র্ক',
    toronto: 'টরন্টো',
    sydney: 'সিডনি',
    tokyo: 'টোকিও',
    seoul: 'সিউল',
    bangkok: 'ব্যাংকক',
    cairo: 'কায়রো',
};

const COUNTRY_BN_NAMES = {
    BD: 'বাংলাদেশ',
    CN: 'চীন',
    HK: 'হংকং',
    MO: 'ম্যাকাও',
    TW: 'তাইওয়ান',
    SA: 'সৌদি আরব',
    AE: 'সংযুক্ত আরব আমিরাত',
    QA: 'কাতার',
    KW: 'কুয়েত',
    OM: 'ওমান',
    BH: 'বাহরাইন',
    MY: 'মালয়েশিয়া',
    SG: 'সিঙ্গাপুর',
    ID: 'ইন্দোনেশিয়া',
    IN: 'ভারত',
    PK: 'পাকিস্তান',
    NP: 'নেপাল',
    LK: 'শ্রীলঙ্কা',
    TR: 'তুরস্ক',
    GB: 'যুক্তরাজ্য',
    US: 'যুক্তরাষ্ট্র',
    CA: 'কানাডা',
    AU: 'অস্ট্রেলিয়া',
    DE: 'জার্মানি',
    FR: 'ফ্রান্স',
    IT: 'ইতালি',
    ES: 'স্পেন',
    NL: 'নেদারল্যান্ডস',
    SE: 'সুইডেন',
    JP: 'জাপান',
    KR: 'দক্ষিণ কোরিয়া',
    TH: 'থাইল্যান্ড',
    VN: 'ভিয়েতনাম',
    PH: 'ফিলিপাইন',
    EG: 'মিশর',
    JO: 'জর্ডান',
    IQ: 'ইরাক',
    IR: 'ইরান',
    RU: 'রাশিয়া',
    NZ: 'নিউজিল্যান্ড',
};

export const localizePlaceName = (rawCity, rawCountry, countryCode = '') => {
    const cc = String(countryCode || '').trim().toUpperCase();
    const cityKey = String(rawCity || '').trim().toLowerCase();
    const city = CITY_BN_NAMES[cityKey] || String(rawCity || '').trim() || COUNTRY_DEFAULTS[cc]?.city || 'আপনার এলাকা';
    const country = COUNTRY_BN_NAMES[cc] || String(rawCountry || '').trim() || '';
    const cityName = country && city !== country ? `${city}, ${country}` : city;
    return { city, country, cityName, countryCode: cc };
};

export const PRESET_CITIES = [
    { city: 'ঢাকা', country: 'বাংলাদেশ', countryCode: 'BD', latitude: 23.8103, longitude: 90.4125, keywords: 'dhaka bangladesh' },
    { city: 'চট্টগ্রাম', country: 'বাংলাদেশ', countryCode: 'BD', latitude: 22.3569, longitude: 91.7832, keywords: 'chattogram chittagong bd' },
    { city: 'সিলেট', country: 'বাংলাদেশ', countryCode: 'BD', latitude: 24.8949, longitude: 91.8687, keywords: 'sylhet bd' },
    { city: 'রাজশাহী', country: 'বাংলাদেশ', countryCode: 'BD', latitude: 24.3745, longitude: 88.6042, keywords: 'rajshahi bd' },
    { city: 'খুলনা', country: 'বাংলাদেশ', countryCode: 'BD', latitude: 22.8456, longitude: 89.5403, keywords: 'khulna bd' },
    { city: 'বেইজিং', country: 'চীন', countryCode: 'CN', latitude: 39.9042, longitude: 116.4074, keywords: 'beijing china cn peking' },
    { city: 'সাংহাই', country: 'চীন', countryCode: 'CN', latitude: 31.2304, longitude: 121.4737, keywords: 'shanghai china cn' },
    { city: 'গুয়াংজু', country: 'চীন', countryCode: 'CN', latitude: 23.1291, longitude: 113.2644, keywords: 'guangzhou canton china cn' },
    { city: 'ইয়ু', country: 'চীন', countryCode: 'CN', latitude: 29.3069, longitude: 120.075, keywords: 'yiwu zhejiang china cn' },
    { city: 'শেনজেন', country: 'চীন', countryCode: 'CN', latitude: 22.5431, longitude: 114.0579, keywords: 'shenzhen china cn' },
    { city: 'কুনমিং', country: 'চীন', countryCode: 'CN', latitude: 24.8801, longitude: 102.8329, keywords: 'kunming yunnan china cn' },
    { city: 'উরুমচি', country: 'চীন', countryCode: 'CN', latitude: 43.8256, longitude: 87.6168, keywords: 'urumqi xinjiang china cn' },
    { city: 'মক্কা', country: 'সৌদি আরব', countryCode: 'SA', latitude: 21.3891, longitude: 39.8579, keywords: 'makkah mecca saudi ksa' },
    { city: 'মদিনা', country: 'সৌদি আরব', countryCode: 'SA', latitude: 24.5247, longitude: 39.5692, keywords: 'madinah medina saudi ksa' },
    { city: 'রিয়াদ', country: 'সৌদি আরব', countryCode: 'SA', latitude: 24.7136, longitude: 46.6753, keywords: 'riyadh saudi ksa' },
    { city: 'দুবাই', country: 'সংযুক্ত আরব আমিরাত', countryCode: 'AE', latitude: 25.2048, longitude: 55.2708, keywords: 'dubai uae emirates' },
    { city: 'দোহা', country: 'কাতার', countryCode: 'QA', latitude: 25.2854, longitude: 51.531, keywords: 'doha qatar' },
    { city: 'কুয়ালালামপুর', country: 'মালয়েশিয়া', countryCode: 'MY', latitude: 3.139, longitude: 101.6869, keywords: 'kuala lumpur kl malaysia' },
    { city: 'সিঙ্গাপুর', country: 'সিঙ্গাপুর', countryCode: 'SG', latitude: 1.3521, longitude: 103.8198, keywords: 'singapore sg' },
    { city: 'কলকাতা', country: 'ভারত', countryCode: 'IN', latitude: 22.5726, longitude: 88.3639, keywords: 'kolkata calcutta india' },
    { city: 'ইস্তানবুল', country: 'তুরস্ক', countryCode: 'TR', latitude: 41.0082, longitude: 28.9784, keywords: 'istanbul turkey turkiye' },
    { city: 'লন্ডন', country: 'যুক্তরাজ্য', countryCode: 'GB', latitude: 51.5074, longitude: -0.1278, keywords: 'london uk england' },
    { city: 'নিউ ইয়র্ক', country: 'যুক্তরাষ্ট্র', countryCode: 'US', latitude: 40.7128, longitude: -74.006, keywords: 'new york nyc usa america' },
];
