/**
 * Storage adapter that works with both localStorage (web) and chrome.storage (extension)
 */

// Check if we're in a Chrome extension environment
const isExtension = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

class StorageAdapter {
  constructor() {
    this.isExtension = isExtension;
  }

  /**
   * Get an item from storage
   * @param {string} key - The storage key  
   * @returns {Promise<any>} The stored value or null if not found
   */
  async getItem(key) {
    if (this.isExtension) {
      return new Promise((resolve) => {
        chrome.storage.local.get([key], (result) => {
          resolve(result[key] || null);
        });
      });
    } else {
      // Web environment - use localStorage
      const item = localStorage.getItem(key);
      return Promise.resolve(item ? JSON.parse(item) : null);
    }
  }

  /**
   * Set an item in storage
   * @param {string} key - The storage key
   * @param {any} value - The value to store
   * @returns {Promise<void>}
   */
  async setItem(key, value) {
    if (this.isExtension) {
      return new Promise((resolve) => {
        chrome.storage.local.set({ [key]: value }, () => {
          resolve();
        });
      });
    } else {
      // Web environment - use localStorage
      localStorage.setItem(key, JSON.stringify(value));
      return Promise.resolve();
    }
  }

  /**
   * Remove an item from storage
   * @param {string} key - The storage key
   * @returns {Promise<void>}
   */
  async removeItem(key) {
    if (this.isExtension) {
      return new Promise((resolve) => {
        chrome.storage.local.remove([key], () => {
          resolve();
        });
      });
    } else {
      // Web environment - use localStorage
      localStorage.removeItem(key);
      return Promise.resolve();
    }
  }

  /**
   * Clear all storage
   * @returns {Promise<void>}
   */
  async clear() {
    if (this.isExtension) {
      return new Promise((resolve) => {
        chrome.storage.local.clear(() => {
          resolve();
        });
      });
    } else {
      // Web environment - use localStorage
      localStorage.clear();
      return Promise.resolve();
    }
  }

  /**
   * Listen for storage changes (extension only)
   * @param {function} callback - Called when storage changes
   * @returns {function} Cleanup function
   */
  onChanged(callback) {
    if (this.isExtension) {
      const listener = (changes, namespace) => {
        if (namespace === 'local') {
          callback(changes);
        }
      };
      chrome.storage.onChanged.addListener(listener);
      
      // Return cleanup function
      return () => chrome.storage.onChanged.removeListener(listener);
    } else {
      // Web environment - listen to localStorage events
      const listener = (event) => {
        if (event.storageArea === localStorage) {
          callback({
            [event.key]: {
              oldValue: event.oldValue ? JSON.parse(event.oldValue) : undefined,
              newValue: event.newValue ? JSON.parse(event.newValue) : undefined
            }
          });
        }
      };
      window.addEventListener('storage', listener);
      
      // Return cleanup function  
      return () => window.removeEventListener('storage', listener);
    }
  }
}

// Export singleton instance
export const storageAdapter = new StorageAdapter();
export default storageAdapter;