export default function Brand({ compact = false }) {
  return (
    <a className={`brand${compact ? " brand-compact" : ""}`} href="#" aria-label="Kaagaz Saathi home">
      <span className="brand-mark" aria-hidden="true">क</span>
      <span className="brand-name">kaagaz<span>saathi</span></span>
    </a>
  );
}
