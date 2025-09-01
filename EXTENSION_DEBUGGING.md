# NextUp Chrome Extension Debugging Guide

## Step 1: Installation Verification

1. **Check Extension is Loaded:**
   - Go to `chrome://extensions/`
   - Verify "NextUp - Daily Standup" appears in the list
   - Ensure it's **enabled** (toggle switch is on)
   - Check for any error messages in red

2. **Check Extension Icon:**
   - Look for NextUp icon in Chrome toolbar (top-right)
   - If not visible, click the puzzle piece icon → pin NextUp

## Step 2: Console Debugging

1. **Open Developer Tools:**
   - Go to any website (try https://example.com)
   - Press `F12` or right-click → "Inspect"
   - Go to **Console** tab

2. **Look for Extension Messages:**
   - Should see: `"NextUp content script loaded"`
   - Click the extension icon, should see: `"Toggling sidebar"`

3. **Check for Errors:**
   - Look for red error messages
   - Common issues:
     - `Content Security Policy` errors
     - `Failed to load resource` errors
     - `Permission denied` errors

## Step 3: Extension Background Page Debugging

1. **Open Extension Background Page:**
   - Go to `chrome://extensions/`
   - Find NextUp extension
   - Click "Details"
   - Click "Inspect views: service worker"

2. **Check Background Console:**
   - Should see background script messages
   - Click extension icon, should see message activity

## Step 4: Network Tab Inspection

1. **Check Resource Loading:**
   - In dev tools, go to **Network** tab
   - Refresh the page
   - Look for `sidebar-app.js` and `sidebar-app.css` requests
   - Check if they return 200 status or errors

## Step 5: Manual Sidebar Test

1. **Force Sidebar Creation:**
   - In page console, type:
   ```javascript
   // Check if content script loaded
   window.nextupSidebar
   
   // Try to create sidebar manually
   if (typeof window.createSidebar === 'function') {
     window.createSidebar();
   }
   ```

## Common Issues & Solutions

### Issue: Extension Icon Not Clickable
- **Solution:** Check manifest.json permissions
- **Fix:** Ensure "activeTab" permission is granted

### Issue: Content Script Not Loading
- **Solution:** Check manifest.json content_scripts configuration
- **Fix:** Verify "matches": ["<all_urls>"] is correct

### Issue: Sidebar Doesn't Appear
- **Solution:** Check CSS z-index conflicts
- **Fix:** Try different websites (some sites block content injection)

### Issue: React App Not Loading
- **Solution:** Check web_accessible_resources
- **Fix:** Verify sidebar-app.js and sidebar-app.css are accessible

## Quick Fix Commands

```bash
# Rebuild extension with debugging
npm run build:extension

# Check build output
ls -la dist-extension/

# Verify all required files exist
echo "Required files:"
echo "✓ manifest.json: $(test -f dist-extension/manifest.json && echo "EXISTS" || echo "MISSING")"
echo "✓ content-script.js: $(test -f dist-extension/content-script.js && echo "EXISTS" || echo "MISSING")"
echo "✓ background.js: $(test -f dist-extension/background.js && echo "EXISTS" || echo "MISSING")"
echo "✓ sidebar-app.js: $(test -f dist-extension/sidebar-app.js && echo "EXISTS" || echo "MISSING")"
echo "✓ sidebar-app.css: $(test -f dist-extension/sidebar-app.css && echo "EXISTS" || echo "MISSING")"
```

## Test Page

Create a simple HTML file to test:

```html
<!DOCTYPE html>
<html>
<head><title>Extension Test</title></head>
<body>
    <h1>Test Page for NextUp Extension</h1>
    <p>Click the NextUp icon to test the sidebar.</p>
    <script>
        console.log("Test page loaded");
        setTimeout(() => {
            console.log("Checking for NextUp content script...");
            console.log("Content script loaded:", !!window.nextupContentScript);
        }, 1000);
    </script>
</body>
</html>
```