'use client';

import './viewer.css';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  format,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isToday,
  addWeeks,
  subWeeks,
  parseISO,
  isSameDay,
} from 'date-fns';
import { vi } from 'date-fns/locale';

// ==========================================
// Types
// ==========================================
interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  category: string;
  startTime: string;
  endTime: string;
  isRecurring: boolean;
  recurringPattern?: 'daily' | 'weekly' | 'monthly';
  recurringEndDate?: string;
  color: string;
  reminders: number[];
  location?: string;
  createdAt: string;
  updatedAt: string;
}

const CATEGORY_CONFIG: Record<string, { label: string; color: string; emoji: string }> = {
  teaching: { label: 'Giảng dạy', color: '#6366f1', emoji: '📚' },
  research: { label: 'Nghiên cứu', color: '#8b5cf6', emoji: '🔬' },
  administrative: { label: 'Hành chính', color: '#f59e0b', emoji: '📋' },
  meetings: { label: 'Họp', color: '#3b82f6', emoji: '🤝' },
  examination: { label: 'Thi cử', color: '#ef4444', emoji: '📝' },
  recovery: { label: 'Nghỉ ngơi', color: '#10b981', emoji: '🧘' },
  sports: { label: 'Thể thao', color: '#14b8a6', emoji: '🏃' },
  'deep-work': { label: 'Tập trung sâu', color: '#7c3aed', emoji: '🎯' },
  'light-work': { label: 'Việc nhẹ', color: '#64748b', emoji: '✏️' },
};

// ==========================================
// API helpers
// ==========================================
async function fetchAllData(): Promise<Record<string, unknown>> {
  try {
    const res = await fetch('/api/data', { cache: 'no-store' });
    const json = await res.json();
    if (json.success && json.data) return json.data;
    return {};
  } catch {
    return {};
  }
}

async function saveEventsToServer(events: CalendarEvent[]): Promise<boolean> {
  try {
    const res = await fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ qltg_events: events }),
    });
    const json = await res.json();
    return json.success;
  } catch {
    return false;
  }
}

