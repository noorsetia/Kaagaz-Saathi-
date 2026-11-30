# Kaagaz Saathi

<p align="center">
  <img src="public/icons/logo-mark.svg" alt="Kaagaz Saathi logo" width="96">
</p>

**Voice-first assistant that explains official paperwork to low-literacy users in India and warns them about suspicious documents**

[![CI](https://github.com/noorsetia/Kaagaz-Saathi-/actions/workflows/ci.yml/badge.svg)](https://github.com/noorsetia/Kaagaz-Saathi-/actions/workflows/ci.yml)

| Live demo | Demo video | Pitch deck |
| --- | --- | --- |
| [https://kaagaz-saathi-e7tb.onrender.com](https://kaagaz-saathi-e7tb.onrender.com) | <PASTE YOUTUBE LINK> | <PASTE DECK LINK OR FILE PATH> |

## The problem and who it is for

Government and bank letters are often difficult to understand quickly. Small print, official terms, deadlines and requests for payment or personal details can lead to missed work or fraud. Kaagaz Saathi explains the letter in the user's language and shows what to do next.

It is designed for villagers and village leaders, including sarpanches, panchayat members and lambardars. Women are highlighted as a priority: the interface makes it possible to scan, ask, listen and act without relying on someone else to read a letter.

## Features

- **Seven UI languages:** Hindi, Punjabi, English, Marathi, Gujarati, Bengali and Tamil. Language selection and script-based language detection are implemented in `src/i18n/strings.js` and `src/lib/detectLanguage.js`.
- **Voice and spoken replies:** the Web Speech API supports voice input and speech synthesis, with confidence filtering and tap or typed fallbacks. Recognition locales cover all seven UI languages.
- **Camera and gallery capture:** photos can be taken with the camera or selected from the gallery. In-browser OCR uses Tesseract.js.
- **OCR language support:** English, Hindi and Punjabi. These are the bundled OCR trained-data languages.
- **Fraud signals:** Green, Yellow and Red results with visible reasons based on local rules.
- **Plain-language summary:** extracted amount, deadline, document type and recommended next action.
- **Follow-up questions:** the app answers common questions about the displayed summary.
- **Reply form:** a voice-led form has confirmation before values are accepted and creates a PDF.
- **PDF generation:** jsPDF and bundled fonts support reply and Panchayat application PDFs, including Hindi and Punjabi fonts.
- **Sharing and reminders:** WhatsApp share links and downloadable `.ics` calendar reminders are included.
- **Panchayat Mode:** save and manage cases, track procedure checklist steps and prepare application drafts.
- **Installability and offline shell:** the PWA manifest, service worker and cached app assets support installation and offline reopening of the shell.

The project is designed to extend to all 22 scheduled Indian languages, but the current interface and complete built-in dictionaries contain seven languages.

## Screenshots

| Welcome | Result | Panchayat |
| --- | --- | --- |
| ![Welcome screen](docs/screenshots/welcome.png) | ![Result screen](docs/screenshots/result.png) | ![Panchayat screen](docs/screenshots/panchayat.png) |

## Try it in 60 seconds

1. Start the app and open the Home/Welcome screen. Choose one of the seven languages.
2. Open **Scan** and choose a sample letter. The real bundled samples are:
   - `public/samples/bank-letter.txt`
   - `public/samples/land-record.txt`
   - `public/samples/electricity-notice.txt`
3. **Bank letter:** judge should see a **Red** fraud signal because the text contains an OTP request, urgency and a request to send a fee.
4. **Land record:** judge should see a **Yellow** fraud signal because it asks for signatures and relates to land transfer or mortgage.
5. **Electricity notice:** judge should see a **Red** fraud signal because it mentions a fee and a 24-hour threat to cut the connection.
6. To check a **Green** result, scan or paste ordinary notice text that matches none of the app's Yellow or Red warning rules. There is no dedicated Green sample in `public/samples`.

## Run with Docker

This is the required container setup:

```sh
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000).

Check the container health endpoint at [http://localhost:3000/healthz](http://localhost:3000/healthz). It returns `ok`.

Stop the app with:

```sh
docker compose down
```

The app works from a clean clone with no `.env` file.

## Environment variables and API keys

| Variable | Required | Purpose | Default behaviour |
| --- | --- | --- | --- |
| `VITE_AI_API_KEY` | No | Example variable in `.env.example`; no AI request is implemented. | `hasAiApiKey` is false when it is empty or absent, and local analysis continues. |
| `BASE_URL` | No | Vite built-in. Used for public assets, Tesseract files, fonts and the service-worker path. | Vite supplies `/` for normal deployments or the configured base path. |
| `PROD` | No | Vite built-in. Used to register the service worker only in a production build. | Development builds do not register the service worker. |

**No API key is required. The optional `VITE_AI_API_KEY` is not used for any request; when empty the app shows a 'key not set' message and keeps working with local rules.**

Vite variables are baked into the browser bundle at build time. They must never hold secrets in a public app.

## Run without Docker

```sh
npm ci
npm run dev
npm test
npm run build
```

Use Node.js 20 or newer.

## Tech stack and architecture

- React 18
- Vite
- Tesseract.js
- jsPDF
- Web Speech API
- nginx
- Docker
- Vitest

```mermaid
flowchart LR
    User[Voice or tap input] --> Capture[Camera or gallery capture]
    User --> Type[Typed or touch fallback]
    Capture --> OCR[Tesseract.js OCR]
    Type --> Summary[Local summary and fraud check]
    OCR --> Fraud[Fraud check]
    Fraud --> Summary
    Summary --> Reply[Reply form]
    Reply --> PDF[jsPDF]
    Summary --> Reminder[.ics reminder]
    Summary --> Case[Panchayat case]
```

## Dependencies, risks and fallbacks

| Dependency | What it does | Cost or availability risk | Fallback |
| --- | --- | --- | --- |
| Browser Web Speech API | Speech recognition and spoken replies | Depends on browser support and Google's speech service on Android Chrome; speech recognition needs internet and may fail in in-app browsers. | Tap and typed input remain usable. |
| Tesseract.js OCR | Reads printed text in the browser | Free, but weaker on handwriting and Indic scripts. Model and worker downloads use bandwidth and device storage. | Use bundled sample letters or enter amount and date manually. |
| jsPDF and bundled Noto fonts | Creates reply and application PDFs with Unicode text | Free; PDF code and font files add download size and generation time. | Continue with the entered form values or WhatsApp summary. |
| Render free hosting | Hosts the public live demo | A free instance can sleep after inactivity. | Run the app locally with Docker. |
| Future paid cloud speech or LLM | Could improve dialect recognition and explanations | Added provider fees, possible per-minute or per-token charges, and off-device privacy requirements. | Keep the rule engine, local OCR and browser Web Speech API first. |
| Future WhatsApp Business API | Could provide a voice-note intake channel | Per-conversation charges may apply; approval and policy requirements are service-dependent. | Continue with direct WhatsApp links and local app flows. |

Cost should be controlled with caching, the local rule engine before paid calls, explicit usage limits and provider usage caps.

## Rollout and go-to-market

These are plans, not built features:

1. Pilot in about 10 villages in Punjab and Himachal through panchayats, CSCs and self-help groups.
2. Offer a WhatsApp voice-note channel for people who already use WhatsApp.
3. Add more languages and validate translations with local users.
4. Work with banks and state e-governance offices for official guidance and training.

## Known limitations

- Speech recognition varies by browser and phone.
- OCR is best with printed, well-lit text.
- The fraud check is rule-based guidance, not proof.
- Data is kept in memory only, so a refresh clears cases and reminders.
- Only some languages have complete OCR and procedure content.
- This is a prototype and not legal or financial advice.

## Privacy and safety note

The app does not send document text to a Kaagaz Saathi backend or use an AI API. OCR and fraud checking run locally in the browser. Browser Web Speech recognition is provided by the browser and may use a browser/provider service outside the app, so spoken audio may leave the device under that browser's terms.

No personal data is stored by the app's own backend or persisted to a database. Form values, reminders and Panchayat cases stay in page memory and are cleared by a refresh. WhatsApp sharing sends only the text that the user chooses to share to WhatsApp.

## Project structure

```text
src/
  components/       Reusable UI, voice, brand and bottom-sheet components
  contexts/         Panchayat case state
  hooks/            Speech recognition hook
  i18n/             Seven locale dictionaries and language selection
  lib/              OCR, fraud rules, summaries, PDFs, reminders and procedures
  screens/          Home, Scan, Result, Form, Reminder and Panchayat screens
public/
  samples/          Bundled text samples
  tessdata/         English, Hindi and Punjabi OCR language data
  tesseract/        Bundled Tesseract runtime
  fonts/            Noto fonts
docs/
  screenshots/      README screenshots
Dockerfile          Multi-stage nginx production image
docker-compose.yml Docker Compose port mapping
nginx.conf          Static site, health endpoint and caching rules
```

## License and credits

Tesseract.js and the bundled Tesseract runtime are used under the Apache 2.0 license; license files are included in `public/tesseract` and `public/tessdata`.

Bundled Noto fonts are distributed under the SIL Open Font License (OFL).

## Placeholders still to fill

- <PASTE YOUTUBE LINK>
- <PASTE DECK LINK OR FILE PATH>
