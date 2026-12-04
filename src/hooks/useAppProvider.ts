import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import type { NavTab } from '../components/Header';
import {
  DEFAULT_MEMBER_WALLET,
  DEFAULT_UI_PREFERENCES,
} from '../data/seedData';
import type {
  AuthSessionState,
  ClanEvent,
  ClanUnit,
  IncenseTribute,
  MapLocationItem,
  OfflineQueueItem,
  Proposal,
  RoleId,
  UiPreferences,
} from '../types/genealogy';
import { getFirebaseServices } from '../utils/firebaseClient';
import {
  filterUnitByRoleAndMatrix,
} from '../utils/p0p1p2AndDashboard';
import { filterMapLocationsForRole } from '../utils/syncEngine';

// Simplified workspace state for refactoring
interface SimplifiedWorkspaceState {
  dataset?: {
    units: ClanUnit[];
    familyName: string;
  };
  proposals: Proposal[];
  events: ClanEvent[];
  tributes: IncenseTribute[];
  mapLocations: MapLocationItem[];
  offlineQueue: OfflineQueueItem[];
}

export function useAppProvider() {
  // Core app state
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Authentication state
  const [authSession, setAuthSession] = useState<AuthSessionState>({
    status: 'public',
    uid: null,
    email: null,
    displayName: null,
    emailVerified: false,
    role: 'guest',
    branchScope: '',
    revoked: false,
    sessionNonce: 0,
    previewRoleOverride: null,
  });

  // Navigation state
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedUnitUid, setSelectedUnitUid] = useState<string | null>(null);

  // Preferences state
  const [uiPreferences, setUiPreferences] = useState<UiPreferences>(DEFAULT_UI_PREFERENCES);

  // Simplified state for migration
  const [workspaceState, setWorkspaceState] = useState<SimplifiedWorkspaceState | null>(null);

  // Derived state
  const effectiveRole: RoleId = authSession.role;
  const effectiveBranchScope = authSession.branchScope || '';

  // Data filtering - simplified version
  const { filteredUnits, filteredMapLocations } = useMemo(() => {
    if (!workspaceState) return { filteredUnits: [], filteredMapLocations: [] };

    // Filter units based on role (simplified)
    const filteredUnits = workspaceState.dataset?.units.filter(unit => {
      // Basic filtering logic - can be expanded
      return true;
    }) || [];

    // Filter map locations
    const filteredMapLocations = filterMapLocationsForRole(
      workspaceState.mapLocations,
      {
        effectiveRole,
        linkedUnitUid: authSession.linkedUnitUid,
        uid: authSession.uid,
        branchScope: effectiveBranchScope,
      }
    );

    return { filteredUnits, filteredMapLocations };
  }, [workspaceState, effectiveRole, effectiveBranchScope, authSession]);

  // Auth handlers
  const handleSignInGoogle = useCallback(async () => {
    try {
      const { auth, googleProvider } = getFirebaseServices();
      const result = await signInWithPopup(auth, googleProvider);

      setAuthSession({
        status: 'authenticated',
        uid: result.user.uid,
        email: result.user.email!,
        displayName: result.user.displayName!,
        emailVerified: result.user.emailVerified!,
        role: 'member',
        branchScope: '',
        revoked: false,
        sessionNonce: 1,
        previewRoleOverride: null,
      });
    } catch (error) {
      console.error('Sign in error:', error);
      // Simple notification would be added here
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    try {
      const { auth } = getFirebaseServices();
      await signOut(auth);
      setAuthSession({
        status: 'public',
        uid: null,
        email: null,
        displayName: null,
        emailVerified: false,
        role: 'guest',
        branchScope: '',
        revoked: false,
        sessionNonce: 0,
        previewRoleOverride: null,
      });
      setWorkspaceState(null);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }, []);

  // Tab navigation
  const handleSelectTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    setSelectedUnitUid(null);
  }, []);

  return {
    // Core state
    loading,
    setLoading,
    loadError,
    setLoadError,
    workspaceState,
    setWorkspaceState,

    // Authentication
    authSession,
    setAuthSession,
    handleSignInGoogle,
    handleSignOut,

    // Navigation
    activeTab,
    setActiveTab,
    selectedUnitUid,
    setSelectedUnitUid,
    handleSelectTab,

    // Preferences
    uiPreferences,
    setUiPreferences,

    // Derived data
    effectiveRole,
    effectiveBranchScope,
    filteredUnits,
    filteredMapLocations,
  };
}