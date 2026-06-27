'use client';

import React from 'react';
import {
  LayoutDashboard,
  Calendar,
  CheckSquare,
  StickyNote,
  Clock,
  Zap,
  BarChart3,
  Settings,
  Moon,
  Sun,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Trophy,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'calendar', label: 'Lịch', icon: Calendar },
  { id: 'tasks', label: 'Công việc', icon: CheckSquare },
  { id: 'time-blocks', label: 'Khối thời gian', icon: Clock },
  { id: 'notes', label: 'Ghi chú', icon: StickyNote },
  { id: 'energy', label: 'Năng lượng', icon: Zap },
  { id: 'analytics', label: 'Thống kê', icon: BarChart3 },
  { id: 'weekly-review', label: 'Tổng kết tuần', icon: Trophy },
];

export default function Sidebar({
  activeTab,
  onTabChange,
  isDark,
  onToggleTheme,
  isCollapsed,
  onToggleCollapse,
}: SidebarProps) {
  return (
    <aside
      className={`fixed left-0 top-0 h-screen flex flex-col z-50 transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
      style={{
        background: 'var(--color-bg-secondary)',
        borderRight: '1px solid var(--color-border)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 relative" style={{ borderBottom: '1px solid var(--color-border)' }}>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-dark))',
            boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)',
          }}
        >
          <GraduationCap size={22} color="white" />
        </div>
        {!isCollapsed && (
          <div className="animate-fade-in">
            <h1 className="text-base font-bold gradient-text">AcademicOS</h1>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              Quản lý thời gian
            </p>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
          style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
          }}
        >
          {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
                isCollapsed ? 'justify-center px-2' : 'px-4'
              }`}
              style={{
                background: isActive
                  ? 'linear-gradient(135deg, rgba(124, 58, 237, 0.15), rgba(124, 58, 237, 0.05))'
                  : 'transparent',
                color: isActive ? 'var(--color-accent-light)' : 'var(--color-text-secondary)',
                border: isActive ? '1px solid rgba(124, 58, 237, 0.2)' : '1px solid transparent',
              }}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon size={20} />
              {!isCollapsed && (
                <span className="text-sm font-medium">{item.label}</span>
              )}
              {isActive && !isCollapsed && (
                <div
                  className="ml-auto w-1.5 h-1.5 rounded-full"
                  style={{ background: 'var(--color-accent)' }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="px-3 py-4 space-y-1" style={{ borderTop: '1px solid var(--color-border)' }}>
        <button
          onClick={onToggleTheme}
          className={`w-full flex items-center gap-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
            isCollapsed ? 'justify-center px-2' : 'px-4'
          }`}
          style={{ color: 'var(--color-text-secondary)' }}
          title={isCollapsed ? (isDark ? 'Chế độ sáng' : 'Chế độ tối') : undefined}
        >
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
          {!isCollapsed && (
            <span className="text-sm font-medium">
              {isDark ? 'Chế độ sáng' : 'Chế độ tối'}
            </span>
          )}
        </button>
        <button
          onClick={() => onTabChange('settings')}
          className={`w-full flex items-center gap-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
            isCollapsed ? 'justify-center px-2' : 'px-4'
          }`}
          style={{
            color: activeTab === 'settings' ? 'var(--color-accent-light)' : 'var(--color-text-secondary)',
            background: activeTab === 'settings' ? 'rgba(124, 58, 237, 0.1)' : 'transparent',
          }}
          title={isCollapsed ? 'Cài đặt' : undefined}
        >
          <Settings size={20} />
          {!isCollapsed && <span className="text-sm font-medium">Cài đặt</span>}
        </button>
      </div>
    </aside>
  );
}
