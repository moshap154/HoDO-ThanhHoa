# Unified Map System Documentation

This document explains the complete unified map system that bridges the MemberLocationMap and ClanCustomMap systems in the HoDO genealogy application.

## Overview

The unified map system provides a comprehensive interface that works seamlessly with both mapping systems, ensuring backward compatibility while enabling enhanced functionality and seamless navigation between views.

## Files Structure

- `src/components/UnifiedMap.tsx` - **Main unified map component** (NEW)
- `src/types/unifiedMap.ts` - Type definitions and interfaces
- `src/utils/unifiedMapUtils.ts` - Implementation utilities and conversion functions
- `src/utils/navigationCallbacks.ts` - Navigation and interaction handlers (NEW)
- `tests/unified-map.test.ts` - Comprehensive test suite

## Main Components

### 1. UnifiedMap Component

The main component that integrates both mapping systems:

```typescript
import { UnifiedMap } from '../src/components/UnifiedMap';

<UnifiedMap
  units={clanUnits}
  mapLocations={mapLocations}
  activeRole="member"
  activeUserName="User Name"
  userUid="user123"
  onSelectUnit={handleSelectUnit}
  onSaveMapLocation={handleSaveLocation}
  // ... other props
/>
```

**Key Features:**
- Seamless switching between member location and geographic views
- Unified search and filtering across both systems
- Consistent navigation and state management
- Backward compatibility with existing components

### 2. UnifiedLocation Interface

The core interface representing a location in the unified system:

```typescript
interface UnifiedLocation {
  id: string;
  title: string;
  areaLabel: string;
  layer: GeoLayerKey;
  branchId: string;
  branchName: string;
  privacy: PrivacyLevel;
  verificationStatus: string;
  coordinates?: {
    lat: number;
    lng: number;
    precision: LocationPrecision;
  };
  // ... other properties
}
```

### 2. MemberLocationDetail Interface

Extends UnifiedLocation with member-specific properties:

```typescript
interface MemberLocationDetail extends UnifiedLocation {
  type: 'hometown' | 'residence' | 'workplace' | 'gravesite' | 'memorial' | 'other';
  memberInfo: {
    uid: string;
    name: string;
    generation: number;
    generationLabel: string;
    branchId: string;
    branchName: string;
    gender: 'male' | 'female' | 'unknown';
    deceased: boolean;
  };
  consentStatus?: 'granted' | 'revoked' | 'pending';
}
```

### 3. UnifiedAccessControlMatrix

Combines permissions from both mapping systems:

```typescript
interface UnifiedAccessControlMatrix {
  // Base permissions (MemberLocationMap)
  canViewLivingPersons: boolean;
  canViewGraveCoords: boolean;
  canViewTombstoneImages: boolean;
  
  // Geographic map permissions (ClanCustomMap)
  canViewLivingMap: boolean;
  canViewGraveMap: boolean;
  canViewMigrationRoutes: boolean;
  canEditLocations: boolean;
  
  // Unified permissions
  maxPrivacyLevel: PrivacyLevel;
  role: RoleId;
  userUid: string;
}
```

## Usage Examples

### Basic Usage

```typescript
import { UnifiedMap } from '../src/components/UnifiedMap';

// Simple integration
function MyGenealogyApp() {
  return (
    <UnifiedMap
      units={clanUnits}
      mapLocations={mapLocations}
      activeRole={userRole}
      activeUserName={userName}
      userUid={user.uid}
      familyUids={user.familyUids}
      elderMode={isElderMode}
      reducedMotion={reducedMotion}
      onSelectUnit={handleSelectUnit}
      onSaveMapLocation={handleSaveLocation}
      onSubmitLocationProposal={handleProposalSubmit}
    />
  );
}
```

### Advanced Usage

```typescript
import { UnifiedMap, createUnifiedMapUtils } from '../src/components/UnifiedMap';
import { NavigationOrchestrator } from '../src/utils/navigationCallbacks';

const utils = createUnifiedMapUtils();
const navigation = NavigationOrchestrator.createUnifiedFlow();

// Custom navigation handling
function CustomMapWrapper() {
  const [currentView, setCurrentView] = useState('member_location');
  
  const handleNavigate = (view: string, locationId?: string, memberId?: string) => {
    navigation.pushView(view);
    setCurrentView(view);
    // Additional custom logic...
  };
  
  return (
    <UnifiedMap
      currentView={currentView}
      onNavigate={handleNavigate}
      // ... other props
    />
  );
}
```

### Data Conversion

