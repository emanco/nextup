# ✅ NextUp Extension Installation & Testing

## Quick Setup

1. **Build the extension:**
   ```bash
   npm run package:extension
   ```

2. **Install in Chrome:**
   - Open `chrome://extensions/`
   - Enable "Developer mode" (top-right toggle)
   - Click "Load unpacked"
   - Select the `dist-extension/` folder
   - Pin the extension (puzzle piece icon → pin NextUp)

3. **Test the extension:**
   - **IMPORTANT**: Don't test on `chrome://` pages! 
   - Go to a regular website like:
     - `https://google.com`
     - `https://github.com`
     - Open the `extension-test.html` file in Chrome
   - Click the NextUp icon in your toolbar
   - Sidebar should slide in from the right!

## ⚠️ Common Issues Fixed

### "Could not establish connection" Error
- **Cause**: Trying to use extension on restricted pages
- **Solution**: Only works on `http://` and `https://` pages
- **Fixed**: Extension now shows helpful notifications

### "Cannot access chrome:// URL" Error  
- **Cause**: Chrome blocks extensions on internal pages
- **Solution**: Use regular websites for testing
- **Fixed**: Added URL validation and user feedback

## 🧪 Testing Checklist

- [ ] Extension loads without errors in `chrome://extensions/`
- [ ] Extension icon appears in toolbar (pin if needed)
- [ ] Navigate to `https://google.com`
- [ ] Click NextUp icon
- [ ] Sidebar slides in from right
- [ ] React app loads with team management interface
- [ ] Close button works
- [ ] Test on different websites

## 🔧 Debug Console Messages

**Success messages you should see:**
```
🔧 NextUp background script loaded
🖱️ Extension icon clicked on tab: https://google.com
🚀 NextUp content script loaded on: https://google.com
📋 Creating NextUp sidebar...
👁️ Showing NextUp sidebar...
✅ Message sent successfully
```

**Error on restricted pages (expected):**
```
🚫 Cannot inject on restricted page: chrome://extensions/
📢 Notification: NextUp cannot run on this page. Try a regular website like google.com
```

## 🎯 What Should Happen

1. **Click extension icon** → Notification or sidebar appears
2. **On regular websites** → Sidebar slides in smoothly
3. **On chrome:// pages** → Helpful notification explains limitation
4. **Sidebar content** → Full NextUp interface loads
5. **Close button** → Sidebar slides out

The extension now handles errors gracefully and provides clear feedback!