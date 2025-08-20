import React, { useState } from 'react';
import { TeamProvider } from './context/TeamContext';
import { SessionProvider } from './context/SessionContext';
import { DateDisplay } from './features/daily-elements/DateDisplay';
import { QuoteDisplay } from './features/daily-elements/QuoteDisplay';
import { StandupTable } from './features/standup-session/StandupTable';
import { NextSpeakerButton } from './features/standup-session/NextSpeakerButton';
import { TeamManagementModal } from './features/team-management/TeamManagementModal';
import { Settings } from 'lucide-react';

function App() {
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);

  return (
    <TeamProvider>
      <SessionProvider>
        <div className="max-w-sm mx-auto p-4 min-h-screen bg-slate-50">
          {/* Header */}
          <header className="text-center mb-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-1">
              NextUp
            </h1>
            <p className="text-sm text-gray-600">
              Daily Standup Assistant
            </p>
          </header>

          {/* Date Display */}
          <DateDisplay />

          {/* Daily Quote */}
          <QuoteDisplay />

          {/* Team Management Button */}
          <div className="flex justify-end mb-4">
            <button
              onClick={() => setIsTeamModalOpen(true)}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-md border-none cursor-pointer text-sm font-medium transition-all duration-200 flex items-center gap-2"
            >
              <Settings size={16} />
              Manage Team
            </button>
          </div>

          {/* Main Standup Interface */}
          <div className="space-y-4">
            <NextSpeakerButton />
            <StandupTable />
          </div>

          {/* Footer */}
          <footer className="text-center mt-8 py-4 text-xs text-gray-400">
            <p>Built for better standups 🚀</p>
          </footer>

          {/* Team Management Modal */}
          <TeamManagementModal
            isOpen={isTeamModalOpen}
            onClose={() => setIsTeamModalOpen(false)}
          />
        </div>
      </SessionProvider>
    </TeamProvider>
  );
}

export default App;