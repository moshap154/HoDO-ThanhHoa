import React from 'react';
import type { OfferingVisualKind } from '../types/genealogy';

export const OfferingSvgVisual: React.FC<{
  kind: OfferingVisualKind;
  size?: number;
  reducedMotion?: boolean;
}> = ({ kind, size = 34, reducedMotion = false }) => {
  switch (kind) {
    case 'incense_single':
    case 'incense_bundle': {
      const isBundle = kind === 'incense_bundle';
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M18 14 C16 10, 21 8, 19 4"
            stroke="#A8A29E"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity={reducedMotion ? 0.55 : 0.75}
          />
          {isBundle && (
            <path
              d="M23 14 C25 10, 21 7, 23 3"
              stroke="#A8A29E"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity={reducedMotion ? 0.5 : 0.7}
            />
          )}
          <line x1="20" y1="26" x2="20" y2="15" stroke="#991B1B" strokeWidth="1.8" />
          <circle cx="20" cy="14.5" r="1.5" fill="#F97316" />
          {isBundle && (
            <>
              <line x1="17" y1="26" x2="15.5" y2="16" stroke="#991B1B" strokeWidth="1.6" />
              <circle cx="15.5" cy="15.5" r="1.3" fill="#F97316" />
              <line x1="23" y1="26" x2="24.5" y2="16" stroke="#991B1B" strokeWidth="1.6" />
              <circle cx="24.5" cy="15.5" r="1.3" fill="#F97316" />
            </>
          )}
          <path
            d="M11 26 H29 C28.5 32.5, 25 35, 20 35 C15 35, 11.5 32.5, 11 26 Z"
            fill="#B45309"
            stroke="#78350F"
            strokeWidth="1.3"
          />
          <rect x="14" y="34.5" width="12" height="2.2" rx="1" fill="#78350F" />
        </svg>
      );
    }
    case 'chrysanthemum_vase':
    case 'lotus_vase': {
      const isLotus = kind === 'lotus_vase';
      const petalFill = isLotus ? '#EC4899' : '#F59E0B';
      const petalStroke = isLotus ? '#BE185D' : '#B45309';
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path d="M20 22 V12" stroke="#15803D" strokeWidth="1.6" />
          <path d="M20 22 L14 14" stroke="#15803D" strokeWidth="1.4" />
          <path d="M20 22 L26 14" stroke="#15803D" strokeWidth="1.4" />
          <circle cx="20" cy="10" r="4" fill={petalFill} stroke={petalStroke} strokeWidth="1" />
          <circle cx="13.5" cy="13.5" r="3.2" fill={petalFill} stroke={petalStroke} strokeWidth="1" />
          <circle cx="26.5" cy="13.5" r="3.2" fill={petalFill} stroke={petalStroke} strokeWidth="1" />
          <circle cx="20" cy="10" r="1.4" fill="#FEF08A" />
          <path
            d="M16 21 H24 L26 27 C26.5 31.5, 24 35, 20 35 C16 35, 13.5 31.5, 14 27 Z"
            fill={isLotus ? '#E2E8F0' : '#1E3A8A'}
            stroke={isLotus ? '#475569' : '#172554'}
            strokeWidth="1.2"
          />
        </svg>
      );
    }
    case 'oil_lamp':
    case 'wax_candles': {
      const isLamp = kind === 'oil_lamp';
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path
            d="M20 7 C22.5 11, 22.5 14.5, 20 15.5 C17.5 14.5, 17.5 11, 20 7 Z"
            fill="#FB923C"
            stroke="#EA580C"
            strokeWidth="0.9"
          />
          <circle cx="20" cy="13" r="1.3" fill="#FEF9C3" />
          {isLamp ? (
            <>
              <path
                d="M14 18 C14 14.5, 26 14.5, 26 18 L24 23 H16 Z"
                fill="#FDE68A"
                opacity="0.7"
                stroke="#D97706"
                strokeWidth="1"
              />
              <path d="M13 24 H27 L25 32 H15 Z" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
              <rect x="13" y="32" width="14" height="3" rx="1" fill="#78350F" />
            </>
          ) : (
            <>
              <rect x="15" y="16" width="10" height="15" rx="1.5" fill="#DC2626" stroke="#991B1B" strokeWidth="1.2" />
              <path d="M13 31 H27 L25 35 H15 Z" fill="#B45309" />
            </>
          )}
        </svg>
      );
    }
    case 'betel_areca':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <ellipse cx="20" cy="30" rx="12" ry="4" fill="#92400E" stroke="#78350F" strokeWidth="1.2" />
          <path d="M13 27 C14 20, 19 18, 21 27 Z" fill="#16A34A" stroke="#14532D" strokeWidth="1" />
          <path d="M19 27 C21 19, 26 20, 27 27 Z" fill="#22C55E" stroke="#14532D" strokeWidth="1" />
          <circle cx="20" cy="24" r="3" fill="#65A30D" stroke="#3F6212" strokeWidth="1" />
        </svg>
      );
    case 'sticky_rice_sweet':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <ellipse cx="20" cy="31" rx="13" ry="4.2" fill="#E7E5E4" stroke="#78716C" strokeWidth="1.2" />
          <path d="M11 29 C12 20, 28 20, 29 29 Z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.2" />
          <path d="M15 24 Q20 21 25 24" stroke="#FED7AA" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'five_fruits':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path d="M9 28 H31 L27 34 H13 Z" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
          <path d="M10 27 Q20 33 30 27" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="20" cy="20" r="5" fill="#84CC16" stroke="#4D7C0F" strokeWidth="1" />
          <circle cx="14" cy="24" r="3.4" fill="#F97316" stroke="#C2410C" strokeWidth="1" />
          <circle cx="26" cy="24" r="3.4" fill="#EF4444" stroke="#991B1B" strokeWidth="1" />
          <circle cx="20" cy="14" r="2.5" fill="#EAB308" />
        </svg>
      );
    case 'bronze_cranes':
      return (
        <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <ellipse cx="20" cy="32" rx="9" ry="3.2" fill="#78350F" />
          <path
            d="M17 31 C16 24, 17 18, 22 16 C23 12, 22 8, 25 7 L28 8"
            stroke="#D97706"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx="19" cy="22" rx="4.5" ry="3" fill="#B45309" stroke="#78350F" strokeWidth="1" />
        </svg>
      );
    default:
      return null;
  }
};
