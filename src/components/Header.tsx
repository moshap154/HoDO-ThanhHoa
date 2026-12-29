import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, Menu, Printer, X } from 'lucide-react';
import type { AppLanguage, ClanProfileSettings } from '../types/genealogy';
import { formatClanHeaderTitle } from '../utils/clanProfile';
import { UI_LABELS } from '../utils/p0p1p2AndDashboard';
import { SkipToContent } from './ui/Accessibility';

export type NavTab =
  | 'dashboard'
  | 'tree'
  | 'directory'
  | 'ancestral_hall'
  | 'rituals'
  | 'proposals'
  | 'heritage'
  | 'settings';

interface HeaderProps {
  activeTab: NavTab;
  language?: AppLanguage;
  clanProfile?: ClanProfileSettings;
  onSelectTab: (tab: NavTab) => void;
  onOpenProposalModal: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onExportPdf: () => void;
  canSubmitProposal: boolean;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
}

const NAV_ORDER: NavTab[] = [
  'dashboard',
  'tree',
  'directory',
  'ancestral_hall',
  'rituals',
  'proposals',
  'heritage',
  'settings',
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  language = 'vi',
  clanProfile,
  onSelectTab,
  onOpenProposalModal,
  onExportPng,
  onExportSvg,
  onExportPdf,
  canSubmitProposal,
  mobileMenuOpen,
  onToggleMobileMenu,
}) => {
  const labels = UI_LABELS[language];
  const headerBrandTitle = formatClanHeaderTitle(clanProfile);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [exportMenuOpen]);

  const handleRunExport = (action: () => void) => {
    setExportMenuOpen(false);
    action();
  };

  return (
    <>
      <SkipToContent />
      <header className="no-print sticky top-0 z-30 bg-[#FBF9F5]/95 dark:bg-[#141210]/95 backdrop-blur-sm border-b border-stone-200 dark:border-stone-800">
        <div
          className="max-w-[1400px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2 sm:gap-3"
          role="banner"
        >
        {/* Zone 1: Brand Wordmark -> jumps to Dashboard */}
        <button
          type="button"
          data-testid="header-clan-brand"
          onClick={() => onSelectTab('dashboard')}
          title={clanProfile?.originRegion ? `${headerBrandTitle} · ${clanProfile.originRegion}` : headerBrandTitle}
          className="text-left font-serif-display text-lg sm:text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#991B1B] rounded-sm"
        >
          {headerBrandTitle}
        </button>

        {/* Zone 2: Concise single-line nav links + Xuất bản in dropdown */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden xl:flex items-center gap-3 2xl:gap-4"
        >
          {NAV_ORDER.map((tabId) => {
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                data-testid={`nav-tab-${tabId}`}
                onClick={() => onSelectTab(tabId)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-5 text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#991B1B] ${
                  isActive
                    ? 'border-[#991B1B] dark:border-red-500 text-stone-950 dark:text-stone-50 font-semibold'
                    : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                {labels.nav[tabId]}
              </button>
            );
          })}

          <div ref={exportMenuRef} className="relative shrink-0">
            <button
              type="button"
              data-testid="nav-export-menu-btn"
              aria-haspopup="menu"
              aria-expanded={exportMenuOpen}
              onClick={() => setExportMenuOpen((open) => !open)}
              className={`py-5 text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 inline-flex items-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-[#991B1B] ${
                exportMenuOpen
                  ? 'border-[#991B1B] dark:border-red-500 text-stone-950 dark:text-stone-50 font-semibold'
                  : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:border-stone-300 dark:hover:border-stone-700'
              }`}
            >
              <span>{labels.actions.exportPrint}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${exportMenuOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {exportMenuOpen && (
              <div
                role="menu"
                aria-label={labels.actions.exportPrint}
                data-testid="nav-export-dropdown"
                className="absolute right-0 top-[calc(100%-2px)] z-50 w-44 rounded-md border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1C1917] shadow-lg py-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  data-testid="export-png-btn"
                  onClick={() => handleRunExport(onExportPng)}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                  <span>Xuất PNG</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="export-svg-btn"
                  onClick={() => handleRunExport(onExportSvg)}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-2"
                >
                  <Download className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                  <span>Xuất SVG</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="export-pdf-btn"
                  onClick={() => handleRunExport(onExportPdf)}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-2 border-t border-stone-100 dark:border-stone-800 mt-1 pt-2"
                >
                  <Printer className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                  <span>Xuất PDF / In</span>
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: 1 Primary CTA + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenProposalModal}
            disabled={!canSubmitProposal}
            title={
              !canSubmitProposal
                ? 'Vui lòng đăng nhập Thành viên để gửi đề xuất chỉnh sửa gia phả'
                : undefined
            }
            className="px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs sm:text-sm font-medium bg-[#991B1B] hover:bg-[#7F1D1D] disabled:opacity-45 disabled:cursor-not-allowed text-white rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[38px] sm:min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#991B1B]"
          >
            {labels.actions.propose}
          </button>

          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            className="xl:hidden p-2.5 rounded-md border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="xl:hidden border-t border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-[#141210] px-4 py-3 space-y-1"
        >
          {NAV_ORDER.map((tabId) => {
            const isActive = activeTab === tabId;
            return (
              <button
                key={tabId}
                type="button"
                data-testid={`mobile-nav-tab-${tabId}`}
                onClick={() => {
                  onSelectTab(tabId);
                  onToggleMobileMenu();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full text-left px-3 py-3 rounded-md text-base font-medium transition-colors min-h-[44px] ${
                  isActive
                    ? 'bg-stone-200/70 dark:bg-stone-800 text-stone-950 dark:text-stone-50 font-semibold'
                    : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/60'
                }`}
              >
                {labels.nav[tabId]}
              </button>
            );
          })}

          <div
            data-testid="mobile-nav-export-group"
            className="pt-2 mt-2 border-t border-stone-200 dark:border-stone-800 space-y-1.5"
          >
            <div className="px-3 text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              {labels.actions.exportPrint}
            </div>
            <div className="grid grid-cols-3 gap-2 px-1">
              <button
                type="button"
                onClick={() => {
                  onExportPng();
                  onToggleMobileMenu();
                }}
                className="px-2.5 py-2.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-medium text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1 min-h-[42px]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportSvg();
                  onToggleMobileMenu();
                }}
                className="px-2.5 py-2.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-medium text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1 min-h-[42px]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportPdf();
                  onToggleMobileMenu();
                }}
                className="px-2.5 py-2.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-medium text-stone-800 dark:text-stone-200 flex items-center justify-center gap-1 min-h-[42px]"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PDF / In</span>
              </button>
            </div>
          </div>
        </nav>
      )}
    </header>
    </>
  );
};
