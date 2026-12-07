import type { ClanUnit, RoleId, MapLocationItem, HallPlacementSlot, OfferingItem } from '../types/genealogy';

export interface AccessControlMatrix {
  // View permissions
  canViewLivingPersons: boolean;
  canViewGraveCoords: boolean;
  canViewTombstoneImages: boolean;
  canViewContactInfo: boolean;

  // Edit permissions
  canEditProfile: boolean;
  canEditLivingPersons: boolean;
  canProposeEdits: boolean;

  // Hall access permissions
  canAccessAncestralHall: boolean;
  canPlaceOfferings: boolean;
  canViewLinkedSlots: boolean;

  // Shop permissions
  canAccessShop: boolean;
  canBuyWithVirtualPoints: boolean;
  canBuyWithVnd: boolean;
}

export function createAccessControlMatrix(
  role: RoleId,
  activeUserName: string,
  activeUnitUid?: string,
  allUnits: ClanUnit[] = []
): AccessControlMatrix {
  const baseMatrix: AccessControlMatrix = {
    canViewLivingPersons: role !== 'guest',
    canViewGraveCoords: role === 'super_admin' || role === 'clan_admin',
    canViewTombstoneImages: role === 'super_admin' || role === 'clan_admin',
    canViewContactInfo: role !== 'guest',
    canEditProfile: role !== 'guest',
    canEditLivingPersons: role === 'super_admin' || role === 'clan_admin',
    canProposeEdits: role !== 'guest',
    canAccessAncestralHall: role !== 'guest',
    canPlaceOfferings: role !== 'guest',
    canViewLinkedSlots: role !== 'guest',
    canAccessShop: role !== 'guest',
    canBuyWithVirtualPoints: role !== 'guest',
    canBuyWithVnd: role === 'super_admin' || role === 'clan_admin',
  };

  // Additional checks for specific units
  if (activeUnitUid) {
    const userUnit = allUnits.find(u => u.uid === activeUnitUid);
    if (userUnit) {
      // Allow self-edit for own profile
      baseMatrix.canEditProfile = true;
      baseMatrix.canViewContactInfo = true;
    }
  }

  return baseMatrix;
}

export function filterOfferingsByAccess(
  offerings: OfferingItem[],
  accessControl: AccessControlMatrix,
  userVirtualPoints: number
): OfferingItem[] {
  return offerings.filter(offering => {
    // Always show free offerings
    if (offering.isFreeOption) return true;

    // Show offerings accessible with virtual points
    if (accessControl.canBuyWithVirtualPoints && offering.virtualMeritCost > 0) {
      return userVirtualPoints >= offering.virtualMeritCost;
    }

    // Show offerings accessible with VND (only for allowed roles)
    if (accessControl.canBuyWithVnd && offering.realValueVnd > 0) {
      return true;
    }

    return false;
  });
}

export function filterMapLocationsByAccess(
  locations: MapLocationItem[],
  accessControl: AccessControlMatrix
) {
  return locations.filter(location => {
    // Hide gravesite coordinates for unauthorized users
    if (location.locationType === 'gravesite' && !accessControl.canViewGraveCoords) {
      return false;
    }

    // Hide heritage site images for unauthorized users
    if (location.locationType === 'heritage_site' && !accessControl.canViewTombstoneImages) {
      return false;
    }

    // Always show ancestral hall and public locations
    if (location.locationType === 'ancestral_hall' || location.privacy === 'public') {
      return true;
    }

    // Show family-only locations to family members
    if (location.privacy === 'family' && accessControl.canViewContactInfo) {
      return true;
    }

    return false;
  });
}

export function getVisiblePlacementSlots(
  slots: HallPlacementSlot[],
  accessControl: AccessControlMatrix,
  userUnitUid?: string,
  allUnits: ClanUnit[] = []
): HallPlacementSlot[] {
  return slots.filter(slot => {
    // Always show basic hall access
    if (!accessControl.canAccessAncestralHall) {
      return false;
    }

    // For unlinked slots, only show to admin users
    if (!slot.linkedUnitUid) {
      return accessControl.canViewGraveCoords || accessControl.canViewTombstoneImages;
    }

    // For linked slots, check if user has permission to view linked slots
    if (slot.linkedUnitUid && accessControl.canViewLinkedSlots) {
      if (userUnitUid) {
        const userUnit = allUnits.find(u => u.uid === userUnitUid);
        if (userUnit) {
          // Check if this slot is linked to user or their family
          const isLinked = isFamilyRelated(userUnit, slot.linkedUnitUid, allUnits);
          if (isLinked) {
            return true;
          }
        }
      }
      // If no user unit or not family related, don't show
      return false;
    }

    // Default: don't show linked slots if no view permission
    return false;
  });
}

export function isFamilyRelated(unit: ClanUnit, targetUid: string, allUnits: ClanUnit[]): boolean {
  // Check if target is the unit itself
  if (unit.uid === targetUid) return true;

  // Check if target is parent
  if (unit.parentUid === targetUid) return true;

  // Check if target is child
  const hasChild = allUnits.some(u => u.parentUid === unit.uid && u.uid === targetUid);
  if (hasChild) return true;

  // Check if target is spouse (compare uids, not names)
  if (unit.wives.some(w => w.uid === targetUid)) return true;

  // Check ancestors recursively
  if (unit.parentUid) {
    const parent = allUnits.find(u => u.uid === unit.parentUid);
    if (parent && isFamilyRelated(parent, targetUid, allUnits)) {
      return true;
    }
  }

  return false;
}