// ==========================================
// localStorage Store — with Activity Logging
// ==========================================

import { CalendarEvent, Task, Note, TimeBlock, WeeklyReflection, EnergyProfile, UserStats, BlockType, CategoryItem } from './types';
import { log } from './logger';

const KEYS = {
  EVENTS: 'qltg_events',
  TASKS: 'qltg_tasks',
  NOTES: 'qltg_notes',
  TIME_BLOCKS: 'qltg_time_blocks',
  REFLECTIONS: 'qltg_reflections',
  ENERGY_PROFILE: 'qltg_energy_profile',
  STATS: 'qltg_stats',
  THEME: 'qltg_theme',
  CUSTOM_CATEGORIES: 'qltg_custom_categories',
};

function getItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch (err) {
    log('PARSE_ERROR', 'system', `Failed to parse localStorage key: ${key}`, {
      level: 'error',
      details: { key, error: String(err) },
    });
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    
    // Sync to local db.json via Next.js API
    fetch('/api/data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ [key]: value }),
    }).catch(err => {
      console.error('Failed to sync to local file:', err);
    });
  } catch (err) {
    log('STORAGE_ERROR', 'system', `Failed to save to localStorage key: ${key}`, {
      level: 'error',
      details: { key, error: String(err) },
    });
  }
}

// ---- Calendar Events ----
export function getEvents(): CalendarEvent[] {
  return getItem<CalendarEvent[]>(KEYS.EVENTS, []);
}

export function saveEvents(events: CalendarEvent[]): void {
  setItem(KEYS.EVENTS, events);
}

export function addEvent(event: CalendarEvent): CalendarEvent[] {
  const events = getEvents();
  events.push(event);
  saveEvents(events);
  log('CREATE_EVENT', 'event', `Created event: "${event.title}"`, {
    entityId: event.id,
    details: { title: event.title, category: event.category, startTime: event.startTime, endTime: event.endTime },
  });
  return events;
}

export function updateEvent(updated: CalendarEvent): CalendarEvent[] {
  const events = getEvents().map(e => e.id === updated.id ? updated : e);
  saveEvents(events);
  log('UPDATE_EVENT', 'event', `Updated event: "${updated.title}"`, {
    entityId: updated.id,
    details: { title: updated.title, category: updated.category, startTime: updated.startTime, endTime: updated.endTime },
  });
  return events;
}

export function deleteEvent(id: string): CalendarEvent[] {
  const old = getEvents();
  const deleted = old.find(e => e.id === id);
  const events = old.filter(e => e.id !== id);
  saveEvents(events);
  log('DELETE_EVENT', 'event', `Deleted event: "${deleted?.title || id}"`, {
    entityId: id,
    details: { title: deleted?.title, category: deleted?.category },
  });
  return events;
}

// ---- Tasks ----
export function getTasks(): Task[] {
  return getItem<Task[]>(KEYS.TASKS, []);
}

export function saveTasks(tasks: Task[]): void {
  setItem(KEYS.TASKS, tasks);
}

export function addTask(task: Task): Task[] {
  const tasks = getTasks();
  tasks.push(task);
  saveTasks(tasks);
  log('CREATE_TASK', 'task', `Created task: "${task.title}"`, {
    entityId: task.id,
    details: { title: task.title, priority: task.priority, status: task.status, category: task.category, dueDate: task.dueDate },
  });
  return tasks;
}

export function updateTask(updated: Task): Task[] {
  const old = getTasks();
  const previous = old.find(t => t.id === updated.id);
  const tasks = old.map(t => t.id === updated.id ? updated : t);
  saveTasks(tasks);

  // Detect what changed for a more useful log
  const changes: Record<string, unknown> = {};
  if (previous) {
    if (previous.status !== updated.status) changes.statusChange = `${previous.status} → ${updated.status}`;
    if (previous.priority !== updated.priority) changes.priorityChange = `${previous.priority} → ${updated.priority}`;
    if (previous.title !== updated.title) changes.titleChange = `"${previous.title}" → "${updated.title}"`;
    const prevCompleted = previous.subtasks.filter(s => s.completed).length;
    const newCompleted = updated.subtasks.filter(s => s.completed).length;
    if (prevCompleted !== newCompleted) changes.subtaskProgress = `${newCompleted}/${updated.subtasks.length}`;
  }

  const summary = changes.statusChange
    ? `Task "${updated.title}" status: ${changes.statusChange}`
    : changes.subtaskProgress
    ? `Task "${updated.title}" subtask progress: ${changes.subtaskProgress}`
    : `Updated task: "${updated.title}"`;

  log('UPDATE_TASK', 'task', summary, {
    entityId: updated.id,
    details: { title: updated.title, status: updated.status, priority: updated.priority, ...changes },
  });
  return tasks;
}

