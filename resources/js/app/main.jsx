import React, { StrictMode } from 'react';
import '@fontsource/hind-siliguri/400.css';
import '@fontsource/hind-siliguri/500.css';
import '@fontsource/hind-siliguri/600.css';
import '@fontsource/hind-siliguri/700.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ModalProvider } from './context/ModalContext';
import { App } from './App';
import { registerServiceWorker, autoDownloadForOffline } from './services/offlineStore';
import { SplashScreen } from '@capacitor/splash-screen';
import { isNative } from './native';
import { installNativeApi, removeOldServiceWorker } from './services/nativeApi';

// Android app: hadith, duas etc. come from inside the app, the rest from the server
installNativeApi();

const container = document.getElementById('root');
const renderApp = () => {
    if (!container) return;
    const root = createRoot(container);
    root.render(
        <StrictMode>
            <BrowserRouter>
                <ModalProvider>
                    <App />
                </ModalProvider>
            </BrowserRouter>
        </StrictMode>
    );

    // Android app: keep the native splash until the first screen has painted, then fade it out
    // (capacitor.config.json hides it after 8 s anyway, e.g. if loading fails)
    if (isNative()) {
        requestAnimationFrame(() => requestAnimationFrame(() => SplashScreen.hide().catch(() => {})));
    }
};

if (isNative()) {
    removeOldServiceWorker().then((reloading) => {
        if (!reloading) renderApp();
    });
} else {
    renderApp();
}

// Offline support: the website caches itself after it has loaded; the Android app fetches the Quran for offline reading
window.addEventListener('load', () => {
    registerServiceWorker();
    setTimeout(autoDownloadForOffline, 8000);
});
