import { useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { TaskProvider } from './context/TaskContext';
import { FocusProvider } from './context/FocusContext';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ReminderToast from './components/ReminderToast';
import AccountabilityAlarmPanel from './components/AccountabilityAlarmPanel';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import DailyPlan from './pages/DailyPlan';
import Focus from './pages/Focus';
import WeeklyReports from './pages/WeeklyReports';
import Productivity from './pages/Productivity';
import Calendar from './pages/Calendar';
import Settings from './pages/Settings';

const PAGE_TITLES = {
  '/': 'Overview',
  '/tasks': 'My Tasks',
  '/daily-plan': 'Daily Plan',
  '/focus': 'Focus Mode',
  '/reports': 'Weekly Reports',
  '/productivity': 'Productivity',
  '/calendar': 'Calendar',
  '/settings': 'Settings',
};

export default function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const location = useLocation();

  const pageTitle = PAGE_TITLES[location.pathname] || 'Overview';

  return (
    <TaskProvider>
      <FocusProvider>
        <div className="flex min-h-screen bg-dg-bg text-dg-text">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            title={pageTitle}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <Routes>
              <Route path="/" element={<Dashboard searchQuery={searchQuery} />} />
              <Route path="/tasks" element={<Tasks searchQuery={searchQuery} />} />
              <Route path="/daily-plan" element={<DailyPlan />} />
              <Route path="/focus" element={<Focus />} />
              <Route path="/reports" element={<WeeklyReports />} />
              <Route path="/productivity" element={<Productivity />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </div>
      </div>
        <ReminderToast />
        <AccountabilityAlarmPanel />
      </FocusProvider>
    </TaskProvider>
  );
}
