window.onerror = function (message, source, lineno, colno, error) {
  const errText = `JS Error: ${message}\nSource: ${source}\nLine: ${lineno}\nCol: ${colno}\nStack: ${error?.stack}`;
  alert(errText);
  const container = document.getElementById('root');
  if (container) {
    container.innerHTML = `<div style="padding: 20px; color: red; font-family: sans-serif; white-space: pre-wrap;"><h2>Amsam ERP Crashed</h2><p>Please report this error:</p><pre style="background: #f5f5f5; padding: 15px; border-radius: 4px; overflow-x: auto;">${errText}</pre></div>`;
  }
  return false;
};

window.addEventListener('unhandledrejection', function (event) {
  const errText = `Unhandled Rejection: ${event.reason?.message || event.reason}\nStack: ${event.reason?.stack}`;
  alert(errText);
  const container = document.getElementById('root');
  if (container) {
    container.innerHTML = `<div style="padding: 20px; color: red; font-family: sans-serif; white-space: pre-wrap;"><h2>Amsam ERP Crashed</h2><p>Please report this promise rejection:</p><pre style="background: #f5f5f5; padding: 15px; border-radius: 4px; overflow-x: auto;">${errText}</pre></div>`;
  }
});

import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { ConfigProvider } from 'antd'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#1E5FA8', // Theme primary blue
          borderRadius: 6,
        },
      }}
    >
      <App />
    </ConfigProvider>
  </React.StrictMode>,
)
