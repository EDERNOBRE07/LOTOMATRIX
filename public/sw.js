const STATIC_CACHE_NAME = 'lotosniper-cache-v4';
const LOTOFACIL_DATA_CACHE_NAME = 'lotosniper-lotofacil-data-v1';
const ACTIVE_CACHES = [STATIC_CACHE_NAME, LOTOFACIL_DATA_CACHE_NAME];

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/manifest.json'
];

// Identifica endpoints de dados oficiais e histórico da Lotofácil elegíveis para Stale-While-Revalidate
function isLotofacilDataRequest(url) {
  const pathname = url.pathname.toLowerCase();
  const hostname = url.hostname.toLowerCase();

  // Rotas de leitura da API local do servidor LotoSniper
  if (
    pathname === '/api/lotofacil/latest' ||
    pathname === '/api/lotofacil/status' ||
    pathname.startsWith('/api/lotofacil/concurso/') ||
    pathname.startsWith('/api/lotofacil/historico')
  ) {
    return true;
  }

  // APIs públicas/oficiais de resultados da Lotofácil
  if (
    hostname.includes('servicebus2.caixa.gov.br') &&
    pathname.includes('/lotofacil')
  ) {
    return true;
  }

  if (
    (hostname.includes('api.guidi.dev.br') ||
      hostname.includes('loteriascaixa-api.herokuapp.com')) &&
    pathname.includes('/lotofacil')
  ) {
    return true;
  }

  return false;
}

// Normaliza a chave de cache removendo parâmetros voláteis de cache-busting (?t=, ?_=, ?ts=)
// para garantir acerto instantâneo no Stale-While-Revalidate
function buildNormalizedCacheRequest(request) {
  const normalizedUrl = new URL(request.url);
  normalizedUrl.searchParams.delete('t');
  normalizedUrl.searchParams.delete('ts');
  normalizedUrl.searchParams.delete('_');
  normalizedUrl.searchParams.delete('nocache');
  return new Request(normalizedUrl.toString(), { method: 'GET' });
}

// Notifica janelas abertas quando dados da Lotofácil são revalidados em segundo plano
async function notifyClientsOfFreshLotofacilData(urlString) {
  try {
    const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientList) {
      client.postMessage({
        type: 'LOTOFACIL_DATA_REVALIDATED',
        url: urlString,
        timestamp: Date.now(),
      });
    }
  } catch {
    // Silencia falhas transitórias de postMessage
  }
}

// Estratégia Stale-While-Revalidate dedicada aos dados da Lotofácil:
// 1. Responde instantaneamente com o cache local (se existir)
// 2. Revalida em segundo plano na rede, atualiza o cache e notifica a UI
// 3. Caso não haja cache prévio, aguarda a rede e armazena para as próximas cargas
function handleLotofacilStaleWhileRevalidate(event) {
  const request = event.request;
  const cacheKey = buildNormalizedCacheRequest(request);

  event.respondWith(
    caches.open(LOTOFACIL_DATA_CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(cacheKey);

      const networkRevalidation = fetch(request)
        .then(async (networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const responseClone = networkResponse.clone();
            await cache.put(cacheKey, responseClone);
            if (cachedResponse) {
              notifyClientsOfFreshLotofacilData(cacheKey.url);
            }
          }
          return networkResponse;
        })
        .catch(() => {
          if (cachedResponse) return cachedResponse;
          return new Response(
            JSON.stringify({
              offline: true,
              error: 'Sem conexão e sem cache prévio para esta consulta da Lotofácil.',
            }),
            {
              status: 503,
              headers: { 'Content-Type': 'application/json; charset=utf-8' },
            }
          );
        });

      if (cachedResponse) {
        // Garante que o Service Worker conclua a atualização em segundo plano
        event.waitUntil(networkRevalidation);
        return cachedResponse;
      }

      return networkRevalidation;
    })
  );
}

// Install: Cache App Shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch((err) => {
        console.warn('Falha parcial no precache de ativos estáticos:', err);
      });
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up old caches & claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (!ACTIVE_CACHES.includes(cacheName)) {
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Stale-While-Revalidate para dados da Lotofácil e ativos estáticos; Network-First para navegação
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
    return;
  }

  // 1. Dados da Lotofácil (API local /api/lotofacil/* e APIs da Caixa): Stale-While-Revalidate dedicado
  if (isLotofacilDataRequest(url)) {
    handleLotofacilStaleWhileRevalidate(event);
    return;
  }

  // 2. Ignora demais chamadas de API mutáveis/dinâmicas, módulos Vite dev e descoberta de agentes
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.endsWith('.ts') ||
    url.pathname.endsWith('.tsx') ||
    url.pathname.startsWith('/.well-known/') ||
    url.pathname === '/robots.txt' ||
    url.pathname === '/sitemap.xml' ||
    url.pathname === '/llms.txt'
  ) {
    return;
  }

  // 3. Navegação HTML: Network-First com fallback offline no App Shell
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(STATIC_CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const fallback = await caches.match('/index.html');
          if (fallback) return fallback;
          return caches.match('/');
        })
    );
    return;
  }

  // 4. Google Fonts, Scripts, Estilos e Imagens: Stale-While-Revalidate
  event.respondWith(
    caches.open(STATIC_CACHE_NAME).then(async (cache) => {
      const cachedResponse = await cache.match(request);
      const fetchPromise = fetch(request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      if (cachedResponse) {
        event.waitUntil(fetchPromise);
        return cachedResponse;
      }

      return fetchPromise;
    })
  );
});

