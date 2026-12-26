// Shows a plain message instead of a blank page if something breaks, with a way to recover.
// The data is already saved, so reloading loses nothing.
import { Component, type ReactNode } from 'react';

interface State { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" style={{ maxWidth: 640, margin: '80px auto', padding: 24, background: 'var(--page)', color: 'var(--ink)', borderRadius: 8, fontSize: 20 }}>
        <h1 style={{ fontFamily: 'var(--font-title)' }}>Something went wrong</h1>
        <p>Everything you entered is already saved. Reloading the page usually fixes this.</p>
        <p style={{ fontSize: 16, color: 'var(--ink-soft)' }}>{this.state.error.message}</p>
        <button type="button" onClick={() => window.location.reload()} style={{ minHeight: 44, padding: '0 16px', fontSize: 18 }}>Reload</button>
      </div>
    );
  }
}
