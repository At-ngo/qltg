'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import CalendarView from './components/CalendarView';
import TasksView from './components/TasksView';
import TimeBlocksView from './components/TimeBlocksView';
import NotesView from './components/NotesView';
import EnergyView from './components/EnergyView';
import AnalyticsView from './components/AnalyticsView';
import SettingsView from './components/SettingsView';
import WeeklyReviewView from './components/WeeklyReviewView';
import { seedDataIfEmpty } from './lib/seed';
import { getTheme, saveTheme } from './lib/store';

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isDark, setIsDark] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  useEffect(() => {
    // Load dataset from local file API on startup
    fetch('/api/data')
      .then(res => res.json())
      .then(res => {
        if (res.success && res.data && Object.keys(res.data).length > 0) {
          // Sync keys from local db.json to browser localStorage
          Object.keys(res.data).forEach(key => {
            localStorage.setItem(key, JSON.stringify(res.data[key]));
          });
          seedDataIfEmpty();
        } else {
          // If db.json was empty or didn't exist, seed it with defaults
          seedDataIfEmpty();
          
          // Force push the seed data to db.json immediately
          const keys = [
            'qltg_events',
            'qltg_tasks',
            'qltg_notes',
            'qltg_time_blocks',
            'qltg_reflections',
            'qltg_energy_profile',
            'qltg_stats',
            'qltg_theme',
            'qltg_seeded_user_data_2026_v7',
            'qltg_completed_calendar_events',
          ];
          const fullState: Record<string, any> = {};
          keys.forEach(k => {
            const v = localStorage.getItem(k);
            if (v) fullState[k] = JSON.parse(v);
          });
          fetch('/api/data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(fullState),
          }).catch(err => console.error('Failed to sync seeded data:', err));
        }
      })
      .catch(err => {
        console.error('Failed to load local file db:', err);
        seedDataIfEmpty();
      })
      .finally(() => {
        // Load theme
        const theme = getTheme();
        setIsDark(theme === 'dark');
        setMounted(true);
      });
  }, []);

  useEffect(() => {
    if (mounted) {
      document.documentElement.className = isDark ? 'dark' : 'light';
      saveTheme(isDark ? 'dark' : 'light');
    }
  }, [isDark, mounted]);

  const toggleTheme = () => setIsDark(!isDark);

  const handleQuickAdd = () => {
    // Navigate to tasks and open modal
    setActiveTab('tasks');
    setShowQuickAdd(true);
    // Reset after a tick
    setTimeout(() => setShowQuickAdd(false), 100);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'calendar':
        return <CalendarView />;
      case 'tasks':
        return <TasksView />;
      case 'time-blocks':
        return <TimeBlocksView />;
      case 'notes':
        return <NotesView />;
      case 'energy':
        return <EnergyView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'weekly-review':
        return <WeeklyReviewView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <Dashboard />;
    }
  };

  // Loading screen
  if (!mounted) {
    return (
      <div
        className="h-screen flex items-center justify-center"
        style={{ background: 'var(--color-bg-primary)' }}
      >
        <div className="text-center animate-pulse-soft">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4"
            style={{
              background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-dark))',
              boxShadow: '0 8px 32px rgba(124, 58, 237, 0.3)',
            }}
          >
            <span className="text-2xl">🎓</span>
          </div>
          <h1 className="text-xl font-bold gradient-text">AcademicOS</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Loading your workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--color-bg-primary)' }}>
      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* Main Content */}
      <main
        className="flex-1 flex flex-col transition-all duration-300"
        style={{
          marginLeft: sidebarCollapsed ? '72px' : '260px',
        }}
      >
        <Header activeTab={activeTab} onQuickAdd={handleQuickAdd} />
        <div className="flex-1 overflow-y-auto">{renderContent()}</div>
      </main>
    </div>
  );
}
