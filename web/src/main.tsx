import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App.tsx';
import { initViewportScale } from './utils/viewportScale.ts';
import './styles.css';

interface BoundaryState {
  error: Error | null;
}

class StorybookErrorBoundary extends React.Component<{ children: React.ReactNode }, BoundaryState> {
  public state: BoundaryState = { error: null };

  public static getDerivedStateFromError(error: Error): BoundaryState {
    return { error };
  }

  public componentDidCatch(error: Error): void {
    console.error('[Dedot ErrorBoundary]', error);
  }

  public render(): React.ReactNode {
    if (this.state.error) {
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            display: 'grid',
            placeItems: 'center',
            background: '#251c36',
            color: '#fff8eb',
            fontFamily: 'DynaPuff, Mali, sans-serif',
            padding: 24,
          }}
        >
          <div
            style={{
              maxWidth: 520,
              background: '#fff8eb',
              color: '#2b163e',
              border: '4px solid #2b163e',
              borderRadius: 24,
              padding: '24px 28px',
              boxShadow: '0 8px 0 #2b163e',
            }}
          >
            <h2 style={{ margin: '0 0 8px' }}>Oops! Rel Sempat Tergelincir</h2>
            <p style={{ margin: '0 0 14px', fontSize: 14 }}>
              Terjadi galat tampilan sementara: <code>{this.state.error.message}</code>
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 20px',
                borderRadius: 999,
                border: '3px solid #2b163e',
                background: '#ffcf56',
                color: '#2b163e',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Muat Ulang Permainan
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

initViewportScale();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StorybookErrorBoundary>
      <App />
    </StorybookErrorBoundary>
  </React.StrictMode>,
);
