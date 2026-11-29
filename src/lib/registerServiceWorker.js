export function registerServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;

  const register = () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        const prefetchOcrData = () => {
          registration.active?.postMessage({ type: "CACHE_OCR" });
        };
        window.setTimeout(() => {
          if ("requestIdleCallback" in window) {
            window.requestIdleCallback(prefetchOcrData, { timeout: 10000 });
          } else {
            prefetchOcrData();
          }
        }, 6000);
      })
      .catch((error) => {
        console.error("Service worker registration failed", error);
      });
  };

  if (document.readyState === "complete") {
    register();
  } else {
    window.addEventListener("load", register, { once: true });
  }
}
