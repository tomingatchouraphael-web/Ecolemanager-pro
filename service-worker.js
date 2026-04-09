/**
 * ============================================================
 * ÉCOLE MANAGER PRO - Service Worker PWA
 * Gestion du cache et du mode hors-ligne
 * Version 1.0.0
 * ============================================================
 */

const CACHE_NAME = 'ecole-manager-pro-v1.0.0';
const STATIC_CACHE = 'ecole-static-v1';
const DYNAMIC_CACHE = 'ecole-dynamic-v1';

// Ressources à mettre en cache lors de l'installation
const STATIC_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './js/app.js',
  './js/database.js',
  './js/dashboard.js',
  './js/students.js',
  './js/teachers.js',
  './js/grades.js',
  './js/payments.js',
  './js/reports.js',
  './pwa/manifest.json',
  // CDN assets (Chart.js, jsPDF)
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
];

// ============================================================
// INSTALL - Mise en cache des ressources statiques
// ============================================================
self.addEventListener('install', (event) => {
  console.log('[SW] Installation en cours...');

  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('[SW] Mise en cache des ressources statiques');
        // Mettre en cache en ignorant les erreurs individuelles
        return Promise.allSettled(
          STATIC_ASSETS.map(url =>
            cache.add(url).catch(err =>
              console.warn(`[SW] Impossible de mettre en cache: ${url}`, err)
            )
          )
        );
      })
      .then(() => {
        console.log('[SW] Installation terminée');
        return self.skipWaiting();
      })
  );
});

// ============================================================
// ACTIVATE - Nettoyage des anciens caches
// ============================================================
self.addEventListener('activate', (event) => {
  console.log('[SW] Activation...');

  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(name => name !== STATIC_CACHE && name !== DYNAMIC_CACHE)
            .map(name => {
              console.log('[SW] Suppression ancien cache:', name);
              return caches.delete(name);
            })
        );
      })
      .then(() => {
        console.log('[SW] Activation terminée');
        return self.clients.claim();
      })
  );
});

// ============================================================
// FETCH - Stratégie de cache
// ============================================================
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorer les requêtes non-GET
  if (request.method !== 'GET') return;

  // Ignorer les extensions de navigateur
  if (url.protocol === 'chrome-extension:' || url.protocol === 'moz-extension:') return;

  // Stratégie: Cache First pour les ressources statiques
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Stratégie: Network First pour les autres requêtes
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(request));
    return;
  }

  // CDN: Stale While Revalidate
  event.respondWith(staleWhileRevalidate(request));
});

// ============================================================
// STRATÉGIES DE CACHE
// ============================================================

/**
 * Cache First: Essaie le cache, puis le réseau
 */
async function cacheFirst(request) {
  try {
    const cached = await caches.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    return new Response('Ressource non disponible hors-ligne', { status: 503 });
  }
}

/**
 * Network First: Essaie le réseau, puis le cache
 */
async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(DYNAMIC_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;

    // Retourner la page principale en fallback
    if (request.destination === 'document') {
      const fallback = await caches.match('./index.html');
      if (fallback) return fallback;
    }

    return new Response(JSON.stringify({
      error: 'Hors ligne',
      message: 'Cette ressource n\'est pas disponible sans connexion'
    }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Stale While Revalidate: Retourne le cache immédiatement, met à jour en arrière-plan
 */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(DYNAMIC_CACHE);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request)
    .then(response => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);

  return cached || fetchPromise;
}

/**
 * Vérifie si une URL est une ressource statique
 */
function isStaticAsset(url) {
  const staticExtensions = ['.css', '.js', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2'];
  return staticExtensions.some(ext => url.pathname.endsWith(ext));
}

// ============================================================
// BACKGROUND SYNC - Synchronisation différée
// ============================================================
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync:', event.tag);

  if (event.tag === 'sync-grades') {
    event.waitUntil(syncGrades());
  } else if (event.tag === 'sync-payments') {
    event.waitUntil(syncPayments());
  }
});

async function syncGrades() {
  console.log('[SW] Synchronisation des notes...');
  // La synchronisation se fait via IndexedDB qui est déjà local
  // Cette fonction pourrait envoyer les données à un serveur distant
}

async function syncPayments() {
  console.log('[SW] Synchronisation des paiements...');
}

// ============================================================
// PUSH NOTIFICATIONS
// ============================================================
self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();
  const options = {
    body: data.body || 'Nouvelle notification',
    icon: './assets/icons/icon-192.png',
    badge: './assets/icons/badge-72.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || '/' },
    actions: [
      { action: 'view', title: 'Voir', icon: './assets/icons/checkmark.png' },
      { action: 'dismiss', title: 'Ignorer', icon: './assets/icons/xmark.png' },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'École Manager Pro', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') return;

  const url = event.notification.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window' })
      .then(windowClients => {
        for (const client of windowClients) {
          if (client.url === url && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) return clients.openWindow(url);
      })
  );
});

// ============================================================
// MESSAGE HANDLER - Communication avec le client
// ============================================================
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }

  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.keys().then(names => Promise.all(names.map(name => caches.delete(name))))
      .then(() => event.ports[0].postMessage({ success: true }));
  }
});

console.log('[SW] Service Worker École Manager Pro chargé ✅');
