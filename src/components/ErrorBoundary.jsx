import { Component } from "react";
import { strings } from "../i18n/strings.js";

function getMessages() {
  const language = typeof document === "undefined"
    ? "hi"
    : document.documentElement.lang.split("-")[0];
  return strings[language] ?? strings.hi;
}

export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Application rendering failed", error, info);
  }

  render() {
    if (this.state.hasError) {
      const messages = getMessages();
      return (
        <main className="error-boundary" role="alert">
          <div className="error-boundary-card">
            <span aria-hidden="true">⚠️</span>
            <h1>{messages.errorBoundaryTitle}</h1>
            <p>{messages.errorBoundaryMessage}</p>
            <button type="button" onClick={() => window.location.reload()}>
              {messages.errorBoundaryReload}
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
