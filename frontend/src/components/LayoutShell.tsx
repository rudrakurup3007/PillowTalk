import {
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings as SettingsIcon,
  Sun,
  X,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type { AppPage, ThemePreference, UserProfile } from '../types/sleep';
import { UserAvatar } from './UserAvatar';

interface LayoutShellProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  resolvedTheme: 'light' | 'dark';
  themePreference: ThemePreference;
  onToggleTheme: () => void;
  userProfile: UserProfile;
  onSignOut: () => void;
  children: ReactNode;
}

interface NavItem {
  id: AppPage;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    mobileLabel: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'questionnaire',
    label: 'Sleep Questionnaire',
    mobileLabel: 'Log Sleep',
    icon: ClipboardList,
  },
  {
    id: 'history',
    label: 'Sleep History',
    mobileLabel: 'History',
    icon: CalendarClock,
  },
  {
    id: 'settings',
    label: 'Settings',
    mobileLabel: 'Settings',
    icon: SettingsIcon,
  },
];

function PillowTalkLogoMark() {
  return (
    <div className="w-9 h-9 rounded-[12px] bg-[#269B70] flex items-center justify-center text-white shrink-0">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M17.5 14.2A6.5 6.5 0 0 1 9.8 6.5c0-.66.1-1.3.28-1.9A7.5 7.5 0 1 0 19.4 13.9c-.6.19-1.24.3-1.9.3Z"
          fill="currentColor"
        />
        <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor" />
      </svg>
    </div>
  );
}

export function LayoutShell({
  activePage,
  onNavigate,
  resolvedTheme,
  themePreference,
  onToggleTheme,
  userProfile,
  onSignOut,
  children,
}: LayoutShellProps) {
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    setTabletDrawerOpen(false);
  };

  const displayName = userProfile.name?.trim() || userProfile.username || 'User';
  const displayOccupation = userProfile.Occupation || 'Member';

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full justify-between p-5">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between gap-3 px-1 mb-8">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#269B70] rounded-xl"
          >
            <PillowTalkLogoMark />
            <span className="font-display text-xl font-bold tracking-tight text-[#252C2A] dark:text-[#F2F4F2] whitespace-nowrap">
              PillowTalk
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTabletDrawerOpen(false)}
            aria-label="Close navigation menu"
            className="lg:hidden p-2 rounded-lg text-[#737C77] hover:text-[#252C2A] dark:text-[#9AA59F] dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary Navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-[12px] text-sm font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#269B70] ${
                  isActive
                    ? 'bg-[#269B70] text-white'
                    : 'text-[#737C77] dark:text-[#A4B0AA] hover:bg-[#F7F7F2] dark:hover:bg-[#262E2B] hover:text-[#252C2A] dark:hover:text-[#F2F4F2]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Theme Toggle, User Profile & Sign Out */}
      <div className="space-y-3 pt-6 border-t border-[#E5E9E5] dark:border-[#2E3834]">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#191F1D] text-sm font-medium text-[#252C2A] dark:text-[#F2F4F2] hover:border-[#269B70]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#269B70]"
        >
          <span className="flex items-center gap-2.5">
            {resolvedTheme === 'dark' ? (
              <Moon className="w-4 h-4 text-[#7654D6]" />
            ) : (
              <Sun className="w-4 h-4 text-[#269B70]" />
            )}
            <span>{resolvedTheme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </span>
          <span className="text-xs text-[#737C77] dark:text-[#9AA59F] capitalize">
            {themePreference === 'system' ? 'Auto' : 'Toggle'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleNavClick('settings')}
          className="w-full flex items-center gap-3 p-2 rounded-[12px] hover:bg-[#F7F7F2] dark:hover:bg-[#262E2B] transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#269B70]"
        >
          <UserAvatar
            name={displayName}
            avatarUrl={userProfile.avatarUrl}
            sizeClass="w-10 h-10"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#252C2A] dark:text-[#F2F4F2] truncate">
              {displayName}
            </p>
            <p className="text-xs text-[#737C77] dark:text-[#9AA59F] truncate">
              {displayOccupation}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-[12px] border border-[#E5E9E5] dark:border-[#2E3834] text-xs font-semibold text-[#737C77] dark:text-[#9AA59F] hover:text-red-600 dark:hover:text-red-400 hover:border-red-500/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F7F2] dark:bg-[#151A18] text-[#252C2A] dark:text-[#F2F4F2] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Desktop Persistent Sidebar (lg+) */}
      <aside className="hidden lg:block w-[264px] shrink-0 bg-white dark:bg-[#1E2522] border-r border-[#E5E9E5] dark:border-[#2E3834] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Tablet Collapsible Sidebar Overlay (md to lg) */}
      {tabletDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setTabletDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] bg-white dark:bg-[#1E2522] border-r border-[#E5E9E5] dark:border-[#2E3834] h-full z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Tablet Top Header (md only) */}
      <header className="hidden md:flex lg:hidden items-center justify-between gap-4 px-6 h-16 bg-white dark:bg-[#1E2522] border-b border-[#E5E9E5] dark:border-[#2E3834] sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTabletDrawerOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 rounded-lg text-[#252C2A] dark:text-[#F2F4F2] hover:bg-[#F7F7F2] dark:hover:bg-[#262E2B]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <PillowTalkLogoMark />
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            PillowTalk
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="p-2 rounded-lg border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#191F1D] text-[#252C2A] dark:text-[#F2F4F2]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#269B70]" />
            ) : (
              <Moon className="w-4 h-4 text-[#7654D6]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            aria-label="Open profile settings"
          >
            <UserAvatar
              name={displayName}
              avatarUrl={userProfile.avatarUrl}
              sizeClass="w-9 h-9"
            />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign Out"
            className="p-2 rounded-lg border border-[#E5E9E5] dark:border-[#2E3834] text-[#737C77] hover:text-red-600 dark:hover:text-red-400"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Compact Header (< md) */}
      <header className="flex md:hidden items-center justify-between gap-3 px-4 h-12 bg-white dark:bg-[#1E2522] border-b border-[#E5E9E5] dark:border-[#2E3834] sticky top-0 z-30">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <div className="w-7 h-7 rounded-[9px] bg-[#269B70] flex items-center justify-center text-white shrink-0">
            <Moon className="w-4 h-4" />
          </div>
          <span className="font-display text-base font-bold tracking-tight">
            PillowTalk
          </span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E9E5] dark:border-[#2E3834] bg-[#F7F7F2] dark:bg-[#191F1D]"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#269B70]" />
            ) : (
              <Moon className="w-4 h-4 text-[#7654D6]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('settings')}
            aria-label="Open profile settings"
          >
            <UserAvatar
              name={displayName}
              avatarUrl={userProfile.avatarUrl}
              sizeClass="w-8 h-8"
            />
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign Out"
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-[#E5E9E5] dark:border-[#2E3834] text-[#737C77] hover:text-red-600 dark:hover:text-red-400"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-20 md:pb-10">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation (< md) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white dark:bg-[#1E2522] border-t border-[#E5E9E5] dark:border-[#2E3834] grid grid-cols-4 px-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] rounded-lg transition-colors ${
                isActive
                  ? 'text-[#269B70] dark:text-[#35B585] font-semibold'
                  : 'text-[#737C77] dark:text-[#9AA59F]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[11px] leading-tight whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}