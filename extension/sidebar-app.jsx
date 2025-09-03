import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '../src/App.jsx'
import '../src/styles/index.css'

// Sidebar-specific styles - more compact layout
const sidebarStyles = `
  body {
    margin: 0 !important;
    padding: 0 !important;
  }
  
  /* Remove box-shadow from main containers for cleaner sidebar look */
  .bg-white {
    box-shadow: none !important;
  }
  
  /* Reduce padding and margins */
  .p-6 {
    padding: 12px !important;
  }
  
  .p-4 {
    padding: 8px !important;
  }
  
  .mb-4 {
    margin-bottom: 12px !important;
  }
  
  .mb-6 {
    margin-bottom: 16px !important;
  }
  
  /* Optimize button sizes */
  button {
    font-size: 14px !important;
  }
  
  /* Make tables more compact */
  .table-container table {
    font-size: 14px !important;
  }
  
  .table-container td {
    padding: 8px 12px !important;
  }
  
  /* Resize avatars for sidebar */
  .w-8.h-8 {
    width: 32px !important;
    height: 32px !important;
  }
`;

// Inject sidebar-specific styles
const styleSheet = document.createElement('style');
styleSheet.textContent = sidebarStyles;
document.head.appendChild(styleSheet);

// Error boundary component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('🚨 NextUp sidebar error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ 
          padding: '20px', 
          textAlign: 'center', 
          color: '#dc2626',
          background: '#fef2f2',
          borderRadius: '8px',
          margin: '20px'
        }}>
          <h3>⚠️ NextUp Error</h3>
          <p>Something went wrong loading the sidebar.</p>
          <details style={{ marginTop: '16px', textAlign: 'left' }}>
            <summary>Error Details</summary>
            <pre style={{ 
              fontSize: '12px', 
              background: '#fff', 
              padding: '8px', 
              borderRadius: '4px',
              marginTop: '8px'
            }}>
              {this.state.error?.toString()}
            </pre>
          </details>
          <button 
            onClick={() => window.location.reload()}
            style={{
              marginTop: '16px',
              padding: '8px 16px',
              background: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Reload Sidebar
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// App wrapper to provide speaker name resolution
function AppWithSpeakerResolver() {
  const [teamMembers, setTeamMembers] = React.useState([]);
  
  // Global function to get speaker name by ID
  React.useEffect(() => {
    window.nextupGetSpeakerName = (speakerId) => {
      const member = teamMembers.find(m => m.id === speakerId);
      return member ? member.name : null;
    };
    
    return () => {
      delete window.nextupGetSpeakerName;
    };
  }, [teamMembers]);
  
  // Listen for team data updates
  React.useEffect(() => {
    const handleStorageChange = () => {
      try {
        const savedTeam = localStorage.getItem('team-members');
        if (savedTeam) {
          setTeamMembers(JSON.parse(savedTeam));
        }
      } catch (error) {
        console.error('Error loading team data:', error);
      }
    };
    
    // Initial load
    handleStorageChange();
    
    // Listen for changes
    window.addEventListener('storage', handleStorageChange);
    
    // Poll for changes (in case storage events don't fire)
    const interval = setInterval(handleStorageChange, 1000);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, []);
  
  return <App />;
}

// Initialize React app with error handling
console.log('🎯 Initializing NextUp sidebar React app...');

const root = document.getElementById('nextup-root');
if (root) {
  try {
    ReactDOM.createRoot(root).render(
      <React.StrictMode>
        <ErrorBoundary>
          <AppWithSpeakerResolver />
        </ErrorBoundary>
      </React.StrictMode>
    );
    console.log('✅ NextUp React app initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize React app:', error);
    root.innerHTML = `
      <div style="padding: 20px; text-align: center; color: #dc2626;">
        <h3>⚠️ Initialization Error</h3>
        <p>Failed to load NextUp sidebar.</p>
        <pre style="font-size: 12px; background: #f3f4f6; padding: 8px; border-radius: 4px; margin-top: 16px;">
          ${error.toString()}
        </pre>
      </div>
    `;
  }
} else {
  console.error('❌ nextup-root element not found in sidebar');
}