import { useEffect, useId, useRef, useState } from "react";
import Skeleton from "./ui/Skeleton.jsx";

const sampleLetters = [
  { file: "bank-letter.txt", label: "sampleBankLetter" },
  { file: "electricity-notice.txt", label: "sampleElectricityLetter" },
  { file: "land-record.txt", label: "sampleLandLetter" },
];

export default function DocumentCapture({
  reading,
  progress,
  onCapture,
  onSelectSample,
  demoMode = false,
  cameraEnabled = true,
  t,
}) {
  const photoInputId = useId();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);

  useEffect(() => {
    if (demoMode || !cameraEnabled) {
      setCameraReady(false);
      setCameraError("cameraUnavailable");
      return undefined;
    }

    let active = true;

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("cameraUnavailable");
      return undefined;
    }

    navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" } },
    }).then((stream) => {
      if (!active) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      return videoRef.current.play().then(() => {
        if (active) setCameraReady(true);
      });
    }).catch((error) => {
      if (!active) return;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraError(
        error.name === "NotAllowedError" || error.name === "PermissionDeniedError"
          ? "cameraPermissionError"
          : "cameraUnavailable",
      );
    });

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [cameraEnabled, demoMode]);

  function captureFrame() {
    const video = videoRef.current;
    if (!video?.videoWidth || !video.videoHeight || reading) return;

    const canvas = window.document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setCameraError("cameraUnavailable");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((image) => {
      if (image) onCapture(image);
      else setCameraError("cameraUnavailable");
    }, "image/jpeg", 0.92);
  }

  function handlePhotoChange(event) {
    const image = event.target.files?.[0];
    if (image) onCapture(image);
    event.target.value = "";
  }

  return (
    <section className="document-capture">
      <div className="camera-viewport">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-label={t("cameraView")}
          className={cameraReady ? "camera-video is-ready" : "camera-video"}
        />
        {cameraReady ? (
          <div className="camera-frame" aria-hidden="true">
            <span>{t("cameraGuide")}</span>
          </div>
        ) : (
          <div className="camera-placeholder" role="status">
            {demoMode ? t("demoScanStage") : cameraError ? t(cameraError) : t("cameraLoading")}
          </div>
        )}
      </div>

      <div className="capture-actions">
        <button
          className="button button-primary capture-button"
          onClick={captureFrame}
          disabled={!cameraReady || reading}
        >
          <span aria-hidden="true">📷</span> {t("takePhoto")}
        </button>
        <label className="button button-secondary gallery-button">
          <span aria-hidden="true">🖼️</span> {t("choosePhoto")}
          <input
            id={photoInputId}
            name="documentPhoto"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            disabled={reading}
          />
        </label>
      </div>

      {reading && (
        <div className="reading-status" role="status" aria-live="polite">
          <span className="reading-progress-ring" style={{ "--ocr-progress": `${Math.round(progress * 100)}%` }} aria-hidden="true">
            {Math.round(progress * 100)}%
          </span>
          <span>{t("reading")}</span>
          <strong>{t("ocrProgress").replace("{percent}", String(Math.round(progress * 100)))}</strong>
          <div className="reading-skeletons" aria-hidden="true">
            <Skeleton width="92%" height="12px" />
            <Skeleton width="78%" height="12px" />
            <Skeleton width="56%" height="12px" />
          </div>
          <progress max="100" value={Math.round(progress * 100)} aria-label={t("reading")} />
        </div>
      )}

      <section className="sample-letters" aria-labelledby="sample-letters-title">
        <h2 id="sample-letters-title">{t("samplesTitle")}</h2>
        <div className="sample-letter-grid">
          {sampleLetters.map((sample) => (
            <button
              key={sample.file}
              className="sample-letter-button"
              onClick={() => onSelectSample(sample.file)}
              disabled={reading}
            >
              <span>{t("trySampleLetter")}</span>
              <strong>{t(sample.label)}</strong>
            </button>
          ))}
        </div>
      </section>
    </section>
  );
}
