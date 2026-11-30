# Kaagaz Saathi

> **Project pitch:** Kaagaz Saathi is a voice-first, offline-friendly guide to official paperwork in India. It helps people understand a letter in their own language, spot warning signs, and decide what to do next—without an account, API key, or document upload.

Kaagaz Saathi is a mobile-first, voice-first assistant that helps people in India understand official paperwork in simple language. The interface is available in Hindi, Punjabi, English, Marathi, Gujarati, Bengali, and Tamil. Document analysis runs locally in the browser and does not require an API key, account, or `.env` file.

## Feature highlights

- **Start in a familiar language:** choose from seven Indian languages, then use speech where the browser supports it or continue with touch and typing.
- **Understand a letter safely:** capture a document, choose a photo, or use one of the bundled samples; local OCR, rule-based fraud checks, and a short summary work without an AI service.
- **Take the next step:** prepare a reply PDF, create a calendar reminder, share a reviewed summary, or save a case for Panchayat follow-up.
- **Keep personal details on the device:** forms, reminders, and cases stay in page memory and are cleared when the page is closed or refreshed.

| Welcome | Sample analysis | Panchayat dashboard |
| --- | --- | --- |
| ![Kaagaz Saathi welcome screen with language selector and voice-first navigation](docs/screenshots/welcome.png) | ![Sample bank letter analysis with fraud warning and summary](docs/screenshots/result.png) | ![Panchayat dashboard with case counts and application draft](docs/screenshots/panchayat.png) |

## Try it in 60 seconds

