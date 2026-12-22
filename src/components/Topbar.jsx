import { Menu, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/authCrypto';

export default function Topbar({ title, onOpenMobileMenu, searchQuery, onSearchChange }) {
  const { currentProfile } = useAuth();
  const displayName = currentProfile?.fullName || 'DayGrid User';
  const displayRole = currentProfile?.profession || 'Member';
  const initials = getInitials(displayName);
  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-dg-border bg-dg-bg/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-dg-border bg-dg-card text-dg-muted hover:bg-dg-hover hover:text-dg-text lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-baseline gap-3 min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight text-dg-text sm:text-lg">
            {title}
          </h1>
          <span className="hidden sm:inline-block h-3.5 w-px bg-dg-border" aria-hidden="true" />
          <time className="hidden sm:inline-block text-xs font-medium text-dg-muted whitespace-nowrap">
            {formattedDate}
          </time>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Search input */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-dg-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks"
            className="h-9 w-36 rounded-lg border border-dg-border bg-dg-card pl-8.5 pr-3 text-xs text-dg-text placeholder-dg-muted outline-none transition-colors focus:border-dg-emerald sm:w-56 md:w-64"
          />
        </div>

        {/* User avatar */}
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-dg-border bg-dg-card text-xs font-semibold text-dg-text"
          title={`${displayName} (${displayRole})`}
        >
          {currentProfile?.avatarDataUrl ? (
            <img
              src={currentProfile.avatarDataUrl}
              alt={displayName}
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </div>
      </div>
    </header>
  );
}
