/**
 * ProTierManager - Base class for cross-platform PRO tier functionality
 * Handles platform detection and unified storage operations
 */
export class ProTierManager {
  constructor() {
    this.isExtension = typeof chrome !== 'undefined' && chrome?.runtime && chrome?.runtime?.id;
    this.trialDuration = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
    this.gracePeriod = 3 * 24 * 60 * 60 * 1000; // 3 days in milliseconds

    // Initialize device ID
    this.deviceId = null;
    this.initializeDeviceId();
  }

  /**
   * Platform-agnostic storage getter
   */
  async getStorage(key) {
    if (this.isExtension) {
      try {
        const result = await chrome.storage.sync.get(key);
        return result[key];
      } catch (error) {
        console.warn('Chrome storage not available, falling back to localStorage:', error);
        return localStorage.getItem(key);
      }
    } else {
      return localStorage.getItem(key);
    }
  }

  /**
   * Platform-agnostic storage setter
   */
  async setStorage(key, value) {
    if (this.isExtension) {
      try {
        await chrome.storage.sync.set({ [key]: value });
      } catch (error) {
        console.warn('Chrome storage not available, falling back to localStorage:', error);
        localStorage.setItem(key, value);
      }
    } else {
      localStorage.setItem(key, value);
    }
  }

  /**
   * Platform-agnostic storage remover
   */
  async removeStorage(key) {
    if (this.isExtension) {
      try {
        await chrome.storage.sync.remove(key);
      } catch (error) {
        console.warn('Chrome storage not available, falling back to localStorage:', error);
        localStorage.removeItem(key);
      }
    } else {
      localStorage.removeItem(key);
    }
  }

  /**
   * Generate and store consistent device ID
   */
  async initializeDeviceId() {
    let storedId = await this.getStorage('deviceId');

    if (!storedId) {
      const platform = this.isExtension ? 'ext' : 'web';
      const timestamp = Date.now();
      const random = Math.random().toString(36).substr(2, 9);
      storedId = `${platform}_${timestamp}_${random}`;

      await this.setStorage('deviceId', storedId);
    }

    this.deviceId = storedId;
  }

  /**
   * Get device ID (await initialization if needed)
   */
  async getDeviceId() {
    if (!this.deviceId) {
      await this.initializeDeviceId();
    }
    return this.deviceId;
  }

  /**
   * Simple JWT decoder (client-side only, no verification)
   */
  decodeJWT(token) {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));

      return JSON.parse(jsonPayload);
    } catch (error) {
      throw new Error('Invalid JWT token');
    }
  }

  /**
   * Get platform information
   */
  getPlatformInfo() {
    return {
      isExtension: this.isExtension,
      platform: this.isExtension ? 'extension' : 'webapp',
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString()
    };
  }
}