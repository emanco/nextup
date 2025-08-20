import { useLocalStorage } from './useLocalStorage';

export function useTeamRotation() {
  const [rotationHistory, setRotationHistory] = useLocalStorage('rotation-history', []);
  const [currentRotationCycle, setCurrentRotationCycle] = useLocalStorage('current-rotation-cycle', []);

  const selectIceBreaker = (teamMembers) => {
    if (!teamMembers || teamMembers.length === 0) return null;

    const availableMembers = teamMembers.filter(member => member.isAvailable);
    if (availableMembers.length === 0) return null;

    const today = new Date().toDateString();
    const availableMemberIds = availableMembers.map(m => m.id);

    // Clean up current cycle - remove members who are no longer available
    const cleanedCycle = currentRotationCycle.filter(memberId => 
      availableMemberIds.includes(memberId)
    );

    // Add any new available members to the cycle
    const newMembers = availableMemberIds.filter(id => !cleanedCycle.includes(id));
    let updatedCycle = [...cleanedCycle, ...newMembers];

    // If cycle is empty or all members have been selected, start new cycle
    if (updatedCycle.length === 0) {
      // Shuffle available members for random order in new cycle
      updatedCycle = [...availableMemberIds].sort(() => Math.random() - 0.5);
    }

    // Select randomly from available members in current cycle
    const randomIndex = Math.floor(Math.random() * updatedCycle.length);
    const selectedId = updatedCycle[randomIndex];
    const selected = availableMembers.find(member => member.id === selectedId);

    // Remove selected member from cycle
    const remainingCycle = updatedCycle.filter(id => id !== selectedId);

    // Update storage
    setCurrentRotationCycle(remainingCycle);
    setRotationHistory(prev => [
      ...prev,
      { memberId: selectedId, date: today }
    ]);

    return selected;
  };

  return {
    selectIceBreaker,
    rotationHistory,
  };
}