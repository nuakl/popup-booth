import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

declare global {
  interface Window {
    __ISTTS_APP_MOUNTED__?: boolean;
  }
}

window.__ISTTS_APP_MOUNTED__ = true;

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFDF7] text-[#132A2E] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#132A2E]/15 rounded-2xl p-6 shadow-sm text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-[#0F766E]">
              iSTTS Tropical CodeQuest
            </h1>
            <p className="text-sm text-[#132A2E]/80">
              Terjadi kendala saat memuat tampilan. Silakan muat ulang halaman untuk mencoba lagi.
            </p>
            <p className="text-xs font-mono text-[#132A2E]/50 break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white text-sm font-bold cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
