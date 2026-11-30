import Icon from "./ui/Icon.jsx";

export const actionChoices = [
  {
    intent: "scan",
    icon: "scan",
    color: "peach",
    title: "homeActionScan",
    hint: "homeActionScanHint",
  },
  {
    intent: "scan",
    icon: "shield",
    color: "mint",
    title: "homeActionSafety",
    hint: "homeActionSafetyHint",
  },
  {
    intent: "form",
    icon: "reply",
    color: "lavender",
    title: "homeActionForm",
    hint: "homeActionFormHint",
  },
  {
    intent: "reminder",
    icon: "calendar",
    color: "yellow",
    title: "homeActionReminder",
    hint: "homeActionReminderHint",
  },
];

export default function ActionCards({ t, onChoose, className = "" }) {
  return (
    <div className={`task-grid ${className}`.trim()}>
      {actionChoices.map((choice, index) => (
        <button
          key={`${choice.title}-${index}`}
          type="button"
          className="task-card"
          onClick={() => onChoose(choice.intent)}
        >
          <span className={`task-icon ${choice.color}`}><Icon name={choice.icon} size={22} /></span>
          <span className="task-card-copy">
            <strong>{t(choice.title)}</strong>
            <small>{t(choice.hint)}</small>
          </span>
          <span className="card-arrow"><Icon name="arrowRight" size={20} /></span>
        </button>
      ))}
    </div>
  );
}