export function deleteTask(id: string): Task[] {
  const old = getTasks();
  const deleted = old.find(t => t.id === id);
  const tasks = old.filter(t => t.id !== id);
  saveTasks(tasks);
  log('DELETE_TASK', 'task', `Deleted task: "${deleted?.title || id}"`, {
    entityId: id,
    details: { title: deleted?.title, priority: deleted?.priority, status: deleted?.status },
  });
  return tasks;
}

// ---- Notes ----
export function getNotes(): Note[] {
  return getItem<Note[]>(KEYS.NOTES, []);
}

export function saveNotes(notes: Note[]): void {
  setItem(KEYS.NOTES, notes);
}

export function addNote(note: Note): Note[] {
  const notes = getNotes();
  notes.push(note);
  saveNotes(notes);
  log('CREATE_NOTE', 'note', `Created note: "${note.title}"`, {
    entityId: note.id,
    details: { title: note.title, category: note.category, contentLength: note.content.length },
  });
  return notes;
}

export function updateNote(updated: Note): Note[] {
  const old = getNotes();
  const previous = old.find(n => n.id === updated.id);
  const notes = old.map(n => n.id === updated.id ? updated : n);
  saveNotes(notes);

  const changes: Record<string, unknown> = {};
  if (previous) {
    if (previous.title !== updated.title) changes.titleChange = `"${previous.title}" → "${updated.title}"`;
    if (previous.isPinned !== updated.isPinned) changes.pinChange = updated.isPinned ? 'pinned' : 'unpinned';
    if (previous.content !== updated.content) changes.contentEdited = true;
  }

  const summary = changes.pinChange
    ? `Note "${updated.title}" ${changes.pinChange}`
    : `Updated note: "${updated.title}"`;

  log('UPDATE_NOTE', 'note', summary, {
    entityId: updated.id,
    details: { title: updated.title, category: updated.category, contentLength: updated.content.length, ...changes },
  });
  return notes;
}

export function deleteNote(id: string): Note[] {
  const old = getNotes();
  const deleted = old.find(n => n.id === id);
  const notes = old.filter(n => n.id !== id);
  saveNotes(notes);
  log('DELETE_NOTE', 'note', `Deleted note: "${deleted?.title || id}"`, {
    entityId: id,
    details: { title: deleted?.title, category: deleted?.category },
  });
  return notes;
}

// ---- Time Blocks ----
function getCompletedCalendarEvents(): Record<string, boolean> {
  return getItem<Record<string, boolean>>('qltg_completed_calendar_events', {});
}

function saveCompletedCalendarEvents(completed: Record<string, boolean>): void {
  setItem('qltg_completed_calendar_events', completed);
}