1. Start the app with `docker compose up --build` and open [http://localhost:3000](http://localhost:3000).
2. Select your language, then choose **Scan**. No camera or microphone permission is needed for the demo.
3. Try the **bank**, **electricity**, and **land** sample letters. Each opens the local OCR/rule-based analysis flow.
4. Review the signal, reasons, amount, and deadline. Try a follow-up question or open **Reply**, **Reminders**, or **Panchayat**.

## Architecture

```mermaid
flowchart LR
    Person[Person using phone] --> UI[React interface and seven locale dictionaries]
    UI --> Input[Camera, gallery, sample letters, voice or typing]
    Input --> OCR[Tesseract.js in browser]
    OCR --> Rules[Local fraud rules and summary extraction]
    Rules --> Result[Translated result and spoken guidance]
    Result --> Actions[Reply PDF, ICS reminder, WhatsApp link, Panchayat case]
    Browser[Web Speech API when available] <--> UI
    SW[Service worker and cached app shell/OCR data] <--> UI
    Future[Future opt-in cloud speech or LLM] -. not currently connected .-> UI
```

## What it depends on and what happens if it fails

| Capability | Dependency and current behavior | If it is unavailable | Cost notes |
| --- | --- | --- | --- |
| Voice input/output | Browser Web Speech APIs and installed system voices; voice is an enhancement, not a requirement. | Keep using the translated text, buttons, and typing fallback. | No per-use API fee; browser and device support vary. |
| Document OCR | Tesseract.js, bundled WebAssembly runtime, and English/Hindi/Punjabi language data run locally in the browser. | Show an OCR error and retain the sample/gallery/manual paths; if bundled initialization fails, the app may try its CDN fallback, which needs internet. | No per-document API fee; the bundled models increase download size and use device CPU/memory. |
| Reply/application PDF | jsPDF is loaded only when a PDF is requested; local Noto Sans font files support Indian scripts. | Show a translated error; entered values remain available in the open page so the user can retry or use the WhatsApp summary. | No per-document API fee; font and PDF code add download size. |
| Future cloud speech/LLM | Planned only; no cloud speech or LLM request is currently connected. | Current browser speech, OCR, rules, and translated guidance remain the implemented paths. | If added, cost would depend on provider, audio minutes or tokens, and usage. It would require explicit consent, privacy review, and a documented budget/limit before sending content off-device. |

## Features

- Choose Hindi, Punjabi, English, Marathi, Gujarati, Bengali, or Tamil; supported spoken scripts can switch the interface language.
- Install the app from a supported browser and reopen the cached app shell offline.
- Ask for help by voice or touch controls, with text entry available as a fallback.
- Capture a document with the rear camera, select a photo, or try one of three sample letters.
- Read English, Hindi, and Punjabi printed text in the browser, then see a rule-based fraud signal, extracted amounts/dates, and a short summary.
- Fill a reply form, create a Unicode PDF, share a reviewed summary through WhatsApp, and export a calendar reminder.
- Save scanned documents as Panchayat cases, add cases manually, or load clearly marked demo cases; review procedures, track pending/done status, and draft villager applications from a case.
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
- Web app manifest and a service worker for installability, offline app-shell support, and cached OCR language files.

## How the requirements are met

| Requirement | Implementation |
| --- | --- |
| Recover from render failures | A React Error Boundary logs rendering errors and presents a translated reload screen rather than leaving a blank root. |
| Mobile usability | Mobile styles use 56px minimum controls and larger body copy. The layout is checked at 360px for horizontal overflow and undersized interactive targets. |
| Hindi and Punjabi UI | Visible interface copy is in the locale dictionaries; the Hindi and Punjabi strings and procedure text avoid Latin-script copy. OCR text remains as printed on the source document. |
| Automated tests | `npm test` runs Vitest. Tests cover fraud signals, summary extraction, script-based language detection, and spoken intents in three or more sample cases each. |
| Fast initial load | Screen components use `React.lazy`; OCR and PDF modules load only when those features are used. Fonts are local with `font-display: swap`; Vite minifies bundles and Nginx compresses responses. OCR language files are prefetched after the app becomes idle. |
| Install and offline shell | `public/manifest.webmanifest`, scalable 192px/512px SVG icons, and `public/sw.js` provide installation and app-shell caching. The service worker also caches sample letters, runtime assets, and OCR language files. |
| Accessible interactions | The layout uses named landmarks, keyboard-native controls, visible focus rings, translated accessible labels, live result announcements, and a screen-reader summary on the Result screen. |
| No-key startup | No API calls are required to render the app, switch languages, open a sample, or use local rule-based document analysis. |
| More than 300 lines of project code | Application behavior is implemented in the `src/` modules and screens; template boilerplate is not used. |

## Document reading and privacy

Camera access requires HTTPS or localhost and user permission. Gallery selection and sample letters work without camera access. The service worker caches the app shell and sample letters; OCR language data is prefetched after the first page becomes idle, while Tesseract worker assets are cached when requested. Allow the initial page to stay online long enough for that background cache to finish before relying on offline OCR. If bundled OCR assets fail to initialize, the app attempts the default CDN and reports an error if it cannot connect.

OCR, summaries, and fraud signals are best-effort assistance, not legal, financial, or official determinations. Printed text, image quality, and OCR accuracy affect results. Review the original letter and confirm suspicious requests with the official bank or local office. Panchayat procedures and timelines are general guidance and must be confirmed locally.

The browser speech APIs and available voices vary by browser, operating system, and language. The app keeps typed alternatives when speech recognition is unavailable. Notifications and speech reminders require the app to remain open; for reminders while it is closed, download and import the `.ics` file into a calendar app.

## Known limitations

- The interface currently supports seven languages; speech recognition depends on browser support and installed voices.
- OCR is intended for printed documents. Handwriting, low light, folds, and unusual layouts can reduce accuracy.
- Fraud checks are keyword rules and can miss or incorrectly flag requests. A green signal is not proof that a document is safe.
- Data held in React state is cleared on refresh or when the page is closed. No server-side case synchronization is provided.
- A sub-three-second first render and Lighthouse scores depend on device, network, and hosting performance. OCR data is cached in the background and PDF code is deferred, but neither a fixed render time nor a particular Lighthouse score can be guaranteed across devices.

## Roadmap

- Explore WhatsApp voice-note intake with explicit consent and privacy safeguards.
- Expand the interface and speech experience toward all 22 scheduled Indian languages.
- Improve support for handwritten land and revenue records, including jamabandi and girdawari documents.
- Add accessibility testing with community users and validate official guidance with local service offices.
