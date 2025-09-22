import React, { useState } from 'react';
import { Modal } from '../../components/Modal';
import { useTeam } from '../../context/TeamContext';
import { Avatar } from '../../components/Avatar';
import { Trash2 } from 'lucide-react';
import { useProFeatures } from '../../hooks/useProFeatures';
import { UpgradeModal } from '../../components/UpgradeModal';

export function TeamManagementModal({ isOpen, onClose }) {
  const { teamMembers, addTeamMember, addMultipleTeamMembers, removeTeamMember, generateAvatarColor } = useTeam();
  const { canUseProFeature, getFeatureGateInfo } = useProFeatures();
  const [newMemberName, setNewMemberName] = useState('');
  const [bulkMembers, setBulkMembers] = useState('');
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const handleAddMember = (e) => {
    e.preventDefault();
    if (newMemberName.trim()) {
      addTeamMember(newMemberName);
      setNewMemberName('');
    }
  };

  const handleBulkAdd = () => {
    // Check if user can use multi-team features for bulk add
    if (!canUseProFeature('multi_team_support')) {
      setShowUpgradeModal(true);
      return;
    }

    const names = bulkMembers
      .split(/[,\n]/)
      .map(name => name.trim())
      .filter(name => name);

    if (names.length > 0) {
      addMultipleTeamMembers(names);
      setBulkMembers('');
    }
  };

  const bulkAddGateInfo = getFeatureGateInfo('multi_team_support');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Team Management">
      <div className="space-y-6">
        {/* Add Single Member */}
        <div>
          <h3 className="text-sm font-medium mb-2">Add Team Member</h3>
          <form onSubmit={handleAddMember} className="flex gap-2">
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              placeholder="Enter name..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
            />
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-md text-sm border-none cursor-pointer font-medium transition-all duration-200"
              disabled={!newMemberName.trim()}
            >
              Add
            </button>
          </form>
        </div>

        {/* Bulk Add - PRO Feature */}
        <div className={!bulkAddGateInfo.allowed ? 'opacity-60' : ''}>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium">Add Multiple Members</h3>
            {!bulkAddGateInfo.allowed && (
              <span className="bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                PRO
              </span>
            )}
          </div>
          <textarea
            value={bulkMembers}
            onChange={(e) => setBulkMembers(e.target.value)}
            placeholder={bulkAddGateInfo.allowed ?
              "Paste names separated by commas or new lines..." :
              "Upgrade to PRO to bulk add team members..."
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm h-20 resize-none"
            disabled={!bulkAddGateInfo.allowed}
          />
          <div className="flex items-center justify-between mt-2">
            <button
              onClick={handleBulkAdd}
              className={`px-4 py-2 rounded-md text-sm border-none cursor-pointer font-medium transition-all duration-200 ${
                bulkAddGateInfo.allowed
                  ? 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                  : 'bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:from-blue-600 hover:to-purple-600'
              }`}
              disabled={bulkAddGateInfo.allowed && !bulkMembers.trim()}
            >
              {bulkAddGateInfo.allowed ? 'Add All' : '🚀 Upgrade to PRO'}
            </button>
            {!bulkAddGateInfo.allowed && (
              <span className="text-xs text-gray-500">
                {bulkAddGateInfo.message}
              </span>
            )}
          </div>
        </div>

        {/* Current Team Members */}
        <div>
          <h3 className="text-sm font-medium mb-2">
            Current Team ({teamMembers.length})
          </h3>
          {teamMembers.length === 0 ? (
            <p className="text-sm text-gray-500 italic">No team members yet.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {teamMembers.map(member => (
                <div key={member.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded">
                  <Avatar 
                    name={member.name} 
                    color={generateAvatarColor(member.name)}
                    size="sm"
                  />
                  <span className="flex-1 text-sm">{member.name}</span>
                  <button
                    onClick={() => removeTeamMember(member.id)}
                    className="p-1 text-red-600 hover:bg-red-50 rounded"
                    title="Remove member"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upgrade Modal */}
      <UpgradeModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        feature="multi_team_support"
        reason={bulkAddGateInfo.reason}
      />
    </Modal>
  );
}