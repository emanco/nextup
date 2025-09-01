import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '../src/App.jsx'
import '../src/styles/index.css'

// Extension-specific initialization
if (typeof chrome !== 'undefined' && chrome.storage) {
  // Extension environment - chrome.storage will be handled by storage adapter
  console.log('Running in Chrome Extension environment')
} else {
  // Fallback for development
  console.log('Running in development environment')
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)