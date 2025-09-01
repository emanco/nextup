// Background script for NextUp Chrome Extension

console.log('🔧 NextUp background script loaded');

// Handle extension icon clicks
chrome.action.onClicked.addListener(async (tab) => {
  console.log('🖱️ Extension icon clicked on tab:', tab.url);
  
  // Check if this is a restricted page
  if (isRestrictedUrl(tab.url)) {
    console.log('🚫 Cannot inject on restricted page:', tab.url);
    showNotification('NextUp cannot run on this page. Try a regular website like google.com');
    return;
  }
  
  try {
    // Send message to content script to toggle sidebar
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'toggleSidebar'
    });
    console.log('✅ Message sent successfully, response:', response);
  } catch (error) {
    console.log('⚠️ Content script not ready, attempting to inject...');
    
    // Try to inject content script manually for regular web pages
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content-script.js']
      });
      
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['sidebar.css']
      });
      
      console.log('🔄 Manually injected content script, trying again...');
      
      // Try sending message again after a short delay
      setTimeout(async () => {
        try {
          await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
          console.log('✅ Retry successful');
        } catch (retryError) {
          console.error('❌ Retry failed:', retryError);
          showNotification('Failed to load NextUp. Try refreshing the page.');
        }
      }, 500);
    } catch (injectError) {
      console.error('❌ Failed to inject content script:', injectError);
      showNotification('Cannot inject NextUp on this page. Try a regular website.');
    }
  }
});

// Check if URL is restricted
function isRestrictedUrl(url) {
  const restrictedProtocols = ['chrome:', 'chrome-extension:', 'edge:', 'about:', 'moz-extension:'];
  const restrictedDomains = ['chrome.google.com'];
  
  if (!url) return true;
  
  // Check protocols
  for (const protocol of restrictedProtocols) {
    if (url.startsWith(protocol)) {
      return true;
    }
  }
  
  // Check domains
  for (const domain of restrictedDomains) {
    if (url.includes(domain)) {
      return true;
    }
  }
  
  return false;
}

// Show notification to user
function showNotification(message) {
  if (chrome.notifications) {
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon-48.png',
      title: 'NextUp Extension',
      message: message
    });
  } else {
    console.log('📢 Notification:', message);
  }
}

// Handle messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'sidebarToggled') {
    // Update extension icon based on sidebar state
    const iconPath = request.visible ? {
      "16": "icons/icon-16.png",
      "32": "icons/icon-32.png", 
      "48": "icons/icon-48.png",
      "128": "icons/icon-128.png"
    } : {
      "16": "icons/icon-16.png",
      "32": "icons/icon-32.png",
      "48": "icons/icon-48.png", 
      "128": "icons/icon-128.png"
    };
    
    chrome.action.setIcon({
      tabId: sender.tab.id,
      path: iconPath
    });
    
    sendResponse({ success: true });
  }
});