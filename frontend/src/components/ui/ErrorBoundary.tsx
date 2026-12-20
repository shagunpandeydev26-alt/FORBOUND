import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { ErrorState } from './States'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Changing this value clears a caught error, e.g. on navigation. */
  resetKey?: string
}

interface ErrorBoundaryState {
  hasError: boolean
}

/**
 * Contains render failures to the active view so the shell, sidebar and other
 * sections keep working.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FOGBOUND view error:', error, info.componentStack)
  }

  componentDidUpdate(previous: ErrorBoundaryProps) {
    if (this.state.hasError && previous.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <ErrorState
          title="This view failed to render"
          description="The rest of the dashboard is unaffected. Retry the view, or switch sections from the sidebar."
          retryLabel="Retry view"
          onRetry={() => this.setState({ hasError: false })}
        />
      )
    }
    return this.props.children
  }
}
