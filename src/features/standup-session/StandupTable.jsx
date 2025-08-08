import React from 'react';
import { useTeam } from '../../context/TeamContext';
import { useSession } from '../../context/SessionContext';
import { Avatar } from '../../components/Avatar';
import { Timer } from '../../components/Timer';
import { Crown, UserCheck, UserX, User } from 'lucide-react';

export function StandupTable() {
  const { teamMembers, toggleAvailability, generateAvatarColor } = useTeam();
  const { 
    isMemberCompleted, 
    isCurrentSpeaker, 
    isIceBreaker,
    setMemberTimer,
    markMemberCompleted 
  } = useSession();

  const handleTimerChange = (memberId, timerState) => {
    setMemberTimer(memberId, timerState);
  };

  if (teamMembers.length === 0) {
    return (
      <div className="card text-center py-8">
        <p className="text-gray-500 mb-4">No team members added yet.</p>
        <p className="text-sm text-gray-400">
          Click "Manage Team" to get started!
        </p>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th className="w-12"></th>
              <th>Member</th>
              <th className="w-20 text-center">Status</th>
              <th className="w-24 text-center">Timer</th>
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
                  {/* Avatar & Crown */}
                  <td className="relative">
                    <div className="flex items-center justify-center">
                      <Avatar 
                        name={member.name} 
                        color={generateAvatarColor(member.name)}
                        size="sm"
                      />
                      {iceBreaker && (
                        <Crown 
                          size={12} 
                          className="absolute -top-1 -right-1 text-yellow-500 fill-current"
                        />
                      )}
                    </div>
                  </td>

                  {/* Name */}
                  <td className="font-medium">
                    {member.name}
                    {currentSpeaker && (
                      <span className="ml-2 text-xs text-blue-600 font-normal">
                        (Speaking)
                      </span>
                    )}
                  </td>

                  {/* Status Toggle */}
                  <td className="text-center">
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
                  </td>

                  {/* Timer */}
                  <td className="text-center">
                    {member.isAvailable && !completed && (
                      <Timer
                        memberId={member.id}
                        onTimerChange={handleTimerChange}
                        defaultMinutes={1}
                      />
                    )}
                    {completed && (
                      <button
                        onClick={() => markMemberCompleted(member.id)}
                        className="btn btn-secondary text-xs px-2 py-1"
                      >
                        Done ✓
                      </button>
                    )}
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