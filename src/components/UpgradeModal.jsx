import React, { useState, useEffect } from 'react';
import { useProFeatures } from '../hooks/useProFeatures';

/**
 * UpgradeModal - Modal for PRO subscription upgrade
 * Shows trial status, pricing, and upgrade options
 */
export function UpgradeModal({ isOpen, onClose, feature = null, reason = null }) {
  const { proStatus, getDeviceInfo } = useProFeatures();
  const [deviceInfo, setDeviceInfo] = useState(null);

  useEffect(() => {
    if (isOpen) {
      getDeviceInfo().then(setDeviceInfo);
    }
  }, [isOpen, getDeviceInfo]);

  if (!isOpen) return null;

  const handleUpgrade = () => {
    // Open LemonSqueezy checkout in new tab
    const checkoutUrl = process.env.REACT_APP_LEMONSQUEEZY_CHECKOUT_URL ||
                       'https://nextupp.lemonsqueezy.com/checkout/buy/your-product-id';

    window.open(checkoutUrl, '_blank');

    // Keep modal open so user can activate license after payment
  };

  const handleActivateLicense = () => {
    // Redirect to activation page
    const activationUrl = `https://nextupp.net/activate?device_id=${deviceInfo?.deviceId}`;
    window.open(activationUrl, '_blank');
  };

  const getModalTitle = () => {
    if (reason === 'trial_expired') {
      return '🚀 Trial Expired - Upgrade to PRO';
    }
    if (reason === 'device_limit_exceeded') {
      return '📱 Device Limit Reached';
    }
    if (feature) {
      return `🌟 ${getFeatureName(feature)} - PRO Feature`;
    }
    return '🚀 Upgrade to NextUp PRO';
  };

  const getFeatureName = (featureKey) => {
    const features = {
      'jira_integration': 'JIRA Integration',
      'multi_team_support': 'Multi-Team Support',
      'advanced_analytics': 'Advanced Analytics',
      'custom_themes': 'Custom Themes',
      'export_data': 'Data Export'
    };
    return features[featureKey] || 'PRO Feature';
  };

  const renderTrialStatus = () => {
    if (proStatus?.type === 'trial') {
      return (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-blue-600">⏰</span>
            <span className="font-medium text-blue-800">Trial Active</span>
          </div>
          <p className="text-blue-700 text-sm">
            {proStatus.daysRemaining} days remaining of your free trial
          </p>
          <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${proStatus.progress}%` }}
            ></div>
          </div>
        </div>
      );
    }

    if (proStatus?.type === 'trial_expired') {
      return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-red-600">⏰</span>
            <span className="font-medium text-red-800">Trial Expired</span>
          </div>
          <p className="text-red-700 text-sm">
            Your free trial ended {proStatus.expiredDaysAgo} days ago
          </p>
        </div>
      );
    }

    return null;
  };

  const renderDeviceLimitWarning = () => {
    if (reason === 'device_limit_exceeded') {
      return (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-orange-600">📱</span>
            <span className="font-medium text-orange-800">Device Limit Reached</span>
          </div>
          <p className="text-orange-700 text-sm">
            Your PRO license is already active on 3 devices.
            Remove a device to use NextUp PRO here.
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              {getModalTitle()}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-xl"
            >
              ×
            </button>
          </div>

          {/* Status alerts */}
          {renderTrialStatus()}
          {renderDeviceLimitWarning()}

          {/* PRO Features */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">
              ✨ PRO Features Include:
            </h3>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>JIRA Integration - Connect your tickets</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Multi-Team Support - Manage multiple teams</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Advanced Analytics - Track team performance</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Custom Themes - Personalize your experience</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Data Export - Backup your team data</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-500">✓</span>
                <span>Use on 3 devices - Desktop, mobile, tablet</span>
              </li>
            </ul>
          </div>

          {/* Pricing */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900 mb-1">
                $9.99<span className="text-lg font-normal text-gray-600">/month</span>
              </div>
              <p className="text-sm text-gray-600">
                Cancel anytime • 3-day grace period if payment fails
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-3">
            {reason === 'device_limit_exceeded' ? (
              <button
                onClick={handleActivateLicense}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Manage Devices
              </button>
            ) : (
              <button
                onClick={handleUpgrade}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-purple-700 transition-all"
              >
                🚀 Upgrade to PRO
              </button>
            )}

            <button
              onClick={handleActivateLicense}
              className="w-full border border-gray-300 text-gray-700 py-3 px-4 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              Already have PRO? Activate License
            </button>

            <button
              onClick={onClose}
              className="w-full text-gray-500 py-2 px-4 text-sm hover:text-gray-700 transition-colors"
            >
              Continue with Free Version
            </button>
          </div>

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Secure payments powered by LemonSqueezy
              <br />
              30-day money-back guarantee
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}