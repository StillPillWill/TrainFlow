import { Component, type ReactNode } from 'react';

interface Props { children: ReactNode; fallback?: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: any) {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="flex items-center justify-center h-full tf-bg-base p-4">
          <div className="text-center max-w-md">
            <div className="text-4xl mb-2" style={{ color: 'var(--error)' }}>⚠</div>
            <h3 className="text-sm font-semibold mb-1 tf-text-primary">Something went wrong</h3>
            <p className="text-xs tf-text-muted mb-3">{this.state.error?.message || 'An unexpected error occurred'}</p>
            <button
              className="tf-btn tf-btn-primary"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}