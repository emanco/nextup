import React, { useCallback } from 'react';
import { useTeam } from '../../context/TeamContext';
import { useSession } from '../../context/SessionContext';
import { AvatarWithTimer } from '../../components/AvatarWithTimer';
import { Crown, UserCheck, UserX, User } from 'lucide-react';

export function StandupTable() {
  const { teamMembers, toggleAvailability, generateAvatarColor } = useTeam();
  const { 
    isMemberCompleted, 
    isCurrentSpeaker, 
    isIceBreaker,
    setMemberTimer,
    getMemberTimer
  } = useSession();

  const handleTimerChange = useCallback((memberId, timerState) => {
    setMemberTimer(memberId, timerState);
  }, [setMemberTimer]);

  if (teamMembers.length === 0) {
    return (
      <div className="bg-white rounded-lg p-6 shadow-sm mb-4 text-center py-8">
        <p className="text-gray-500 mb-4">No team members added yet.</p>
        <p className="text-sm text-gray-400">
          Click "Manage Team" to get started!
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm mb-4">
      <div className="table-container">
        <table className="w-full border-collapse mt-4">
          <thead>
            <tr>
              <th className="w-16 p-3 text-left border-b border-gray-200 font-semibold text-gray-700 bg-gray-50"></th>
              <th className="p-3 text-left border-b border-gray-200 font-semibold text-gray-700 bg-gray-50">Member</th>
              <th className="w-20 text-center p-3 border-b border-gray-200 font-semibold text-gray-700 bg-gray-50">Status</th>
            </tr>
          </thead>
          <tbody>
            {teamMembers.map(member => {
              const completed = isMemberCompleted(member.id);
              const currentSpeaker = isCurrentSpeaker(member.id);
              const iceBreaker = isIceBreaker(member.id);
              
              return (
                <tr 
                  key={member.id}
                  className={`
                    ${currentSpeaker ? 'bg-blue-50 border-l-4 border-blue-400' : ''}
                    ${completed ? 'opacity-60' : ''}
                  `}
                >
                  {/* Avatar with Timer & Crown */}
                  <td className="relative p-3 border-b border-gray-200">
                    <div className="flex items-center justify-center">
                      <AvatarWithTimer 
                        name={member.name} 
                        color={generateAvatarColor(member.name)}
                        size="md"
                        memberId={member.id}
                        onTimerChange={handleTimerChange}
                        timerState={getMemberTimer(member.id)}
                        isCurrentSpeaker={currentSpeaker}
                        defaultMinutes={1}
                        showTimer={member.isAvailable && !completed}
                      />
                      {iceBreaker && (
                        <Crown 
                          size={12} 
                          className="absolute inset-6 top-0 flex justify-center text-yellow-500 fill-current z-20"
                        />
                      )}
                    </div>
                  </td>

                  {/* Name */}
                  <td className="font-medium p-0.5 border-b border-gray-200">
                    {member.name}
                    {currentSpeaker && (
                      <span className="clear-both ml-2 text-xs text-blue-600 font-normal">
                        (Speaking)
                      </span>
                    )}
                  </td>

                  {/* Status Toggle */}
                  <td className="text-center p-3 border-b border-gray-200">
                    <button
                      onClick={() => toggleAvailability(member.id)}
                      className={`p-1 rounded hover:bg-gray-100 ${
                        member.isAvailable ? 'text-green-600' : 'text-red-600'
                      }`}
                      title={member.isAvailable ? 'Available' : 'Unavailable'}
                    >
                      {completed ? (
                        <UserCheck size={16} className="text-gray-400" />
                      ) : member.isAvailable ? (
                        <User size={16} />
                      ) : (
                        <UserX size={16} />
                      )}
                    </button>
                    {/*{completed && (
                      <button
                        onClick={() => markMemberCompleted(member.id)}
                        className="bg-gray-200 hover:bg-gray-300 text-gray-700 border-none cursor-pointer transition-all duration-200 text-xs px-2 py-1 ml-2 rounded-md"
                      >
                        Done ✓
                      </button>
                    )}*/}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}