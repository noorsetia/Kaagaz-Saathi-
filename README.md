# Kaagaz Saathi

Kaagaz Saathi is a mobile-first, voice-first assistant that helps people in India understand official paperwork in simple language. The interface is available in Hindi, Punjabi, and English. Document analysis runs locally in the browser and does not require an API key, account, or `.env` file.

## Features

- Choose Hindi, Punjabi, or English; supported spoken scripts can switch the interface language.
- Ask for help by voice or touch controls, with text entry available as a fallback.
- Capture a document with the rear camera, select a photo, or try one of three sample letters.
- Read English, Hindi, and Punjabi printed text in the browser, then see a rule-based fraud signal, extracted amounts/dates, and a short summary.
- Fill a reply form, create a Unicode PDF, share a reviewed summary through WhatsApp, and export a calendar reminder.
- Save analyzed documents as Panchayat cases, review general procedures, track pending/done status, and create villager application drafts.
- Keep personal form data, reminders, and Panchayat cases in page memory only. The app does not upload documents or persist personal data.

## Run from a clean clone

Docker is the simplest option and does not need Node.js on the host:

```sh
git clone https://github.com/noorsetia/Kaagaz-Saathi-.git
cd Kaagaz-Saathi-
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). No `.env` file or secret key is needed. Stop the service with `Ctrl+C`; use `docker compose down` to remove its container.

To run locally with Node.js 20 or newer:

```sh
git clone https://github.com/noorsetia/Kaagaz-Saathi-.git
cd Kaagaz-Saathi-
npm ci
npm run dev
```

Open the local URL printed by Vite. Run the tests and production build with:

```sh
npm test
npm run build
npm run preview
```

An optional `.env` is not required. The example API-key variable is intentionally unused: the AI explainer is not connected, and all current analysis uses local rules.

## Tech stack

- React 18 and Vite 6, written in JavaScript.
- Web Speech API for browser speech recognition and speech synthesis where supported.
- Tesseract.js with bundled English, Hindi, and Punjabi language data for client-side OCR.
- jsPDF and bundled Noto Sans fonts for Unicode reply/application PDFs.
- Nginx Alpine for the Docker production image, including SPA route fallback, gzip compression, and long-lived static asset caching.
- Vitest for unit tests.

## How the requirements are met

| Requirement | Implementation |
| --- | --- |
| Recover from render failures | A React Error Boundary logs rendering errors and presents a translated reload screen rather than leaving a blank root. |
| Mobile usability | Mobile styles use 56px minimum controls and larger body copy. The layout is checked at 360px for horizontal overflow and undersized interactive targets. |
| Hindi and Punjabi UI | Visible interface copy is in the locale dictionaries; the Hindi and Punjabi strings and procedure text avoid Latin-script copy. OCR text remains as printed on the source document. |
| Automated tests | `npm test` runs Vitest. Tests cover fraud signals, summary extraction, script-based language detection, and spoken intents in three or more sample cases each. |
| Fast initial load | OCR and PDF modules load only when those features are used. Fonts are local with `font-display: swap`; Vite minifies bundles and Nginx compresses responses. OCR language data is loaded only when a photo is read. |
| No-key startup | No API calls are required to render the app, switch languages, open a sample, or use local rule-based document analysis. |
| More than 300 lines of project code | Application behavior is implemented in the `src/` modules and screens; template boilerplate is not used. |

## Document reading and privacy

Camera access requires HTTPS or localhost and user permission. Gallery selection and sample letters work without camera access. The Tesseract worker, WebAssembly core, and compressed language data are shipped under `public/`; OCR normally works offline after the app assets are available. If bundled OCR assets fail to initialize, the app attempts the default CDN and reports an error if it cannot connect.

OCR, summaries, and fraud signals are best-effort assistance, not legal, financial, or official determinations. Printed text, image quality, and OCR accuracy affect results. Review the original letter and confirm suspicious requests with the official bank or local office. Panchayat procedures and timelines are general guidance and must be confirmed locally.

The browser speech APIs and available voices vary by browser, operating system, and language. The app keeps typed alternatives when speech recognition is unavailable. Notifications and speech reminders require the app to remain open; for reminders while it is closed, download and import the `.ics` file into a calendar app.

## Known limitations

- The interface currently supports Hindi, Punjabi, and English; speech recognition depends on browser support and installed voices.
- OCR is intended for printed documents. Handwriting, low light, folds, and unusual layouts can reduce accuracy.
- Fraud checks are keyword rules and can miss or incorrectly flag requests. A green signal is not proof that a document is safe.
- Data held in React state is cleared on refresh or when the page is closed. No server-side case synchronization is provided.
- A sub-three-second first render depends on device, network, and hosting performance; OCR models and PDF code are deferred, but cannot be made instantaneous on every connection.

## Roadmap

- Explore WhatsApp voice-note intake with explicit consent and privacy safeguards.
- Expand the interface and speech experience toward all 22 scheduled Indian languages.
- Improve support for handwritten land and revenue records, including jamabandi and girdawari documents.
- Add accessibility testing with community users and validate official guidance with local service offices.
