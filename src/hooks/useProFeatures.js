import { useState, useEffect, useCallback } from 'react';
import { TrialManager } from '../services/TrialManager.js';
import { LicenseManager } from '../services/LicenseManager.js';

/**
 * useProFeatures Hook - Manages PRO feature access and status
 * Provides trial status, license validation, and feature gating
 */
export function useProFeatures() {
  const [proStatus, setProStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize managers
  const trialManager = new TrialManager();
  const licenseManager = new LicenseManager();

  /**
   * Check current PRO status (license or trial)
   */
  const checkProStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // First check for active license
      const license = await licenseManager.validateLicense();

      if (license.valid) {
        setProStatus({
          type: 'licensed',
          status: license.status,
          email: license.email,
          plan: license.plan,
          expiresAt: license.expiresAt,
          graceExpiresAt: license.graceExpiresAt,
          graceDaysRemaining: license.graceDaysRemaining,
          devicesUsed: license.devicesUsed,
          maxDevices: license.maxDevices,
          isDeviceRegistered: license.isDeviceRegistered,
          subscriptionId: license.subscriptionId,
          message: license.message
        });
        return;
      }

      // No license, check trial status
      const trial = await trialManager.getTrialStatus();

      if (trial.isTrialActive) {
        setProStatus({
          type: 'trial',
          daysRemaining: trial.daysRemaining,
          hoursRemaining: trial.hoursRemaining,
          startDate: trial.startDate,
          expiryDate: trial.expiryDate,
          progress: await trialManager.getTrialProgress(),
          message: await trialManager.getTrialStatusMessage()
        });
      } else if (trial.hasTrialExpired) {
        setProStatus({
          type: 'trial_expired',
          expiredDaysAgo: trial.expiredDaysAgo,
          startDate: trial.startDate,
          expiryDate: trial.expiryDate,
          message: await trialManager.getTrialStatusMessage()
        });
      } else {
        // New user - initialize trial
        const newTrial = await trialManager.initializeTrial();
        setProStatus({
          type: 'trial',
          daysRemaining: newTrial.daysRemaining,
          startDate: newTrial.startDate,
          expiryDate: newTrial.expiryDate,
          isNewTrial: newTrial.isNewTrial,
          progress: 0,
          message: 'PRO trial started - 7 days of full access!'
        });
      }
    } catch (err) {
      console.error('Error checking PRO status:', err);
      setError(err.message);
      setProStatus({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Check if a specific PRO feature can be used
   */
  const canUseProFeature = useCallback((_featureName) => {
    if (!proStatus) return false;

    // Allow during trial or active license
    if (proStatus.type === 'trial' ||
        (proStatus.type === 'licensed' && ['active', 'grace_period'].includes(proStatus.status))) {
      return true;
    }

    return false;
  }, [proStatus]);

  /**
   * Get feature gate info for UI display
   */
  const getFeatureGateInfo = useCallback((featureName) => {
    if (!proStatus) {
      return {
        allowed: false,
        reason: 'loading',
        message: 'Checking PRO status...'
      };
    }

    if (canUseProFeature(featureName)) {
      let message = 'PRO feature available';

      if (proStatus.type === 'trial') {
        message = `Trial: ${proStatus.daysRemaining} days remaining`;
      } else if (proStatus.status === 'grace_period') {
        message = `Grace period: ${proStatus.graceDaysRemaining} days to renew`;
      }

      return {
        allowed: true,
        status: proStatus.type === 'licensed' ? proStatus.status : 'trial',
        message
      };
    }

    // Feature not allowed
    let reason = 'upgrade_required';
    let message = 'Upgrade to PRO to use this feature';

    if (proStatus.type === 'trial_expired') {
      reason = 'trial_expired';
      message = `Free trial expired ${proStatus.expiredDaysAgo} days ago`;
    } else if (proStatus.type === 'licensed' && proStatus.status === 'expired') {
      reason = 'license_expired';
      message = 'PRO subscription has expired';
    }

    return {
      allowed: false,
      reason,
      message,
      proStatus
    };
  }, [proStatus, canUseProFeature]);

  /**
   * Activate a license token
   */
  const activateLicense = useCallback(async (token) => {
    try {
      const result = await licenseManager.storeLicense(token);

      if (result.success) {
        // Refresh status after activation
        await checkProStatus();
        return { success: true, message: 'PRO license activated successfully!' };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('License activation error:', error);
      return { success: false, error: error.message };
    }
  }, [checkProStatus]);

  /**
   * Remove current license (sign out)
   */
  const removeLicense = useCallback(async () => {
    try {
      await licenseManager.removeLicense();
      await checkProStatus(); // Refresh status
      return { success: true };
    } catch (error) {
      console.error('Error removing license:', error);
      return { success: false, error: error.message };
    }
  }, [checkProStatus]);

  /**
   * Get device information
   */
  const getDeviceInfo = useCallback(async () => {
    return await licenseManager.getDeviceStatus();
  }, []);

  /**
   * Check if needs renewal reminder
   */
  const needsRenewal = useCallback(async () => {
    if (proStatus?.type !== 'licensed') return false;
    return await licenseManager.needsRenewal();
  }, [proStatus]);

  /**
   * Force refresh PRO status
   */
  const refreshStatus = useCallback(() => {
    return checkProStatus();
  }, [checkProStatus]);

  // Initialize on mount
  useEffect(() => {
    checkProStatus();
  }, [checkProStatus]);

  // Auto-refresh status periodically (every 5 minutes)
  useEffect(() => {
    const interval = setInterval(() => {
      checkProStatus();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [checkProStatus]);

  return {
    // Status
    proStatus,
    loading,
    error,

    // Feature checking
    canUseProFeature,
    getFeatureGateInfo,

    // License management
    activateLicense,
    removeLicense,
    getDeviceInfo,
    needsRenewal,

    // Utilities
    refreshStatus,
    checkProStatus,

    // Computed properties
    isProActive: canUseProFeature('any'),
    isTrialActive: proStatus?.type === 'trial',
    isLicensed: proStatus?.type === 'licensed',
    isExpired: proStatus?.type === 'trial_expired' ||
               (proStatus?.type === 'licensed' && proStatus.status === 'expired'),
    isGracePeriod: proStatus?.type === 'licensed' && proStatus.status === 'grace_period'
  };
}