// Message Listener: Allows frontend to trigger persistent background notifications & audits
self.addEventListener('message', (event) => {
  if (!event.data) return;

  const { type, title, options, draw, totalHits, winningCount } = event.data;

  // Permite invalidação manual do cache de dados da Lotofácil quando o usuário força sincronização
  if (type === 'INVALIDATE_LOTOFACIL_DATA_CACHE') {
    event.waitUntil(caches.delete(LOTOFACIL_DATA_CACHE_NAME));
    return;
  }

  // Rich Audit Notification for Saved Games
  if (
    type === 'AUDIT_ALL_SAVED_GAMES' ||
    type === 'TEST_PUSH_NOW' ||
    type === 'BACKUP_RESTORE_AUDIT' ||
    type === 'CAIXA_NEW_DRAW_AUDIT' ||
    type === 'SHOW_SAVED_GAMES_NOTIFICATION'
  ) {
    const notifTitle =
      title ||
      (winningCount && winningCount > 0
        ? `🎉 Lotofácil #${draw?.concurso || ''}: ${winningCount} Bilhetes Premiados!`
        : `🎯 Lotofácil #${draw?.concurso || ''}: Jogos Salvos Auditados`);

    const defaultOptions = {
      body:
        options?.body ||
        `Auditoria concluída com sucesso: todos os seus jogos salvos foram conferidos contra o resultado oficial da Caixa.`,
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      tag: 'lotosniper-audit-summary',
      renotify: true,
      requireInteraction: true,
      vibrate: [300, 100, 300, 100, 300],
      data: {
        url: '/#jogos',
        tab: 'jogos',
        section: 'fechamentos_salvos',
        concurso: draw?.concurso,
        totalHits: totalHits,
        winningCount: winningCount,
      },
      actions: [
        { action: 'conferir', title: '🎯 Conferir Jogos' },
        { action: 'fechar', title: 'Fechar' },
      ],
      ...options,
    };

    event.waitUntil(self.registration.showNotification(notifTitle, defaultOptions));
    return;
  }

  // General Notification Types
  if (
    type === 'SHOW_TOP5_TREND_NOTIFICATION' ||
    type === 'SHOW_JACKPOT_NOTIFICATION' ||
    type === 'SHOW_PRIZE_TIER_NOTIFICATION' ||
    type === 'SHOW_NOTIFICATION'
  ) {
    event.waitUntil(self.registration.showNotification(title, options));
  }
});

// Notification Click: Focus window or open /#jogos / /#estatisticas to inspect results
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'fechar') {
    return;
  }

  const targetTab = event.notification.data?.tab || 'jogos';
  const targetUrl = event.notification.data?.url || (targetTab === 'estatisticas' ? '/#estatisticas' : '/#jogos');

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          client.postMessage({
            type:
              event.notification.data?.type ||
              (targetTab === 'estatisticas'
                ? 'NOTIFICATION_TOP5_TREND_CLICKED'
                : 'NOTIFICATION_SAVED_GAMES_CLICKED'),
            concurso: event.notification.data?.concurso,
            maxHits: event.notification.data?.maxHits,
            dezena: event.notification.data?.dezena,
            marco: event.notification.data?.marco,
            tab: targetTab,
            section: event.notification.data?.section || 'fechamentos_salvos',
          });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Push event fallback for Web Push
self.addEventListener('push', (event) => {
  if (!event.data) return;
  try {
    const payload = event.data.json();
    const title = payload.title || 'LotoSniper • Auditoria de Jogos Salvos';
    const options = {
      body: payload.body || 'Novo sorteio apurado pela Caixa. Seus jogos foram auditados.',
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      data: payload.data || { url: '/#jogos', tab: 'jogos' },
      vibrate: [300, 100, 300, 100, 300],
      renotify: true,
      requireInteraction: true,
      actions: [
        { action: 'conferir', title: '🎯 Conferir Jogos' },
        { action: 'fechar', title: 'Fechar' }
      ]
    };
    event.waitUntil(self.registration.showNotification(title, options));
  } catch {
    const text = event.data.text();
    event.waitUntil(
      self.registration.showNotification('LotoSniper • Auditoria', {
        body: text,
        icon: '/favicon.svg',
        data: { url: '/#jogos', tab: 'jogos' },
      })
    );
  }
});
