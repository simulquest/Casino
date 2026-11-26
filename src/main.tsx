import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error?.message || 'Erreur inattendue' };
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className="fixed inset-0 flex items-center justify-center p-6 text-center"
          style={{ backgroundColor: '#120408', color: '#fdf4e3' }}
        >
          <div className="max-w-md rounded-2xl p-6 bg-[#24060d] border border-amber-400/50 space-y-4">
            <h1 className="text-2xl font-extrabold text-amber-300">Candy Casino</h1>
            <p className="text-sm text-rose-100/90">
              Une erreur est survenue lors du chargement de la scène 3D ({this.state.message}).
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl font-bold bg-amber-400 text-[#24060d] cursor-pointer"
            >
              Recharger la page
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
  </AppErrorBoundary>,
);
