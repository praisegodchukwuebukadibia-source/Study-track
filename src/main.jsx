import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

class AppErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Scholars Track failed to render:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: 'linear-gradient(135deg,#f4f5ff,#fff8eb)', fontFamily: 'system-ui,sans-serif', color: '#203149' }}>
          <section style={{ maxWidth: 520, padding: 32, border: '1px solid #e6e8f0', borderRadius: 20, background: '#fff', boxShadow: '0 18px 60px #20314918' }}>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 2, color: '#6755b5' }}>SCHOLARS TRACK</div>
            <h1 style={{ margin: '12px 0 8px', fontSize: 28 }}>The page hit a snag.</h1>
            <p style={{ color: '#68778a', lineHeight: 1.7 }}>Try reloading the website. If it keeps happening, check the latest deploy log in Netlify for a startup error.</p>
            <button onClick={() => window.location.reload()} style={{ border: 0, borderRadius: 8, padding: '12px 16px', background: '#264f7b', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Reload Scholars Track</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </React.StrictMode>,
);
