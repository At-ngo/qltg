// ==========================================
// Core Type Definitions
// ==========================================

// Dynamic category system — any string key is valid
export type EventCategory = string;

export interface CategoryItem {
  key: string;
  label: string;
  color: string;
  emoji: string;
  isDefault?: boolean; // true for built-in categories
}

export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'in-progress' | 'done' | 'cancelled';

export type BlockType =
  | 'deep-work'
  | 'admin-work'
  | 'teaching'
  | 'meetings'
  | 'recovery'
  | 'light-work'
  | 'buffer';

export type EnergyLevel = 1 | 2 | 3 | 4 | 5;

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  startTime: string; // ISO string
  endTime: string;   // ISO string
  isRecurring: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  recurringEndDate?: string; // ISO date string or YYYY-MM-DD
  color: string;
  reminders: number[]; // minutes before
  location?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: EventCategory;
  dueDate?: string;
  estimatedDuration: number; // minutes
  actualDuration?: number;
  energyRequired: EnergyLevel;
  tags: string[];
  subtasks: SubTask[];
  linkedNoteId?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string; // markdown
  category: 'research' | 'meeting' | 'journal' | 'general';
  tags: string[];
  linkedTaskIds: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TimeBlock {
  id: string;
  type: BlockType;
  title: string;
  startTime: string;
  endTime: string;
  date: string; // YYYY-MM-DD
  energyLevel: EnergyLevel;
  isCompleted: boolean;
  linkedTaskId?: string;
  createdAt: string;
}

export interface EnergyProfile {
  peakHoursStart: number; // 0-23
  peakHoursEnd: number;
  preference: 'morning' | 'evening' | 'flexible';
  deepWorkTolerance: number; // max hours per day
  currentScore: EnergyLevel;
}

export interface WeeklyReflection {
  id: string;
  weekStart: string;        // ISO date string of Monday
  weekEnd: string;           // ISO date string of Sunday
  // Achievements & highlights
  moodRating: 1 | 2 | 3 | 4 | 5;
  highlights: string;        // Best moments of the week
  accomplishments: string[]; // List of key achievements
  // Reflection prompts
  delays: string;
  energyDrains: string;
  underestimated: string;
  lessonsLearned: string;
  // Planning
  toDelegateOrReschedule: string;
  nextWeekGoals: string[];   // Goals for next week
  notes: string;
  // Auto-computed stats snapshot
  statsSnapshot?: {
    tasksCompleted: number;
    tasksTotal: number;
    deepWorkHours: number;
    eventsAttended: number;
    completionRate: number;
  };
  createdAt: string;
  updatedAt?: string;
}

export interface UserStats {
  tasksCompletedToday: number;
  tasksCompletedThisWeek: number;
  currentStreak: number;
  longestStreak: number;
  deepWorkHoursToday: number;
  deepWorkHoursThisWeek: number;
  workloadBalanceScore: number; // 0-100
  burnoutRiskLevel: 'low' | 'moderate' | 'high';
}

// Category display config — default built-in categories
export const DEFAULT_CATEGORY_CONFIG: Record<string, { label: string; color: string; emoji: string }> = {
  'teaching': { label: 'Giảng dạy', color: '#6366f1', emoji: '📚' },
  'research': { label: 'Nghiên cứu', color: '#8b5cf6', emoji: '🔬' },
  'administrative': { label: 'Hành chính', color: '#f59e0b', emoji: '📋' },
  'meetings': { label: 'Họp', color: '#3b82f6', emoji: '🤝' },
  'examination': { label: 'Thi cử', color: '#ef4444', emoji: '📝' },
  'recovery': { label: 'Nghỉ ngơi', color: '#10b981', emoji: '🧘' },
  'sports': { label: 'Thể thao', color: '#14b8a6', emoji: '🏃' },
  'deep-work': { label: 'Tập trung sâu', color: '#7c3aed', emoji: '🎯' },
  'light-work': { label: 'Việc nhẹ', color: '#64748b', emoji: '✏️' },
};

// Dynamic config that merges defaults + user custom categories
export function getCategoryConfig(): Record<string, { label: string; color: string; emoji: string }> {
  if (typeof window === 'undefined') return { ...DEFAULT_CATEGORY_CONFIG };
  try {
    const raw = localStorage.getItem('qltg_custom_categories');
    const custom: CategoryItem[] = raw ? JSON.parse(raw) : [];
    const merged = { ...DEFAULT_CATEGORY_CONFIG };
    custom.forEach(c => {
      merged[c.key] = { label: c.label, color: c.color, emoji: c.emoji };
    });
    return merged;
  } catch {
    return { ...DEFAULT_CATEGORY_CONFIG };
  }
}

// Backward-compatible alias — components that import CATEGORY_CONFIG
// will get the default config. For dynamic usage, call getCategoryConfig().
export const CATEGORY_CONFIG = DEFAULT_CATEGORY_CONFIG;

export const BLOCK_TYPE_CONFIG: Record<BlockType, { label: string; color: string; emoji: string }> = {
  'deep-work': { label: 'Tập trung sâu', color: '#7c3aed', emoji: '🎯' },
  'admin-work': { label: 'Hành chính', color: '#f59e0b', emoji: '📋' },
  'teaching': { label: 'Giảng dạy', color: '#6366f1', emoji: '📚' },
  'meetings': { label: 'Họp', color: '#3b82f6', emoji: '🤝' },
  'recovery': { label: 'Nghỉ ngơi', color: '#10b981', emoji: '🧘' },
  'light-work': { label: 'Việc nhẹ', color: '#64748b', emoji: '✏️' },
  'buffer': { label: 'Dự phòng', color: '#94a3b8', emoji: '⏳' },
};

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string }> = {
  'critical': { label: 'Khẩn cấp', color: '#ef4444' },
  'high': { label: 'Cao', color: '#f97316' },
  'medium': { label: 'Trung bình', color: '#eab308' },
  'low': { label: 'Thấp', color: '#22c55e' },
};
