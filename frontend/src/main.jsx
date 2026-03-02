/**
 * main.jsx — React entry point
 *
 * This is the first file React runs.
 * It finds the <div id="root"> in index.html and hands it to React.
 * After this, React controls everything inside that div.
 *
 * StrictMode: a development helper that warns about bad patterns.
 * It renders things twice in dev to catch bugs — harmless in production.
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles/app.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);