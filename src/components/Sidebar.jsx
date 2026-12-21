import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckSquare,
  BarChart3,
  CalendarDays,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { userProfile } from '../data/mockData';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-[#111820] border-r border-[#30363D] transition-all duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-[68px]' : 'w-60'}`}
      >
        {/* Brand header */}
        <div
          className={`flex h-16 items-center border-b border-[#30363D] px-4 ${
            collapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            {/* Original DayGrid 2x2 grid mark */}
            <div
              className="grid h-8 w-8 shrink-0 grid-cols-2 gap-1 rounded-lg bg-[#161B22] p-1.5 border border-[#30363D]"
              aria-hidden="true"
            >
              <span className="rounded-[2px] bg-[#26A641]" />
              <span className="rounded-[2px] bg-[#39D353]" />
              <span className="rounded-[2px] bg-[#0E4429]" />
              <span className="rounded-[2px] bg-[#26A641]" />
            </div>
            {!collapsed && (
              <span className="text-[15px] font-semibold tracking-tight text-[#F0F6FC] whitespace-nowrap">
                DayGrid
              </span>
            )}
          </div>

          {/* Desktop collapse toggle */}
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8B949E] hover:bg-[#161B22] hover:text-[#F0F6FC] transition-colors cursor-pointer"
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
            className="inline-flex lg:hidden h-7 w-7 items-center justify-center rounded-md text-[#8B949E] hover:bg-[#161B22] hover:text-[#F0F6FC]"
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#8B949E] hover:bg-[#161B22] hover:text-[#F0F6FC] transition-colors cursor-pointer"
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
                    ? 'bg-[#161B22] text-[#F0F6FC] border border-[#30363D]'
                    : 'text-[#8B949E] border border-transparent hover:bg-[#161B22]/60 hover:text-[#F0F6FC]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#39D353]'
                        : 'text-[#8B949E] group-hover:text-[#F0F6FC]'
                    }`}
                  />
                  <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User profile footer */}
        <div className="border-t border-[#30363D] p-3">
          <div
            className={`flex items-center gap-3 rounded-lg px-2 py-1.5 ${
              collapsed ? 'lg:justify-center lg:px-0' : ''
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#161B22] border border-[#30363D] text-xs font-semibold text-[#F0F6FC]">
              {userProfile.initials}
            </div>
            <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
              <p className="truncate text-sm font-medium text-[#F0F6FC]">
                {userProfile.name}
              </p>
              <p className="truncate text-xs text-[#8B949E]">
                {userProfile.role}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
