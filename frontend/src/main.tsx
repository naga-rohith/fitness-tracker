import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
// Leaflet ships its own CSS; without it tiles render with wrong sizes.
import 'leaflet/dist/leaflet.css';
// react-calendar-heatmap base styles — we restyle in components/health/water-heatmap.css
import 'react-calendar-heatmap/dist/styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
