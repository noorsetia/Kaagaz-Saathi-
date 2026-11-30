const inAppBrowserPattern = /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Facebook|Messenger|GSA\/|GoogleApp|Google\sApp/i;
const androidWebViewPattern = /;\s*wv\)|\bwv\b|Version\/[\d.]+\s+Chrome\/[\d.]+.*Mobile Safari/i;

export function isInAppBrowser(userAgent = "", referrer = "") {
  return /^android-app:\/\//i.test(referrer.trim())
    || inAppBrowserPattern.test(userAgent)
    || androidWebViewPattern.test(userAgent);
}

export function createChromeIntentLink(href) {
  const url = new URL(href);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;end`;
}
