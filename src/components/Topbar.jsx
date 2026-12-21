import { Menu, Search } from 'lucide-react';
import { userProfile } from '../data/mockData';

export default function Topbar({ title, onOpenMobileMenu, searchQuery, onSearchChange }) {
  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#30363D] bg-[#0D1117]/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#30363D] bg-[#161B22] text-[#8B949E] hover:text-[#F0F6FC] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-baseline gap-3 min-w-0">
          <h1 className="truncate text-base font-semibold tracking-tight text-[#F0F6FC] sm:text-lg">
            {title}
          </h1>
          <span className="hidden sm:inline-block h-3.5 w-px bg-[#30363D]" aria-hidden="true" />
          <time className="hidden sm:inline-block text-xs font-medium text-[#8B949E] whitespace-nowrap">
            {formattedDate}
          </time>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Search input */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#8B949E]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks"
            className="h-9 w-36 rounded-lg border border-[#30363D] bg-[#161B22] pl-8.5 pr-3 text-xs text-[#F0F6FC] placeholder-[#8B949E] outline-none transition-colors focus:border-[#39D353]/70 sm:w-56 md:w-64"
          />
        </div>

        {/* User avatar */}
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#30363D] bg-[#161B22] text-xs font-semibold text-[#F0F6FC]"
          title={`${userProfile.name} (${userProfile.role})`}
        >
          {userProfile.initials}
        </div>
      </div>
    </header>
  );
}
