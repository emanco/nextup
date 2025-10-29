import React, { useState } from 'react';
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
import { Settings } from 'lucide-react';

function App() {
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);

  return (
    <MultiTeamProvider>
      <TeamProvider>
        <SessionProvider>
          <ChromeExtensionBridge />
          <div className="max-w-sm mx-auto min-h-screen bg-slate-50">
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
            </div>
          </div>
        </SessionProvider>
      </TeamProvider>
    </MultiTeamProvider>
  );
}

export default App;