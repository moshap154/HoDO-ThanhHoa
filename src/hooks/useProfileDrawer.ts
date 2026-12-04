import { useCallback, useMemo, useState } from 'react';
import type { ClanUnit, MapLocationItem } from '../types/genealogy';

export type ProfileTab = 'identity' | 'bio' | 'relatives' | 'legacy' | 'media' | 'settings';

export interface ProfileDrawerState {
  activeTab: ProfileTab;
  selectedUnit: ClanUnit | null;
  isEditing: boolean;
  hasUnsavedChanges: boolean;
}

export function useProfileDrawer() {
  // Tab management
  const [activeTab, setActiveTab] = useState<ProfileTab>('identity');
  const [selectedUnit, setSelectedUnit] = useState<ClanUnit | null>(null);

  // Editing state
  const [isEditing, setIsEditing] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Tab handlers
  const handleTabChange = useCallback((tab: ProfileTab) => {
    setActiveTab(tab);
  }, []);

  const handleSelectUnit = useCallback((unit: ClanUnit | null) => {
    setSelectedUnit(unit);
    setActiveTab('identity');
  }, []);

  const startEditing = useCallback(() => {
    setIsEditing(true);
    setHasUnsavedChanges(false);
  }, []);

  const stopEditing = useCallback(() => {
    setIsEditing(false);
    setHasUnsavedChanges(false);
  }, []);

  const markChanges = useCallback(() => {
    setHasUnsavedChanges(true);
  }, []);

  const discardChanges = useCallback(() => {
    setHasUnsavedChanges(false);
  }, []);

  // Navigation handlers
  const handleClose = useCallback(() => {
    setSelectedUnit(null);
    stopEditing();
  }, [stopEditing]);

  return {
    // State
    activeTab,
    selectedUnit,
    isEditing,
    hasUnsavedChanges,

    // Handlers
    handleTabChange,
    handleSelectUnit,
    startEditing,
    stopEditing,
    markChanges,
    discardChanges,
    handleClose,
  };
}