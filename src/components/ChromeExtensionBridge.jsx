import { useEffect } from 'react';
import { useTeam } from '../context/TeamContext';

export function ChromeExtensionBridge() {
  const { teamMembers } = useTeam();

  useEffect(() => {
    // Expose function to resolve speaker ID to name for chrome extension
    window.nextupGetSpeakerName = (speakerId) => {
      console.log('🔍 Resolving speaker name for ID:', speakerId);
      console.log('📋 Available team members:', teamMembers);
      
      if (!speakerId || !teamMembers || teamMembers.length === 0) {
        console.log('⚠️ No speaker ID or team members available');
        return null;
      }

      const member = teamMembers.find(member => member.id === speakerId);
      const resolvedName = member ? member.name : null;
      
      console.log('✅ Resolved speaker name:', resolvedName);
      return resolvedName;
    };

    // Cleanup function
    return () => {
      if (window.nextupGetSpeakerName) {
        delete window.nextupGetSpeakerName;
      }
    };
  }, [teamMembers]);

  // This component doesn't render anything
  return null;
}