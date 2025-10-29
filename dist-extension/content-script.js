// Content script for NextUp Chrome Extension
// This script runs on all web pages and injects the sidebar

(function() {
  'use strict';
  
  console.log('🚀 NextUp content script loaded on:', window.location.href);
  
  // Set up early debugging flag
  window.nextupContentScriptLoaded = true;
  
  // Simple debug function available immediately
  window.nextupDebug = function() {
    console.log('🔍 NextUp Debug Info:');
    console.log('Content script loaded:', !!window.nextupContentScriptLoaded);
    console.log('Functions available:', !!window.nextupContentScript);
    console.log('Current URL:', window.location.href);
    console.log('JIRA elements found:');
    console.log('  .ghx-issue:', document.querySelectorAll('.ghx-issue').length);
    console.log('  [data-testid*="issue"]:', document.querySelectorAll('[data-testid*="issue"]').length);
    console.log('  [data-issue-key]:', document.querySelectorAll('[data-issue-key]').length);
    console.log('  img[src*="avatar"]:', document.querySelectorAll('img[src*="avatar"]').length);
    
    // Try to find any card-like elements
    const cardSelectors = ['div[class*="card"]', 'div[class*="issue"]', 'article'];
    cardSelectors.forEach(selector => {
      const count = document.querySelectorAll(selector).length;
      if (count > 0) {
        console.log(`  ${selector}:`, count);
      }
    });
  };
  
  let sidebarContainer = null;
  let sidebarVisible = false;
  let shadowRoot = null;
  let isJiraPage = false;
  
  // Performance optimization: Cache assignee mappings
  let assigneeMapCache = new Map();
  let assigneeMapCacheTime = 0;
  let currentFilteredAssignee = null;

  // Detect if current page is a JIRA board (Scrum/Kanban)
  function detectJiraPage() {
    const url = window.location.href.toLowerCase();
    const hostname = window.location.hostname.toLowerCase();
    
    // Check for JIRA board-specific URL patterns
    const jiraBoardPatterns = [
      /\/boards\/\d+/,                    // Board ID in URL
      /\/secure\/rapidboard\.jspa/,       // Classic board view
      /\/software\/c\/projects\/[^\/]+\/boards\/\d+/, // Modern Atlassian board
      /\/jira\/software\/c\/[^\/]+\/boards\/\d+/,     // Atlassian Cloud software
      /\/projects\/[^\/]+\/boards\/\d+/,  // Project board view
      /boardid=\d+/,                      // Board ID parameter
      /selectedissue=[a-z]+-\d+/          // Issue selected on board
    ];
    
    // Check for board-specific DOM elements
    const jiraBoardSelectors = [
      '[data-testid="platform-board-kit.ui.board.scroll.board-scroll"]', // Modern board
      '#ghx-pool',                        // Classic board pool
      '.ghx-swimlane',                    // Swimlanes
      '.ghx-column',                      // Board columns  
      '[data-testid*="board"]',           // Board test IDs
      '.aui-page-panel[data-module="jira.agile.board"]', // Board module
      '.js-board',                        // Board JavaScript class
      '[data-test-id*="board"]',          // Board data test IDs
      '.ghx-backlog',                     // Backlog view
      '.ghx-sprint-group'                 // Sprint groups
    ];
    
    // Only detect if we have JIRA base + board-specific indicators
    const hasAtlassianBase = hostname.includes('atlassian.net') || 
                           hostname.includes('jira') ||
                           document.querySelector('[data-jira-version]') ||
                           document.querySelector('meta[name="ajs-app-name"][content*="jira"]');
    
    // URL pattern check for boards
    const hasBoardPattern = jiraBoardPatterns.some(pattern => pattern.test(url));
    
    // DOM element check for boards
    const hasBoardElements = jiraBoardSelectors.some(selector => document.querySelector(selector));
    
    // Additional context clues for boards
    const hasSprintInfo = document.querySelector('[data-testid*="sprint"]') || 
                         document.querySelector('.ghx-sprint') ||
                         url.includes('sprint');
    
    const hasBacklogInfo = url.includes('backlog') || 
                          document.querySelector('[data-testid*="backlog"]');
    
    // Only detect as JIRA board if we have base JIRA + board-specific features
    const detected = hasAtlassianBase && (hasBoardPattern || hasBoardElements || hasSprintInfo || hasBacklogInfo);
    
    if (detected && !isJiraPage) {
      console.log('🎯 JIRA Board detected!', { 
        url, 
        hostname, 
        hasAtlassianBase,
        hasBoardPattern, 
        hasBoardElements, 
        hasSprintInfo, 
        hasBacklogInfo 
      });
      
      // Inject CSS to hide dropdowns when JIRA is detected
      addJiraFilteringStyles();
    } else if (!detected && isJiraPage) {
      console.log('❌ No longer on JIRA Board');
    }
    
    isJiraPage = detected;
    return detected;
  }

  // Create and inject the sidebar
  async function createSidebar() {
    console.log('📋 Creating NextUp sidebar...');
    if (sidebarContainer) {
      console.log('⚠️ Sidebar already exists');
      return;
    }
    
    // Detect JIRA before creating sidebar
    detectJiraPage();
    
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
            position: sticky;
            top: 0;
            display: flex;
            align-items: center;
            justify-content: space-between;
            height: 48px;
            margin-bottom: 0;
            padding: 0 16px;
            border-bottom: 1px solid #e2e8f0;
            box-sizing: border-box;
            background: #f8fafc;
            z-index: 1001;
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
            padding-bottom: 16px;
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
        <script>
          // Update JIRA status from parent window (UI removed, keeping logging for debugging)
          window.addEventListener('message', (event) => {
            console.log('📨 Iframe received message:', event.data);
            if (event.data.action === 'updateJiraStatus') {
              console.log('🎯 JIRA status update (UI removed):', 'isJira:', event.data.isJira);
              if (event.data.isJira) {
                console.log('✅ JIRA board detected');
              } else {
                console.log('❌ Not on JIRA board');
              }
            }
          });
          
          // Debug: JIRA status element removed, logging only
          document.addEventListener('DOMContentLoaded', () => {
            console.log('🔍 JIRA status UI removed, using console logging for debugging');
          });
          
          // Handle speaker name resolution requests from content script
          window.addEventListener('message', (event) => {
            if (event.data.action === 'getSpeakerName') {
              // Access React context to get speaker name
              const speakerId = event.data.speakerId;
              const messageId = event.data.messageId;
              
              // Wait for React app to be ready and get speaker name
              setTimeout(() => {
                try {
                  // Try to get speaker name from the DOM or React app
                  const speakerName = window.nextupGetSpeakerName ? window.nextupGetSpeakerName(speakerId) : null;
                  
                  parent.postMessage({
                    action: 'speakerNameResponse',
                    messageId: messageId,
                    speakerName: speakerName
                  }, '*');
                } catch (error) {
                  console.error('Error resolving speaker name:', error);
                  parent.postMessage({
                    action: 'speakerNameResponse',
                    messageId: messageId,
                    speakerName: null
                  }, '*');
                }
              }, 100);
            }
          });
        </script>
      </body>
      </html>
    `;
    
    const blob = new Blob([sidebarHtml], { type: 'text/html' });
    iframe.src = URL.createObjectURL(blob);
    console.log('📄 Created iframe with blob URL');

    shadowRoot.appendChild(iframe);
    document.body.appendChild(sidebarContainer);

    // Wait for iframe to load before updating JIRA status
    iframe.onload = () => {
      console.log('📄 Iframe loaded, updating JIRA status:', isJiraPage);
      setTimeout(() => updateJiraStatus(), 100); // Small delay to ensure iframe is ready
    };

    // Listen for messages from iframe
    window.addEventListener('message', (event) => {
      if (event.data.action === 'closeSidebar') {
        hideSidebar();
      } else if (event.data.action === 'speakerChanged') {
        // Handle current speaker change for JIRA filtering
        console.log('👤 Speaker changed:', event.data.speakerId);
        if (isJiraPage) {
          if (event.data.speakerId) {
            // Resolve speaker ID to name and then filter
            resolveSpeakerName(event.data.speakerId).then(async (speakerName) => {
              if (speakerName && speakerName.trim()) {
                console.log('🎯 Resolved speaker name:', speakerName);
                await filterJiraBoardBySpeaker(speakerName);
              } else {
                console.log('⚠️ Could not resolve speaker name for ID:', event.data.speakerId);
                clearJiraFiltering();
              }
            });
          } else {
            // No current speaker (speaker completed or session ended) - clear filtering
            console.log('🧹 No current speaker, clearing JIRA filtering');
            clearJiraFiltering();
          }
        }
      } else if (event.data.action === 'sessionEnded') {
        // Clear filtering when session ends
        console.log('🏁 Session ended, clearing JIRA filtering');
        clearJiraFiltering();
      }
    });
  }

  // Viewport and layout calculation utilities
  function getViewportDimensions() {
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      documentWidth: document.documentElement.clientWidth,
      documentHeight: document.documentElement.clientHeight,
      bodyWidth: document.body.clientWidth,
      bodyHeight: document.body.clientHeight
    };
  }

  function calculateOptimalSidebarWidth(hasCollision = false) {
    const viewport = getViewportDimensions();
    const baseWidth = hasCollision ? 320 : 400;
    
    // Ensure sidebar doesn't take more than 40% of viewport on smaller screens
    const maxAllowedWidth = Math.floor(viewport.width * 0.4);
    const optimalWidth = Math.min(baseWidth, maxAllowedWidth);
    
    // Minimum width constraint
    const minWidth = 280;
    return Math.max(optimalWidth, minWidth);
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

  // Calculate adjusted content width when sidebar is open
  function getAdjustedContentWidth() {
    if (!sidebarVisible || !sidebarContainer) {
      return window.innerWidth; // Full width when sidebar is closed
    }
    
    const sidebarWidth = sidebarContainer.getBoundingClientRect().width || 400;
    const adjustedWidth = window.innerWidth - sidebarWidth;
    
    console.log('📐 Calculated adjusted content width:', {
      windowWidth: window.innerWidth,
      sidebarWidth: sidebarWidth,
      adjustedWidth: adjustedWidth
    });
    
    return adjustedWidth;
  }

  // Apply modal width fix to a specific element
  function applyModalWidthFix(element, adjustedWidth = null) {
    if (!element) return false;
    
    // Use provided width or calculate current adjusted width
    const targetWidth = adjustedWidth || getAdjustedContentWidth();
    
    // Check if this is specifically the modal blanket/backdrop container
    const isModalBlanket = element.matches('[data-testid="issue.views.issue-details.issue-modal.modal-dialog--blanket"]') ||
                          element.matches('[role="presentation"][data-testid*="modal"][data-testid*="blanket"]');
    
    if (isModalBlanket && sidebarVisible) {
      console.log('🎭 Applying modal width fix to blanket:', {
        element: element.getAttribute('data-testid') || element.className,
        targetWidth: targetWidth,
        currentWidth: element.style.width,
        currentMaxWidth: element.style.maxWidth
      });
      
      // Store original styles if not already stored
      if (!element.hasAttribute('data-nextup-original-style')) {
        element.setAttribute('data-nextup-original-style', element.style.cssText || '');
      }
      
      // Apply the width fix
      element.style.transition = 'max-width 0.3s ease-in-out, width 0.3s ease-in-out';
      element.style.width = targetWidth + 'px';
      element.style.maxWidth = targetWidth + 'px';
      element.style.left = '0px';
      element.style.right = 'auto';
      element.style.overflowX = 'hidden';
      
      return true;
    }
    
    return false;
  }

  // Handle new modal elements that appear in the DOM
  function handleNewModalElements(addedNodes) {
    if (!sidebarVisible || !addedNodes) return;
    
    const adjustedWidth = getAdjustedContentWidth();
    let modalCount = 0;
    
    addedNodes.forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        // Check if the node itself is a modal blanket
        if (applyModalWidthFix(node, adjustedWidth)) {
          modalCount++;
        }
        
        // Check for modal blanket elements within the added node (more specific)
        const modalBlankets = node.querySelectorAll ? node.querySelectorAll(
          '[data-testid="issue.views.issue-details.issue-modal.modal-dialog--blanket"], [role="presentation"][data-testid*="modal"][data-testid*="blanket"]'
        ) : [];
        
        modalBlankets.forEach(modalBlanket => {
          if (applyModalWidthFix(modalBlanket, adjustedWidth)) {
            modalCount++;
          }
        });
      }
    });
    
    if (modalCount > 0) {
      console.log(`✅ Applied width fix to ${modalCount} new modal blanket(s)`);
    }
  }

  // Handle window resize events to adjust sidebar and content accordingly
  function handleWindowResize() {
    if (sidebarVisible && sidebarContainer) {
      console.log('🔄 Window resized, adjusting sidebar layout...');
      
      // Recalculate dimensions
      const hasCollision = detectCollisions();
      const newSidebarWidth = calculateOptimalSidebarWidth(hasCollision);
      const newAdjustedContentWidth = getAdjustedContentWidth();
      
      // Update sidebar width
      sidebarContainer.style.width = newSidebarWidth + 'px';
      
      // Update content adjustments
      document.body.style.marginRight = newSidebarWidth + 'px';
      document.body.style.maxWidth = newAdjustedContentWidth + 'px';
      document.documentElement.style.width = newAdjustedContentWidth + 'px';
      
      // Update layout containers using new utility function
      const elementsWithOriginalStyles = document.querySelectorAll('[data-nextup-original-style]');
      elementsWithOriginalStyles.forEach(element => {
        element.style.maxWidth = newAdjustedContentWidth + 'px';
        
        // Apply modal width fix using new utility
        applyModalWidthFix(element, newAdjustedContentWidth);
      });
      
      console.log('📐 Layout adjusted for new window size:', {
        windowWidth: window.innerWidth,
        sidebarWidth: newSidebarWidth,
        contentWidth: newAdjustedContentWidth
      });
    }
  }

  // Update JIRA status in sidebar
  function updateJiraStatus() {
    if (!sidebarContainer) {
      console.log('⚠️ No sidebar container for JIRA status update');
      return;
    }
    
    const iframe = shadowRoot.querySelector('iframe');
    if (iframe && iframe.contentWindow) {
      console.log('📤 Sending JIRA status to iframe:', isJiraPage);
      iframe.contentWindow.postMessage({
        action: 'updateJiraStatus',
        isJira: isJiraPage
      }, '*');
    } else {
      console.log('⚠️ Iframe not ready for JIRA status update');
    }
  }

  // Re-detect JIRA on page changes (for SPAs)
  function recheckJiraStatus() {
    const wasJira = isJiraPage;
    detectJiraPage();
    
    if (wasJira !== isJiraPage) {
      console.log('🔄 JIRA status changed:', wasJira, '->', isJiraPage);
      updateJiraStatus();
      
      // If we switched to a JIRA page, preload assignee mapping for faster filtering
      if (isJiraPage && !wasJira) {
        setTimeout(() => preloadAssigneeMapping(), 1000); // Faster preload start
      }
    }
  }
  
  // Preload assignee mapping for instant filtering performance
  async function preloadAssigneeMapping() {
    if (!isJiraPage) return;
    
    console.log('🚀 Preloading assignee mapping for instant filtering...');
    try {
      await buildAssigneeMapping(false); // Force fresh build
      console.log('✅ Assignee mapping preloaded - filtering will be INSTANT');
    } catch (error) {
      console.log('⚠️ Failed to preload assignee mapping:', error);
    }
  }

  async function showSidebar() {
    console.log('👁️ Showing NextUp sidebar...');
    if (!sidebarContainer) await createSidebar();
    
    // Check for collisions and calculate optimal sidebar width
    const hasCollision = detectCollisions();
    const calculatedWidth = calculateOptimalSidebarWidth(hasCollision);
    console.log('📏 Calculated sidebar width:', calculatedWidth, 'px (collision detected:', hasCollision, ')');
    
    sidebarContainer.style.width = calculatedWidth + 'px';
    sidebarContainer.style.right = '0px';
    sidebarContainer.classList.add('visible');
    sidebarVisible = true;
    
    // Get the actual applied width from the DOM to ensure accuracy
    const actualSidebarWidth = sidebarContainer.getBoundingClientRect().width;
    console.log('📐 Actual sidebar width from DOM:', actualSidebarWidth, 'px');
    
    // Enhanced viewport and content resizing using utility function
    const adjustedContentWidth = getAdjustedContentWidth();
    
    console.log('🔍 Width calculation debug:', {
      viewportWidth: window.innerWidth,
      calculatedSidebarWidth: calculatedWidth,
      actualSidebarWidth: actualSidebarWidth,
      adjustedContentWidth: adjustedContentWidth
    });
    
    // Add body class and comprehensive layout adjustments
    document.body.classList.add('nextup-sidebar-open');
    document.body.classList.add('nextup-sidebar-transitioning');
    
    // Apply viewport and content adjustments using actual sidebar width
    document.body.style.marginRight = actualSidebarWidth + 'px';
    document.body.style.transition = 'margin-right 0.3s ease-in-out, max-width 0.3s ease-in-out';
    document.body.style.maxWidth = adjustedContentWidth + 'px';
    
    // Adjust document root for better viewport handling
    document.documentElement.style.transition = 'width 0.3s ease-in-out';
    document.documentElement.style.width = adjustedContentWidth + 'px';
    
    // Target common layout containers for better compatibility
    const layoutContainers = [
      'main', '#main', '.main', '.main-content', '#content', '.content',
      '.container', '.wrapper', '.page-wrapper', '[role="main"]', 
      '[data-testid="issue.views.issue-details.issue-modal.modal-dialog--blanket"]'
    ];
    
    layoutContainers.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        if (element && !element.hasAttribute('data-nextup-original-style')) {
          // Store original styles for restoration
          element.setAttribute('data-nextup-original-style', element.style.cssText || '');
          element.style.transition = 'max-width 0.3s ease-in-out, width 0.3s ease-in-out';
          element.style.maxWidth = adjustedContentWidth + 'px';
          
          // Apply modal width fix using new utility
          applyModalWidthFix(element, adjustedContentWidth);
          
          // Prevent horizontal overflow
          if (!element.style.overflowX) {
            element.style.overflowX = 'hidden';
          }
        }
      });
    });
    
    // Add meta viewport adjustment for better mobile handling
    let viewportMeta = document.querySelector('meta[name="viewport"]');
    if (viewportMeta) {
      viewportMeta.setAttribute('data-nextup-original-content', viewportMeta.content);
      const currentContent = viewportMeta.content;
      const hasWidth = currentContent.includes('width=');
      if (!hasWidth) {
        viewportMeta.content = currentContent + ', width=' + adjustedContentWidth;
      }
    }
    
    console.log('📐 Viewport adjusted:', {
      originalWidth: viewport.width,
      sidebarWidth: actualSidebarWidth,
      adjustedContentWidth: adjustedContentWidth
    });
    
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
    
    // Restore viewport and content layout
    document.body.classList.remove('nextup-sidebar-open');
    document.body.classList.add('nextup-sidebar-transitioning');
    
    // Reset body styles
    document.body.style.marginRight = '0px';
    document.body.style.maxWidth = '';
    document.body.style.transition = 'margin-right 0.3s ease-in-out, max-width 0.3s ease-in-out';
    
    // Reset document root styles
    document.documentElement.style.width = '';
    document.documentElement.style.transition = 'width 0.3s ease-in-out';
    
    // Restore layout containers to original state
    const elementsWithOriginalStyles = document.querySelectorAll('[data-nextup-original-style]');
    elementsWithOriginalStyles.forEach(element => {
      const originalStyle = element.getAttribute('data-nextup-original-style');
      element.style.cssText = originalStyle;
      element.removeAttribute('data-nextup-original-style');
    });
    
    // Restore meta viewport if it was modified
    let viewportMeta = document.querySelector('meta[name="viewport"][data-nextup-original-content]');
    if (viewportMeta) {
      const originalContent = viewportMeta.getAttribute('data-nextup-original-content');
      viewportMeta.content = originalContent;
      viewportMeta.removeAttribute('data-nextup-original-content');
    }
    
    console.log('📐 Viewport restored to original state');
    
    // Remove transition class after animation and clean up styles
    setTimeout(() => {
      document.body.classList.remove('nextup-sidebar-transitioning');
      
      // Clean up transition styles after animation completes
      document.body.style.transition = '';
      document.documentElement.style.transition = '';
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
  
  // Resolve speaker ID to name by asking the sidebar
  function resolveSpeakerName(speakerId) {
    return new Promise((resolve) => {
      if (!speakerId || !sidebarContainer) {
        resolve(null);
        return;
      }
      
      const iframe = shadowRoot.querySelector('iframe');
      if (iframe && iframe.contentWindow) {
        // Request speaker name from sidebar
        const messageId = Math.random().toString(36).substr(2, 9);
        
        const handleResponse = (event) => {
          if (event.data.action === 'speakerNameResponse' && event.data.messageId === messageId) {
            window.removeEventListener('message', handleResponse);
            resolve(event.data.speakerName);
          }
        };
        
        window.addEventListener('message', handleResponse);
        
        iframe.contentWindow.postMessage({
          action: 'getSpeakerName',
          speakerId: speakerId,
          messageId: messageId
        }, '*');
        
        // Timeout after 1 second
        setTimeout(() => {
          window.removeEventListener('message', handleResponse);
          resolve(null);
        }, 1000);
      } else {
        resolve(null);
      }
    });
  }

  // Debug function to explore JIRA DOM structure
  function debugJiraStructure() {
    console.log('🔍 JIRA Board Debug Information:');
    console.log('Current URL:', window.location.href);
    console.log('Is JIRA Page:', isJiraPage);
    
    // Look for any card-like elements
    const cardSelectors = ['div[class*="card"]', 'div[class*="issue"]', 'div[class*="ticket"]', 'article', '[role="article"]'];
    cardSelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        console.log(`Found ${elements.length} elements with selector: ${selector}`);
        elements.forEach((el, i) => {
          if (i < 3) { // Show first 3
            console.log(`  Element ${i}:`, el.className, el.getAttribute('data-testid'), el.innerHTML.substring(0, 100));
          }
        });
      }
    });
    
    // Look for avatar elements
    const avatarSelectors = ['img[src*="avatar"]', '[class*="avatar"]', 'img[alt]'];
    avatarSelectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        console.log(`Found ${elements.length} avatars with selector: ${selector}`);
        elements.forEach((el, i) => {
          if (i < 5) { // Show first 5
            console.log(`  Avatar ${i}:`, {
              src: el.src,
              alt: el.alt,
              title: el.title,
              className: el.className
            });
          }
        });
      }
    });
  }

  // Make functions available for debugging
  window.nextupContentScript = {
    createSidebar,
    showSidebar,
    hideSidebar,  
    toggleSidebar,
    sidebarVisible: () => sidebarVisible,
    filterJiraBoardBySpeaker,
    clearJiraFiltering,
    findJiraIssues,
    debugJiraStructure,
    extractAssigneeName,
    hideAssigneeDropdowns,
    restoreAssigneeDropdowns,
    // New modal width fix utilities
    getAdjustedContentWidth,
    applyModalWidthFix,
    handleNewModalElements
  };
  
  // JIRA Board Filtering Functions
  
  // Extract assignee name from your specific JIRA DOM structure
  function extractAssigneeName(issueElement) {
    console.log('🔍 Extracting assignee from element:', issueElement);
    
    // Your JIRA has assignee names in hidden spans like: <span id=":rmn:" hidden="">Assignee: Marius Bodron</span>
    const hiddenAssigneeSpans = issueElement.querySelectorAll('span[hidden]');
    
    for (const span of hiddenAssigneeSpans) {
      const text = span.textContent?.trim();
      console.log(`  Found hidden span with text: "${text}"`);
      
      if (text && text.startsWith('Assignee:')) {
        const cleanName = text.replace('Assignee:', '').trim();
        console.log(`  ✅ Extracted assignee name: "${cleanName}"`);
        return cleanName;
      }
    }
    
    // Fallback: try aria-labelledby references
    const avatarElements = issueElement.querySelectorAll('[aria-labelledby]');
    for (const avatar of avatarElements) {
      const labelId = avatar.getAttribute('aria-labelledby');
      if (labelId) {
        const labelElement = issueElement.querySelector(`#${CSS.escape(labelId)}`);
        if (labelElement) {
          const text = labelElement.textContent?.trim();
          console.log(`  Found aria-label text: "${text}"`);
          
          if (text && text.startsWith('Assignee:')) {
            const cleanName = text.replace('Assignee:', '').trim();
            console.log(`  ✅ Extracted assignee name via aria-label: "${cleanName}"`);
            return cleanName;
          }
        }
      }
    }
    
    // Additional fallback: look for assignee button test IDs
    const assigneeButtons = issueElement.querySelectorAll('[data-testid*="assignee"]');
    for (const button of assigneeButtons) {
      // Check for any hidden spans within the assignee area
      const spans = button.querySelectorAll('span[hidden]');
      for (const span of spans) {
        const text = span.textContent?.trim();
        if (text && text.startsWith('Assignee:')) {
          const cleanName = text.replace('Assignee:', '').trim();
          console.log(`  ✅ Extracted assignee name from button area: "${cleanName}"`);
          return cleanName;
        }
      }
    }
    
    console.log('  ❌ No assignee found for this element');
    return null;
  }
  
  // Find all issue elements on the JIRA board
  function findJiraIssues() {
    const issueSelectors = [
      // Modern JIRA (based on your DOM)
      '[data-testid="platform-board-kit.ui.card.card"]',
      '[id^="card-"]', // Cards with ID starting with "card-"
      // Fallback selectors
      '[data-testid*="issue"]',
      '[data-testid*="board-card"]',
      // Classic JIRA
      '.ghx-issue',
      '.ghx-issue-content',
      // Generic patterns
      '[data-issue-key]',
      '.issue-container'
    ];
    
    console.log('🔍 Searching for JIRA issues...');
    
    const issues = [];
    for (const selector of issueSelectors) {
      const elements = document.querySelectorAll(selector);
      console.log(`  Selector "${selector}": found ${elements.length} elements`);
      
      elements.forEach((element, index) => {
        const assignee = extractAssigneeName(element);
        
        // Extract issue key from your DOM structure
        let issueKey = null;
        
        // Method 1: From element ID (e.g., id="card-CASH-394")
        const cardId = element.getAttribute('id');
        if (cardId && cardId.startsWith('card-')) {
          issueKey = cardId.replace('card-', '');
        }
        
        // Method 2: From data attributes
        if (!issueKey) {
          issueKey = element.getAttribute('data-issue-key') || 
                    element.getAttribute('data-issue-id');
        }
        
        // Method 3: From link href (e.g., href="/browse/CASH-394")
        if (!issueKey) {
          const link = element.querySelector('a[href*="/browse/"]');
          if (link) {
            const href = link.getAttribute('href');
            const match = href.match(/\/browse\/([A-Z]+-\d+)/);
            if (match) {
              issueKey = match[1];
            }
          }
        }
        
        // Method 4: Text content search
        if (!issueKey) {
          issueKey = element.textContent?.match(/[A-Z]+-\d+/)?.[0];
        }
        
        console.log(`    Element ${index}:`, {
          selector,
          issueKey,
          assignee,
          innerHTML: element.innerHTML.substring(0, 200) + '...'
        });
        
        if (element && !issues.find(i => i.element === element)) {
          issues.push({
            element: element,
            assignee: assignee,
            issueKey: issueKey,
            selector: selector
          });
        }
      });
    }
    
    console.log('🔍 Total JIRA issues found:', issues.length);
    console.log('📋 Issue details:', issues.map(i => ({ 
      key: i.issueKey, 
      assignee: i.assignee, 
      selector: i.selector 
    })));
    
    return issues;
  }
  
  // Fuzzy name matching algorithm
  function matchesName(assigneeName, speakerName) {
    if (!assigneeName || !speakerName) return false;
    
    const normalize = (name) => name.toLowerCase().replace(/[^\w\s]/g, '').trim();
    const assigneeNorm = normalize(assigneeName);
    const speakerNorm = normalize(speakerName);
    
    // Exact match
    if (assigneeNorm === speakerNorm) return true;
    
    // Split into words
    const assigneeWords = assigneeNorm.split(/\s+/);
    const speakerWords = speakerNorm.split(/\s+/);
    
    // Check if all speaker words are found in assignee
    const speakerInAssignee = speakerWords.every(word => 
      assigneeWords.some(aWord => aWord.includes(word) || word.includes(aWord))
    );
    
    // Check if all assignee words are found in speaker
    const assigneeInSpeaker = assigneeWords.every(word => 
      speakerWords.some(sWord => sWord.includes(word) || word.includes(sWord))
    );
    
    // Partial match if significant overlap
    if (speakerInAssignee || assigneeInSpeaker) return true;
    
    // Check first/last name combinations
    if (assigneeWords.length >= 2 && speakerWords.length >= 2) {
      const assigneeFirst = assigneeWords[0];
      const assigneeLast = assigneeWords[assigneeWords.length - 1];
      const speakerFirst = speakerWords[0];
      const speakerLast = speakerWords[speakerWords.length - 1];
      
      return (assigneeFirst === speakerFirst && assigneeLast === speakerLast);
    }
    
    return false;
  }
  
  // Build assignee name to ID mapping from available JIRA filters (with caching)
  async function buildAssigneeMapping(useCache = true) {
    // Check cache first (valid for 2 minutes)
    const cacheAge = Date.now() - assigneeMapCacheTime;
    if (useCache && assigneeMapCache.size > 0 && cacheAge < 120000) {
      console.log('📄 Using cached assignee mapping (', assigneeMapCache.size, 'entries,', Math.round(cacheAge/1000), 's old)');
      return assigneeMapCache;
    }
    
    console.log('🔄 Building fresh assignee mapping...');
    const assigneeMap = new Map();
    
    // Find the assignee filter section
    const filterSection = document.querySelector('[data-testid="filters.ui.filters.assignee.stateless.assignee-filter"]');
    if (!filterSection) {
      console.log('⚠️ JIRA assignee filter section not found for mapping');
      return assigneeMap;
    }
    
    // Map direct checkboxes (visible assignees) - from fieldset structure
    const assigneeCheckboxes = filterSection.querySelectorAll('input[name="assignee"]');
    assigneeCheckboxes.forEach((checkbox) => {
      const assigneeId = checkbox.value;
      let assigneeName = null;
      
      // Method 1: Look for hidden span in aria-labelledby pattern
      const avatarElement = checkbox.closest('div').querySelector('[aria-labelledby]');
      if (avatarElement) {
        const labelId = avatarElement.getAttribute('aria-labelledby');
        const labelElement = filterSection.querySelector(`#${CSS.escape(labelId)}`);
        if (labelElement && labelElement.hasAttribute('hidden')) {
          assigneeName = labelElement.textContent?.trim();
        }
      }
      
      // Method 2: Fallback - look for any hidden span with text
      if (!assigneeName) {
        const hiddenSpan = checkbox.closest('div').querySelector('span[hidden]');
        if (hiddenSpan) {
          assigneeName = hiddenSpan.textContent?.trim();
        }
      }
      
      if (assigneeName && assigneeId) {
        assigneeMap.set(assigneeName, assigneeId);
        console.log(`  📝 Mapped from fieldset: "${assigneeName}" → ${assigneeId}`);
      }
    });
    
    // Also try to map dropdown assignees if dropdown is already open (without clicking)
    const existingDropdown = document.querySelector('[role="menu"]');
    if (existingDropdown) {
      console.log('📋 Found existing dropdown menu, mapping additional assignees...');
      const menuItems = existingDropdown.querySelectorAll('button[role="menuitemcheckbox"]');
      
      menuItems.forEach((menuItem) => {
        const assigneeId = menuItem.id;
        let assigneeName = null;
        
        // Method 1: Look for hidden span (old structure)
        const hiddenSpan = menuItem.querySelector('span[hidden]');
        if (hiddenSpan) {
          assigneeName = hiddenSpan.textContent?.trim();
        }
        
        // Method 2: Look for visible text content (new structure)
        if (!assigneeName) {
          // Look for the visible name in the dropdown structure
          const nameElement = menuItem.querySelector('._o5721q9c') || 
                              menuItem.querySelector('[data-item-title="true"] div:last-child div');
          if (nameElement) {
            assigneeName = nameElement.textContent?.trim();
          }
        }
        
        // Method 3: Fallback - get text from aria-labelledby referenced element
        if (!assigneeName) {
          const avatarElement = menuItem.querySelector('[aria-labelledby]');
          if (avatarElement) {
            const labelId = avatarElement.getAttribute('aria-labelledby');
            const labelElement = menuItem.querySelector(`#${CSS.escape(labelId)}`);
            if (labelElement && labelElement.hasAttribute('hidden')) {
              assigneeName = labelElement.textContent?.trim();
            }
          }
        }
        
        if (assigneeName && assigneeId && !assigneeMap.has(assigneeName)) {
          assigneeMap.set(assigneeName, assigneeId);
          console.log(`  📝 Mapped from dropdown: "${assigneeName}" → ${assigneeId}`);
        }
      });
    }
    
    // Try to programmatically open dropdown by actually clicking it (briefly)
    const showMoreButton = filterSection.querySelector('[data-testid="filters.ui.filters.assignee.stateless.show-more-button.assignee-filter-show-more"]');
    if (showMoreButton && !existingDropdown) {
      console.log('🔍 Temporarily opening dropdown to read all assignees...');
      
      try {
        // Hide dropdowns during automated operation
        hideAssigneeDropdowns();
        
        // Actually click the button to open dropdown
        showMoreButton.click();
        
        // Wait for dropdown to appear and extract data (reduced timeout)
        await new Promise(resolve => {
          setTimeout(() => {
            const newDropdown = document.querySelector('[role="menu"]');
            if (newDropdown) {
              console.log('✅ Dropdown opened, mapping all assignees...');
              const menuItems = newDropdown.querySelectorAll('button[role="menuitemcheckbox"]');
              
              menuItems.forEach((menuItem) => {
                const assigneeId = menuItem.id;
                let assigneeName = null;
                
                // Method 1: Look for hidden span (new structure)
                const hiddenSpan = menuItem.querySelector('span[hidden]');
                if (hiddenSpan) {
                  assigneeName = hiddenSpan.textContent?.trim();
                }
                
                // Method 2: Look for visible text content (fallback)
                if (!assigneeName) {
                  const nameElement = menuItem.querySelector('._o5721q9c') || 
                                      menuItem.querySelector('[data-item-title="true"] div:last-child div');
                  if (nameElement) {
                    assigneeName = nameElement.textContent?.trim();
                  }
                }
                
                // Method 3: Fallback - get text from aria-labelledby referenced element
                if (!assigneeName) {
                  const avatarElement = menuItem.querySelector('[aria-labelledby]');
                  if (avatarElement) {
                    const labelId = avatarElement.getAttribute('aria-labelledby');
                    const labelElement = menuItem.querySelector(`#${CSS.escape(labelId)}`);
                    if (labelElement && labelElement.hasAttribute('hidden')) {
                      assigneeName = labelElement.textContent?.trim();
                    }
                  }
                }
                
                if (assigneeName && assigneeId && !assigneeMap.has(assigneeName)) {
                  assigneeMap.set(assigneeName, assigneeId);
                  console.log(`  📝 Mapped from dropdown: "${assigneeName}" → ${assigneeId}`);
                }
              });
              
              // Close dropdown by clicking outside
              console.log('🔄 Closing dropdown...');
              const header = document.querySelector('header') || document.querySelector('.ghx-header') || document.body;
              header.click();
              
              // Restore dropdown visibility after operation completes
              setTimeout(() => {
                restoreAssigneeDropdowns();
              }, 50);
            } else {
              console.log('⚠️ Dropdown did not appear after clicking');
              restoreAssigneeDropdowns(); // Restore immediately if dropdown didn't appear
            }
            resolve();
          }, 100); // Ultra-fast initial build
        });
        
      } catch (error) {
        console.log('⚠️ Error opening dropdown:', error);
        restoreAssigneeDropdowns(); // Restore on error
      }
    }
    
    console.log('🗺️ Built assignee mapping with', assigneeMap.size, 'entries');
    
    // Cache the results
    assigneeMapCache = assigneeMap;
    assigneeMapCacheTime = Date.now();
    console.log('💾 Cached assignee mapping for future use');
    
    return assigneeMap;
  }
  
  // Get current board URL without query parameters - ensures clean base URL
  function getBaseBoardUrl() {
    const currentUrl = window.location.href;
    const urlWithoutQuery = currentUrl.split('?')[0];
    console.log('🔗 Base board URL (clean):', urlWithoutQuery);
    return urlWithoutQuery;
  }
  
  // Construct URL with single assignee parameter only
  function constructSingleAssigneeUrl(baseBoardUrl, assigneeId) {
    // Ensure we start with a clean base URL (no existing parameters)
    const cleanBaseUrl = baseBoardUrl.split('?')[0];
    const cleanUrl = `${cleanBaseUrl}?assignee=${encodeURIComponent(assigneeId)}`;
    
    console.log('🎯 URL Construction:');
    console.log('  Original URL:', window.location.href);
    console.log('  Clean base URL:', cleanBaseUrl);
    console.log('  Assignee ID:', assigneeId);
    console.log('  Final single assignee URL:', cleanUrl);
    
    return cleanUrl;
  }
  
  // Navigate using SPA method and trigger JIRA's internal navigation
  function navigateToFilteredUrl(filteredUrl) {
    console.log('🚀 Attempting SPA navigation to:', filteredUrl);
    
    try {
      // Method 1: Use History API for SPA navigation
      if (window.history && window.history.pushState) {
        const oldUrl = window.location.href;
        window.history.pushState(null, '', filteredUrl);
        
        console.log('📍 URL updated via History API');
        
        // Trigger multiple events to notify JIRA's router
        triggerJiraNavigationEvents(oldUrl, filteredUrl);
        
        console.log('✅ SPA navigation using History API with JIRA events');
        return true;
      }
    } catch (error) {
      console.log('⚠️ History API navigation failed:', error);
    }
    
    try {
      // Method 2: Try updating window.location.search for query parameter changes
      const url = new URL(filteredUrl);
      if (url.origin === window.location.origin && url.pathname === window.location.pathname) {
        const oldUrl = window.location.href;
        window.location.search = url.search;
        
        // Give JIRA a moment to detect the change, then trigger events
        setTimeout(() => {
          triggerJiraNavigationEvents(oldUrl, filteredUrl);
        }, 100);
        
        console.log('✅ SPA navigation using location.search with JIRA events');
        return true;
      }
    } catch (error) {
      console.log('⚠️ location.search navigation failed:', error);
    }
    
    // Method 3: Fallback to full page navigation
    console.log('⚠️ Falling back to full page navigation');
    window.location.href = filteredUrl;
    return false;
  }
  
  // Trigger various events to notify JIRA's navigation system
  function triggerJiraNavigationEvents(oldUrl, newUrl) {
    console.log('🎯 Triggering JIRA navigation events...');
    
    try {
      // Standard browser events
      const events = [
        new PopStateEvent('popstate', { state: null }),
        new HashChangeEvent('hashchange', { 
          oldURL: oldUrl, 
          newURL: newUrl 
        }),
        new Event('locationchange'),
        new CustomEvent('urlchange', { 
          detail: { from: oldUrl, to: newUrl } 
        }),
        new Event('navigate'),
        new CustomEvent('routechange', { 
          detail: { url: newUrl } 
        })
      ];
      
      events.forEach(event => {
        try {
          window.dispatchEvent(event);
          console.log('  ✓ Dispatched:', event.type);
        } catch (e) {
          console.log('  ✗ Failed to dispatch:', event.type, e);
        }
      });
      
      // Try to trigger React Router events if available
      if (window.React || window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
        console.log('🔄 React detected, triggering additional router events...');
        
        // Dispatch custom React router events
        const reactEvents = [
          new CustomEvent('react-router-change', { detail: { url: newUrl } }),
          new CustomEvent('history-change', { detail: { url: newUrl } }),
          new Event('route-update')
        ];
        
        reactEvents.forEach(event => {
          try {
            window.dispatchEvent(event);
            document.dispatchEvent(event);
            console.log('  ✓ React event:', event.type);
          } catch (e) {
            console.log('  ✗ React event failed:', event.type);
          }
        });
      }
      
      // Try to find and trigger JIRA-specific navigation
      if (window.jira || window.JIRA || window.AJS) {
        console.log('🏢 JIRA objects detected, triggering JIRA events...');
        
        try {
          // Trigger JIRA's internal navigation if available
          if (window.JIRA && window.JIRA.trigger) {
            window.JIRA.trigger('navigate', { url: newUrl });
            console.log('  ✓ JIRA.trigger navigate');
          }
          
          if (window.AJS && window.AJS.trigger) {
            window.AJS.trigger('navigate', { url: newUrl });
            console.log('  ✓ AJS.trigger navigate');
          }
        } catch (e) {
          console.log('  ✗ JIRA navigation trigger failed:', e);
        }
      }
      
      // Force a DOM mutation observer trigger
      setTimeout(() => {
        const tempElement = document.createElement('div');
        tempElement.style.display = 'none';
        document.body.appendChild(tempElement);
        document.body.removeChild(tempElement);
        console.log('  ✓ DOM mutation trigger');
      }, 50);
      
    } catch (error) {
      console.error('❌ Error triggering navigation events:', error);
    }
  }
  
  // Click assignee filter in JIRA UI to trigger internal navigation (optimized)
  async function clickAssigneeFilter(assigneeId, assigneeName, skipClear = false) {
    console.log('🎯 Looking for assignee filter to click:', assigneeId);
    
    const filterSection = document.querySelector('[data-testid="filters.ui.filters.assignee.stateless.assignee-filter"]');
    if (!filterSection) {
      console.log('❌ Filter section not found');
      return false;
    }
    
    // Skip clearing if we're already on the right filter
    if (!skipClear && currentFilteredAssignee !== assigneeId) {
      await clearExistingAssigneeFilters();
      
      // For visible checkboxes, try immediate operation first
      const immediateCheckbox = filterSection.querySelector(`input[name="assignee"][value="${assigneeId}"]`);
      if (immediateCheckbox && !immediateCheckbox.checked) {
        console.log('⚡ INSTANT visible filter click - no delay needed!');
        immediateCheckbox.click();
        currentFilteredAssignee = assigneeId;
        return true;
      }
      
      // Only add minimal delay if we need to check dropdown
      await new Promise(resolve => requestAnimationFrame(resolve)); // Use rAF instead of setTimeout
      
    } else if (currentFilteredAssignee === assigneeId) {
      console.log('✅ Already filtering by this assignee, skipping');
      return true;
    }
    
    // Method 1: Try to find in visible checkboxes (fieldset) - double check after clearing
    const visibleCheckbox = filterSection.querySelector(`input[name="assignee"][value="${assigneeId}"]`);
    if (visibleCheckbox && !visibleCheckbox.checked) {
      console.log('✅ Found in visible filters, clicking checkbox');
      visibleCheckbox.click();
      currentFilteredAssignee = assigneeId;
      return true;
    }
    
    // Method 2: Look in dropdown
    console.log('🔍 Not in visible filters, checking dropdown...');
    const showMoreButton = filterSection.querySelector('[data-testid="filters.ui.filters.assignee.stateless.show-more-button.assignee-filter-show-more"]');
    
    if (showMoreButton) {
      console.log('📋 Opening dropdown to find assignee...');
      hideAssigneeDropdowns(); // Hide dropdowns during automated operation
      showMoreButton.click();
      
      // Wait for dropdown and click the matching item - FASTER
      return new Promise(resolve => {
        setTimeout(() => {
          const dropdown = document.querySelector('[role="menu"]');
          if (dropdown) {
            const menuItem = dropdown.querySelector(`button[id="${assigneeId}"]`);
            if (menuItem) {
              console.log('✅ Found in dropdown, clicking menu item');
              menuItem.click();
              currentFilteredAssignee = assigneeId;
              
              // Close dropdown by clicking outside (on header or body) - IMMEDIATE
              setTimeout(() => {
                const header = document.querySelector('header') || document.querySelector('.ghx-header') || document.body;
                console.log('🔄 Closing dropdown by clicking outside');
                header.click();
                
                // Restore dropdown visibility after operation completes
                setTimeout(() => {
                  restoreAssigneeDropdowns();
                }, 50);
              }, 10); // Ultra-fast close
              
              resolve(true);
            } else {
              console.log('❌ Assignee not found in dropdown');
              // Close dropdown by clicking outside
              const header = document.querySelector('header') || document.querySelector('.ghx-header') || document.body;
              header.click();
              
              // Restore dropdown visibility after operation completes
              setTimeout(() => {
                restoreAssigneeDropdowns();
              }, 50);
              
              resolve(false);
            }
          } else {
            console.log('❌ Dropdown did not open');
            restoreAssigneeDropdowns(); // Restore immediately if dropdown didn't open
            resolve(false);
          }
        }, 150); // Reduced dropdown wait time
      });
    }
    
    console.log('❌ Could not find assignee filter to click');
    return false;
  }
  
  // Clear existing assignee filters - ensures only one assignee at a time
  async function clearExistingAssigneeFilters() {
    const filterSection = document.querySelector('[data-testid="filters.ui.filters.assignee.stateless.assignee-filter"]');
    if (!filterSection) return;
    
    console.log('🧹 COMPREHENSIVE clearing of ALL existing assignee filters...');
    currentFilteredAssignee = null;
    
    // Debug: Show all assignee inputs
    const allInputs = filterSection.querySelectorAll('input[name="assignee"]');
    console.log(`🔍 Debug: Found ${allInputs.length} total assignee inputs:`);
    allInputs.forEach((input, i) => {
      console.log(`  Input ${i}: value=${input.value}, checked prop=${input.checked}, checked attr=${input.hasAttribute('checked')}, id=${input.id}`);
    });
    
    // Step 1: Clear visible checkboxes in fieldset - check multiple ways
    // Method 1: CSS :checked pseudo-selector
    const checkedBoxes1 = filterSection.querySelectorAll('input[name="assignee"]:checked');
    // Method 2: checked attribute (covers checked="")
    const checkedBoxes2 = filterSection.querySelectorAll('input[name="assignee"][checked]');
    // Method 3: JavaScript checked property
    const allCheckboxes = filterSection.querySelectorAll('input[name="assignee"]');
    const checkedBoxes3 = Array.from(allCheckboxes).filter(cb => cb.checked);
    
    // Combine all methods and deduplicate
    const allCheckedBoxes = new Set([...checkedBoxes1, ...checkedBoxes2, ...checkedBoxes3]);
    
    if (allCheckedBoxes.size > 0) {
      console.log(`🔄 Found ${allCheckedBoxes.size} checked fieldset filters to clear`);
      allCheckedBoxes.forEach(checkbox => {
        console.log('  🔄 Unchecking fieldset filter:', checkbox.value, 'checked attr:', checkbox.hasAttribute('checked'), 'checked prop:', checkbox.checked);
        checkbox.click();
      });
    } else {
      console.log('✅ No checked fieldset filters found');
    }
    
    // Step 2: Check if dropdown exists and might have selections
    const showMoreButton = filterSection.querySelector('[data-testid="filters.ui.filters.assignee.stateless.show-more-button.assignee-filter-show-more"]');
    if (showMoreButton) {
      // Open dropdown to check for selected items
      console.log('📋 Opening dropdown to check for selected filters...');
      hideAssigneeDropdowns(); // Hide dropdowns during automated operation
      showMoreButton.click();
      
      // Wait for dropdown and clear any selected items - FASTER
      await new Promise(resolve => {
        setTimeout(() => {
          const dropdown = document.querySelector('[role="menu"]');
          if (dropdown) {
            // Look for checked items using both aria-checked="true" and aria-current="true"
            const checkedMenuItems = dropdown.querySelectorAll('button[role="menuitemcheckbox"][aria-checked="true"], button[role="menuitemcheckbox"][aria-current="true"]');
            
            if (checkedMenuItems.length > 0) {
              console.log(`🔄 Found ${checkedMenuItems.length} checked dropdown filters to clear`);
              checkedMenuItems.forEach(item => {
                console.log('  🔄 Unchecking dropdown filter:', item.id);
                item.click();
              });
              
              // Close dropdown after clearing - IMMEDIATE
              setTimeout(() => {
                const header = document.querySelector('header') || document.querySelector('.ghx-header') || document.body;
                console.log('🔄 Closing dropdown after clearing filters');
                header.click();
                
                // Restore dropdown visibility after operation completes
                setTimeout(() => {
                  restoreAssigneeDropdowns();
                  resolve();
                }, 50);
              }, 25); // Ultra-fast close
            } else {
              console.log('✅ No dropdown filters found to clear');
              // Close dropdown since no clearing was needed
              const header = document.querySelector('header') || document.querySelector('.ghx-header') || document.body;
              header.click();
              
              // Restore dropdown visibility after operation completes
              setTimeout(() => {
                restoreAssigneeDropdowns();
                resolve();
              }, 50);
            }
          } else {
            console.log('⚠️ Dropdown did not open');
            restoreAssigneeDropdowns(); // Restore immediately if dropdown didn't open
            resolve();
          }
        }, 150); // Faster dropdown clearing
      });
    } else {
      console.log('ℹ️ No dropdown button found');
    }
    
    console.log('✅ COMPREHENSIVE filter clearing complete - board should show ALL unfiltered issues');
    console.log('🎯 Filter state reset: no assignee filters active, showing complete board view');
  }

  // Filter JIRA board using UI clicking (triggers internal navigation!) - OPTIMIZED
  async function filterJiraBoardBySpeaker(speakerName) {
    if (!isJiraPage || !speakerName) {
      clearJiraFiltering();
      return;
    }
    
    console.log('🎯 FAST filtering JIRA board for speaker:', speakerName);
    
    // Use cached mapping first, build if needed
    let assigneeMap = assigneeMapCache;
    if (assigneeMap.size === 0 || (Date.now() - assigneeMapCacheTime) > 120000) {
      console.log('📄 Cache miss, building assignee mapping...');
      assigneeMap = await buildAssigneeMapping();
    } else {
      console.log('⚡ Using cached assignee mapping - INSTANT filtering!');
    }
    
    // Find matching assignee ID
    let matchingAssigneeId = null;
    let matchingAssigneeName = null;
    
    for (const [name, id] of assigneeMap) {
      if (matchesName(name, speakerName)) {
        matchingAssigneeId = id;
        matchingAssigneeName = name;
        console.log(`✅ Found matching assignee: "${matchingAssigneeName}" (ID: ${matchingAssigneeId})`);
        break;
      }
    }
    
    if (matchingAssigneeId) {
      // Programmatically click the assignee filter in the UI
      console.log('🖱️ Clicking assignee filter in UI for:', matchingAssigneeName);
      await clickAssigneeFilter(matchingAssigneeId, matchingAssigneeName);
    } else {
      console.log('⚠️ No matching assignee found for:', speakerName);
      console.log('Available assignees:', Array.from(assigneeMap.keys()));
      console.log('🔄 Clearing all filters to show unfiltered board');
      
      // Clear all filters to show the complete unfiltered board
      await clearJiraFiltering();
    }
  }
  
  // REMOVED: Dropdown search functionality 
  // No longer clicking on dropdown filters - only using visible assignees
  // function searchInDropdownForMapping(speakerName) { ... }
  
  // REMOVED: URL navigation functions
  // Now using direct UI clicking instead of URL navigation
  // This triggers JIRA's internal navigation properly
  
  // Clear JIRA board filtering by clicking UI elements - COMPREHENSIVE RESET
  async function clearJiraFiltering() {
    if (!isJiraPage) return;
    
    console.log('🔄 COMPREHENSIVE JIRA filter reset - clearing ALL filters to show unfiltered board...');
    
    // Reset our tracking
    currentFilteredAssignee = null;
    
    // Use our comprehensive clearing function
    await clearExistingAssigneeFilters();
    
    // Also remove any visual styling we might have added
    const filteredElements = document.querySelectorAll('.nextup-filtered-out, .nextup-speaker-match');
    filteredElements.forEach(element => {
      element.classList.remove('nextup-filtered-out', 'nextup-speaker-match');
    });
    
    console.log('✅ JIRA completely reset - showing full unfiltered board with all issues');
  }
  
  // Add CSS styles for filtering
  function addJiraFilteringStyles() {
    if (document.getElementById('nextup-jira-styles')) return;
    
    const styles = document.createElement('style');
    styles.id = 'nextup-jira-styles';
    styles.textContent = `
      .nextup-filtered-out {
        opacity: 0.3 !important;
        filter: grayscale(50%) !important;
        transition: all 0.3s ease !important;
      }
      .nextup-speaker-match {
        opacity: 1 !important;
        filter: none !important;
        box-shadow: 0 0 0 2px #0891b2 !important;
        transition: all 0.3s ease !important;
      }
      
      /* Hide assignee dropdowns when nextup-hide-dropdowns class is present */
      .atlaskit-portal-container.nextup-hide-dropdowns .atlaskit-portal {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      
      /* Always ensure swimlane switch dropdown remains visible */
      [data-testid="software-board.header.controls-bar.swimlane-switch"] div[role="menu"] {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
        pointer-events: auto !important;
      }
      
      /* Override hiding for swimlane switch even when parent has hiding class */
      .atlaskit-portal-container.nextup-hide-dropdowns [data-testid="software-board.header.controls-bar.swimlane-switch"] .atlaskit-portal {
        opacity: 1 !important;
        pointer-events: auto !important;
      }
    `;
    document.head.appendChild(styles);
  }

  // Dynamic dropdown hiding functions for temporary UI flash prevention
  function hideAssigneeDropdowns() {
    // Add hiding class to all atlaskit-portal-container elements
    const portalContainers = document.querySelectorAll('.atlaskit-portal-container');
    let hiddenCount = 0;
    
    portalContainers.forEach(container => {
      // Skip if this container is for swimlane switch (it should remain visible)
      const swimlaneContainer = container.closest('[data-testid="software-board.header.controls-bar.swimlane-switch"]') ||
                               container.querySelector('[data-testid="software-board.header.controls-bar.swimlane-switch"]');
      
      if (swimlaneContainer) {
        console.log('⚪ Skipping swimlane switch portal container (should remain visible for users)');
        return;
      }
      
      container.classList.add('nextup-hide-dropdowns');
      container.setAttribute('data-nextup-dropdown-hidden', 'true');
      hiddenCount++;
    });
    
    if (hiddenCount > 0) {
      console.log(`🙈 Added hiding class to ${hiddenCount} portal containers for automated operation`);
    }
  }

  function restoreAssigneeDropdowns(delay = 500) {
    setTimeout(() => {
      const hiddenElements = document.querySelectorAll('[data-nextup-dropdown-hidden]');
      let restoredCount = 0;
      
      hiddenElements.forEach(element => {
        element.classList.remove('nextup-hide-dropdowns');
        element.removeAttribute('data-nextup-dropdown-hidden');
        restoredCount++;
      });
      
      if (restoredCount > 0) {
        console.log(`👁️ Removed hiding class from ${restoredCount} portal containers for normal user interaction`);
      }
    }, delay);
  }

  console.log('✅ NextUp content script initialization complete');
  
  // Final check
  if (window.nextupContentScript) {
    console.log('✅ NextUp functions available:', Object.keys(window.nextupContentScript));
  } else {
    console.error('❌ NextUp functions not available');
  }

  // Auto-hide sidebar when clicking outside (optional)
  document.addEventListener('click', (event) => {
    if (sidebarVisible && sidebarContainer && !sidebarContainer.contains(event.target)) {
      // Uncomment to enable click-outside-to-close
      // hideSidebar();
    }
  });

  // Handle page navigation and new modal detection
  let currentUrl = window.location.href;
  const observer = new MutationObserver((mutations) => {
    // Check for page navigation
    if (window.location.href !== currentUrl) {
      currentUrl = window.location.href;
      console.log('🔄 Page navigation detected:', currentUrl);
      // Recheck JIRA status on navigation (for SPAs)
      setTimeout(recheckJiraStatus, 1000); // Delay to allow page to load
    }
    
    // Check for new modal elements when sidebar is visible
    if (sidebarVisible) {
      mutations.forEach(mutation => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          handleNewModalElements(mutation.addedNodes);
        }
      });
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Initial JIRA detection
  detectJiraPage();
  
  // Preload assignee mapping if we're on a JIRA page
  if (isJiraPage) {
    setTimeout(() => preloadAssigneeMapping(), 1500); // Faster initial preload
  }
  
  // Periodic JIRA status check for dynamic content
  setInterval(recheckJiraStatus, 5000); // Check every 5 seconds

  // Add window resize listener for responsive sidebar behavior
  let resizeTimeout;
  window.addEventListener('resize', () => {
    // Debounce resize events to avoid excessive calculations
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(handleWindowResize, 150);
  });

  console.log('🎛️ Window resize listener added for responsive sidebar behavior');

})();