function generateId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ==========================================
// Main Component
// ==========================================
export default function ViewerPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [modalDefaultDate, setModalDefaultDate] = useState<Date>(new Date());
  const [saving, setSaving] = useState(false);

  // Fetch data
  const loadData = useCallback(async () => {
    const data = await fetchAllData();
    if (data.qltg_events) {
      setEvents(data.qltg_events as CalendarEvent[]);
    }
    // Load custom categories
    if (data.qltg_custom_categories) {
      const custom = data.qltg_custom_categories as Array<{ key: string; label: string; color: string; emoji: string }>;
      custom.forEach((c) => {
        CATEGORY_CONFIG[c.key] = { label: c.label, color: c.color, emoji: c.emoji };
      });
    }
    setLastUpdated(new Date());
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  // Save helper
  const persistEvents = useCallback(async (newEvents: CalendarEvent[]) => {
    setSaving(true);
    setEvents(newEvents);
    await saveEventsToServer(newEvents);
    setSaving(false);
    setLastUpdated(new Date());
  }, []);

  // CRUD handlers
  const handleSaveEvent = useCallback(async (event: CalendarEvent) => {
    const exists = events.find((e) => e.id === event.id);
    const newEvents = exists
      ? events.map((e) => (e.id === event.id ? event : e))
      : [...events, event];
    await persistEvents(newEvents);
    setShowModal(false);
    setEditingEvent(null);
  }, [events, persistEvents]);

  const handleDeleteEvent = useCallback(async (id: string) => {
    const newEvents = events.filter((e) => e.id !== id);
    await persistEvents(newEvents);
    setShowModal(false);
    setEditingEvent(null);
  }, [events, persistEvents]);

  // Open modal for new event
  const openNewEvent = useCallback((date?: Date) => {
    setEditingEvent(null);
    setModalDefaultDate(date || selectedDay || new Date());
    setShowModal(true);
  }, [selectedDay]);

  // Open modal for editing
  const openEditEvent = useCallback((event: CalendarEvent) => {
    setEditingEvent(event);
    setShowModal(true);
  }, []);

  // Week days
  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    const end = endOfWeek(currentDate, { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  // Events for a specific day (with recurring logic)
  const getEventsForDay = useCallback(
    (day: Date): CalendarEvent[] => {
      const dayStartOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();

      const matchedEvents = events.filter((e) => {
        const eventStartDate = parseISO(e.startTime);
        const eventStartOfDay = new Date(
          eventStartDate.getFullYear(),
          eventStartDate.getMonth(),
          eventStartDate.getDate()
        ).getTime();

        if (isSameDay(eventStartDate, day)) return true;
        if (eventStartOfDay > dayStartOfDay) return false;

        if (e.isRecurring) {
          if (e.recurringEndDate) {
            const endLimitDate = parseISO(e.recurringEndDate);
            const endLimitOfDay = new Date(
              endLimitDate.getFullYear(),
              endLimitDate.getMonth(),
              endLimitDate.getDate()
            ).getTime();
            if (dayStartOfDay > endLimitOfDay) return false;
          }
          if (e.recurringPattern === 'daily') return true;
          if (e.recurringPattern === 'weekly') return eventStartDate.getDay() === day.getDay();
          if (e.recurringPattern === 'monthly') return eventStartDate.getDate() === day.getDate();
        }
        return false;
      });

      const dayEvents = matchedEvents.map((e) => {
        const eventStartDate = parseISO(e.startTime);
        const eventEndDate = parseISO(e.endTime);
        if (isSameDay(eventStartDate, day)) return e;
        const shiftedStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), eventStartDate.getHours(), eventStartDate.getMinutes()).toISOString();
        const shiftedEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), eventEndDate.getHours(), eventEndDate.getMinutes()).toISOString();
        return { ...e, startTime: shiftedStart, endTime: shiftedEnd };
      });

      return dayEvents
        .filter((event) => {
          if (event.category === 'sports' && event.title.includes('Linh hoạt')) {
            const eventStart = new Date(event.startTime).getTime();
            const eventEnd = new Date(event.endTime).getTime();
            const hasConflict = dayEvents.some((other) => {
              if (other.id === event.id || other.category === 'sports') return false;
              const otherStart = new Date(other.startTime).getTime();
              const otherEnd = new Date(other.endTime).getTime();
              return eventStart < otherEnd && otherStart < eventEnd;
            });
            if (hasConflict) return false;
          }
          return true;
        })
        .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
    },
    [events]
  );

  const weekEventCount = useMemo(() => {
    return weekDays.reduce((sum, day) => sum + getEventsForDay(day).length, 0);
  }, [weekDays, getEventsForDay]);

  const headerTitle = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    const end = endOfWeek(currentDate, { weekStartsOn: 1 });
    return `${format(start, 'd MMM', { locale: vi })} – ${format(end, 'd MMM', { locale: vi })}`;
  }, [currentDate]);

  const goBack = () => { setCurrentDate(subWeeks(currentDate, 1)); setSelectedDay(null); };
  const goForward = () => { setCurrentDate(addWeeks(currentDate, 1)); setSelectedDay(null); };
  const goToday = () => { setCurrentDate(new Date()); setSelectedDay(null); };

  if (loading) {
    return (
      <div className="viewer-loading">
        <div className="viewer-loading-icon">🎓</div>
        <p className="viewer-loading-text">Đang tải lịch trình...</p>
      </div>
    );
  }

  return (
    <div className="viewer-container">
      {/* Saving indicator */}
      {saving && <div className="viewer-saving-bar">Đang lưu...</div>}

      {/* Header */}
      <header className="viewer-header">
        <div className="viewer-header-top">
          <div className="viewer-logo">
            <span className="viewer-logo-icon">🎓</span>
            <span className="viewer-logo-text">AcademicOS</span>
          </div>
          {lastUpdated && (
            <span className="viewer-sync-badge" onClick={loadData}>
              🔄 {format(lastUpdated, 'HH:mm')}
            </span>
          )}
        </div>

        <div className="viewer-week-nav">
          <button className="viewer-nav-btn" onClick={goBack}>‹</button>
          <div className="viewer-week-info" onClick={goToday}>
            <span className="viewer-week-title">{headerTitle}</span>
            <span className="viewer-week-count">{weekEventCount} sự kiện</span>
          </div>
          <button className="viewer-nav-btn" onClick={goForward}>›</button>
        </div>

        <div className="viewer-day-strip">
          {weekDays.map((day) => {
            const dayEvCount = getEventsForDay(day).length;
            const isActive = selectedDay ? isSameDay(day, selectedDay) : isToday(day);
            return (
              <button
                key={day.toISOString()}
                className={`viewer-day-chip ${isActive ? 'active' : ''} ${isToday(day) ? 'today' : ''}`}
                onClick={() => setSelectedDay(day)}
              >
                <span className="viewer-day-name">{format(day, 'EEE', { locale: vi })}</span>
                <span className="viewer-day-num">{format(day, 'd')}</span>
                {dayEvCount > 0 && <span className="viewer-day-dots">{dayEvCount}</span>}
              </button>
            );
          })}
        </div>
      </header>

      {/* Content */}
      <main className="viewer-main">
        {selectedDay ? (
          <DayDetailView
            day={selectedDay}
            events={getEventsForDay(selectedDay)}
            onEditEvent={openEditEvent}
            onAddEvent={() => openNewEvent(selectedDay)}
          />
        ) : (
          <div className="viewer-week-overview">
            {weekDays.map((day) => {
              const dayEvents = getEventsForDay(day);
              return (
                <DayCard
                  key={day.toISOString()}
                  day={day}
                  events={dayEvents}
                  onTap={() => setSelectedDay(day)}
                />
              );
            })}
          </div>
        )}
      </main>

      {/* FAB */}
      <button className="viewer-fab" onClick={() => openNewEvent()}>
        ＋
      </button>

      {/* Modal */}
      {showModal && (
        <EventModal
          event={editingEvent}
          defaultDate={modalDefaultDate}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => { setShowModal(false); setEditingEvent(null); }}
        />
      )}
    </div>
  );
}

