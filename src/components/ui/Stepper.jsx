export default function Stepper({ steps, currentStep = 0, label }) {
  return (
    <ol className="ui-stepper" aria-label={label}>
      {steps.map((step, index) => (
        <li
          className={`ui-step${index < currentStep ? " is-complete" : ""}${index === currentStep ? " is-current" : ""}`}
          key={`${step}-${index}`}
          aria-current={index === currentStep ? "step" : undefined}
        >
          <span className="ui-step-marker" aria-hidden="true">{index + 1}</span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}
