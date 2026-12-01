"use client";

import { Component } from "react";

import type { ErrorInfo, ReactNode } from "react";

export type ErrorBoundaryProps = Readonly<{
  /** Names the failing part in the browser console. */
  name: string;
  /** Shown instead of the children after an error (MASTERPLAN 4.2). */
  fallback: ReactNode;
  onError?: () => void;
  children: ReactNode;
}>;

interface IErrorBoundaryState {
  readonly failed: boolean;
}

/**
 * Keeps a failing part (a chunk that does not load, a browser error) from
 * taking the page down. Used by the dialogs and the PDF viewer.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  IErrorBoundaryState
> {
  override state: IErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): IErrorBoundaryState {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    // Browser console only; no visitor data is involved.
    console.error(`${this.props.name} failed`, error, info.componentStack);
    this.props.onError?.();
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
