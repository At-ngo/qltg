// ==========================================
// Activity Logger — JSON action log system
// ==========================================

export interface LogEntry {
  id: number;
  timestamp: string;
  action: string;      // e.g. "CREATE_EVENT", "UPDATE_TASK", "DELETE_NOTE"
  entity: string;      // e.g. "event", "task", "note", "timeBlock", "settings"
  entityId?: string;    // ID of the affected entity
  summary: string;      // Human-readable summary
  details?: Record<string, unknown>; // Extra data for debugging
  level: 'info' | 'warn' | 'error';
}

const LOG_KEY = 'qltg_activity_log';
const MAX_LOG_ENTRIES = 500; // Keep last 500 entries to avoid localStorage bloat

function getLogs(): LogEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(LOG_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveLogs(logs: LogEntry[]): void {
  if (typeof window === 'undefined') return;
  // Trim to max entries
  const trimmed = logs.slice(-MAX_LOG_ENTRIES);
  localStorage.setItem(LOG_KEY, JSON.stringify(trimmed));
}

/** Log an action */
export function log(
  action: string,
  entity: string,
  summary: string,
  options?: {
    entityId?: string;
    details?: Record<string, unknown>;
    level?: 'info' | 'warn' | 'error';
  }
): void {
  const logs = getLogs();
  const entry: LogEntry = {
    id: logs.length > 0 ? logs[logs.length - 1].id + 1 : 1,
    timestamp: new Date().toISOString(),
    action,
    entity,
    entityId: options?.entityId,
    summary,
    details: options?.details,
    level: options?.level || 'info',
  };
  logs.push(entry);
  saveLogs(logs);

  // Also log to browser console for dev convenience
  const prefix = entry.level === 'error' ? '🔴' : entry.level === 'warn' ? '🟡' : '🔵';
  console.log(`${prefix} [${entry.action}] ${entry.summary}`, entry.details || '');
}

/** Get all logs */
export function getActivityLogs(): LogEntry[] {
  return getLogs();
}

/** Get logs filtered by entity */
export function getLogsByEntity(entity: string): LogEntry[] {
  return getLogs().filter(l => l.entity === entity);
}

/** Get logs filtered by level */
export function getLogsByLevel(level: 'info' | 'warn' | 'error'): LogEntry[] {
  return getLogs().filter(l => l.level === level);
}

/** Get recent N logs */
export function getRecentLogs(count: number = 50): LogEntry[] {
  const logs = getLogs();
  return logs.slice(-count);
}

/** Clear all logs */
export function clearLogs(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(LOG_KEY);
}

/** Export logs as downloadable JSON file */
export function exportLogsAsJSON(): void {
  const logs = getLogs();
  const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `academicos-logs-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Get log stats */
export function getLogStats(): { total: number; info: number; warn: number; error: number; entities: Record<string, number> } {
  const logs = getLogs();
  const entities: Record<string, number> = {};
  let info = 0, warn = 0, error = 0;

  logs.forEach(l => {
    if (l.level === 'info') info++;
    else if (l.level === 'warn') warn++;
    else error++;
    entities[l.entity] = (entities[l.entity] || 0) + 1;
  });

  return { total: logs.length, info, warn, error, entities };
}
