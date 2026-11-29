import IconButton from "./IconButton.jsx";
import Icon from "./Icon.jsx";

export default function Toast({ message, kind = "info", closeLabel, onDismiss }) {
  if (!message) return null;

  return (
    <div className={`ui-toast ui-toast-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <Icon name={kind === "error" ? "close" : "check"} size={22} />
      <span>{message}</span>
      {onDismiss && (
        <IconButton
          icon="close"
          label={closeLabel}
          size="small"
          onClick={onDismiss}
        />
      )}
    </div>
  );
}
