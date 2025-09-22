import { ProTierManager } from './ProTierManager.js';

/**
 * LicenseManager - Handles PRO license validation and device management
 * Manages JWT tokens, device limits, and subscription status
 */
export class LicenseManager extends ProTierManager {
  constructor() {
    super();
    this.maxDevices = 3;
  }

  /**
   * Validate current PRO license
   * Returns comprehensive license status
   */
  async validateLicense() {
    const token = await this.getStorage('proToken');

    if (!token) {
      return {
        valid: false,
        reason: 'no_license',
        message: 'No PRO license found'
      };
    }

    try {
      const decoded = this.decodeJWT(token);
      const now = Math.floor(Date.now() / 1000);
      const deviceId = await this.getDeviceId();

      // Check if token structure is valid
      if (!decoded.email || !decoded.plan || !decoded.exp) {
        return {
          valid: false,
          reason: 'invalid_token_structure',
          message: 'License token is malformed'
        };
      }

      // Check if this device is registered
      const devices = decoded.devices || [];
      const isDeviceRegistered = devices.some(device => device.id === deviceId);

      if (!isDeviceRegistered && devices.length >= this.maxDevices) {
        return {
          valid: false,
          reason: 'device_limit_exceeded',
          message: `License is active on ${this.maxDevices} devices. Remove a device to use here.`,
          registeredDevices: devices.length,
          maxDevices: this.maxDevices
        };
      }

      // Check subscription expiration
      if (decoded.exp > now) {
        // Active subscription
        return {
          valid: true,
          status: 'active',
          email: decoded.email,
          plan: decoded.plan,
          expiresAt: new Date(decoded.exp * 1000),
          devicesUsed: devices.length,
          maxDevices: this.maxDevices,
          isDeviceRegistered,
          subscriptionId: decoded.subscription_id
        };
      } else if (decoded.grace_until && decoded.grace_until > now) {
        // Grace period active
        const graceDaysRemaining = Math.ceil((decoded.grace_until - now) / (24 * 60 * 60));

        return {
          valid: true,
          status: 'grace_period',
          email: decoded.email,
          plan: decoded.plan,
          expiresAt: new Date(decoded.exp * 1000),
          graceExpiresAt: new Date(decoded.grace_until * 1000),
          graceDaysRemaining,
          devicesUsed: devices.length,
          maxDevices: this.maxDevices,
          isDeviceRegistered,
          subscriptionId: decoded.subscription_id,
          message: `Subscription expired, ${graceDaysRemaining} days remaining to renew`
        };
      } else {
        // Expired
        return {
          valid: false,
          reason: 'expired',
          email: decoded.email,
          plan: decoded.plan,
          expiresAt: new Date(decoded.exp * 1000),
          message: 'PRO subscription has expired'
        };
      }
    } catch (error) {
      console.error('License validation error:', error);
      return {
        valid: false,
        reason: 'invalid_token',
        message: 'License token is invalid or corrupted'
      };
    }
  }

  /**
   * Store a new license token
   */
  async storeLicense(token) {
    try {
      // Validate token before storing
      const decoded = this.decodeJWT(token);

      if (!decoded.email || !decoded.plan) {
        throw new Error('Invalid license token structure');
      }

      await this.setStorage('proToken', token);

      console.log('PRO license activated successfully');
      return { success: true };
    } catch (error) {
      console.error('Error storing license:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Remove current license (sign out)
   */
  async removeLicense() {
    await this.removeStorage('proToken');
    console.log('PRO license removed');
  }

  /**
   * Get license information without validation
   */
  async getLicenseInfo() {
    const token = await this.getStorage('proToken');

    if (!token) {
      return null;
    }

    try {
      const decoded = this.decodeJWT(token);
      return {
        email: decoded.email,
        plan: decoded.plan,
        expiresAt: new Date(decoded.exp * 1000),
        devicesUsed: (decoded.devices || []).length,
        maxDevices: this.maxDevices,
        subscriptionId: decoded.subscription_id
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Check if a specific PRO feature is available
   */
  async canUseProFeature(featureName) {
    const license = await this.validateLicense();

    if (!license.valid) {
      return {
        allowed: false,
        reason: license.reason,
        message: license.message
      };
    }

    // Feature-specific logic can be added here
    const proFeatures = {
      'jira_integration': true,
      'multi_team_support': true,
      'advanced_analytics': true,
      'custom_themes': true,
      'export_data': true
    };

    if (!proFeatures[featureName]) {
      return {
        allowed: false,
        reason: 'feature_not_found',
        message: `Feature '${featureName}' is not recognized`
      };
    }

    return {
      allowed: true,
      status: license.status,
      message: license.status === 'grace_period' ?
        `Feature available - subscription expires in ${license.graceDaysRemaining} days` :
        'Feature available'
    };
  }

  /**
   * Get device registration status
   */
  async getDeviceStatus() {
    const token = await this.getStorage('proToken');
    const deviceId = await this.getDeviceId();

    if (!token) {
      return {
        isRegistered: false,
        deviceId,
        totalDevices: 0
      };
    }

    try {
      const decoded = this.decodeJWT(token);
      const devices = decoded.devices || [];
      const currentDevice = devices.find(d => d.id === deviceId);

      return {
        isRegistered: !!currentDevice,
        deviceId,
        totalDevices: devices.length,
        maxDevices: this.maxDevices,
        registeredAt: currentDevice?.registered_at,
        devices: devices.map(d => ({
          id: d.id,
          platform: d.platform,
          registeredAt: d.registered_at
        }))
      };
    } catch (error) {
      return {
        isRegistered: false,
        deviceId,
        totalDevices: 0,
        error: 'Invalid token'
      };
    }
  }

  /**
   * Generate license activation URL for this device
   */
  async generateActivationUrl(baseUrl = 'https://nextupp.net') {
    const deviceId = await this.getDeviceId();
    const platform = this.isExtension ? 'extension' : 'webapp';

    return `${baseUrl}/activate?device_id=${deviceId}&platform=${platform}`;
  }

  /**
   * Check if license needs renewal (expires within 7 days)
   */
  async needsRenewal() {
    const license = await this.validateLicense();

    if (!license.valid || license.status === 'grace_period') {
      return true;
    }

    const daysUntilExpiry = (license.expiresAt - new Date()) / (1000 * 60 * 60 * 24);
    return daysUntilExpiry <= 7;
  }
}