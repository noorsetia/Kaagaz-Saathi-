export default function Skeleton({ width = "100%", height = "1em", rounded = false }) {
  return (
    <span
      className={`ui-skeleton${rounded ? " ui-skeleton-rounded" : ""}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}
