import { createWorker, OEM } from "tesseract.js";

const languages = ["eng", "hin", "pan"];
const maxImageDimension = 2200;
const basePath = import.meta.env?.BASE_URL ?? "/";
const publicRoot = basePath.replace(/\/$/, "");
let workerPromise;
let progressListener;

function reportProgress(message) {
  progressListener?.(message);
}

function createOptions(onProgress) {
  progressListener = onProgress;
  return {
    logger: reportProgress,
    gzip: true,
    cacheMethod: "write",
  };
}

async function getWorker(onProgress) {
  if (!workerPromise) {
    const options = createOptions(onProgress);
    workerPromise = (async () => {
      try {
        return await createWorker(languages, OEM.LSTM_ONLY, {
          ...options,
          langPath: `${publicRoot}/tessdata`,
          workerPath: `${publicRoot}/tesseract/worker.min.js`,
          corePath: `${publicRoot}/tesseract`,
        });
      } catch (localError) {
        try {
          return await createWorker(languages, OEM.LSTM_ONLY, options);
        } catch (cdnError) {
          const error = new Error("OCR initialization failed", { cause: cdnError });
          error.code = typeof navigator !== "undefined" && navigator.onLine === false
            ? "offline"
            : "initialization";
          error.localError = localError;
          throw error;
        }
      }
    })().catch((error) => {
      workerPromise = undefined;
      throw error;
    });
  } else {
    progressListener = onProgress;
  }
  return workerPromise;
}

async function prepareImage(image) {
  if (typeof createImageBitmap !== "function" || !(image instanceof Blob)) return image;

  const bitmap = await createImageBitmap(image);
  const scale = Math.min(1, maxImageDimension / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) {
    bitmap.close();
    return image;
  }

  const canvas = window.document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("Could not prepare the photo for reading");
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not prepare the photo for reading"));
    }, "image/jpeg", 0.9);
  });
}

export async function recognizeDocument(image, { onProgress } = {}) {
  const worker = await getWorker(onProgress);
  const preparedImage = await prepareImage(image);
  const { data } = await worker.recognize(preparedImage);
  return {
    text: data.text ?? "",
    confidence: Math.max(0, Math.min(1, (data.confidence ?? 0) / 100)),
  };
}
