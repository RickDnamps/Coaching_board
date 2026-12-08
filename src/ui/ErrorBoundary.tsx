// Filet de sécurité : une erreur dans un écran ne laisse jamais une page vide.
import { Component, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode; onHome: () => void }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="home" style={{ display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div className="empty" style={{ maxWidth: 420 }}>
          <p style={{ fontWeight: 800, color: 'var(--text)', fontSize: 20, margin: '0 0 8px' }}>Oups, un pépin</p>
          <p style={{ margin: '0 0 16px' }}>Cet écran a eu un problème. Tes jeux et ton équipe sont en sécurité.</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button
              className="btn primary"
              onClick={() => {
                this.setState({ error: null });
                this.props.onHome();
              }}
            >
              Retour à l’accueil
            </button>
            <button className="btn" onClick={() => location.reload()}>
              Relancer
            </button>
          </div>
        </div>
      </div>
    );
  }
}
