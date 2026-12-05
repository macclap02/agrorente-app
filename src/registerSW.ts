interface ServiceWorkerUpdate {
  waiting: ServiceWorker | null;
  onUpdate: (registration: ServiceWorkerRegistration) => void;
}

let swRegistration: ServiceWorkerRegistration | null = null;
let updateCallback: ((registration: ServiceWorkerRegistration) => void) | null = null;

export function registerSW() {
  // Désactive SW sur StackBlitz / WebContainer (non supporté)
  const host = typeof window !== 'undefined' ? window.location.host : ''
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''
  const isStackBlitz =
    /stackblitz|webcontainer|local-credentialless/.test(host) ||
    /StackBlitz|WebContainer/.test(ua)

  // SW seulement en HTTPS ou localhost
  const isSecureContext =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1')

  if (!('serviceWorker' in navigator)) {
    console.debug('[PWA] SW non supporté par ce navigateur.')
    return
  }
  if (!isSecureContext) {
    console.debug('[PWA] Contexte non sécurisé, SW désactivé.')
    return
  }
  if (isStackBlitz) {
    console.debug('[PWA] StackBlitz/WebContainer détecté, SW désactivé.')
    return
  }

  navigator.serviceWorker
    .register('/service-worker.js')
    .then((reg) => {
      console.debug('[PWA] SW enregistré:', reg.scope)
      swRegistration = reg

      // Écouter les mises à jour
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.debug('[PWA] Nouvelle version disponible')
              if (updateCallback) {
                updateCallback(reg)
              }
            }
          })
        }
      })

      // Vérifier les mises à jour périodiquement (toutes les heures)
      setInterval(() => {
        reg.update().catch((err) => {
          console.debug('[PWA] Échec de la vérification de mise à jour:', err)
        })
      }, 60 * 60 * 1000)
    })
    .catch((err) => console.error('[PWA] SW registration failed:', err))
}

// Permettre aux composants de s'abonner aux mises à jour
export function onServiceWorkerUpdate(callback: (registration: ServiceWorkerRegistration) => void) {
  updateCallback = callback

  // Si un SW est déjà en attente, notifier immédiatement
  if (swRegistration && swRegistration.waiting) {
    callback(swRegistration)
  }
}

// Forcer l'activation du nouveau SW
export function activateUpdate() {
  if (swRegistration && swRegistration.waiting) {
    swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' })
  }
}

// Vérifier si une mise à jour est disponible
export function isUpdateAvailable(): boolean {
  return swRegistration?.waiting !== null
}

// Obtenir la registration actuelle
export function getSWRegistration(): ServiceWorkerRegistration | null {
  return swRegistration
}

// Cache management pour les résultats de simulation
export function cacheSimulationResult(simulationId: string, data: any) {
  if ('caches' in window) {
    caches.open('agrorente-simulations').then((cache) => {
      cache.put(`/api/simulations/${simulationId}`, new Response(JSON.stringify(data)))
    })
  }
}

// Récupérer un résultat de simulation depuis le cache
export async function getCachedSimulationResult(simulationId: string): Promise<any | null> {
  if ('caches' in window) {
    try {
      const cache = await caches.open('agrorente-simulations')
      const response = await cache.match(`/api/simulations/${simulationId}`)
      if (response) {
        return await response.json()
      }
    } catch (err) {
      console.error('[PWA] Erreur de lecture du cache:', err)
    }
  }
  return null
}

// Vider le cache des simulations
export async function clearSimulationCache() {
  if ('caches' in window) {
    try {
      await caches.delete('agrorente-simulations')
      console.debug('[PWA] Cache des simulations vidé')
    } catch (err) {
      console.error('[PWA] Erreur de vidage du cache:', err)
    }
  }
}

// Cache management pour les guides et articles
export function cacheGuideContent(guideId: string, content: string) {
  if ('caches' in window) {
    caches.open('agrorente-guides').then((cache) => {
      cache.put(`/guides/${guideId}`, new Response(content))
    })
  }
}

// Récupérer un guide depuis le cache
export async function getCachedGuide(guideId: string): Promise<string | null> {
  if ('caches' in window) {
    try {
      const cache = await caches.open('agrorente-guides')
      const response = await cache.match(`/guides/${guideId}`)
      if (response) {
        return await response.text()
      }
    } catch (err) {
      console.error('[PWA] Erreur de lecture du cache guide:', err)
    }
  }
  return null
}
