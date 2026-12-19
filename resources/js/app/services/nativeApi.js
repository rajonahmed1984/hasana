// Android app: answers the pages' normal /api requests, replacing the website's service worker.
// - Hadith, duas and explore topics come from files inside the app (made by `php artisan app:bundle`).
// - Everything else (Quran, daily ayah, AI search, analytics ...) goes to the server through native HTTP,
//   because https://hasanaa.com is also the address of the app's own files, so a normal fetch never leaves the phone.
// - Offline, the Quran comes from the downloaded pack (offlineStore.js), other reads from their last cached copy.

import { CapacitorHttp } from '@capacitor/core';
import { isNative } from '../native';

const API_ORIGIN = 'https://hasanaa.com';
const API_CACHE = 'hasana-api';
const API_CACHE_LIMIT = 300;
const OFFLINE_DATA = 'hasana-offline-data'; // must match offlineStore.js
const NETWORK_TIMEOUT_MS = 6000;
const RELOAD_FLAG = 'hasana-sw-removed';

const localFetch = typeof window !== 'undefined' ? window.fetch.bind(window) : null;

const jsonResponse = (body, status = 200) => new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
});

// ---------------------------------------------------------------------------
// Content inside the app
// ---------------------------------------------------------------------------

const readText = async (path) => {
    const res = await localFetch(`/content/${path}`);
    if (!res.ok) throw new Error(`Missing app content: ${path}`);
    return res.text();
};

const kept = new Map();
const readOnce = (path) => {
    if (!kept.has(path)) {
        const promise = readText(path).then(JSON.parse);
        promise.catch(() => kept.delete(path));
        kept.set(path, promise);
    }
    return kept.get(path);
};

// Same spelling rules as the server's database: রোয়া = রোযা, ড় = ড, and Arabic matches with or without harakat
const LETTERS = { '\u09df': '\u09af', '\u09dc': '\u09a1', '\u09dd': '\u09a2' };
const fold = (value) => value.toLowerCase()
    .replace(/[\u09dc\u09dd\u09df]/g, (c) => LETTERS[c])
    .replace(/[\u09bc\u064b-\u065f\u0670\u200c\u200d]/g, '');

// The content has English digits (as the website shows them), so "৫" must find "5"
const normalizeQuery = (value) => fold((value || '').trim())
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));

const matches = (item, query, fields) => !query
    || fields.some((f) => fold(String(item[f] || '')).includes(query));

const pageParams = (url, defaultPerPage, maxPerPage) => ({
    perPage: Math.max(5, Math.min(parseInt(url.searchParams.get('per_page'), 10) || defaultPerPage, maxPerPage)),
    page: Math.max(1, parseInt(url.searchParams.get('page'), 10) || 1),
});

const pageMeta = (total, { page, perPage }) => ({
    current_page: page,
    last_page: Math.max(1, Math.ceil(total / perPage)),
    per_page: perPage,
    total,
});

const paginate = (items, params) => ({
    data: items.slice((params.page - 1) * params.perPage, params.page * params.perPage),
    meta: pageMeta(items.length, params),
});

const duasResponse = async (url) => {
    const category = url.searchParams.get('category') || 'all';
    const query = normalizeQuery(url.searchParams.get('query'));
    const duas = (await readOnce('dua/all.json')).filter((d) => {
        if (category === 'uncategorised' ? d.category : (category !== 'all' && d.category?.slug !== category)) return false;
        return matches(d, query, ['title', 'text_bn', 'text_ar', 'transliteration', 'reference']);
    });
    return paginate(duas, pageParams(url, 12, 250));
};

// Position of every hadith: [category number, number within the category], for one category or for "all"
const hadithPositions = ({ categories, order }, category) => {
    if (category !== 'all') {
        const c = categories.findIndex((item) => item.slug === category);
        return c < 0 ? [] : Array.from({ length: categories[c].items_count }, (_, i) => [c, i]);
    }
    const next = categories.map(() => 0);
    return order.map((c) => [c, next[c]++]);
};

let lastSearch = { key: null, promise: null };

// Reads the files a few at a time, so searching all ~45 MB never holds everything in memory
const findHadiths = async (index, category, query) => {
    const files = index.categories.flatMap((cat, c) => (category === 'all' || cat.slug === category
        ? Array.from({ length: Math.ceil(cat.items_count / index.chunk) }, (_, n) => ({ c, n }))
        : []));
    const inJson = JSON.stringify(query).slice(1, -1);
    const found = new Set();

    for (let i = 0; i < files.length; i += 8) {
        await Promise.all(files.slice(i, i + 8).map(async ({ c, n }) => {
            const text = await readText(`hadith/${index.categories[c].slug}/${n}.json`);
            if (!fold(text).includes(inJson)) return;
            JSON.parse(text).forEach((h, k) => {
                if (matches(h, query, ['title', 'text_bn', 'text_ar', 'reference'])) found.add(`${c}:${n * index.chunk + k}`);
            });
        }));
    }
    return hadithPositions(index, category).filter(([c, i]) => found.has(`${c}:${i}`));
};

const hadithsResponse = async (url) => {
    const index = await readOnce('hadith/index.json');
    const category = url.searchParams.get('category') || 'all';
    const query = normalizeQuery(url.searchParams.get('query'));

    let positions;
    if (query) {
        // "Load more" asks again with the same words, so the last search is kept
        const key = `${category}|${query}`;
        if (lastSearch.key !== key) {
            const promise = findHadiths(index, category, query);
            promise.catch(() => { lastSearch = { key: null, promise: null }; });
            lastSearch = { key, promise };
        }
        positions = await lastSearch.promise;
    } else {
        positions = hadithPositions(index, category);
    }

    const { data: wanted, meta } = paginate(positions, pageParams(url, 12, 100));
    const files = new Map();
    const data = await Promise.all(wanted.map(async ([c, i]) => {
        const path = `hadith/${index.categories[c].slug}/${Math.floor(i / index.chunk)}.json`;
        if (!files.has(path)) files.set(path, readText(path).then(JSON.parse));
        return (await files.get(path))[i % index.chunk];
    }));
    return { data, meta };
};

