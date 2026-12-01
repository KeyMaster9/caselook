import { useEffect, useRef, useState } from 'react';

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isInstallPrompt(event: Event): event is InstallPrompt {
  return 'prompt' in event && typeof event.prompt === 'function' && 'userChoice' in event;
}

export default function usePwa() {
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const [installed, setInstalled] = useState(
    window.matchMedia('(display-mode: standalone)').matches,
  );
  const [offlineReady, setOfflineReady] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [registrationError, setRegistrationError] = useState(false);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const reloadRequested = useRef(false);

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !window.isSecureContext) {
      return;
    }
    let active = true;
    const checkForUpdate = () => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        void registrationRef.current?.update().catch(() => {
          // A failed background update must not interrupt offline practice.
        });
      }
    };
    const reload = () => {
      if (reloadRequested.current) {
        window.location.reload();
      } else if (active) {
        setOfflineReady(true);
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', reload);
    window.addEventListener('focus', checkForUpdate);
    window.addEventListener('online', checkForUpdate);
    document.addEventListener('visibilitychange', checkForUpdate);
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
        updateViaCache: 'none',
      })
      .then((registration) => {
        registrationRef.current = registration;
        if (!active) {
          return;
        }
        setOfflineReady(Boolean(registration.active));
        setNeedRefresh(Boolean(registration.waiting));
        const observe = (worker: ServiceWorker | null) => {
          worker?.addEventListener('statechange', () => {
            if (worker.state === 'installed' && active) {
              setOfflineReady(true);
              setNeedRefresh(Boolean(navigator.serviceWorker.controller));
            }
            if (worker.state === 'redundant' && active && !registration.active) {
              setRegistrationError(true);
            }
          });
        };
        observe(registration.installing);
        registration.addEventListener('updatefound', () => observe(registration.installing));
      })
      .catch(() => {
        if (active) {
          setRegistrationError(true);
        }
      });
    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener('controllerchange', reload);
      window.removeEventListener('focus', checkForUpdate);
      window.removeEventListener('online', checkForUpdate);
      document.removeEventListener('visibilitychange', checkForUpdate);
    };
  }, []);

  useEffect(() => {
    const receivePrompt = (event: Event) => {
      if (isInstallPrompt(event)) {
        event.preventDefault();
        setInstallPrompt(event);
      }
    };
    const receiveInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener('beforeinstallprompt', receivePrompt);
    window.addEventListener('appinstalled', receiveInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', receivePrompt);
      window.removeEventListener('appinstalled', receiveInstalled);
    };
  }, []);

  async function install(): Promise<boolean> {
    if (!installPrompt) {
      return false;
    }
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
    return true;
  }

  async function updateServiceWorker(reload = false) {
    const registration = registrationRef.current;
    if (registration?.waiting) {
      reloadRequested.current = reload;
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
  }

  return {
    offlineReady,
    needRefresh,
    updateServiceWorker,
    registrationError,
    canInstall: installPrompt !== null,
    installed,
    install,
  };
}
