import { Component } from 'react';

/**
 * Catches errors when a UI component crashes and shows a friendly message instead of a blank page
 * (the assignment requires "no white screen of death"). Wraps <App /> in main.jsx.
 */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error('UI error:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="mx-auto mt-24 max-w-md rounded-3xl border border-brand-200 bg-white p-8 text-center">
        <p className="font-display text-2xl font-bold text-ink-900">Something went wrong</p>
        <p className="mt-2 text-ink-500">
          The page ran into an unexpected problem. Please reload the page; if it still fails, please contact the
          restaurant.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-shape mt-6 min-h-11 bg-brand-500 px-6 font-semibold text-on-brand hover:bg-brand-600"
        >
          Reload page
        </button>
      </div>
    );
  }
}