// ==========================================
// Day Card (Week Overview)
// ==========================================
function DayCard({ day, events, onTap }: { day: Date; events: CalendarEvent[]; onTap: () => void }) {
  const today = isToday(day);
  return (
    <div className={`viewer-daycard ${today ? 'viewer-daycard-today' : ''}`} onClick={onTap}>
      <div className="viewer-daycard-header">
        <span className="viewer-daycard-weekday">{format(day, 'EEEE', { locale: vi })}</span>
        <span className={`viewer-daycard-date ${today ? 'today-badge' : ''}`}>{format(day, 'd/M')}</span>
      </div>
      {events.length === 0 ? (
        <p className="viewer-daycard-empty">Không có lịch 🎉</p>
      ) : (
        <div className="viewer-daycard-events">
          {events.map((event) => {
            const cat = CATEGORY_CONFIG[event.category] || { label: event.category, color: '#888', emoji: '📁' };
            return (
              <div
                key={`${event.id}-${day.toISOString()}`}
                className="viewer-event-mini"
                style={{ borderLeftColor: cat.color, background: `${cat.color}12` }}
              >
                <span className="viewer-event-mini-time">{format(parseISO(event.startTime), 'HH:mm')}</span>
                <span className="viewer-event-mini-title">{event.title}</span>
                <span className="viewer-event-mini-emoji">{cat.emoji}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// Day Detail View (with edit/add hooks)
// ==========================================
function DayDetailView({
  day,
  events,
  onEditEvent,
  onAddEvent,
}: {
  day: Date;
  events: CalendarEvent[];
  onEditEvent: (event: CalendarEvent) => void;
  onAddEvent: () => void;
}) {
  return (
    <div className="viewer-day-detail">
      <div className="viewer-detail-header-row">
        <h2 className="viewer-detail-title">
          {format(day, 'EEEE, d MMMM yyyy', { locale: vi })}
        </h2>
        <button className="viewer-add-day-btn" onClick={onAddEvent}>
          ＋ Thêm
        </button>
      </div>
      {events.length === 0 ? (
        <div className="viewer-detail-empty">
          <span className="viewer-detail-empty-icon">☀️</span>
          <p>Không có lịch trình</p>
          <p className="viewer-detail-empty-sub">Nhấn ＋ để thêm sự kiện mới</p>
        </div>
      ) : (
        <div className="viewer-detail-timeline">
          {events.map((event) => {
            const cat = CATEGORY_CONFIG[event.category] || { label: event.category, color: '#888', emoji: '📁' };
            const startTime = format(parseISO(event.startTime), 'HH:mm');
            const endTime = format(parseISO(event.endTime), 'HH:mm');
            const durationMin = Math.round(
              (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) / 60000
            );
            const hours = Math.floor(durationMin / 60);
            const mins = durationMin % 60;
            const durationText = hours > 0 ? `${hours}h${mins > 0 ? `${mins}m` : ''}` : `${mins} phút`;

            return (
              <div
                key={`${event.id}-${day.toISOString()}`}
                className="viewer-detail-event"
                style={{ borderLeftColor: cat.color }}
                onClick={() => onEditEvent(event)}
              >
                <div className="viewer-detail-event-header">
                  <div className="viewer-detail-time-block">
                    <span className="viewer-detail-time">{startTime}</span>
                    <span className="viewer-detail-time-sep">→</span>
                    <span className="viewer-detail-time">{endTime}</span>
                  </div>
                  <span className="viewer-detail-badge" style={{ background: `${cat.color}20`, color: cat.color }}>
                    {cat.emoji} {cat.label}
                  </span>
                </div>
                <h3 className="viewer-detail-event-title">{event.title}</h3>
                {event.description && <p className="viewer-detail-event-desc">{event.description}</p>}
                <div className="viewer-detail-event-meta">
                  <span className="viewer-detail-duration">⏱ {durationText}</span>
                  {event.location && <span className="viewer-detail-location">📍 {event.location}</span>}
                  {event.isRecurring && (
                    <span className="viewer-detail-recurring">
                      🔁 {event.recurringPattern === 'daily' ? 'Hằng ngày' : event.recurringPattern === 'weekly' ? 'Hằng tuần' : 'Hằng tháng'}
                    </span>
                  )}
                </div>
                <span className="viewer-detail-edit-hint">Nhấn để chỉnh sửa ✏️</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// Event Modal (Add / Edit)
// ==========================================
function EventModal({
  event,
  defaultDate,
  onSave,
  onDelete,
  onClose,
}: {
  event: CalendarEvent | null;
  defaultDate: Date;
  onSave: (event: CalendarEvent) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(event?.title || '');
  const [description, setDescription] = useState(event?.description || '');
  const [category, setCategory] = useState(event?.category || 'recovery');
  const [location, setLocation] = useState(event?.location || '');
  const [startDate, setStartDate] = useState(
    event ? format(parseISO(event.startTime), "yyyy-MM-dd'T'HH:mm") : format(defaultDate, "yyyy-MM-dd'T'09:00")
  );
  const [endDate, setEndDate] = useState(
    event ? format(parseISO(event.endTime), "yyyy-MM-dd'T'HH:mm") : format(defaultDate, "yyyy-MM-dd'T'10:00")
  );
  const [isRecurring, setIsRecurring] = useState(event?.isRecurring || false);
  const [recurringPattern, setRecurringPattern] = useState<'daily' | 'weekly' | 'monthly'>(event?.recurringPattern || 'weekly');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cat = CATEGORY_CONFIG[category] || { color: '#888' };
    const eventData: CalendarEvent = {
      id: event?.id || generateId(),
      title: title.trim(),
      description,
      category,
      startTime: new Date(startDate).toISOString(),
      endTime: new Date(endDate).toISOString(),
      isRecurring,
      recurringPattern: isRecurring ? recurringPattern : undefined,
      recurringEndDate: event?.recurringEndDate,
      color: cat.color,
      reminders: [15],
      location: location || undefined,
      createdAt: event?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSave(eventData);
  };

  return (
    <div className="viewer-modal-overlay" onClick={onClose}>
      <div className="viewer-modal" onClick={(e) => e.stopPropagation()}>
        {/* Modal header */}
        <div className="viewer-modal-header">
          <h3 className="viewer-modal-title">{event ? '✏️ Sửa sự kiện' : '📅 Sự kiện mới'}</h3>
          <button className="viewer-modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="viewer-modal-form">
          {/* Title */}
          <div className="viewer-form-group">
            <label className="viewer-form-label">Tiêu đề *</label>
            <input
              className="viewer-form-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tên sự kiện..."
              required
              autoFocus
            />
          </div>

          {/* Category */}
          <div className="viewer-form-group">
            <label className="viewer-form-label">Danh mục</label>
            <div className="viewer-category-grid">
              {Object.entries(CATEGORY_CONFIG).map(([key, val]) => (
                <button
                  key={key}
                  type="button"
                  className={`viewer-cat-chip ${category === key ? 'active' : ''}`}
                  style={{
                    borderColor: category === key ? val.color : undefined,
                    background: category === key ? `${val.color}15` : undefined,
                  }}
                  onClick={() => setCategory(key)}
                >
                  <span>{val.emoji}</span>
                  <span className="viewer-cat-chip-label">{val.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Time */}
          <div className="viewer-form-row">
            <div className="viewer-form-group" style={{ flex: 1 }}>
              <label className="viewer-form-label">⏰ Bắt đầu</label>
              <input
                className="viewer-form-input"
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="viewer-form-group" style={{ flex: 1 }}>
              <label className="viewer-form-label">⏰ Kết thúc</label>
              <input
                className="viewer-form-input"
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Description */}
          <div className="viewer-form-group">
            <label className="viewer-form-label">Mô tả</label>
            <textarea
              className="viewer-form-input viewer-form-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Thêm chi tiết..."
              rows={2}
            />
          </div>

          {/* Location */}
          <div className="viewer-form-group">
            <label className="viewer-form-label">📍 Địa điểm</label>
            <input
              className="viewer-form-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Phòng học, địa chỉ..."
            />
          </div>

          {/* Recurring */}
          <div className="viewer-form-group">
            <label className="viewer-form-toggle">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
              />
              <span>🔁 Lặp lại</span>
            </label>
            {isRecurring && (
              <div className="viewer-recurring-options">
                {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`viewer-recurring-chip ${recurringPattern === p ? 'active' : ''}`}
                    onClick={() => setRecurringPattern(p)}
                  >
                    {p === 'daily' ? 'Hằng ngày' : p === 'weekly' ? 'Hằng tuần' : 'Hằng tháng'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="viewer-modal-actions">
            <button type="submit" className="viewer-btn-primary">
              {event ? '💾 Cập nhật' : '✅ Tạo sự kiện'}
            </button>

            {event && !showDeleteConfirm && (
              <button
                type="button"
                className="viewer-btn-danger-outline"
                onClick={() => setShowDeleteConfirm(true)}
              >
                🗑 Xóa
              </button>
            )}

            {event && showDeleteConfirm && (
              <div className="viewer-delete-confirm">
                <p className="viewer-delete-confirm-text">Xác nhận xóa sự kiện này?</p>
                <div className="viewer-delete-confirm-actions">
                  <button
                    type="button"
                    className="viewer-btn-danger"
                    onClick={() => onDelete(event.id)}
                  >
                    Xóa luôn
                  </button>
                  <button
                    type="button"
                    className="viewer-btn-ghost"
                    onClick={() => setShowDeleteConfirm(false)}
                  >
                    Hủy
                  </button>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
