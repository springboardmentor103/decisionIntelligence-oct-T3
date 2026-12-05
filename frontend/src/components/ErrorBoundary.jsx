import { Component } from 'react';

const defaultFallbackTitle = 'Something went wrong';
const defaultFallbackMessage =
  'This page hit an unexpected error. Your data is safe — try again or return to the dashboard.';

const arraysEqual = (left, right) => {
  if (left === right) return true;
  if (!Array.isArray(left) || !Array.isArray(right)) return false;
  if (left.length !== right.length) return false;
  return left.every((value, index) => value === right[index]);
};

/**
 * Reusable React error boundary.
 *
 * - `title` / `description` customise the fallback copy.
 * - `resetKeys` resets the boundary automatically (e.g. when the route or a
 *   selected record changes).
 * - `fallback` can replace the whole fallback render.
 */
class ErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Keep the component resilient without spamming the browser console with
    // raw exception objects. The error is exposed in the fallback UI instead.
    this.setState({ error, componentStack: info?.componentStack || '' });
  }

  componentDidUpdate(previousProps) {
    if (
      this.state.hasError &&
      !arraysEqual(previousProps.resetKeys, this.props.resetKeys)
    ) {
      this.reset();
    }
  }

  reset = () => {
    this.setState({ hasError: false, error: null, componentStack: '' });
    this.props.onReset?.();
  };

  render() {
    const { hasError, error } = this.state;
    const { children, fallback, title, description } = this.props;

    if (!hasError) return children;
    if (typeof fallback === 'function') {
      return fallback({ error, reset: this.reset });
    }
    if (fallback) return fallback;

    const message =
      typeof error?.message === 'string' && error.message.trim()
        ? error.message.trim()
        : defaultFallbackMessage;

    return (
      <div
        role="alert"
        className="flex min-h-[60vh] items-center justify-center bg-[#0d0f12] px-4 py-10 text-gray-200"
      >
        <div className="w-full max-w-lg rounded-2xl border border-red-900/50 bg-[#13171e] p-6 text-center shadow-2xl sm:p-8">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/30 bg-red-500/10 text-2xl">
            ⚠️
          </div>
          <h1 className="text-lg font-bold text-white">
            {title || defaultFallbackTitle}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-gray-400">
            {description || defaultFallbackMessage}
          </p>
          <p className="mt-3 break-words rounded-lg bg-[#0d0f12] px-3 py-2 text-left text-xs text-red-300">
            {message}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.reset}
              className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-black transition hover:bg-amber-300"
            >
              Try again
            </button>
            <a
              href="/dashboard"
              className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-semibold text-gray-200 transition hover:bg-gray-800"
            >
              Go to dashboard
            </a>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg border border-gray-700 px-4 py-2 text-sm font-semibold text-gray-200 transition hover:bg-gray-800"
            >
              Reload page
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
