// Content script for NextUp Chrome Extension
// This script runs on all web pages and injects the sidebar

(function() {
  'use strict';
  
  console.log('🚀 NextUp content script loaded on:', window.location.href);
  
  let sidebarContainer = null;
  let sidebarVisible = false;
  let shadowRoot = null;

  // Create and inject the sidebar
  async function createSidebar() {
    console.log('📋 Creating NextUp sidebar...');
    if (sidebarContainer) {
      console.log('⚠️ Sidebar already exists');
      return;
    }
    
    // Fetch CSS content to inline it
    let cssContent = '';
    try {
      const cssResponse = await fetch(chrome.runtime.getURL('sidebar-app.css'));
      cssContent = await cssResponse.text();
      console.log('✅ Loaded CSS content:', cssContent.length, 'characters');
    } catch (error) {
      console.error('❌ Failed to load CSS:', error);
    }

    // Create container with shadow DOM for style isolation
    sidebarContainer = document.createElement('div');
    sidebarContainer.id = 'nextup-sidebar-container';
    sidebarContainer.style.cssText = `
      position: fixed !important;
      top: 0 !important;
      right: -400px !important;
      width: 400px !important;
      height: 100vh !important;
      z-index: 2147483647 !important;
      transition: right 0.3s ease-in-out !important;
      box-shadow: -2px 0 10px rgba(0,0,0,0.1) !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    `;

    // Create shadow DOM for style isolation
    shadowRoot = sidebarContainer.attachShadow({ mode: 'closed' });
    
    // Create iframe to host the React app
    const iframe = document.createElement('iframe');
    iframe.id = 'nextup-sidebar-iframe';
    iframe.style.cssText = `
      width: 100% !important;
      height: 100% !important;
      border: none !important;
      background: white !important;
    `;
    
    // Create iframe source URL instead of srcdoc to avoid chrome.runtime issues
    console.log('🎨 Creating iframe with inline styles...');
    const sidebarHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>NextUp Sidebar</title>
        <style>
          /* Reset and base styles */
          * { box-sizing: border-box; }
          html, body { margin: 0; padding: 0; height: 100%; }
          
          /* Inline Tailwind CSS */
          ${cssContent}
        </style>
        <style>
          body {
            margin: 0;
            padding: 16px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: #f8fafc;
            height: 100vh;
            box-sizing: border-box;
            overflow-y: auto;
          }
          
          .sidebar-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 12px;
            padding: 6px 8px;
            border-bottom: 1px solid #e2e8f0;
          }
          
          .sidebar-title {
            font-size: 14px;
            font-weight: 600;
            color: #1e293b;
            margin: 0;
          }
          
          .close-btn {
            background: #f1f5f9;
            border: none;
            border-radius: 4px;
            padding: 4px 6px;
            cursor: pointer;
            color: #64748b;
            transition: all 0.2s;
            font-size: 12px;
            line-height: 1;
          }
          
          .close-btn:hover {
            background: #e2e8f0;
            color: #334155;
          }
          
          #nextup-root {
            height: calc(100vh - 60px);
          }
        </style>
      </head>
      <body>
        <div class="sidebar-header">
          <h2 class="sidebar-title">NextUp - Daily Standup</h2>
          <button class="close-btn" onclick="parent.postMessage({action: 'closeSidebar'}, '*')">✕</button>
        </div>
        <div id="nextup-root">
          <div style="text-align: center; padding: 40px; color: #64748b;">
            <div style="font-size: 16px; margin-bottom: 8px;">🚀 Loading NextUp...</div>
            <div style="font-size: 14px;">Daily standup tool initializing</div>
          </div>
        </div>
        
        <script type="module" src="${chrome.runtime.getURL('sidebar-app.js')}"></script>
      </body>
      </html>
    `;
    
    const blob = new Blob([sidebarHtml], { type: 'text/html' });
    iframe.src = URL.createObjectURL(blob);
    console.log('📄 Created iframe with blob URL');

    shadowRoot.appendChild(iframe);
    document.body.appendChild(sidebarContainer);

    // Listen for messages from iframe
    window.addEventListener('message', (event) => {
      if (event.data.action === 'closeSidebar') {
        hideSidebar();
      }
    });
  }

  function detectCollisions() {
    // Check for common sidebar/fixed elements that might collide
    const potentialCollisions = [
      'aside', '[role="complementary"]', '.sidebar', '#sidebar',
      '.nav-sidebar', '.side-nav', '.side-panel', '.drawer',
      '[style*="position: fixed"][style*="right"]'
    ];
    
    let hasCollision = false;
    potentialCollisions.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(el => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        
        // Check if element is on the right side and might collide
        if ((rect.right > window.innerWidth - 450) && 
            (style.position === 'fixed' || style.position === 'sticky')) {
          hasCollision = true;
        }
      });
    });
    
    return hasCollision;
  }

  async function showSidebar() {
    console.log('👁️ Showing NextUp sidebar...');
    if (!sidebarContainer) await createSidebar();
    
    // Check for collisions and adjust if necessary
    const hasCollision = detectCollisions();
    const sidebarWidth = hasCollision ? 320 : 400;
    console.log('📏 Sidebar width:', sidebarWidth, 'px (collision detected:', hasCollision, ')');
    
    sidebarContainer.style.width = sidebarWidth + 'px';
    sidebarContainer.style.right = '0px';
    sidebarContainer.classList.add('visible');
    sidebarVisible = true;
    
    // Add body class and padding to prevent content overlap
    document.body.classList.add('nextup-sidebar-open');
    document.body.classList.add('nextup-sidebar-transitioning');
    document.body.style.marginRight = sidebarWidth + 'px';
    document.body.style.transition = 'margin-right 0.3s ease-in-out';
    
    // Remove transition class after animation
    setTimeout(() => {
      document.body.classList.remove('nextup-sidebar-transitioning');
    }, 300);
    
    // Notify background script
    chrome.runtime.sendMessage({
      action: 'sidebarToggled',
      visible: true
    });
  }

  function hideSidebar() {
    if (!sidebarContainer) return;
    
    sidebarContainer.style.right = '-' + sidebarContainer.style.width;
    sidebarContainer.classList.remove('visible');
    sidebarVisible = false;
    
    // Remove body classes and padding
    document.body.classList.remove('nextup-sidebar-open');
    document.body.classList.add('nextup-sidebar-transitioning');
    document.body.style.marginRight = '0px';
    
    // Remove transition class after animation
    setTimeout(() => {
      document.body.classList.remove('nextup-sidebar-transitioning');
    }, 300);
    
    // Notify background script
    chrome.runtime.sendMessage({
      action: 'sidebarToggled',
      visible: false
    });
  }

  async function toggleSidebar() {
    console.log('🔄 Toggling NextUp sidebar. Currently visible:', sidebarVisible);
    if (sidebarVisible) {
      hideSidebar();
    } else {
      await showSidebar();
    }
  }

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('📨 Received message from background:', request);
    if (request.action === 'toggleSidebar') {
      // Handle async toggle
      toggleSidebar().then(() => {
        sendResponse({ success: true });
      }).catch(error => {
        console.error('❌ Toggle sidebar error:', error);
        sendResponse({ success: false, error: error.message });
      });
      return true; // Keep message channel open for async response
    }
  });
  
  // Make functions available for debugging
  window.nextupContentScript = {
    createSidebar,
    showSidebar,
    hideSidebar,
    toggleSidebar,
    sidebarVisible: () => sidebarVisible
  };
  
  console.log('✅ NextUp content script initialization complete');

  // Auto-hide sidebar when clicking outside (optional)
  document.addEventListener('click', (event) => {
    if (sidebarVisible && sidebarContainer && !sidebarContainer.contains(event.target)) {
      // Uncomment to enable click-outside-to-close
      // hideSidebar();
    }
  });

  // Handle page navigation - preserve sidebar state
  let currentUrl = window.location.href;
  const observer = new MutationObserver(() => {
    if (window.location.href !== currentUrl) {
      currentUrl = window.location.href;
      // Page changed, could re-initialize if needed
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

})();