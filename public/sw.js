const CACHE_VERSION = "kaagaz-saathi-v1";
const APP_CACHE = `${CACHE_VERSION}-app`;
const OCR_CACHE = `${CACHE_VERSION}-ocr`;
const APP_SHELL = [
  "index.html",
  "manifest.webmanifest",
  "favicon.svg",
  "icons/logo-mark.svg",
  "icons/icon-192.svg",
  "icons/icon-512.svg",
  "samples/bank-letter.txt",
  "samples/electricity-notice.txt",
  "samples/land-record.txt",
];
const OCR_FILES = [
  "tessdata/eng.traineddata.gz",
  "tessdata/hin.traineddata.gz",
  "tessdata/pan.traineddata.gz",
];

function scopedUrl(path) {
  return new URL(path, self.registration.scope).href;
}

async function cacheOcrFiles() {
  const cache = await caches.open(OCR_CACHE);
  const results = await Promise.allSettled(
    OCR_FILES.map(async (path) => {
      const url = scopedUrl(path);
      if (await cache.match(url)) return;
      const response = await fetch(url);
      if (!response.ok) throw new Error(`OCR language download failed: ${response.status}`);
      await cache.put(url, response);
    }),
  );
  const failures = results.filter((result) => result.status === "rejected");
  if (failures.length) {
    console.error("Some OCR language files were not cached for offline use", failures);
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP_CACHE);
    await cache.addAll(APP_SHELL.map(scopedUrl));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith("kaagaz-saathi-") && ![APP_CACHE, OCR_CACHE].includes(key))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "CACHE_OCR") {
    event.waitUntil(cacheOcrFiles());
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(APP_CACHE);
          await cache.put(scopedUrl("index.html"), response.clone());
        }
        return response;
      } catch {
        return (await caches.match(scopedUrl("index.html")))
          ?? (await caches.match(scopedUrl("./")));
      }
    })());
    return;
  }

  if (url.pathname.includes("/tessdata/")) {
    event.respondWith((async () => {
      const cache = await caches.open(OCR_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
    return;
  }

  if (
    url.pathname.includes("/assets/")
    || url.pathname.includes("/fonts/")
    || url.pathname.includes("/tesseract/")
  ) {
    event.respondWith((async () => {
      const cache = await caches.open(APP_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});
