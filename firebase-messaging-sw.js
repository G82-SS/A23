/* ════════════════════════════════════════════════════════════════
   Service Worker — Notifications en arrière-plan (Firebase Cloud Messaging)
   Permet d'afficher les annonces / promos de l'admin comme de vraies
   notifications système sur le téléphone de l'utilisateur, même quand
   l'application est fermée ou en arrière-plan.
   ════════════════════════════════════════════════════════════════ */
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyDsWdTbAm4q1FC5opeKXFFd_PaqlnbdMHw",
  authDomain: "shop-7ddd7.firebaseapp.com",
  databaseURL: "https://shop-7ddd7-default-rtdb.firebaseio.com",
  projectId: "shop-7ddd7",
  storageBucket: "shop-7ddd7.firebasestorage.app",
  messagingSenderId: "744435807868",
  appId: "1:744435807868:web:44c7b0b27e15cb00f43bf9"
});

// Active immédiatement le nouveau service worker
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

let messaging = null;
try { messaging = firebase.messaging(); } catch (e) { messaging = null; }

// Notification reçue pendant que l'app est en arrière-plan / fermée
if (messaging && messaging.onBackgroundMessage) {
  messaging.onBackgroundMessage(payload => {
    const n = (payload && payload.notification) || {};
    const d = (payload && payload.data) || {};
    const title = n.title || d.title || '📢 ASG Store';
    const options = {
      body: n.body || d.body || 'Nouvelle annonce de la boutique',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      vibrate: [120, 60, 120],
      tag: 'asg-announce',
      renotify: true,
      data: { url: d.url || './' }
    };
    return self.registration.showNotification(title, options);
  });
}

// Repli : certains envois arrivent comme un simple "push" générique
self.addEventListener('push', event => {
  if (!event.data) return;
  let payload = {};
  try { payload = event.data.json(); } catch (e) { payload = { notification: { body: event.data.text() } }; }
  const n = payload.notification || payload.data || {};
  // Si FCM a déjà géré le message (onBackgroundMessage), on évite le doublon
  if (payload.notification && messaging && messaging.onBackgroundMessage) return;
  event.waitUntil(self.registration.showNotification(n.title || '📢 ASG Store', {
    body: n.body || 'Nouvelle annonce de la boutique',
    icon: 'icon-192.png', badge: 'icon-192.png',
    vibrate: [120, 60, 120], tag: 'asg-announce', renotify: true,
    data: { url: (payload.data && payload.data.url) || './' }
  }));
});

// Au clic sur la notification : ouvre / met au premier plan l'application
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) { if ('focus' in c) return c.focus(); }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});
