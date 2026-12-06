import React from 'react';
import { Menu, X } from 'lucide-react';
import type { AppLanguage } from '../types/genealogy';
import { UI_LABELS } from '../utils/p0p1p2AndDashboard';
import { SkipToContent } from './ui/Accessibility';
import { Menu, X } from 'lucide-react';
import type { AppLanguage } from '../types/genealogy';
import { UI_LABELS } from '../utils/p0p1p2AndDashboard';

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
  onSelectTab: (tab: NavTab) => void;
  onOpenProposalModal: () => void;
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
  onSelectTab,
  onOpenProposalModal,
  canSubmitProposal,
  mobileMenuOpen,
  onToggleMobileMenu,
}) => {
  const labels = UI_LABELS[language];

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
          onClick={() => onSelectTab('dashboard')}
          className="text-left font-serif-display text-lg sm:text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#991B1B] rounded-sm"
        >
          Gia Phả Đỗ Tự Huy
        </button>

        {/* Zone 2: 8 concise single-line nav links starting with Tổng quan (Dashboard) */}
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
        </nav>
      )}
    </header>
    </>
  );
};
