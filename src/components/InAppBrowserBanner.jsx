import { useState } from "react";
import { createChromeIntentLink, isInAppBrowser } from "../lib/inAppBrowser.js";

function copyWithDocument(text) {
  const input = window.document.createElement("textarea");
  input.value = text;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  window.document.body.append(input);
  input.select();
  const copied = window.document.execCommand("copy");
  input.remove();
  if (!copied) throw new Error("The browser did not copy the link.");
}

export default function InAppBrowserBanner({ t }) {
  const [copyState, setCopyState] = useState("");
  const inAppBrowser = typeof navigator !== "undefined"
    && isInAppBrowser(navigator.userAgent, window.document.referrer);
  if (!inAppBrowser) return null;

  async function copyCurrentLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        copyWithDocument(window.location.href);
      }
      setCopyState("copied");
    } catch (copyError) {
      try {
        copyWithDocument(window.location.href);
        setCopyState("copied");
      } catch (fallbackError) {
        console.error("Could not copy the current page link", { copyError, fallbackError });
        setCopyState("error");
      }
    }
  }

  return (
    <aside className="in-app-browser-banner" role="region" aria-label={t("inAppBrowserWarning")}>
      <p>{t("inAppBrowserWarning")}</p>
      <div className="in-app-browser-actions">
        <a className="button button-primary" href={createChromeIntentLink(window.location.href)}>
          {t("openInChrome")}
        </a>
        <button className="button button-secondary" type="button" onClick={copyCurrentLink}>
          {copyState === "copied" ? t("linkCopied") : t("copyCurrentLink")}
        </button>
      </div>
      {copyState === "error" && <p role="alert">{t("copyLinkError")}</p>}
    </aside>
  );
}
