// Life Tracker Service Worker v3
// Enhanced caching, offline support, and background sync

const CACHE_VERSION = 'v3';
const STATIC_CACHE = `life-tracker-static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `life-tracker-dynamic-${CACHE_VERSION}`;
const CDN_CACHE = `life-tracker-cdn-${CACHE_VERSION}`;

// Static assets to cache on install
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/index.tsx',
  '/index.css',
  '/manifest.json',
  '/icon.svg'
];

// CDN resources to cache (will be cached on first fetch)
const CDN_PATTERNS = [
  'esm.sh',
  'cdn.tailwindcss.com'
];

// Cache size limits
const MAX_DYNAMIC_CACHE_SIZE = 50;
const MAX_CDN_CACHE_SIZE = 100;

// Helper: Check if URL is from CDN
const isCdnUrl = (url) => {
  return CDN_PATTERNS.some(pattern => url.includes(pattern));
};

// Helper: Limit cache size
const limitCacheSize = async (cacheName, maxSize) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > maxSize) {
    // Remove oldest entries (FIFO)
    const deleteCount = keys.length - maxSize;
    await Promise.all(
      keys.slice(0, deleteCount).map(key => cache.delete(key))
    );
  }
};

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');

  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('[SW] Static assets cached successfully');
        return self.skipWaiting();
      })
      .catch(error => {
        console.error('[SW] Failed to cache static assets:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');

  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(cacheName => {
              // Delete caches that don't match current version
              return cacheName.startsWith('life-tracker-') &&
                     !cacheName.includes(CACHE_VERSION);
            })
            .map(cacheName => {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => {
        console.log('[SW] Service worker activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache with network fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip chrome-extension and other non-http(s) requests
  if (!request.url.startsWith('http')) {
    return;
  }

  // Handle CDN resources - cache first with network fallback
  if (isCdnUrl(request.url)) {
    event.respondWith(
      caches.open(CDN_CACHE)
        .then(cache => cache.match(request))
        .then(cachedResponse => {
          if (cachedResponse) {
            // Return cached version, but also update cache in background
            fetch(request)
              .then(response => {
                if (response && response.ok) {
                  caches.open(CDN_CACHE).then(cache => {
                    cache.put(request, response.clone());
                    limitCacheSize(CDN_CACHE, MAX_CDN_CACHE_SIZE);
                  });
                }
              })
              .catch(() => {}); // Ignore network errors for background update

            return cachedResponse;
          }

          // Not in cache, fetch from network
          return fetch(request)
            .then(response => {
              if (!response || !response.ok) {
                return response;
              }

              // Cache the response
              const responseToCache = response.clone();
              caches.open(CDN_CACHE).then(cache => {
                cache.put(request, responseToCache);
                limitCacheSize(CDN_CACHE, MAX_CDN_CACHE_SIZE);
              });

              return response;
            });
        })
    );
    return;
  }

  // Handle static assets - cache first
  if (STATIC_ASSETS.some(asset => url.pathname === asset || url.pathname.endsWith(asset))) {
    event.respondWith(
      caches.match(request)
        .then(cachedResponse => {
          if (cachedResponse) {
            return cachedResponse;
          }
          return fetch(request);
        })
    );
    return;
  }

  // Handle other requests - network first with cache fallback
  event.respondWith(
    fetch(request)
      .then(response => {
        // Don't cache if not a valid response
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        // Cache the response
        const responseToCache = response.clone();
        caches.open(DYNAMIC_CACHE).then(cache => {
          cache.put(request, responseToCache);
          limitCacheSize(DYNAMIC_CACHE, MAX_DYNAMIC_CACHE_SIZE);
        });

        return response;
      })
      .catch(() => {
        // Network failed, try cache
        return caches.match(request)
          .then(cachedResponse => {
            if (cachedResponse) {
              return cachedResponse;
            }

            // Return offline page for navigation requests
            if (request.mode === 'navigate') {
              return caches.match('/index.html');
            }

            return new Response('Offline', {
              status: 503,
              statusText: 'Service Unavailable'
            });
          });
      })
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const action = event.action;
  const notification = event.notification;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        // If app is already open, focus it
        for (const client of clientList) {
          if (client.url.includes(self.registration.scope) && 'focus' in client) {
            return client.focus();
          }
        }

        // Otherwise, open a new window
        if (clients.openWindow) {
          let url = '/';

          // Handle different notification actions
          if (action === 'log-mood') {
            url = '/?tab=mood';
          } else if (action === 'view-habits') {
            url = '/?tab=habits';
          }

          return clients.openWindow(url);
        }
      })
  );
});

// Handle push notifications
self.addEventListener('push', (event) => {
  let data = {
    title: 'Life Tracker',
    body: 'Time to log your mood!',
    icon: '/icon.svg',
    badge: '/icon.svg',
    tag: 'mood-reminder',
    actions: [
      { action: 'log-mood', title: 'Log Mood' },
      { action: 'view-habits', title: 'View Habits' }
    ]
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      data = { ...data, ...payload };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon,
      badge: data.badge,
      tag: data.tag,
      actions: data.actions,
      vibrate: [100, 50, 100],
      requireInteraction: false
    })
  );
});

// Handle background sync for offline data
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-mood-data') {
    event.waitUntil(syncMoodData());
  }
});

// Sync mood data when back online
const syncMoodData = async () => {
  try {
    // Get data from IndexedDB or localStorage (handled by main app)
    // This is a placeholder for future sync functionality
    console.log('[SW] Background sync triggered');

    // Notify the app that sync is complete
    const clients = await self.clients.matchAll();
    clients.forEach(client => {
      client.postMessage({
        type: 'SYNC_COMPLETE',
        timestamp: Date.now()
      });
    });
  } catch (error) {
    console.error('[SW] Background sync failed:', error);
    throw error; // Retry sync later
  }
};

// Handle messages from the main app
self.addEventListener('message', (event) => {
  const { type, payload } = event.data || {};

  switch (type) {
    case 'SKIP_WAITING':
      self.skipWaiting();
      break;

    case 'CLEAR_CACHE':
      event.waitUntil(
        caches.keys().then(cacheNames => {
          return Promise.all(
            cacheNames.map(cacheName => caches.delete(cacheName))
          );
        }).then(() => {
          event.ports[0].postMessage({ success: true });
        })
      );
      break;

    case 'GET_CACHE_SIZE':
      event.waitUntil(
        getCacheSize().then(size => {
          event.ports[0].postMessage({ size });
        })
      );
      break;

    default:
      console.log('[SW] Unknown message type:', type);
  }
});

// Helper: Calculate total cache size
const getCacheSize = async () => {
  let totalSize = 0;
  const cacheNames = await caches.keys();

  for (const cacheName of cacheNames) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();

    for (const key of keys) {
      const response = await cache.match(key);
      if (response) {
        const blob = await response.blob();
        totalSize += blob.size;
      }
    }
  }

  return totalSize;
};

console.log('[SW] Service worker script loaded');
