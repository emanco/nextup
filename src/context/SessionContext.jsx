import React, { createContext, useContext, useState, useCallback } from 'react';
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
    setMemberTimers({});
  }, [setSessionData]);

  // Auto-reset daily
  const { manualReset } = useDailyReset(resetSession);

  const startSession = (teamMembers) => {
    const iceBreaker = selectIceBreaker(teamMembers);
    setSessionData(prev => ({
      ...prev,
      sessionStarted: true,
      iceBreaker: iceBreaker?.id || null,
      currentSpeaker: iceBreaker?.id || null,
    }));
  };

  const selectNextSpeaker = (teamMembers) => {
    const availableMembers = teamMembers.filter(member => member.isAvailable);
    const remainingMembers = availableMembers.filter(
      member => !sessionData.completedMembers.includes(member.id)
    );

    if (remainingMembers.length === 0) {
      // All members have spoken
      setSessionData(prev => ({ ...prev, currentSpeaker: null }));
      return null;
    }

    // Mark previous speaker as completed if there was one
    if (sessionData.currentSpeaker) {
      setSessionData(prev => ({
        ...prev,
        completedMembers: [...prev.completedMembers, prev.currentSpeaker],
      }));
    }

    // Select random from remaining members
    const randomIndex = Math.floor(Math.random() * remainingMembers.length);
    const nextSpeaker = remainingMembers[randomIndex];

    setSessionData(prev => ({
      ...prev,
      currentSpeaker: nextSpeaker.id,
    }));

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

  const getRemainingMembersCount = (teamMembers) => {
    const availableMembers = teamMembers.filter(member => member.isAvailable);
    return availableMembers.length - sessionData.completedMembers.length;
  };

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
      getRemainingMembersCount,
    }}>
      {children}
    </SessionContext.Provider>
  );
}