const BUNDLED = {
    '/api/hadith/categories': async () => ({ data: (await readOnce('hadith/index.json')).categories }),
    '/api/hadiths': hadithsResponse,
    '/api/dua/categories': async () => ({ data: await readOnce('dua/categories.json') }),
    '/api/duas': duasResponse,
    '/api/explore/topics': () => readOnce('explore-topics.json'),
};

// ---------------------------------------------------------------------------
// Server requests
// ---------------------------------------------------------------------------

const serverRequest = async (url, init) => {
    const headers = Object.fromEntries(new Headers(init.headers || {}));
    const isJsonBody = typeof init.body === 'string' && (headers['content-type'] || '').includes('json');
    const res = await CapacitorHttp.request({
        url: url.href,
        method: (init.method || 'GET').toUpperCase(),
        headers: { ...headers, 'User-Agent': navigator.userAgent },
        ...(init.body ? { data: isJsonBody ? JSON.parse(init.body) : init.body } : {}),
        connectTimeout: 15000,
        readTimeout: 60000,
    });
    const body = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
    const type = Object.entries(res.headers || {}).find(([name]) => name.toLowerCase() === 'content-type')?.[1];
    return new Response([204, 205, 304].includes(res.status) ? null : body, {
        status: res.status,
        headers: { 'Content-Type': type || 'application/json; charset=utf-8' },
    });
};

const saveCopy = async (url, response) => {
    const cache = await caches.open(API_CACHE);
    await cache.put(url.href, response);
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - API_CACHE_LIMIT)).map((k) => cache.delete(k)));
};

const readPack = async (key) => {
    const res = await caches.match(`/__offline/${key}`, { cacheName: OFFLINE_DATA });
    return res ? res.json() : null;
};

const offlineCopy = async (url) => {
    if (url.pathname === '/api/surahs') {
        const list = await readPack('quran/list');
        if (list) return jsonResponse(paginate(list, pageParams(url, 30, 150)));
    }
    const surahSlug = url.pathname.match(/^\/api\/surahs\/([^/]+)$/)?.[1];
    if (surahSlug) {
        const surah = await readPack(`quran/surah/${decodeURIComponent(surahSlug)}`);
        if (surah) return jsonResponse({ data: surah.data, ayahs: paginate(surah.ayahs, pageParams(url, 20, 100)) });
    }
    return caches.match(url.href, { cacheName: API_CACHE });
};

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Network first. When it fails or is slow, use the copy on the phone if there is one.
const serverRead = async (url, init) => {
    const network = serverRequest(url, init).then((response) => {
        if (response.ok) saveCopy(url, response.clone()).catch(() => {});
        return response;
    });
    const first = await Promise.race([network.catch(() => null), wait(NETWORK_TIMEOUT_MS)]);
    if (first) return first;

    const copy = await offlineCopy(url).catch(() => null);
    if (copy) return copy;
    return network.catch(() => jsonResponse({
        offline: true,
        message: 'আপনি অফলাইনে আছেন। এই তথ্যটি দেখতে ইন্টারনেট প্রয়োজন।',
        data: [],
    }, 503));
};

const handleApi = (url, init) => {
    const isGet = (init.method || 'GET').toUpperCase() === 'GET';
    const bundled = isGet && BUNDLED[url.pathname];
    if (bundled) return bundled(url).then((body) => jsonResponse(body));
    // Pack downloads and "no-store" reads (update check) must be fresh, so they are never kept
    const plain = !isGet || init.cache === 'no-store' || url.pathname.startsWith('/api/offline/');
    return plain ? serverRequest(url, init) : serverRead(url, init);
};

const withAbort = (promise, signal) => {
    if (!signal) return promise;
    const aborted = () => signal.reason || new DOMException('Aborted', 'AbortError');
    if (signal.aborted) return Promise.reject(aborted());
    return new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(aborted()), { once: true });
        promise.then(resolve, reject);
    });
};

/**
 * Route /api requests as described above. Does nothing on the website.
 */
export const installNativeApi = () => {
    if (!isNative()) return;
    window.fetch = (input, init = {}) => {
        if (typeof input !== 'string' && !(input instanceof URL)) return localFetch(input, init);
        const url = new URL(input, API_ORIGIN);
        if (url.origin !== API_ORIGIN || !url.pathname.startsWith('/api/')) return localFetch(input, init);
        return withAbort(handleApi(url, init), init.signal);
    };
};

/**
 * Remove the service worker left by app versions that loaded the website.
 * Returns true when the page is about to reload without it.
 */
export const removeOldServiceWorker = async () => {
    if (!isNative() || !('serviceWorker' in navigator)) return false;
    try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        if (!registrations.length) return false;
        await Promise.all(registrations.map((r) => r.unregister()));
        const names = await caches.keys();
        await Promise.all(names.filter((n) => n.startsWith('hasana-shell-') || n === 'hasana-assets').map((n) => caches.delete(n)));

        if (navigator.serviceWorker.controller && !sessionStorage.getItem(RELOAD_FLAG)) {
            sessionStorage.setItem(RELOAD_FLAG, '1');
            window.location.reload();
            return true;
        }
    } catch (err) {
        console.warn('[NativeApi] Could not remove the old service worker:', err);
    }
    return false;
};
