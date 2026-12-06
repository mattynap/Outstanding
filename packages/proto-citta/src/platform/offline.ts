/** Registra il service worker: dalla seconda apertura il gioco parte anche senza rete. */
export function registerOffline(): void {
  // In sviluppo niente cache: si vedrebbe codice vecchio.
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      // Senza service worker il gioco funziona lo stesso, solo non offline.
    });
  });
}

/** Chiede al dispositivo di non cancellare il salvataggio quando lo spazio scarseggia. */
export function keepStorage(): void {
  try {
    void navigator.storage?.persist?.().catch(() => false);
  } catch {
    // Richiesta facoltativa.
  }
}
