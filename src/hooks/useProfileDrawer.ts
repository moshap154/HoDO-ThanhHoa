import { useCallback, useMemo, useState, useRef } from 'react';
import type { ClanUnit, MapLocationItem, GeoPointInfo, PrivacyLevel } from '../types/genealogy';

export type ProfileTab = 'identity' | 'bio' | 'relatives' | 'legacy' | 'media' | 'settings';

export interface ProfileDrawerState {
  activeTab: ProfileTab;
  selectedUnit: ClanUnit | null;
  isEditing: boolean;
  hasUnsavedChanges: boolean;
}

// Identity form state
export interface IdentityFormState {
  courtesyName: string;
  gender: 'male' | 'female' | 'unknown';
  solarBirthDate: string;
  lunarBirthDate: string;
  solarDeathDate: string;
  lunarDeathDate: string;
  birthPlace: string;
  occupation: string;
  motherName: string;
  hometown: string;
  residenceArea: string;
  residenceHistoryText: string;
  workplaceArea: string;
  workplacePrivacy: PrivacyLevel;
  gravesiteNote: string;
  gravesiteStatus: 'verified' | 'estimated' | 'unknown';
  burialDate: string;
  graveCaretakerName: string;
  tombstoneImageUrl: string;
  residenceCoords: GeoPointInfo | undefined;
  graveCoords: GeoPointInfo | undefined;
  birthCoords: GeoPointInfo | undefined;
  workplaceCoords: GeoPointInfo | undefined;
  migrationHistory: any[];
}

// Bio form state
export interface BioFormState {
  biography: string;
  achievementsText: string;
  contributionsText: string;
}

// Media state
export interface MediaState {
  mediaUrlInput: string;
  mediaFeedback: string;
}

// Provenance state
export interface ProvenanceFormState {
  sourceName: string;
  sourceProvider: string;
  verifiedBy: string;
}

