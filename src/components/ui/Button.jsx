import Icon from "./Icon.jsx";

export default function Button({
  variant = "primary",
  size = "medium",
  icon,
  iconPosition = "start",
  iconOnly = false,
  className = "",
  children,
  ...props
}) {
  return (
    <button
      className={`button ui-button button-${variant} ui-button-${size}${iconOnly ? " ui-button-icon-only" : ""}${className ? ` ${className}` : ""}`}
      {...props}
    >
      {icon && iconPosition === "start" && <Icon name={icon} size={size === "hero" ? 36 : 20} />}
      {!iconOnly && children}
      {icon && iconPosition === "end" && <Icon name={icon} size={size === "hero" ? 36 : 20} />}
    </button>
  );
}
