import { Component, type ReactNode } from 'react';

type Props = { fallback: ReactNode; children: ReactNode };
type State = { failed: boolean };

// Isolates the 3D scene: if it fails to render, the rest of the app keeps working.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };
  static getDerivedStateFromError(): State { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('[MALF] scena 3D non disponibile', error); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
