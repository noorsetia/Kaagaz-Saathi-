import Icon from "./Icon.jsx";

export default function Stepper({ steps, currentStep = 0, label, className = "" }) {
  return (
    <ol className={`ui-stepper${className ? ` ${className}` : ""}`} aria-label={label}>
      {steps.map((step, index) => (
        <li
          className={`ui-step${index < currentStep ? " is-complete" : ""}${index === currentStep ? " is-current" : ""}`}
          key={`${step}-${index}`}
          aria-current={index === currentStep ? "step" : undefined}
        >
          <span className="ui-step-marker" aria-hidden="true">
            {index < currentStep ? <Icon name="check" size={18} strokeWidth={2.5} /> : index + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}
