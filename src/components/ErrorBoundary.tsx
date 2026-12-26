import { Component, type ReactNode } from 'react';
import { ErrorScreen } from './ErrorScreen';

/**
 * An error while drawing anything below shows a message and two ways on, not a blank page. A
 * class, because React offers this only to classes. Nothing is sent anywhere: the owner gave
 * up error reports from devices (CLAUDE.md, section 5).
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  render() {
    return this.state.hasFailed ? <ErrorScreen /> : this.props.children;
  }
}
