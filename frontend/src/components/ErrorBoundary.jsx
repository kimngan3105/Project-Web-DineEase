import { Component } from 'react';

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
      <div role="alert" className="mx-auto mt-24 max-w-md px-6 text-center">
        <p className="display-caps text-4xl text-gold-300">Something broke</p>
        <p className="mt-3 text-cream-400">
          This page hit an unexpected problem. Reload it, and if it keeps happening, call the restaurant.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 min-h-11 cursor-pointer rounded bg-gold-400 px-6 font-semibold text-night-950 hover:bg-gold-300"
        >
          Reload page
        </button>
      </div>
    );
  }
}
