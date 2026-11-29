# Kaagaz Saathi

Kaagaz Saathi is a voice-first helper for understanding official paperwork in India. It currently uses sample content and browser speech features; it does not need API keys or a `.env` file.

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

## Screens

The welcome screen links to document capture, an explanation, a form helper, reminders, and Panchayat mode. The screens are client-side and use sample data; no document is uploaded.