export function useProfileDrawer() {
  // Tab management
  const [activeTab, setActiveTab] = useState<ProfileTab>('identity');
  const [selectedUnit, setSelectedUnit] = useState<ClanUnit | null>(null);

  // Editing state
  const [isEditing, setIsEditing] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Identity editing state
  const [editingIdentity, setEditingIdentity] = useState(false);
  const [idForm, setIdForm] = useState<IdentityFormState>({
    courtesyName: '',
    gender: 'male',
    solarBirthDate: '',
    lunarBirthDate: '',
    solarDeathDate: '',
    lunarDeathDate: '',
    birthPlace: '',
    occupation: '',
    motherName: '',
    hometown: '',
    residenceArea: '',
    residenceHistoryText: '',
    workplaceArea: '',
    workplacePrivacy: 'branch_only',
    gravesiteNote: '',
    gravesiteStatus: 'unknown',
    burialDate: '',
    graveCaretakerName: '',
    tombstoneImageUrl: '',
    residenceCoords: undefined,
    graveCoords: undefined,
    birthCoords: undefined,
    workplaceCoords: undefined,
    migrationHistory: [],
  });
  const [newMigration, setNewMigration] = useState({
    fromArea: '',
    toArea: '',
    periodLabel: '',
    reason: '',
  });

  // Bio editing state
  const [editingBio, setEditingBio] = useState(false);
  const [bioForm, setBioForm] = useState<BioFormState>({
    biography: '',
    achievementsText: '',
    contributionsText: '',
  });
  const [newMilestone, setNewMilestone] = useState({
    period: '',
    title: '',
    location: '',
    note: '',
  });

  // Media state
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [mediaFeedback, setMediaFeedback] = useState('');

  // Provenance state
  const [editingProvenance, setEditingProvenance] = useState(false);
  const [provForm, setProvForm] = useState<ProvenanceFormState>({
    sourceName: '',
    sourceProvider: '',
    verifiedBy: '',
  });

  // UI states
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [portraitError, setPortraitError] = useState(false);
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

  // Tab handlers
  const handleTabChange = useCallback((tab: ProfileTab) => {
    setActiveTab(tab);
  }, []);

  const handleSelectUnit = useCallback((unit: ClanUnit | null) => {
    setSelectedUnit(unit);
    setActiveTab('identity');
    resetEditingStates();
  }, []);

  const resetEditingStates = useCallback(() => {
    setEditingIdentity(false);
    setEditingBio(false);
    setEditingProvenance(false);
    setPortraitError(false);
    setPrintPreviewOpen(false);
    setCopiedLink(false);
    setMediaFeedback('');
  }, []);

  // Editing handlers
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
    resetEditingStates();
  }, [stopEditing, resetEditingStates]);

  // Form update handlers
  const updateIdForm = useCallback((updates: Partial<IdentityFormState>) => {
    setIdForm(prev => ({ ...prev, ...updates }));
    markChanges();
  }, [markChanges]);

  const updateBioForm = useCallback((updates: Partial<BioFormState>) => {
    setBioForm(prev => ({ ...prev, ...updates }));
    markChanges();
  }, [markChanges]);

  const updateProvForm = useCallback((updates: Partial<ProvenanceFormState>) => {
    setProvForm(prev => ({ ...prev, ...updates }));
    markChanges();
  }, [markChanges]);

  // Reset forms when unit changes
  const resetForms = useCallback((unit: ClanUnit) => {
    setIdForm({
      courtesyName: unit.courtesyName || '',
      gender: unit.gender || (unit.isDaughterGroup ? 'female' : 'male'),
      solarBirthDate: unit.solarBirthDate || '',
      lunarBirthDate: unit.lunarBirthDate || '',
      solarDeathDate: unit.solarDeathDate || '',
      lunarDeathDate: unit.lunarDeathDate || '',
      birthPlace: unit.birthPlace || '',
      occupation: unit.occupation || '',
      motherName: unit.motherName || '',
      hometown: unit.hometown || '',
      residenceArea: unit.residenceArea || '',
      residenceHistoryText: (unit.residenceHistory || []).join('\n'),
      workplaceArea: unit.workplaceArea || '',
      workplacePrivacy: unit.workplacePrivacy || 'branch_only',
      gravesiteNote: unit.gravesiteNote || '',
      gravesiteStatus: unit.gravesiteStatus || 'unknown',
      burialDate: unit.burialDate || '',
      graveCaretakerName: unit.graveCaretakerName || '',
      tombstoneImageUrl: unit.tombstoneImageUrl || '',
      residenceCoords: unit.residenceCoords,
      graveCoords: unit.graveCoords,
      birthCoords: unit.birthCoords,
      workplaceCoords: unit.workplaceCoords,
      migrationHistory: unit.migrationHistory || [],
    });
    setNewMigration({ fromArea: '', toArea: '', periodLabel: '', reason: '' });

    setBioForm({
      biography: unit.biography || '',
      achievementsText: (unit.achievements || []).join('\n'),
      contributionsText: (unit.clanContributions || []).join('\n'),
    });
    setNewMilestone({ period: '', title: '', location: '', note: '' });

    setMediaUrlInput(unit.portraitUrl || '');

    setProvForm({
      sourceName: unit.sourceName || `Phả đồ gốc V1.1 (${unit.sheet})`,
      sourceProvider: unit.sourceProvider || '',
      verifiedBy: unit.verifiedBy || 'activeUserName', // Will be passed from context
    });
  }, []);

  const resetAllStates = useCallback(() => {
    setEditingIdentity(false);
    setEditingBio(false);
    setEditingProvenance(false);
    setPortraitError(false);
    setPrintPreviewOpen(false);
    setCopiedLink(false);
    setMediaFeedback('');
    setHasUnsavedChanges(false);
  }, []);

  return {
    // Core state
    activeTab,
    selectedUnit,
    isEditing,
    hasUnsavedChanges,

    // Identity editing state
    editingIdentity,
    idForm,
    newMigration,
    updateIdForm,
    setEditingIdentity,
    setNewMigration,

    // Bio editing state
    editingBio,
    bioForm,
    newMilestone,
    updateBioForm,
    setEditingBio,
    setNewMilestone,

    // Media state
    mediaUrlInput,
    mediaFeedback,
    setMediaUrlInput,
    setMediaFeedback,

    // Provenance state
    editingProvenance,
    provForm,
    updateProvForm,
    setEditingProvenance,

    // UI states
    qrDataUrl,
    copiedLink,
    portraitError,
    printPreviewOpen,
    setQrDataUrl,
    setCopiedLink,
    setPortraitError,
    setPrintPreviewOpen,

    // All-in-one reset function
    resetAllStates: useCallback(() => {
      setEditingIdentity(false);
      setEditingBio(false);
      setEditingProvenance(false);
      setPortraitError(false);
      setPrintPreviewOpen(false);
      setCopiedLink(false);
      setMediaFeedback('');
      setHasUnsavedChanges(false);
    }, []),

    // Handlers
    handleTabChange,
    handleSelectUnit,
    startEditing,
    stopEditing,
    markChanges,
    discardChanges,
    handleClose,
    resetForms,
    resetAllStates,
  };
}