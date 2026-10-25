import { Component, type ErrorInfo, type ReactNode } from "react";
import { reportLovableError } from "@/lib/lovable-error-reporting";

/**
 * Isola uma parte da tela: se ela falhar, só ela some (ou mostra o fallback)
 * e o restante da página continua funcionando. Genérico, reutilizável.
 */
type Props = {
  name: string;
  children: ReactNode;
  fallback?: (reset: () => void) => ReactNode;
};

export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    console.warn(`[boundary:${this.props.name}]`, error);
    reportLovableError(error, { boundary: this.props.name, componentStack: info.componentStack });
  }

  reset = () => this.setState({ failed: false });

  override render() {
    if (this.state.failed) return this.props.fallback ? this.props.fallback(this.reset) : null;
    return this.props.children;
  }
}
