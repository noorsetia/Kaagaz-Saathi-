import Icon from "./Icon.jsx";

export default function IconButton({
  icon,
  label,
  size = "medium",
  className = "",
  ...props
}) {
  return (
    <button
      className={`ui-icon-button ui-icon-button-${size}${className ? ` ${className}` : ""}`}
      type="button"
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon name={icon} size={size === "hero" ? 36 : size === "large" ? 26 : 21} />
    </button>
  );
}
