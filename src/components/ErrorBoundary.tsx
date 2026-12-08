import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: unknown) {
    console.error('BizMetrics runtime error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#FAF8F3] text-[#1E2022] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DFD7C8] p-6 space-y-4">
            <h1 className="text-lg font-semibold text-[#1E2022]">Display Recovery</h1>
            <p className="text-sm text-[#4B4E52]">{this.state.message}</p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.clear();
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-[#146C53] rounded-md hover:bg-[#105743]"
              >
                Reset Local Storage & Reload
              </button>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, message: '' })}
                className="px-4 py-2 text-xs font-medium text-[#1E2022] bg-[#FAF8F3] border border-[#DFD7C8] rounded-md"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
