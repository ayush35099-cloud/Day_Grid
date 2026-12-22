import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  BarChart3,
  CalendarDays,
  CalendarCheck,
  FileBarChart2,
  Settings,
  Timer,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getInitials } from '../utils/authCrypto';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/daily-plan', label: 'Daily Plan', icon: CalendarCheck },
  { to: '/focus', label: 'Focus Mode', icon: Timer },
  { to: '/reports', label: 'Weekly Reports', icon: FileBarChart2 },
  { to: '/productivity', label: 'Productivity', icon: BarChart3 },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { currentProfile, logout } = useAuth();
  const displayName = currentProfile?.fullName || 'DayGrid User';
  const displayRole = currentProfile?.profession || 'Member';
  const initials = getInitials(displayName);
  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-dg-sidebar border-r border-dg-border transition-all duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[68px]' : 'w-60'}`}
      >
        {/* Brand header */}
        <div
          className={`flex h-16 items-center border-b border-dg-border px-4 ${
            collapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            {/* Original DayGrid 2x2 grid mark */}
            <div
              className="grid h-8 w-8 shrink-0 grid-cols-2 gap-1 rounded-lg bg-dg-elevated p-1.5 border border-dg-border"
              aria-hidden="true"
            >
              <span className="rounded-[2px] bg-dg-emerald" />
              <span className="rounded-[2px] bg-dg-emerald-soft" />
              <span className="rounded-[2px] bg-[#147A3B]" />
              <span className="rounded-[2px] bg-dg-emerald" />
            </div>
            {!collapsed && (
              <span className="text-[15px] font-semibold tracking-tight text-dg-text whitespace-nowrap">
                DayGrid
              </span>
            )}
          </div>

          {/* Desktop collapse toggle */}
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-dg-muted hover:bg-dg-hover hover:text-dg-text transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="inline-flex lg:hidden h-7 w-7 items-center justify-center rounded-md text-dg-muted hover:bg-dg-hover hover:text-dg-text"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Expand button when collapsed on desktop */}
        {collapsed && (
          <div className="hidden lg:flex justify-center pt-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-dg-muted hover:bg-dg-hover hover:text-dg-text transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-2.5 py-4" aria-label="Main navigation">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onCloseMobile}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  collapsed ? 'lg:justify-center lg:px-2' : ''
                } ${
                  isActive
                    ? 'bg-dg-elevated text-dg-text border border-dg-border'
                    : 'text-dg-muted border border-transparent hover:bg-dg-hover hover:text-dg-text'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-dg-emerald'
                        : 'text-dg-muted group-hover:text-dg-text'
                    }`}
                  />
                  <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User profile footer */}
        <div className="border-t border-dg-border p-3">
          <div
            className={`flex items-center gap-3 rounded-lg px-2 py-1.5 ${
              collapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-dg-elevated border border-dg-border text-xs font-semibold text-dg-text">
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
            <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="truncate text-sm font-medium text-dg-text">
                {displayName}
              </p>
              <p className="truncate text-xs text-dg-muted">
                {displayRole}
              </p>
            </div>
            {!collapsed && (
              <button
                type="button"
                onClick={logout}
                title="Log out"
                aria-label="Log out"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-dg-muted hover:bg-dg-hover hover:text-dg-text cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