```typescript
import { createUnifiedMapUtils } from '../src/utils/unifiedMapUtils';

const utils = createUnifiedMapUtils();

// Convert ClanUnit to unified location
const clanUnit = getClanUnit('member1');
const unifiedLocation = utils.clanUnitToUnifiedLocation(clanUnit, allClanUnits);

// Convert to member location detail
const memberLocation = utils.clanUnitToMemberLocation(clanUnit, allClanUnits);

// Convert back to ClanUnit format
const updatedUnit = utils.unifiedLocationToClanUnit(unifiedLocation, clanUnit);
```

### Access Control

```typescript
// Create access control matrix
const accessMatrix = utils.createUnifiedAccessMatrix(
  'member', 
  'user123', 
  ['family1', 'family2'], 
  'main'
);

// Check permissions
if (accessMatrix.canViewLivingPersons && accessMatrix.canViewGraveMap) {
  // Show both living and deceased locations
}
```

### Search and Filter

```typescript
// Convert search filters
const memberFilters = { generation: 1, deceased: false };
const locationFilters = { layer: 'thanh_vien', provinceName: 'Hà Nội' };
const unifiedFilters = utils.convertToSearchFilters(memberFilters, locationFilters);

// Search across both systems
const results = searchUnifiedLocations(
  clanUnits,
  mapLocations,
  unifiedFilters,
  accessMatrix
);
```

### Backward Compatibility

```typescript
// Use unified types as replacements for existing types
const unifiedLocation: UnifiedLocation = {
  id: 'loc-1',
  title: 'Location Name',
  areaLabel: 'Area Label',
  layer: 'thanh_vien',
  branchId: 'main',
  branchName: 'Chi chính',
  privacy: 'public',
  verificationStatus: 'verified',
  lastMileDirection: 'north',
  isSamplePlaceholder: false
};

// Can be used where MapLocationItem was expected
const locationProps = {
  id: unifiedLocation.id,
  title: unifiedLocation.title,
  lat: unifiedLocation.coordinates?.lat,
  lng: unifiedLocation.coordinates?.lng,
  privacy: unifiedLocation.privacy
};
```

## Migration Guide

### For New Implementations

**Recommended approach:** Use the `UnifiedMap` component directly

```typescript
// Replace separate components with UnifiedMap
// OLD:
<MemberLocationMap ... />
<ClanCustomMap ... />

// NEW:
<UnifiedMap
  units={clanUnits}
  mapLocations={mapLocations}
  activeRole={userRole}
  activeUserName={userName}
  userUid={user.uid}
  // ... all other props
/>
```

### For Existing MemberLocationMap Users

1. **Gradual integration**: Add unified props to existing components
2. Replace `MapLocationItem` with `UnifiedLocation` or `MemberLocationDetail`
3. Use `createUnifiedAccessMatrix` instead of `createMapAccessControlMatrix`
4. Use `searchUnifiedLocations` instead of `searchMemberLocations`

### For Existing ClanCustomMap Users

1. **Add unified props**: Extend existing components with unified interface
2. Use `UnifiedLocation` as the common interface
3. Convert your `MapLocationItem` objects to `UnifiedLocation` format
4. Use the unified access control matrix for consistent permission checking

### For Complete Migration

1. **Replace**: Switch from individual components to `UnifiedMap`
2. **Update**: Use unified types throughout the application
3. **Enhance**: Add navigation between different map views
4. **Test**: Ensure all functionality works with the unified system

## Testing

Run the unified map tests:

```bash
npm test -- unified-map.test.ts
```

The test suite includes:
- Type definitions validation
- Conversion function testing
- Access control matrix testing
- Search and filtering testing
- Backward compatibility verification

## Key Benefits

1. **Unified Interface**: Common types work with both mapping systems
2. **Backward Compatibility**: Existing code continues to work
3. **Enhanced Functionality**: Combines features from both systems
4. **Type Safety**: Comprehensive TypeScript definitions
5. **Extensibility**: Easy to add new features and integrations

## Integration Points

- MemberLocationMap components can use unified types
- ClanCustomMap components can use unified types
- Search functionality works across both systems
- Access control is consistent across all components
- Data conversion utilities ensure seamless data flow

## Default Map Renderer (GoGoDuk) & Optional Engines

`ClanCustomMap` now defaults to **`GoGoDukMapCanvas`** (`src/components/GoGoDukMapCanvas.tsx`, powered by `maplibre-gl` with GoGoDuk's live Vietnam vector tiles `map.gogoduk.com/styles/osm-bright/style.json`, including Hoàng Sa & Trường Sa). It gracefully falls back to the built-in offline Vietnam 5-layer SVG map when offline, WebGL is unavailable, or tiles fail to load. **`SVG nội bộ`** and **`Google Maps (Tùy chọn)`** (`GoogleMapsInteractiveCanvas`) remain selectable from the map toolbar. See `docs/GOGODUK_MAP_DEFAULT.md` and `docs/GOOGLE_MAPS_DEMO_KEY_SETUP.md`.