export function getTimeBlocks(): TimeBlock[] {
  const customBlocks = getItem<TimeBlock[]>(KEYS.TIME_BLOCKS, []);
  
  if (typeof window === 'undefined') return customBlocks;
  
  const events = getEvents();
  const completedEvents = getCompletedCalendarEvents();
  
  const synthesizedBlocks: TimeBlock[] = [];
  const today = new Date();
  
  const CATEGORY_TO_BLOCK_TYPE: Record<string, BlockType> = {
    'teaching': 'teaching',
    'research': 'deep-work',
    'administrative': 'admin-work',
    'meetings': 'meetings',
    'examination': 'meetings',
    'recovery': 'recovery',
    'sports': 'recovery',
    'deep-work': 'deep-work',
    'light-work': 'light-work',
  };
  
  // Generate a 90-day window around today for synthesized blocks
  const dateStrings: string[] = [];
  for (let i = -30; i <= 60; i++) {
    const d = new Date();
    d.setDate(today.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dateStrings.push(`${yyyy}-${mm}-${dd}`);
  }
  
  dateStrings.forEach(dateStr => {
    const day = new Date(dateStr + 'T00:00:00');
    const dayStartOfDay = day.getTime();
    
    // Find calendar events active on this day
    const matchedEvents = events.filter(e => {
      const eventStartDate = new Date(e.startTime);
      const eventStartOfDay = new Date(eventStartDate.getFullYear(), eventStartDate.getMonth(), eventStartDate.getDate()).getTime();
      
      const eventDateStr = e.startTime.split('T')[0];
      if (eventDateStr === dateStr) return true;
      
      if (eventStartOfDay > dayStartOfDay) return false;
      
      if (e.isRecurring) {
        if (e.recurringEndDate) {
          const endLimitDate = new Date(e.recurringEndDate);
          const endLimitOfDay = new Date(endLimitDate.getFullYear(), endLimitDate.getMonth(), endLimitDate.getDate()).getTime();
          if (dayStartOfDay > endLimitOfDay) return false;
        }
        if (e.recurringPattern === 'daily') return true;
        if (e.recurringPattern === 'weekly') return eventStartDate.getDay() === day.getDay();
        if (e.recurringPattern === 'monthly') return eventStartDate.getDate() === day.getDate();
      }
      return false;
    });
    
    // Resolve sports conflicts
    const resolvedEvents = matchedEvents.filter(event => {
      if (event.category === 'sports' && event.title.includes('Linh hoạt')) {
        const eventStart = new Date(event.startTime);
        const eventHours = eventStart.getHours();
        const eventMinutes = eventStart.getMinutes();
        const eventEnd = new Date(event.endTime);
        const eventEndHours = eventEnd.getHours();
        const eventEndMinutes = eventEnd.getMinutes();
        
        const thisStart = new Date(dateStr + `T${String(eventHours).padStart(2, '0')}:${String(eventMinutes).padStart(2, '0')}:00`).getTime();
        const thisEnd = new Date(dateStr + `T${String(eventEndHours).padStart(2, '0')}:${String(eventEndMinutes).padStart(2, '0')}:00`).getTime();
        
        const hasConflict = matchedEvents.some(other => {
          if (other.id === event.id || other.category === 'sports') return false;
          
          const otherStart = new Date(other.startTime);
          const otherHours = otherStart.getHours();
          const otherMinutes = otherStart.getMinutes();
          const otherEnd = new Date(other.endTime);
          const otherEndHours = otherEnd.getHours();
          const otherEndMinutes = otherEnd.getMinutes();
          
          const otherStartMs = new Date(dateStr + `T${String(otherHours).padStart(2, '0')}:${String(otherMinutes).padStart(2, '0')}:00`).getTime();
          const otherEndMs = new Date(dateStr + `T${String(otherEndHours).padStart(2, '0')}:${String(otherEndMinutes).padStart(2, '0')}:00`).getTime();
          
          return thisStart < otherEndMs && otherStartMs < thisEnd;
        });
        
        if (hasConflict) return false;
      }
      return true;
    });
    
    // Synthesize time blocks
    resolvedEvents.forEach(e => {
      const eventStartDate = new Date(e.startTime);
      const eventEndDate = new Date(e.endTime);
      
      const startHours = eventStartDate.getHours();
      const startMinutes = eventStartDate.getMinutes();
      const endHours = eventEndDate.getHours();
      const endMinutes = eventEndDate.getMinutes();
      
      const startTimeISO = new Date(dateStr + `T${String(startHours).padStart(2, '0')}:${String(startMinutes).padStart(2, '0')}:00`).toISOString();
      const endTimeISO = new Date(dateStr + `T${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}:00`).toISOString();
      
      const blockId = `${e.id}_${dateStr}`;
      const isCompleted = !!completedEvents[blockId];
      
      synthesizedBlocks.push({
        id: blockId,
        type: CATEGORY_TO_BLOCK_TYPE[e.category] || 'recovery',
        title: e.title,
        startTime: startTimeISO,
        endTime: endTimeISO,
        date: dateStr,
        energyLevel: e.category === 'teaching' ? 4 : e.category === 'research' || e.category === 'deep-work' ? 5 : 3,
        isCompleted,
        createdAt: e.createdAt,
      });
    });
  });
  
  // Filter out any custom blocks that duplicate synthesized blocks
  const filteredCustomBlocks = customBlocks.filter(cb => {
    const hasMatch = synthesizedBlocks.some(sb => 
      sb.date === cb.date && 
      sb.title.toLowerCase().replace(' cố định', '').trim() === cb.title.toLowerCase().replace(' cố định', '').trim() &&
      new Date(sb.startTime).getHours() === new Date(cb.startTime).getHours()
    );
    return !hasMatch;
  });
  
  return [...filteredCustomBlocks, ...synthesizedBlocks];
}

export function saveTimeBlocks(blocks: TimeBlock[]): void {
  // Save only standard custom time blocks to storage to avoid bloating
  const customOnly = blocks.filter(b => !b.id.includes('_'));
  setItem(KEYS.TIME_BLOCKS, customOnly);
}

export function addTimeBlock(block: TimeBlock): TimeBlock[] {
  const blocks = getItem<TimeBlock[]>(KEYS.TIME_BLOCKS, []);
  blocks.push(block);
  setItem(KEYS.TIME_BLOCKS, blocks);
  log('CREATE_TIMEBLOCK', 'timeBlock', `Created time block: "${block.title}" (${block.type})`, {
    entityId: block.id,
    details: { title: block.title, type: block.type, date: block.date, startTime: block.startTime, endTime: block.endTime },
  });
  return getTimeBlocks();
}

export function updateTimeBlock(updated: TimeBlock): TimeBlock[] {
  if (updated.id.includes('_')) {
    const completedEvents = getCompletedCalendarEvents();
    completedEvents[updated.id] = updated.isCompleted;
    saveCompletedCalendarEvents(completedEvents);
    
    log('UPDATE_TIMEBLOCK', 'timeBlock', `Time block "${updated.title}" marked ${updated.isCompleted ? 'completed' : 'uncompleted'}`, {
      entityId: updated.id,
      details: { title: updated.title, type: updated.type, isCompleted: updated.isCompleted },
    });
    
    return getTimeBlocks();
  }

  const old = getItem<TimeBlock[]>(KEYS.TIME_BLOCKS, []);
  const blocks = old.map(b => b.id === updated.id ? updated : b);
  setItem(KEYS.TIME_BLOCKS, blocks);
  
  log('UPDATE_TIMEBLOCK', 'timeBlock', `Updated time block: "${updated.title}"`, {
    entityId: updated.id,
    details: { title: updated.title, type: updated.type, isCompleted: updated.isCompleted },
  });
  return getTimeBlocks();
}

export function deleteTimeBlock(id: string): TimeBlock[] {
  if (id.includes('_')) {
    const calendarEventId = id.split('_')[0];
    deleteEvent(calendarEventId);
    
    const completedEvents = getCompletedCalendarEvents();
    delete completedEvents[id];
    saveCompletedCalendarEvents(completedEvents);
    
    return getTimeBlocks();
  }

  const old = getItem<TimeBlock[]>(KEYS.TIME_BLOCKS, []);
  const blocks = old.filter(b => b.id !== id);
  setItem(KEYS.TIME_BLOCKS, blocks);
  
  log('DELETE_TIMEBLOCK', 'timeBlock', `Deleted time block: ${id}`, {
    entityId: id,
  });
  return getTimeBlocks();
}

// ---- Weekly Reflections ----
export function getReflections(): WeeklyReflection[] {
  return getItem<WeeklyReflection[]>(KEYS.REFLECTIONS, []);
}

export function addReflection(reflection: WeeklyReflection): WeeklyReflection[] {
  const reflections = getReflections();
  reflections.push(reflection);
  setItem(KEYS.REFLECTIONS, reflections);
  log('CREATE_REFLECTION', 'reflection', `Created weekly reflection for week: ${reflection.weekStart}`, {
    entityId: reflection.id,
    details: { weekStart: reflection.weekStart },
  });
  return reflections;
}

export function updateReflection(updated: WeeklyReflection): WeeklyReflection[] {
  const reflections = getReflections().map(r => r.id === updated.id ? updated : r);
  setItem(KEYS.REFLECTIONS, reflections);
  log('UPDATE_REFLECTION', 'reflection', `Updated weekly reflection for week: ${updated.weekStart}`, {
    entityId: updated.id,
    details: { weekStart: updated.weekStart },
  });
  return reflections;
}

export function deleteReflection(id: string): WeeklyReflection[] {
  const old = getReflections();
  const deleted = old.find(r => r.id === id);
  const reflections = old.filter(r => r.id !== id);
  setItem(KEYS.REFLECTIONS, reflections);
  log('DELETE_REFLECTION', 'reflection', `Deleted weekly reflection: "${deleted?.weekStart || id}"`, {
    entityId: id,
    level: 'warn',
  });
  return reflections;
}

// ---- Energy Profile ----
export function getEnergyProfile(): EnergyProfile {
  return getItem<EnergyProfile>(KEYS.ENERGY_PROFILE, {
    peakHoursStart: 8,
    peakHoursEnd: 12,
    preference: 'morning',
    deepWorkTolerance: 4,
    currentScore: 3,
  });
}

export function saveEnergyProfile(profile: EnergyProfile): void {
  setItem(KEYS.ENERGY_PROFILE, profile);
  log('UPDATE_ENERGY', 'energy', `Updated energy profile: score=${profile.currentScore}, preference=${profile.preference}`, {
    details: { currentScore: profile.currentScore, preference: profile.preference, peakHours: `${profile.peakHoursStart}-${profile.peakHoursEnd}`, deepWorkTolerance: profile.deepWorkTolerance },
  });
}

// ---- Stats ----
export function getStats(): UserStats {
  if (typeof window === 'undefined') {
    return {
      tasksCompletedToday: 0,
      tasksCompletedThisWeek: 0,
      currentStreak: 0,
      longestStreak: 0,
      deepWorkHoursToday: 0,
      deepWorkHoursThisWeek: 0,
      workloadBalanceScore: 75,
      burnoutRiskLevel: 'low',
    };
  }

  const tasks = getTasks();
  const blocks = getTimeBlocks();

  // 1. Số công việc hoàn thành hôm nay
  const d = new Date();
  const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  
  const completedTasksToday = tasks.filter(
    t => t.status === 'done' && t.completedAt && t.completedAt.split('T')[0] === todayStr
  ).length;

  // 2. Số khối thời gian hoàn thành hôm nay
  const completedBlocksToday = blocks.filter(b => b.date === todayStr && b.isCompleted).length;
  const tasksCompletedToday = completedTasksToday + completedBlocksToday;

  // 3. Số công việc hoàn thành tuần này
  const startOfWeek = new Date();
  const currentDay = startOfWeek.getDay();
  const distance = currentDay === 0 ? -6 : 1 - currentDay; // 1 represents Monday
  startOfWeek.setDate(startOfWeek.getDate() + distance);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);

  const completedTasksThisWeek = tasks.filter(t => {
    if (t.status !== 'done' || !t.completedAt) return false;
    const compDate = new Date(t.completedAt);
    return compDate >= startOfWeek && compDate < endOfWeek;
  }).length;

  const completedBlocksThisWeek = blocks.filter(b => {
    const blockDate = new Date(b.date + 'T00:00:00');
    return b.isCompleted && blockDate >= startOfWeek && blockDate < endOfWeek;
  }).length;

  const tasksCompletedThisWeek = completedTasksThisWeek + completedBlocksThisWeek;

  // 4. Chuỗi ngày năng suất (Productive Streaks)
  const productiveDates = new Set<string>();
  tasks.forEach(t => {
    if (t.status === 'done' && t.completedAt) {
      productiveDates.add(t.completedAt.split('T')[0]);
    }
  });
  blocks.forEach(b => {
    if (b.isCompleted) {
      productiveDates.add(b.date);
    }
  });

  const datesArr = Array.from(productiveDates).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  let currentStreak = 0;
  let longestStreak = 0;

  if (datesArr.length > 0) {
    const dateObjects = datesArr
      .map(d => new Date(d + 'T00:00:00'))
      .sort((a, b) => a.getTime() - b.getTime()); // oldest to newest
    
    let tempStreak = 0;
    let prevDate: Date | null = null;
    
    for (let i = 0; i < dateObjects.length; i++) {
      const currDate = dateObjects[i];
      if (prevDate === null) {
        tempStreak = 1;
      } else {
        const diffTime = currDate.getTime() - prevDate.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          if (tempStreak > longestStreak) longestStreak = tempStreak;
          tempStreak = 1;
        }
      }
      prevDate = currDate;
    }
    if (tempStreak > longestStreak) longestStreak = tempStreak;

    // Chuỗi ngày liên tiếp hiện tại
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    
    const hasProductiveToday = datesArr.includes(todayStr);
    const hasProductiveYesterday = datesArr.includes(yesterdayStr);
    
    if (hasProductiveToday || hasProductiveYesterday) {
      let currentTemp = 0;
      let checkDate = new Date();
      if (!hasProductiveToday && hasProductiveYesterday) {
        checkDate = yesterday;
      }
      
      while (true) {
        const checkStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
        if (datesArr.includes(checkStr)) {
          currentTemp++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
      currentStreak = currentTemp;
    }
    longestStreak = Math.max(longestStreak, currentStreak);
  }

  // 5. Giờ tập trung sâu hôm nay (completed deep-work blocks)
  const deepWorkMinsToday = blocks
    .filter(b => b.date === todayStr && b.isCompleted && b.type === 'deep-work')
    .reduce((acc, b) => {
      const start = new Date(b.startTime).getTime();
      const end = new Date(b.endTime).getTime();
      return acc + (end - start) / 60000;
    }, 0);
  const deepWorkHoursToday = Math.round((deepWorkMinsToday / 60) * 10) / 10;

  // 6. Giờ tập trung sâu tuần này
  const deepWorkMinsThisWeek = blocks
    .filter(b => {
      const blockDate = new Date(b.date + 'T00:00:00');
      return b.isCompleted && b.type === 'deep-work' && blockDate >= startOfWeek && blockDate < endOfWeek;
    })
    .reduce((acc, b) => {
      const start = new Date(b.startTime).getTime();
      const end = new Date(b.endTime).getTime();
      return acc + (end - start) / 60000;
    }, 0);
  const deepWorkHoursThisWeek = Math.round((deepWorkMinsThisWeek / 60) * 10) / 10;

  // 7. Điểm cân bằng năng suất (100% - 15% cho mỗi việc trễ hạn - 10% cho mỗi việc khẩn cấp chưa xong)
  const overdueTasksCount = tasks.filter(t => t.dueDate && new Date(t.dueDate).getTime() < Date.now() && t.status !== 'done').length;
  const criticalTasksCount = tasks.filter(t => t.priority === 'critical' && t.status !== 'done').length;
  const workloadBalanceScore = Math.max(10, 100 - overdueTasksCount * 15 - criticalTasksCount * 10);

  // 8. Nguy cơ kiệt sức
  let burnoutRiskLevel: 'low' | 'moderate' | 'high' = 'low';
  if (workloadBalanceScore < 50 || deepWorkHoursThisWeek > 15) {
    burnoutRiskLevel = 'high';
  } else if (workloadBalanceScore < 75 || deepWorkHoursThisWeek > 10) {
    burnoutRiskLevel = 'moderate';
  }

  return {
    tasksCompletedToday,
    tasksCompletedThisWeek,
    currentStreak,
    longestStreak,
    deepWorkHoursToday,
    deepWorkHoursThisWeek,
    workloadBalanceScore,
    burnoutRiskLevel,
  };
}

export function saveStats(stats: UserStats): void {
  setItem(KEYS.STATS, stats);
}

// ---- Theme ----
export function getTheme(): 'light' | 'dark' {
  return getItem<'light' | 'dark'>(KEYS.THEME, 'dark');
}

export function saveTheme(theme: 'light' | 'dark'): void {
  setItem(KEYS.THEME, theme);
  log('CHANGE_THEME', 'settings', `Theme changed to: ${theme}`, {
    details: { theme },
  });
}

// ---- Custom Categories ----
export function getCustomCategories(): CategoryItem[] {
  return getItem<CategoryItem[]>(KEYS.CUSTOM_CATEGORIES, []);
}

export function saveCustomCategories(categories: CategoryItem[]): void {
  setItem(KEYS.CUSTOM_CATEGORIES, categories);
}

export function addCustomCategory(category: CategoryItem): CategoryItem[] {
  const categories = getCustomCategories();
  categories.push(category);
  saveCustomCategories(categories);
  log('CREATE_CATEGORY', 'category', `Created custom category: "${category.label}" (${category.emoji})`, {
    details: { key: category.key, label: category.label, color: category.color, emoji: category.emoji },
  });
  return categories;
}

export function updateCustomCategory(updated: CategoryItem): CategoryItem[] {
  const categories = getCustomCategories().map(c => c.key === updated.key ? updated : c);
  saveCustomCategories(categories);
  log('UPDATE_CATEGORY', 'category', `Updated custom category: "${updated.label}"`, {
    details: { key: updated.key, label: updated.label, color: updated.color, emoji: updated.emoji },
  });
  return categories;
}

export function deleteCustomCategory(key: string): CategoryItem[] {
  const old = getCustomCategories();
  const deleted = old.find(c => c.key === key);
  const categories = old.filter(c => c.key !== key);
  saveCustomCategories(categories);
  log('DELETE_CATEGORY', 'category', `Deleted custom category: "${deleted?.label || key}"`, {
    details: { key, label: deleted?.label },
    level: 'warn',
  });
  return categories;
}
