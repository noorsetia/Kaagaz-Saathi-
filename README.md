# Kaagaz Saathi

Kaagaz Saathi is a voice-first helper for understanding official paperwork in India. It uses browser speech features and Tesseract.js OCR with bundled English, Hindi, and Punjabi data; it does not require API keys or a `.env` file.

## Run with Docker

```sh
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000).

## Run locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To create a production build, run `npm run build`.

## Reading a document

On the Capture screen, use the rear-facing camera, choose a photo from the gallery, or try one of the three sample letters. OCR runs in the browser; photos are not uploaded. The Tesseract worker, WebAssembly core, and language data are bundled in `public/`, so normal reading works without a network connection. If a local OCR asset is missing, the app tries Tesseract's default CDN; it shows an offline message if that fallback cannot load.

Camera access requires a secure browser context (localhost or HTTPS). Gallery selection and sample letters remain available if camera access is unavailable.

The optional AI explainer is not configured by default. When `VITE_AI_API_KEY` is unset, the app displays a notice and continues with the local rule-based checks; it makes no AI API calls.

## Screens

The welcome screen links to document capture, an explanation, a form helper, reminders, and Panchayat mode. The screens are client-side, and no document is uploaded.

## Panchayat mode

Leaders can save an analyzed document as a case, review its deadline and general procedure steps, and mark it pending or done. Cases stay in React memory only and are cleared when the app is closed or refreshed. The “read pending work” action can speak case titles and deadlines when browser speech is available.

Panchayat mode also creates a draft application PDF for a villager. Review the draft and confirm requirements with the local office before submitting it. Procedure steps and timelines are general guidance, not guarantees; confirm them with the relevant local office.

## Reply forms and reminders

The reply form collects a name, village, and amount in page memory only. It can create a locally downloaded PDF with embedded Noto Sans fonts or open a WhatsApp share link when you choose those actions. The Noto fonts and their SIL Open Font License notices are bundled in `public/fonts/`.

Reminder notifications and speech work only while the app remains open, and browser notification permission may be needed. To receive a reminder after closing the app, download the `.ics` file and import it into a calendar app; calendar alerts depend on that app's settings. Reminder details are not saved by Kaagaz Saathi.
