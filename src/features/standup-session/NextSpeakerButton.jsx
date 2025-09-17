import React from 'react';
import { useTeam } from '../../context/TeamContext';
import { useSession } from '../../context/SessionContext';
import { Shuffle, Play, RotateCcw } from 'lucide-react';

export function NextSpeakerButton() {
  const { teamMembers, getAvailableMembers } = useTeam();
  const { 
    sessionData, 
    startSession, 
    selectNextSpeaker, 
    resetSession, 
    getRemainingMembersCount 
  } = useSession();

  const availableMembers = getAvailableMembers();
  const remainingCount = getRemainingMembersCount(teamMembers);
  
  const handleStartSession = () => {
    if (availableMembers.length > 0) {
      startSession(teamMembers);
    }
  };

  const handleNextSpeaker = () => {
    selectNextSpeaker(teamMembers);
  };

  const handleResetSession = () => {
    console.log('🔴 Reset button clicked!');
    console.log('🔍 resetSession:', resetSession);
    resetSession();
  };

  if (availableMembers.length === 0) {
    return (
      <div className="text-center py-4">
        <p className="text-gray-500 text-sm">
          No available team members for standup.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm mb-4 text-center">
      {!sessionData.sessionStarted ? (
        <div>
          <h3 className="text-lg font-semibold mb-2">Ready to start?</h3>
          <p className="text-sm text-gray-600 mb-4">
            {availableMembers.length} member{availableMembers.length !== 1 ? 's' : ''} available
          </p>
          <button
            onClick={handleStartSession}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md border-none cursor-pointer font-medium text-sm transition-all duration-200 flex items-center gap-2 mx-auto"
          >
            <Play size={16} />
            Start Standup
          </button>
        </div>
      ) : (
        <div>
          <h3 className="text-lg font-semibold mb-2">
            {remainingCount > 0 ? 'Who\'s next?' : 'All done! 🎉'}
          </h3>
          
          {remainingCount > 0 && (
            <p className="text-sm text-gray-600 mb-4">
              {remainingCount} member{remainingCount !== 1 ? 's' : ''} remaining
            </p>
          )}

          <div className="flex items-center justify-center gap-3">
            {remainingCount > 0 ? (
              <button
                onClick={handleNextSpeaker}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-full border-none cursor-pointer font-medium text-sm transition-all duration-200 flex items-center gap-2"
              >
                <Shuffle size={16} />
                Next Speaker
              </button>
            ) : (
              <p className="text-green-600 font-medium">
                Great job, everyone! 👏
              </p>
            )}
            
            <button
              onClick={handleResetSession}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-2 rounded-full border-none cursor-pointer font-medium text-sm transition-all duration-200 flex items-center gap-2"
              title="Reset session"
            >
              <RotateCcw size={16} />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}