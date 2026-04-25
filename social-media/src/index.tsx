import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import reportWebVitals from './reportWebVitals';
import { ToastProvider } from './context/ToastContext';
import { initMongoSync } from './services/appDataSync';

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element #root not found");
const root = ReactDOM.createRoot(rootEl);

initMongoSync()
  .catch(() => undefined)
  .finally(() => {
    void import('./App').then(({ default: App }) => {
      root.render(
        <ToastProvider>
          <App />
        </ToastProvider>,
      );
    });
  });

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
