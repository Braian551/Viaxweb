import { API_BASE_URL } from '../../../config/env';
import { app } from '../../../config/firebase';
import { firebaseConfig } from '../../../config/firebaseOptions';
import { requestJson } from '../../../config/httpClient';

const preferenceKey = 'viax_browser_push_enabled';
const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
let generation = 0;
let pending = null;
let current = null;
let registering = null;

const deadline = (promise, ms) => Promise.race([
    promise, new Promise((resolve) => setTimeout(() => resolve(null), ms)),
]);

export function browserPushState() {
    if (typeof window === 'undefined' || !window.isSecureContext || !('Notification' in window) ||
        !('serviceWorker' in navigator) || !('PushManager' in window) ||
        !app || !firebaseConfig.messagingSenderId || !vapidKey) return 'unavailable';
    if (Notification.permission === 'denied') return 'blocked';
    try {
        return localStorage.getItem(preferenceKey) === 'true' && Notification.permission === 'granted'
            ? 'enabled' : 'disabled';
    } catch {
        return 'disabled';
    }
}

function savePreference(enabled) {
    try { localStorage.setItem(preferenceKey, String(enabled)); } catch { /* Almacenamiento bloqueado. */ }
}

async function messagingInstance() {
    const sdk = await import('firebase/messaging');
    if (!app || !await sdk.isSupported()) return null;
    return { sdk, messaging: sdk.getMessaging(app) };
}

async function workerRegistration() {
    const registration = await navigator.serviceWorker.register(
        `${import.meta.env.BASE_URL}firebase-messaging-sw.js`, { type: 'module' }
    );
    if (registration.active) return registration;
    const worker = registration.installing || registration.waiting;
    if (!worker) throw new Error('Worker no disponible');
    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => finish(false), 15000);
        const finish = (ok) => {
            clearTimeout(timeout);
            worker.removeEventListener('statechange', changed);
            if (ok) resolve(); else reject(new Error('Worker no disponible'));
        };
        const changed = () => {
            if (worker.state === 'activated') finish(true);
            else if (worker.state === 'redundant') finish(false);
        };
        worker.addEventListener('statechange', changed);
        changed();
    });
    return registration;
}

async function tokenRequest(action, userId, token) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
        return await requestJson(`${API_BASE_URL}/notifications/${action}_push_token.php`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ usuario_id: Number(userId), token, plataforma: 'web', device_name: 'Navegador' }),
            signal: controller.signal,
        });
    } finally {
        clearTimeout(timeout);
    }
}

export function syncBrowserPush(userId) {
    if (!userId || browserPushState() !== 'enabled') return Promise.resolve(false);
    if (current?.userId === userId) return Promise.resolve(true);
    if (pending?.userId === userId) return pending.promise;
    const version = ++generation;
    const promise = (async () => {
        try {
            const instance = await messagingInstance();
            if (!instance || version !== generation) return false;
            const registration = await workerRegistration();
            if (version !== generation) return false;
            const token = await instance.sdk.getToken(instance.messaging, {
                vapidKey, serviceWorkerRegistration: registration,
            });
            if (!token || version !== generation) return false;
            registering = { userId, token, ...instance };
            const result = await tokenRequest('register', userId, token);
            if (!result.success || version !== generation) return false;
            current = { userId, token, ...instance };
            return true;
        } catch {
            return false;
        } finally {
            if (version === generation) registering = null;
            if (pending?.version === version) pending = null;
        }
    })();
    pending = { userId, version, promise };
    return promise;
}

export async function enableBrowserPush(userId) {
    if (browserPushState() === 'unavailable' || browserPushState() === 'blocked') return false;
    // El permiso se solicita directamente desde el gesto del usuario.
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return false;
    savePreference(true);
    const ok = await syncBrowserPush(userId);
    if (!ok) savePreference(false);
    return ok;
}

export async function clearBrowserPush(userId, disable = false) {
    const wasEnabled = browserPushState() === 'enabled';
    if (current && userId && String(current.userId) !== String(userId)) return;
    if (!current && !pending && !wasEnabled) {
        if (disable) savePreference(false);
        return;
    }
    ++generation;
    if (disable) savePreference(false);
    const previous = current || registering;
    current = null;
    registering = null;
    const outstanding = pending?.promise;
    pending = null;
    if (outstanding) await deadline(outstanding.catch(() => false), 5500);
    try {
        let token = previous && String(previous.userId) === String(userId) ? previous.token : null;
        if (!token && userId && wasEnabled) {
            const instance = await deadline(messagingInstance(), 2000);
            const registration = await deadline(workerRegistration(), 2000);
            if (instance && registration) {
                token = await deadline(instance.sdk.getToken(instance.messaging, {
                    vapidKey, serviceWorkerRegistration: registration,
                }), 2000);
            }
        }
        if (token) await tokenRequest('unregister', userId, token);
    } catch { /* La sesión puede haber vencido. */ }
    try {
        const instance = previous || await deadline(messagingInstance(), 2000);
        if (instance) await deadline(instance.sdk.deleteToken(instance.messaging), 3000);
    } catch { /* La limpieza local no debe impedir cerrar sesión. */ }
    try {
        const registration = await navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL);
        const subscription = await registration?.pushManager.getSubscription();
        if (subscription) await subscription.unsubscribe();
    } catch { /* El navegador puede haber retirado el permiso. */ }
}

export function refreshBrowserPushPreference() {
    if (browserPushState() !== 'enabled') {
        ++generation;
        current = null;
    }
}

export async function subscribeBrowserPush(callback) {
    try {
        const instance = await messagingInstance();
        if (!instance) return () => {};
        return instance.sdk.onMessage(instance.messaging, callback);
    } catch {
        return () => {};
    }
}
