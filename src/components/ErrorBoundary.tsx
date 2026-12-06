import { Component, type ReactNode } from 'react';

type Props = { fallback: ReactNode; children: ReactNode };
type State = { failed: boolean };

// Isolates risky subtrees (the 3D scene) so that a failure never blanks the whole app.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };
  static getDerivedStateFromError(): State { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('[MALF]', error); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
