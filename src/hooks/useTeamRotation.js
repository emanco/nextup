import { useLocalStorage } from './useLocalStorage';

export function useTeamRotation() {
  const [rotationHistory, setRotationHistory] = useLocalStorage('rotation-history', []);

  const selectIceBreaker = (teamMembers) => {
    if (!teamMembers || teamMembers.length === 0) return null;

    const availableMembers = teamMembers.filter(member => member.isAvailable);
    if (availableMembers.length === 0) return null;

    // If no history, start with first available member
    if (rotationHistory.length === 0) {
      const selected = availableMembers[0];
      setRotationHistory([{ memberId: selected.id, date: new Date().toDateString() }]);
      return selected;
    }

    // Find members who haven't been ice-breaker recently
    const today = new Date().toDateString();
    const recentHistory = rotationHistory.filter(
      entry => new Date(entry.date).getTime() > Date.now() - (7 * 24 * 60 * 60 * 1000) // Last 7 days
    );

    const membersInRecentHistory = new Set(recentHistory.map(entry => entry.memberId));
    
    // Prefer members who haven't been ice-breaker recently
    let candidateMembers = availableMembers.filter(member => !membersInRecentHistory.has(member.id));
    
    // If all members have been ice-breaker recently, use all available members
    if (candidateMembers.length === 0) {
      candidateMembers = availableMembers;
    }

    // Sort by how recently they were ice-breaker (least recent first)
    candidateMembers.sort((a, b) => {
      const aLastTime = rotationHistory
        .filter(entry => entry.memberId === a.id)
        .map(entry => new Date(entry.date).getTime())
        .sort((x, y) => y - x)[0] || 0;
      
      const bLastTime = rotationHistory
        .filter(entry => entry.memberId === b.id)
        .map(entry => new Date(entry.date).getTime())
        .sort((x, y) => y - x)[0] || 0;

      return aLastTime - bLastTime;
    });

    const selected = candidateMembers[0];
    
    // Update rotation history
    setRotationHistory(prev => [
      ...prev,
      { memberId: selected.id, date: today }
    ]);

    return selected;
  };

  return {
    selectIceBreaker,
    rotationHistory,
  };
}