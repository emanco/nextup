import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useDailyReset } from '../hooks/useDailyReset';
import { useTeamRotation } from '../hooks/useTeamRotation';

const SessionContext = createContext();

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}

export function SessionProvider({ children }) {
  const [sessionData, setSessionData] = useLocalStorage('session-data', {
    completedMembers: [], // Array of member IDs who have shared updates
    currentSpeaker: null, // ID of current speaker
    sessionStarted: false,
    iceBreaker: null, // ID of ice-breaker
  });

  const [memberTimers, setMemberTimers] = useState({}); // In-memory timer states
  const { selectIceBreaker } = useTeamRotation();

  const resetSession = useCallback(() => {
    setSessionData({
      completedMembers: [],
      currentSpeaker: null,
      sessionStarted: false,
      iceBreaker: null,
    });
    
    // First pause all running timers to ensure they stop
    setMemberTimers(prev => {
      const pausedTimers = {};
      Object.keys(prev).forEach(memberId => {
        pausedTimers[memberId] = { ...prev[memberId], shouldPause: true };
      });
      return pausedTimers;
    });
    
    // Then reset all timers after a brief delay to ensure pause takes effect
    setTimeout(() => {
      setMemberTimers(prev => {
        const resetTimers = {};
        Object.keys(prev).forEach(memberId => {
          resetTimers[memberId] = { shouldReset: true };
        });
        return resetTimers;
      });
      
      // Clear all timer flags after reset completes
      setTimeout(() => {
        setMemberTimers({});
      }, 200);
    }, 100);
  }, [setSessionData]);

  // Auto-reset daily
  const { manualReset } = useDailyReset(resetSession);

  const startTimerForSpeaker = (speakerId) => {
    if (speakerId) {
      // Start timer for the current speaker
      setTimeout(() => {
        setMemberTimers(prev => ({
          ...prev,
          [speakerId]: { ...prev[speakerId], shouldStart: true }
        }));
        
        // Clear the shouldStart flag after timer responds
        setTimeout(() => {
          setMemberTimers(prev => {
            const updated = { ...prev };
            if (updated[speakerId]) {
              const { shouldStart, ...rest } = updated[speakerId];
              updated[speakerId] = rest;
            }
            return updated;
          });
        }, 100);
      }, 200); // Small delay to ensure timer component is ready
    }
  };

  const startSession = (teamMembers) => {
    const iceBreaker = selectIceBreaker(teamMembers);
    setSessionData(prev => ({
      ...prev,
      sessionStarted: true,
      iceBreaker: iceBreaker?.id || null,
      currentSpeaker: iceBreaker?.id || null,
    }));
    
    // Automatically start timer for the ice-breaker
    startTimerForSpeaker(iceBreaker?.id);
  };

  const selectNextSpeaker = (teamMembers) => {
    // First, complete all running timers with animation
    completeAllTimers();

    // Mark previous speaker as completed FIRST if there was one
    let updatedCompletedMembers = [...sessionData.completedMembers];
    if (sessionData.currentSpeaker) {
      updatedCompletedMembers = [...sessionData.completedMembers, sessionData.currentSpeaker];
    }

    // Now filter remaining members with the updated completed list
    const availableMembers = teamMembers.filter(member => member.isAvailable);
    const remainingMembers = availableMembers.filter(
      member => !updatedCompletedMembers.includes(member.id)
    );

    if (remainingMembers.length === 0) {
      // All members have spoken
      setSessionData(prev => ({ 
        ...prev, 
        currentSpeaker: null,
        completedMembers: updatedCompletedMembers
      }));
      return null;
    }

    // Select random from remaining members
    const randomIndex = Math.floor(Math.random() * remainingMembers.length);
    const nextSpeaker = remainingMembers[randomIndex];

    // Update session data with both completed members and new current speaker
    setSessionData(prev => ({
      ...prev,
      completedMembers: updatedCompletedMembers,
      currentSpeaker: nextSpeaker.id,
    }));

    // Automatically start timer for the next speaker
    startTimerForSpeaker(nextSpeaker.id);

    return nextSpeaker;
  };

  const markMemberCompleted = (memberId) => {
    setSessionData(prev => ({
      ...prev,
      completedMembers: [...prev.completedMembers.filter(id => id !== memberId), memberId],
      currentSpeaker: prev.currentSpeaker === memberId ? null : prev.currentSpeaker,
    }));
  };

  const isMemberCompleted = (memberId) => {
    return sessionData.completedMembers.includes(memberId);
  };

  const isCurrentSpeaker = (memberId) => {
    return sessionData.currentSpeaker === memberId;
  };

  const isIceBreaker = (memberId) => {
    return sessionData.iceBreaker === memberId;
  };

  // Timer management for individual members
  const setMemberTimer = (memberId, timerState) => {
    setMemberTimers(prev => ({
      ...prev,
      [memberId]: timerState,
    }));
  };

  const getMemberTimer = (memberId) => {
    return memberTimers[memberId] || null;
  };

  const pauseAllTimers = () => {
    setMemberTimers(prev => {
      const updated = {};
      Object.keys(prev).forEach(memberId => {
        if (prev[memberId] && prev[memberId].isRunning) {
          updated[memberId] = { ...prev[memberId], shouldPause: true };
        } else {
          updated[memberId] = prev[memberId];
        }
      });
      return updated;
    });

    // Clear the shouldPause flag after a brief delay to allow timers to respond
    setTimeout(() => {
      setMemberTimers(prev => {
        const updated = {};
        Object.keys(prev).forEach(memberId => {
          if (prev[memberId]) {
            const { shouldPause, ...rest } = prev[memberId];
            updated[memberId] = rest;
          }
        });
        return updated;
      });
    }, 100);
  };

  const completeAllTimers = () => {
    console.log('🎯 completeAllTimers called');
    setMemberTimers(prev => {
      const updated = {};
      console.log('📊 Current member timers:', prev);
      Object.keys(prev).forEach(memberId => {
        if (prev[memberId] && (prev[memberId].isRunning || prev[memberId].timeLeft > 0)) {
          console.log(`⏰ Setting shouldComplete for member ${memberId}:`, prev[memberId]);
          updated[memberId] = { ...prev[memberId], shouldComplete: true };
        } else {
          updated[memberId] = prev[memberId];
        }
      });
      console.log('📊 Updated member timers:', updated);
      return updated;
    });

    // Clear the shouldComplete flag after animation completes
    setTimeout(() => {
      setMemberTimers(prev => {
        const updated = {};
        Object.keys(prev).forEach(memberId => {
          if (prev[memberId]) {
            const { shouldComplete, ...rest } = prev[memberId];
            updated[memberId] = rest;
          }
        });
        return updated;
      });
    }, 1000); // Wait longer for completion animation
  };

  const getRemainingMembersCount = (teamMembers) => {
    const availableMembers = teamMembers.filter(member => member.isAvailable);
    const completedAvailableMembers = sessionData.completedMembers.filter(completedId => 
      availableMembers.some(member => member.id === completedId)
    );
    return availableMembers.length - completedAvailableMembers.length;
  };

  // Effect to notify content script about speaker changes for JIRA filtering
  useEffect(() => {
    if (typeof window !== 'undefined' && window.parent) {
      try {
        const currentSpeakerId = sessionData.currentSpeaker;
        
        // Send message to parent window (content script)
        window.parent.postMessage({
          action: 'speakerChanged',
          speakerId: currentSpeakerId,
          speakerName: currentSpeakerId // Pass ID for now, content script will resolve name
        }, '*');
        
        console.log('📤 Sent speaker change to content script:', currentSpeakerId);
      } catch (error) {
        // Silently ignore errors (normal when running standalone)
      }
    }
  }, [sessionData.currentSpeaker]);

  // Effect to notify when session ends
  useEffect(() => {
    if (typeof window !== 'undefined' && window.parent && sessionData.isActive === false) {
      try {
        window.parent.postMessage({
          action: 'sessionEnded'
        }, '*');
        console.log('📤 Sent session ended to content script');
      } catch (error) {
        // Silently ignore errors (normal when running standalone)
      }
    }
  }, [sessionData.isActive]);

  return (
    <SessionContext.Provider value={{
      sessionData,
      startSession,
      selectNextSpeaker,
      markMemberCompleted,
      isMemberCompleted,
      isCurrentSpeaker,
      isIceBreaker,
      resetSession: manualReset,
      setMemberTimer,
      getMemberTimer,
      pauseAllTimers,
      completeAllTimers,
      getRemainingMembersCount,
    }}>
      {children}
    </SessionContext.Provider>
  );
}