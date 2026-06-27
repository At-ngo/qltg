'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
  addDays,
  subDays,
  parseISO,
  setHours,
  setMinutes,
} from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  MapPin,
  Clock,
  Repeat,
  Trash2,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { v4 as uuid } from 'uuid';
import {
  CalendarEvent,
  EventCategory,
  getCategoryConfig,
} from '../lib/types';
import { getEvents, addEvent, updateEvent, deleteEvent } from '../lib/store';

type ViewMode = 'month' | 'week' | 'day';

export default function CalendarView() {
  const [mounted, setMounted] = useState(false);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [compactMode, setCompactMode] = useState(true);

  useEffect(() => {
    setMounted(true);
    setEvents(getEvents());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!compactMode) {
      document.documentElement.classList.add('zen-mode');
    } else {
      document.documentElement.classList.remove('zen-mode');
    }
    return () => {
      document.documentElement.classList.remove('zen-mode');
    };
  }, [compactMode, mounted]);

  // Navigation
  const navigate = (dir: 1 | -1) => {
    if (viewMode === 'month') setCurrentDate(dir === 1 ? addMonths(currentDate, 1) : subMonths(currentDate, 1));
    else if (viewMode === 'week') setCurrentDate(dir === 1 ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1));
    else setCurrentDate(dir === 1 ? addDays(currentDate, 1) : subDays(currentDate, 1));
  };

  const goToday = () => setCurrentDate(new Date());

  // Compute visible days
  const visibleDays = useMemo(() => {
    if (viewMode === 'month') {
      const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
      const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
    return [currentDate];
  }, [currentDate, viewMode]);

  const getEventsForDay = (day: Date) => {
    const dayStartOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
    
    // 1. Tìm các sự kiện khớp với ngày (bao gồm sự kiện lặp lại)
    const matchedEvents = events.filter(e => {
      const eventStartDate = parseISO(e.startTime);
      const eventStartOfDay = new Date(eventStartDate.getFullYear(), eventStartDate.getMonth(), eventStartDate.getDate()).getTime();
      
      // Nếu trùng ngày gốc
      if (isSameDay(eventStartDate, day)) return true;
      
      // Nếu sự kiện bắt đầu ở tương lai
      if (eventStartOfDay > dayStartOfDay) return false;
      
      // Nếu có tính lặp lại
      if (e.isRecurring) {
        if (e.recurringEndDate) {
          const endLimitDate = parseISO(e.recurringEndDate);
          const endLimitOfDay = new Date(endLimitDate.getFullYear(), endLimitDate.getMonth(), endLimitDate.getDate()).getTime();
          if (dayStartOfDay > endLimitOfDay) return false;
        }
        if (e.recurringPattern === 'daily') return true;
        if (e.recurringPattern === 'weekly') return eventStartDate.getDay() === day.getDay();
        if (e.recurringPattern === 'monthly') return eventStartDate.getDate() === day.getDate();
      }
      return false;
    });

    // 2. Chuyển các sự kiện lặp lại ảo về đúng ngày 'day' đang hiển thị
    const dayEvents = matchedEvents.map(e => {
      const eventStartDate = parseISO(e.startTime);
      const eventEndDate = parseISO(e.endTime);
      
      if (isSameDay(eventStartDate, day)) return e;
      
      const shiftedStart = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        eventStartDate.getHours(),
        eventStartDate.getMinutes(),
        eventStartDate.getSeconds()
      ).toISOString();
      
      const shiftedEnd = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        eventEndDate.getHours(),
        eventEndDate.getMinutes(),
        eventEndDate.getSeconds()
      ).toISOString();
      
      return {
        ...e,
        startTime: shiftedStart,
        endTime: shiftedEnd,
      };
    });
    
    // 3. Thực hiện lọc bỏ các hoạt động thể thao linh hoạt khi có lịch bận
    return dayEvents
      .filter(event => {
        // Nếu là sự kiện thể thao linh hoạt
        if (event.category === 'sports' && event.title.includes('Linh hoạt')) {
          const eventStart = new Date(event.startTime).getTime();
          const eventEnd = new Date(event.endTime).getTime();
          
          // Kiểm tra xem có chồng chéo với bất kỳ sự kiện bắt buộc nào khác không (không phải thể thao)
          const hasConflict = dayEvents.some(other => {
            if (other.id === event.id || other.category === 'sports') return false;
            
            const otherStart = new Date(other.startTime).getTime();
            const otherEnd = new Date(other.endTime).getTime();
            
            return eventStart < otherEnd && otherStart < eventEnd;
          });
          
          // Nếu có xung đột công việc, ẩn/bỏ qua sự kiện thể thao này
          if (hasConflict) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  };

  const hours = Array.from({ length: 18 }, (_, i) => i + 6); // 6am to 11pm

  const openNewEvent = (date?: Date) => {
    setEditingEvent(null);
    setSelectedDate(date || new Date());
    setShowModal(true);
  };

  const openEditEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setShowModal(true);
  };

  const handleSave = (event: CalendarEvent) => {
    if (editingEvent) {
      setEvents(updateEvent(event));
    } else {
      setEvents(addEvent(event));
    }
    setShowModal(false);
    setEditingEvent(null);
  };

  const handleDelete = (id: string) => {
    setEvents(deleteEvent(id));
    setShowModal(false);
    setEditingEvent(null);
  };

  const headerTitle = useMemo(() => {
    if (viewMode === 'month') return format(currentDate, 'MMMM yyyy', { locale: vi });
    if (viewMode === 'week') {
      const start = startOfWeek(currentDate, { weekStartsOn: 1 });
      const end = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(start, 'd MMM', { locale: vi })} – ${format(end, 'd MMM, yyyy', { locale: vi })}`;
    }
    return format(currentDate, 'EEEE, d MMMM, yyyy', { locale: vi });
  }, [currentDate, viewMode]);

  if (!mounted) {
    return <div className="p-6 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>Đang tải lịch trình...</div>;
  }

  return (
    <div className="p-6 animate-fade-in">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="btn btn-ghost p-2">
            <ChevronLeft size={20} />
          </button>
          <button onClick={() => navigate(1)} className="btn btn-ghost p-2">
            <ChevronRight size={20} />
          </button>
          <button onClick={goToday} className="btn btn-secondary text-sm">
            Hôm nay
          </button>
          <h3 className="text-lg font-bold ml-2 capitalize">{headerTitle}</h3>
        </div>
        <div className="flex items-center gap-2">
          {viewMode !== 'month' && (
            <button
              onClick={() => setCompactMode(!compactMode)}
              className="btn btn-secondary text-sm flex items-center gap-1.5"
              style={{ padding: '6px 14px' }}
              title={compactMode ? "Chuyển sang xem rộng rãi" : "Chuyển sang xem tổng quát gọn"}
            >
              {compactMode ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
              {compactMode ? "Mở rộng" : "Thu gọn"}
            </button>
          )}
          {([
            { id: 'day', label: 'Ngày' },
            { id: 'week', label: 'Tuần' },
            { id: 'month', label: 'Tháng' }
          ]).map(mode => (
            <button
              key={mode.id}
              onClick={() => setViewMode(mode.id as ViewMode)}
              className={`btn text-sm ${viewMode === mode.id ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 14px' }}
            >
              {mode.label}
            </button>
          ))}
          <button onClick={() => openNewEvent()} className="btn btn-primary ml-2">
            <Plus size={16} />
            Sự kiện
          </button>
        </div>
      </div>

      {/* MONTH VIEW */}
      {viewMode === 'month' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Day headers */}
          <div
            className="grid grid-cols-7"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            {['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'].map(d => (
              <div
                key={d}
                className="py-3 text-center text-xs font-semibold"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {d}
              </div>
            ))}
          </div>
          {/* Days grid */}
          <div className="grid grid-cols-7">
            {visibleDays.map((day, i) => {
              const dayEvents = getEventsForDay(day);
              const isCurrentMonth = isSameMonth(day, currentDate);
              return (
                <div
                  key={i}
                  className="min-h-[100px] p-1.5 cursor-pointer transition-colors"
                  style={{
                    borderRight: (i + 1) % 7 !== 0 ? '1px solid var(--color-border)' : undefined,
                    borderBottom: '1px solid var(--color-border)',
                    opacity: isCurrentMonth ? 1 : 0.4,
                    background: isToday(day) ? 'rgba(124, 58, 237, 0.05)' : undefined,
                  }}
                  onClick={() => openNewEvent(day)}
                >
                  <p
                    className={`text-xs font-medium mb-1 w-6 h-6 flex items-center justify-center rounded-full ${
                      isToday(day) ? 'text-white' : ''
                    }`}
                    style={{
                      background: isToday(day) ? 'var(--color-accent)' : undefined,
                      color: isToday(day) ? 'white' : 'var(--color-text-secondary)',
                    }}
                  >
                    {format(day, 'd')}
                  </p>
                  <div className="space-y-0.5">
                    {dayEvents.slice(0, 3).map(event => {
                      const cat = getCategoryConfig()[event.category] || { label: event.category, color: '#888', emoji: '📁' };
                      return (
                        <div
                          key={event.id}
                          className="text-[10px] px-1.5 py-0.5 rounded truncate cursor-pointer"
                          style={{
                            background: `${cat.color}25`,
                            color: cat.color,
                            borderLeft: `2px solid ${cat.color}`,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditEvent(event);
                          }}
                        >
                          {format(parseISO(event.startTime), 'HH:mm')} {event.title}
                        </div>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <p className="text-[10px] pl-1" style={{ color: 'var(--color-text-muted)' }}>
                        +{dayEvents.length - 3} sự kiện khác
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK / DAY VIEW */}
      {(viewMode === 'week' || viewMode === 'day') && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Column headers */}
          <div
            className="grid"
            style={{
              gridTemplateColumns: `60px repeat(${visibleDays.length}, 1fr)`,
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <div className="py-3" />
            {visibleDays.map((day, i) => (
              <div
                key={i}
                className="py-3 text-center"
                style={{ borderLeft: '1px solid var(--color-border)' }}
              >
                <p className="text-xs capitalize" style={{ color: 'var(--color-text-muted)' }}>
                  {format(day, 'EEE', { locale: vi })}
                </p>
                <p
                  className={`text-lg font-bold mt-0.5 w-9 h-9 mx-auto flex items-center justify-center rounded-full`}
                  style={{
                    background: isToday(day) ? 'var(--color-accent)' : undefined,
                    color: isToday(day) ? 'white' : 'var(--color-text-primary)',
                  }}
                >
                  {format(day, 'd')}
                </p>
              </div>
            ))}
          </div>
          {/* Time grid */}
          <div
            className="relative"
            style={{
              overflowY: 'visible',
              maxHeight: 'none'
            }}
          >
            {hours.map(hour => {
              const rowHeight = compactMode ? 30 : 38;
              return (
                <div
                  key={hour}
                  className="grid"
                  style={{
                    gridTemplateColumns: `60px repeat(${visibleDays.length}, 1fr)`,
                    height: `${rowHeight}px`,
                    borderBottom: '1px solid var(--color-border)',
                  }}
                >
                  <div
                    className="flex items-start justify-end pr-2 pt-0.5 text-xs"
                    style={{ color: 'var(--color-text-muted)' }}
                  >
                    {format(setMinutes(setHours(new Date(), hour), 0), 'HH:mm')}
                  </div>
                  {visibleDays.map((day, di) => {
                    const dayEvents = getEventsForDay(day).filter(e => {
                      const h = parseISO(e.startTime).getHours();
                      return h === hour;
                    });
                    return (
                      <div
                        key={di}
                        className="relative cursor-pointer"
                        style={{
                          borderLeft: '1px solid var(--color-border)',
                          background: isToday(day) ? 'rgba(124, 58, 237, 0.02)' : undefined,
                        }}
                        onClick={() => {
                          const d = setMinutes(setHours(day, hour), 0);
                          openNewEvent(d);
                        }}
                      >
                        {dayEvents.map((event, index) => {
                          const cat = getCategoryConfig()[event.category] || { label: event.category, color: '#888', emoji: '📁' };
                          const startMin = parseISO(event.startTime).getMinutes();
                          const durationMin =
                            (new Date(event.endTime).getTime() - new Date(event.startTime).getTime()) /
                            60000;
                          const colWidth = 100 / dayEvents.length;
                          const colLeft = colWidth * index;
                          return (
                            <div
                              key={event.id}
                              className="absolute px-1.5 py-1 rounded-lg text-xs cursor-pointer z-10 overflow-hidden"
                              style={{
                                top: `${(startMin / 60) * 100}%`,
                                height: `${Math.max((durationMin / 60) * rowHeight - 2, 18)}px`,
                                background: `${cat.color}20`,
                                borderLeft: `3px solid ${cat.color}`,
                                color: cat.color,
                                width: `calc(${colWidth}% - 4px)`,
                                left: `calc(${colLeft}% + 2px)`,
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditEvent(event);
                              }}
                            >
                              <p className="font-semibold truncate" style={{ fontSize: '11px' }}>
                                {event.title}
                              </p>
                              <p className="truncate opacity-80" style={{ fontSize: '10px' }}>
                                {format(parseISO(event.startTime), 'HH:mm')} – {format(parseISO(event.endTime), 'HH:mm')}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Event Modal */}
      {showModal && (
        <EventModal
          event={editingEvent}
          defaultDate={selectedDate}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => {
            setShowModal(false);
            setEditingEvent(null);
          }}
        />
      )}
    </div>
  );
}

// ==========================================
// Event Create/Edit Modal
// ==========================================
interface EventModalProps {
  event: CalendarEvent | null;
  defaultDate: Date | null;
  onSave: (event: CalendarEvent) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function EventModal({ event, defaultDate, onSave, onDelete, onClose }: EventModalProps) {
  const d = defaultDate || new Date();

  const [title, setTitle] = useState(event?.title || '');
  const [description, setDescription] = useState(event?.description || '');
  const [location, setLocation] = useState(event?.location || '');
  const [category, setCategory] = useState<EventCategory>(event?.category || 'teaching');
  const [startDate, setStartDate] = useState(
    event ? format(parseISO(event.startTime), "yyyy-MM-dd'T'HH:mm") : format(d, "yyyy-MM-dd'T'HH:mm")
  );
  const [endDate, setEndDate] = useState(
    event
      ? format(parseISO(event.endTime), "yyyy-MM-dd'T'HH:mm")
      : format(addDays(d, 0).setHours(d.getHours() + 1) ? new Date(d.getTime() + 3600000) : d, "yyyy-MM-dd'T'HH:mm")
  );
  const [isRecurring, setIsRecurring] = useState(event?.isRecurring || false);
  const [recurringPattern, setRecurringPattern] = useState<'daily' | 'weekly' | 'monthly'>(event?.recurringPattern || 'weekly');
  const [recurringEndDate, setRecurringEndDate] = useState(
    event?.recurringEndDate ? format(parseISO(event.recurringEndDate), "yyyy-MM-dd") : ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const cat = getCategoryConfig()[category] || { label: category, color: '#888', emoji: '📁' };
    const eventData: CalendarEvent = {
      id: event?.id || uuid(),
      title: title.trim(),
      description,
      category,
      startTime: new Date(startDate).toISOString(),
      endTime: new Date(endDate).toISOString(),
      isRecurring,
      recurringPattern: isRecurring ? (recurringPattern as 'daily' | 'weekly' | 'monthly') : undefined,
      recurringEndDate: isRecurring && recurringEndDate ? new Date(recurringEndDate + 'T23:59:59').toISOString() : undefined,
      color: cat.color,
      reminders: [15],
      location: location || undefined,
      createdAt: event?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onSave(eventData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold">{event ? 'Sửa sự kiện' : 'Sự kiện mới'}</h3>
          <button onClick={onClose} className="btn btn-ghost p-1.5">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Tiêu đề *
            </label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Tên sự kiện..."
              required
              autoFocus
            />
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Mô tả
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Thêm chi tiết..."
              rows={2}
            />
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Danh mục
            </label>
            <select value={category} onChange={e => setCategory(e.target.value as EventCategory)}>
              {Object.entries(getCategoryConfig()).map(([key, val]) => (
                <option key={key} value={key}>
                  {val.emoji} {val.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                <Clock size={12} className="inline mr-1" /> Bắt đầu
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                <Clock size={12} className="inline mr-1" /> Kết thúc
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              <MapPin size={12} className="inline mr-1" /> Địa điểm
            </label>
            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Phòng học, tòa nhà hoặc link..."
            />
          </div>

          <div className="flex flex-col gap-3 p-3 rounded-lg" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)' }}>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={e => setIsRecurring(e.target.checked)}
                  className="w-4 h-4"
                  style={{ width: 'auto' }}
                />
                <span className="text-sm flex items-center gap-1 font-medium">
                  <Repeat size={14} /> Lặp lại
                </span>
              </label>
              {isRecurring && (
                <select
                  value={recurringPattern}
                  onChange={e => setRecurringPattern(e.target.value as 'daily' | 'weekly' | 'monthly')}
                  style={{ width: 'auto', padding: '4px 8px', fontSize: '12px' }}
                >
                  <option value="daily">Hằng ngày</option>
                  <option value="weekly">Hằng tuần</option>
                  <option value="monthly">Hằng tháng</option>
                </select>
              )}
            </div>
            {isRecurring && (
              <div className="flex flex-col gap-1.5 pl-6">
                <label className="text-xs font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                  Ngày kết thúc lặp (tùy chọn)
                </label>
                <input
                  type="date"
                  value={recurringEndDate}
                  onChange={e => setRecurringEndDate(e.target.value)}
                  style={{ padding: '4px 8px', fontSize: '13px' }}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <div className="flex items-center gap-3">
              <button type="submit" className="btn btn-primary flex-1">
                {event ? 'Cập nhật' : 'Tạo sự kiện'}
              </button>
              {event && !event.isRecurring && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Bạn có chắc chắn muốn xóa sự kiện này?")) {
                      onDelete(event.id);
                    }
                  }}
                  className="btn btn-danger"
                  title="Xóa sự kiện"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            {event && event.isRecurring && (
              <div className="flex flex-col gap-2 mt-1 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <button
                  type="button"
                  onClick={() => {
                    const yesterday = new Date();
                    yesterday.setDate(yesterday.getDate() - 1);
                    const updatedEvent: CalendarEvent = {
                      ...event,
                      recurringEndDate: yesterday.toISOString(),
                      updatedAt: new Date().toISOString(),
                    };
                    onSave(updatedEvent);
                  }}
                  className="btn btn-secondary text-xs flex items-center justify-center gap-1"
                  style={{ color: 'var(--color-warning)', padding: '8px 12px' }}
                >
                  <Repeat size={13} />
                  Dừng lặp từ hôm nay (giữ lại lịch sử cũ)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Cảnh báo: Lựa chọn này sẽ xóa hoàn toàn sự kiện lặp này, bao gồm cả lịch sử đã ghi nhận trong quá khứ. Bạn có chắc chắn muốn xóa tất cả không?")) {
                      onDelete(event.id);
                    }
                  }}
                  className="btn btn-danger text-xs flex items-center justify-center gap-1"
                  style={{ padding: '8px 12px' }}
                >
                  <Trash2 size={13} />
                  Xóa tất cả các lần lặp (quá khứ & tương lai)
                </button>
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
