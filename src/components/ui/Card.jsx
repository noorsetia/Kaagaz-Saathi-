export default function Card({
  as: Element = "div",
  interactive = false,
  className = "",
  children,
  ...props
}) {
  return (
    <Element
      className={`ui-card${interactive ? " ui-card-interactive" : ""}${className ? ` ${className}` : ""}`}
      {...props}
    >
      {children}
    </Element>
  );
}
