import { MapNavigationEvent, MapNavigationState } from '../types/unifiedMap';

// Navigation callback implementations for the unified map system

/**
 * Handle navigation between different map views
 */
export const createNavigationCallbacks = (
  currentView: string,
  setCurrentView: (view: string) => void,
  selectedLocation: string | null,
  setSelectedLocation: (locationId: string | null) => void,
  selectedMember: string | null,
  setSelectedMember: (memberId: string | null) => void
) => {
  // Navigate to a specific view with optional location/member selection
  const navigateTo = (
    view: string,
    locationId?: string,
    memberId?: string
  ) => {
    // Update view
    setCurrentView(view);

    // Update selections if provided
    if (locationId !== undefined) {
      setSelectedLocation(locationId);
    }
    if (memberId !== undefined) {
      setSelectedMember(memberId);
    }

    // Emit navigation event
    emitNavigationEvent({
      type: 'click',
      locationId,
      memberId,
      timestamp: new Date().toISOString()
    });
  };

  // Navigate back to previous view
  const navigateBack = () => {
    // This would typically be handled by a navigation history stack
    // For now, navigate back to member location view
    navigateTo('member_location');
  };

  // Clear current selection
  const clearSelection = () => {
    setSelectedLocation(null);
    setSelectedMember(null);
  };

  // Select a location and navigate to geographic view
  const selectLocation = (locationId: string, memberId?: string) => {
    setSelectedLocation(locationId);
    if (memberId) {
      setSelectedMember(memberId);
    }
    if (currentView !== 'geographic_map') {
      navigateTo('geographic_map', locationId, memberId);
    }
  };

  // Select a member and navigate to their view
  const selectMember = (memberId: string) => {
    setSelectedMember(memberId);
    setSelectedLocation(null);
    navigateTo('member_location', undefined, memberId);
  };

  return {
    navigateTo,
    navigateBack,
    clearSelection,
    selectLocation,
    selectMember
  };
};

/**
 * Handle map interaction events
 */
export const createMapInteractionHandlers = (
  onInteraction?: (event: MapNavigationEvent) => void
) => {
  // Handle map zoom changes
  const handleZoom = (zoomLevel: number, coordinates?: { lat: number; lng: number }) => {
    const event: MapNavigationEvent = {
      type: 'zoom',
      zoomLevel,
      coordinates,
      timestamp: new Date().toISOString()
    };

    onInteraction?.(event);
    return event;
  };

  // Handle map pan changes
  const handlePan = (panOffset: { x: number; y: number }, zoomLevel?: number) => {
    const event: MapNavigationEvent = {
      type: 'pan',
      panOffset,
      zoomLevel,
      timestamp: new Date().toISOString()
    };

    onInteraction?.(event);
    return event;
  };

  // Handle location click
  const handleLocationClick = (locationId: string, memberId?: string, coordinates?: { lat: number; lng: number }) => {
    const event: MapNavigationEvent = {
      type: 'click',
      locationId,
      memberId,
      coordinates,
      timestamp: new Date().toISOString()
    };

    onInteraction?.(event);
    return event;
  };

  // Handle filter changes
  const handleFilterChange = (activeFilters: Partial<any>) => {
    const event: MapNavigationEvent = {
      type: 'click',
      activeFilters,
      timestamp: new Date().toISOString()
    };

    onInteraction?.(event);
    return event;
  };

  // Handle layer toggle
  const handleLayerToggle = (layerId: string) => {
    const event: MapNavigationEvent = {
      type: 'click',
      activeFilters: { toggledLayer: layerId },
      timestamp: new Date().toISOString()
    };

    onInteraction?.(event);
    return event;
  };

  return {
    handleZoom,
    handlePan,
    handleLocationClick,
    handleFilterChange,
    handleLayerToggle
  };
};

/**
 * Emit navigation event (can be extended for analytics, logging, etc.)
 */
export const emitNavigationEvent = (event: MapNavigationEvent) => {
  // Here you could add:
  // - Analytics tracking
  // - Event logging
  // - State synchronization
  // - etc.

  console.log('Navigation event:', event);

  // For now, just log to console
  // In a real application, this might dispatch to an event system
  // or send to analytics service
};

/**
 * Create a navigation state manager
 */
export const createNavigationStateManager = (initialState: MapNavigationState) => {
  const state: MapNavigationState = { ...initialState };

  const updateState = (updates: Partial<MapNavigationState>) => {
    Object.assign(state, updates);
    emitNavigationEvent({
      type: 'click',
      timestamp: new Date().toISOString(),
      ...updates
    });
    return state;
  };

  const getState = () => ({ ...state });

  const resetState = () => {
    Object.assign(state, initialState);
    emitNavigationEvent({
      type: 'click',
      timestamp: new Date().toISOString()
    });
    return state;
  };

  return {
    updateState,
    getState,
    resetState,
    state
  };
};

/**
 * High-level navigation orchestrator
 */
export const NavigationOrchestrator = {
  /**
   * Initialize navigation for a unified map instance
   */
  initialize: (config: {
    currentView: string;
    selectedLocation?: string | null;
    selectedMember?: string | null;
    onNavigate?: (view: string, locationId?: string, memberId?: string) => void;
    onInteraction?: (event: MapNavigationEvent) => void;
  }) => {
    const { currentView, selectedLocation, selectedMember, onNavigate, onInteraction } = config;

    // Create navigation callbacks
    const navigation = createNavigationCallbacks(
      currentView,
      onNavigate || (() => {}),
      selectedLocation || null,
      () => {}, // setSelectedLocation would be passed in
      selectedMember || null,
      () => {} // setSelectedMember would be passed in
    );

    // Create interaction handlers
    const interactions = createMapInteractionHandlers(onInteraction);

    return {
      navigation,
      interactions
    };
  },

  /**
   * Create a unified navigation flow between map views
   */
  createUnifiedFlow: () => {
    const navigationHistory: string[] = [];

    const pushView = (view: string) => {
      navigationHistory.push(view);
    };

    const popView = (): string | undefined => {
      return navigationHistory.pop();
    };

    const getCurrentView = () => navigationHistory[navigationHistory.length - 1];

    const canGoBack = () => navigationHistory.length > 1;

    return {
      pushView,
      popView,
      getCurrentView,
      canGoBack,
      history: navigationHistory
    };
  }
};

export default {
  createNavigationCallbacks,
  createMapInteractionHandlers,
  emitNavigationEvent,
  createNavigationStateManager,
  NavigationOrchestrator
};