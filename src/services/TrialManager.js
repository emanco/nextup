import { ProTierManager } from './ProTierManager.js';

/**
 * TrialManager - Handles 7-day PRO trial functionality
 * Tracks trial start, expiration, and provides trial status
 */
export class TrialManager extends ProTierManager {
  constructor() {
    super();
    this.trialDays = 7;
  }

  /**
   * Initialize trial for new users
   * Only starts trial if not already started
   */
  async initializeTrial() {
    const trialStart = await this.getStorage('trialStart');

    if (!trialStart) {
      // First time user - start trial automatically
      const startTime = Date.now();
      await this.setStorage('trialStart', startTime.toString());
      await this.setStorage('trialActive', 'true');

      console.log('PRO trial started - 7 days of full access');

      return {
        isTrialActive: true,
        daysRemaining: this.trialDays,
        startDate: new Date(startTime),
        expiryDate: new Date(startTime + this.trialDuration),
        isNewTrial: true
      };
    }

    // Return current trial status
    return this.getTrialStatus();
  }

  /**
   * Get current trial status
   */
  async getTrialStatus() {
    const trialStart = await this.getStorage('trialStart');

    if (!trialStart) {
      return {
        isTrialActive: false,
        daysRemaining: 0,
        hasTrialExpired: false,
        neverStarted: true
      };
    }

    const startTime = parseInt(trialStart);
    const currentTime = Date.now();
    const elapsedTime = currentTime - startTime;
    const elapsedDays = elapsedTime / (1000 * 60 * 60 * 24);

    if (elapsedDays <= this.trialDays) {
      // Trial still active
      const daysRemaining = Math.max(0, Math.ceil(this.trialDays - elapsedDays));
      const hoursRemaining = Math.max(0, Math.ceil((this.trialDuration - elapsedTime) / (1000 * 60 * 60)));

      return {
        isTrialActive: true,
        daysRemaining,
        hoursRemaining: hoursRemaining % 24,
        startDate: new Date(startTime),
        expiryDate: new Date(startTime + this.trialDuration),
        hasTrialExpired: false
      };
    } else {
      // Trial has expired
      await this.setStorage('trialActive', 'false');

      return {
        isTrialActive: false,
        daysRemaining: 0,
        startDate: new Date(startTime),
        expiryDate: new Date(startTime + this.trialDuration),
        hasTrialExpired: true,
        expiredDaysAgo: Math.floor(elapsedDays - this.trialDays)
      };
    }
  }

  /**
   * Check if trial has just expired (within last 24 hours)
   * Useful for showing "trial just expired" messaging
   */
  async hasTrialJustExpired() {
    const status = await this.getTrialStatus();

    if (!status.hasTrialExpired) {
      return false;
    }

    return status.expiredDaysAgo <= 1;
  }

  /**
   * Get trial progress percentage (0-100)
   */
  async getTrialProgress() {
    const status = await this.getTrialStatus();

    if (status.neverStarted) {
      return 0;
    }

    if (status.hasTrialExpired) {
      return 100;
    }

    const elapsed = Date.now() - status.startDate.getTime();
    const progress = (elapsed / this.trialDuration) * 100;

    return Math.min(100, Math.max(0, progress));
  }

  /**
   * Reset trial (for testing purposes only)
   * Should not be used in production
   */
  async resetTrial() {
    if (process.env.NODE_ENV !== 'development') {
      console.warn('Trial reset is only available in development mode');
      return false;
    }

    await this.removeStorage('trialStart');
    await this.removeStorage('trialActive');

    console.log('Trial reset - ready for new trial initialization');
    return true;
  }

  /**
   * Get human-readable trial status message
   */
  async getTrialStatusMessage() {
    const status = await this.getTrialStatus();

    if (status.neverStarted) {
      return 'PRO trial available - start using PRO features to begin';
    }

    if (status.isTrialActive) {
      if (status.daysRemaining > 1) {
        return `PRO trial: ${status.daysRemaining} days remaining`;
      } else if (status.daysRemaining === 1) {
        return `PRO trial: Last day remaining`;
      } else {
        return `PRO trial: ${status.hoursRemaining} hours remaining`;
      }
    }

    if (status.hasTrialExpired) {
      if (status.expiredDaysAgo === 0) {
        return 'PRO trial expired today - upgrade to continue';
      } else {
        return `PRO trial expired ${status.expiredDaysAgo} days ago`;
      }
    }

    return 'PRO trial status unknown';
  }
}