import React from 'react';
import ReactDOM from 'react-dom/client';
import { domAnimation, LazyMotion } from 'framer-motion';
import App from './App.jsx';
import MagneticInteractions from './components/ui/MagneticInteractions.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LazyMotion features={domAnimation}>
      <MagneticInteractions />
      <App />
    </LazyMotion>
  </React.StrictMode>
);
