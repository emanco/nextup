import React, { useState, useEffect } from 'react';
import { MultiTeamProvider } from './context/MultiTeamContext';
import { TeamProvider } from './context/TeamContext';
import { SessionProvider } from './context/SessionContext';
import { TeamDropdown } from './components/TeamDropdown';
import { ChromeExtensionBridge } from './components/ChromeExtensionBridge';
import { DateDisplay } from './features/daily-elements/DateDisplay';
import { QuoteDisplay } from './features/daily-elements/QuoteDisplay';
import { StandupTable } from './features/standup-session/StandupTable';
import { NextSpeakerButton } from './features/standup-session/NextSpeakerButton';
import { TeamManagementModal } from './features/team-management/TeamManagementModal';
import { useProFeatures } from './hooks/useProFeatures';
import { UpgradeModal } from './components/UpgradeModal';
import { Settings, Crown } from 'lucide-react';

function AppContent() {
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [showTrialExpiredModal, setShowTrialExpiredModal] = useState(false);
  const { proStatus, isExpired, isTrialActive } = useProFeatures();

  // Show upgrade modal when trial expires (once per session)
  useEffect(() => {
    if (proStatus?.type === 'trial_expired' && !localStorage.getItem('trialExpiredShown')) {
      setShowTrialExpiredModal(true);
      localStorage.setItem('trialExpiredShown', 'true');
    }
  }, [proStatus]);

  const renderProStatusBanner = () => {
    if (!proStatus) return null;

    if (isTrialActive) {
      return (
        <div className="bg-gradient-to-r from-blue-500 to-purple-500 text-white p-2 text-center text-xs">
          <div className="flex items-center justify-center gap-1">
            <Crown size={12} />
            <span>PRO Trial: {proStatus.daysRemaining} days remaining</span>
          </div>
        </div>
      );
    }

    if (proStatus.type === 'licensed' && proStatus.status === 'active') {
      return (
        <div className="bg-gradient-to-r from-green-500 to-blue-500 text-white p-2 text-center text-xs">
          <div className="flex items-center justify-center gap-1">
            <Crown size={12} />
            <span>NextUp PRO Active</span>
          </div>
        </div>
      );
    }

    if (proStatus.type === 'licensed' && proStatus.status === 'grace_period') {
      return (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-2 text-center text-xs">
          <div className="flex items-center justify-center gap-1">
            <Crown size={12} />
            <span>PRO: {proStatus.graceDaysRemaining} days to renew</span>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="max-w-sm mx-auto min-h-screen bg-slate-50">
      {/* PRO Status Banner */}
      {renderProStatusBanner()}

      <div className="flex-1">
            {/* Team Selection */}
            <div className="p-4 pb-2 border-b border-gray-200">
              <TeamDropdown />
            </div>

            <div className="p-4">
              {/* Date Display */}
              <DateDisplay />

              {/* Daily Quote */}
              <QuoteDisplay />

              {/* Main Standup Interface */}
              <div className="space-y-4">
                <NextSpeakerButton />
                <StandupTable />
              </div>

              {/* Footer */}
              <footer className="text-center mt-1 py-1 text-xs text-gray-400 space-y-2">
                <div>
                  <button
                    onClick={() => setIsTeamModalOpen(true)}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-full border-none cursor-pointer text-sm font-medium transition-all duration-200 flex items-center gap-2 mx-auto"
                  >
                    <Settings size={16} />
                    Manage Team
                  </button>
                </div>
                <p>Built for better standups 🚀</p>
              </footer>

              {/* Team Management Modal */}
              <TeamManagementModal
                isOpen={isTeamModalOpen}
                onClose={() => setIsTeamModalOpen(false)}
              />

              {/* Trial Expired Modal */}
              <UpgradeModal
                isOpen={showTrialExpiredModal}
                onClose={() => setShowTrialExpiredModal(false)}
                reason="trial_expired"
              />
            </div>
          </div>
        </div>
      );
    }

    function App() {
      return (
        <MultiTeamProvider>
          <TeamProvider>
            <SessionProvider>
              <ChromeExtensionBridge />
              <AppContent />
            </SessionProvider>
          </TeamProvider>
        </MultiTeamProvider>
      );
    }

    export default App;