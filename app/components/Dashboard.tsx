'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { format, isToday, isTomorrow, differenceInDays, parseISO } from 'date-fns';
import {
  TrendingUp,
  Zap,
  Target,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Flame,
  ArrowRight,
  Calendar,
  BookOpen,
} from 'lucide-react';
import { getEvents, getTasks, getTimeBlocks, getStats } from '../lib/store';
import { CalendarEvent, Task, TimeBlock, UserStats, getCategoryConfig, PRIORITY_CONFIG } from '../lib/types';

import { vi } from 'date-fns/locale';

export default function Dashboard() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [stats, setStats] = useState<UserStats | null>(null);

  useEffect(() => {
    setEvents(getEvents());
    setTasks(getTasks());
    setBlocks(getTimeBlocks());
    setStats(getStats());
  }, []);

  const todayEvents = useMemo(() => {
    const day = new Date();
    const dayStartOfDay = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
    
    // 1. Tìm các sự kiện khớp với ngày hôm nay (bao gồm sự kiện lặp lại)
    const matchedEvents = events.filter(e => {
      const eventStartDate = parseISO(e.startTime);
      const eventStartOfDay = new Date(eventStartDate.getFullYear(), eventStartDate.getMonth(), eventStartDate.getDate()).getTime();
      
      if (isToday(eventStartDate)) return true;
      if (eventStartOfDay > dayStartOfDay) return false;
      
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

    // 2. Chuyển các sự kiện lặp lại ảo về đúng ngày hôm nay
    const dayEvents = matchedEvents.map(e => {
      const eventStartDate = parseISO(e.startTime);
      const eventEndDate = parseISO(e.endTime);
      
      if (isToday(eventStartDate)) return e;
      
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
    
    // 3. Lọc bỏ các hoạt động thể thao linh hoạt khi có xung đột
    return dayEvents
      .filter(event => {
        if (event.category === 'sports' && event.title.includes('Linh hoạt')) {
          const eventStart = new Date(event.startTime).getTime();
          const eventEnd = new Date(event.endTime).getTime();
          
          const hasConflict = dayEvents.some(other => {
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
  }, [events]);

  const upcomingDeadlines = useMemo(() => {
    return tasks
      .filter(t => t.dueDate && t.status !== 'done' && t.status !== 'cancelled')
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
      .slice(0, 5);
  }, [tasks]);

  const tasksByStatus = useMemo(() => {
    const todo = tasks.filter(t => t.status === 'todo').length;
    const inProgress = tasks.filter(t => t.status === 'in-progress').length;
    const done = tasks.filter(t => t.status === 'done').length;
    return { todo, inProgress, done, total: tasks.length };
  }, [tasks]);

  const todayBlocks = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return blocks.filter(b => b.date === today).sort((a, b) =>
      new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }, [blocks]);

  const dynamicStats = useMemo(() => {
    // 1. Số công việc đã hoàn thành hôm nay
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const completedTasksToday = tasks.filter(
      t => t.status === 'done' && t.completedAt && t.completedAt.split('T')[0] === todayStr
    ).length;

    // 2. Số khối thời gian đã hoàn thành hôm nay
    const completedBlocksToday = blocks.filter(b => b.date === todayStr && b.isCompleted).length;

    const totalCompletedToday = completedTasksToday + completedBlocksToday;

    // 3. Giờ tập trung sâu hôm nay (completed deep-work blocks)
    const deepWorkMinsToday = blocks
      .filter(b => b.date === todayStr && b.isCompleted && b.type === 'deep-work')
      .reduce((acc, b) => {
        const start = new Date(b.startTime).getTime();
        const end = new Date(b.endTime).getTime();
        return acc + (end - start) / 60000;
      }, 0);
    const deepWorkHoursToday = Math.round((deepWorkMinsToday / 60) * 10) / 10;

    // 4. Chuỗi ngày năng suất (Productive Streaks)
    const productiveDates = new Set<string>();
    
    // Thu thập từ công việc hoàn thành
    tasks.forEach(t => {
      if (t.status === 'done' && t.completedAt) {
        productiveDates.add(t.completedAt.split('T')[0]);
      }
    });
    
    // Thu thập từ các khối thời gian hoàn thành
    blocks.forEach(b => {
      if (b.isCompleted) {
        productiveDates.add(b.date);
      }
    });
    
    const datesArr = Array.from(productiveDates).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    
    let currentStreak = 0;
    if (datesArr.length > 0) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = format(yesterday, 'yyyy-MM-dd');
      
      const hasProductiveToday = datesArr.includes(todayStr);
      const hasProductiveYesterday = datesArr.includes(yesterdayStr);
      
      if (hasProductiveToday || hasProductiveYesterday) {
        let checkDate = new Date();
        if (!hasProductiveToday && hasProductiveYesterday) {
          checkDate = yesterday;
        }
        
        while (true) {
          const checkStr = format(checkDate, 'yyyy-MM-dd');
          if (datesArr.includes(checkStr)) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else {
            break;
          }
        }
      }
    }

    // 5. Điểm cân bằng năng suất (100% - 15% cho mỗi việc trễ hạn - 10% cho mỗi việc khẩn cấp chưa xong)
    const overdueTasksCount = tasks.filter(t => t.dueDate && new Date(t.dueDate).getTime() < Date.now() && t.status !== 'done').length;
    const criticalTasksCount = tasks.filter(t => t.priority === 'critical' && t.status !== 'done').length;
    const workloadBalanceScore = Math.max(10, 100 - overdueTasksCount * 15 - criticalTasksCount * 10);

    return {
      tasksCompletedToday: totalCompletedToday,
      deepWorkHoursToday,
      currentStreak,
      workloadBalanceScore,
    };
  }, [tasks, blocks]);

  if (!stats) return null;

  const statCards = [
    {
      label: 'Hoàn thành hôm nay',
      value: dynamicStats.tasksCompletedToday,
      icon: CheckCircle2,
      color: 'var(--color-success)',
      bg: 'rgba(16, 185, 129, 0.1)',
    },
    {
      label: 'Giờ tập trung sâu',
      value: `${dynamicStats.deepWorkHoursToday} giờ`,
      icon: Target,
      color: 'var(--color-deep-work)',
      bg: 'rgba(124, 58, 237, 0.1)',
    },
    {
      label: 'Chuỗi năng suất',
      value: `${dynamicStats.currentStreak} ngày`,
      icon: Flame,
      color: 'var(--color-warning)',
      bg: 'rgba(245, 158, 11, 0.1)',
    },
    {
      label: 'Điểm cân bằng',
      value: `${dynamicStats.workloadBalanceScore}%`,
      icon: TrendingUp,
      color: dynamicStats.workloadBalanceScore >= 70 ? 'var(--color-success)' : 'var(--color-warning)',
      bg: dynamicStats.workloadBalanceScore >= 70 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
    },
  ];

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div
        className="relative rounded-2xl p-6 overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.15), rgba(59, 130, 246, 0.1))',
          border: '1px solid rgba(124, 58, 237, 0.2)',
        }}
      >
        <div className="relative z-10">
          <h1 className="text-2xl font-bold mb-1">
            Chào buổi {new Date().getHours() < 12 ? 'sáng' : new Date().getHours() < 18 ? 'chiều' : 'tối'}! 👋
          </h1>
          <p style={{ color: 'var(--color-text-secondary)' }}>
            Hôm nay bạn có <strong className="gradient-text">{todayEvents.length} sự kiện</strong> và{' '}
            <strong className="gradient-text">{upcomingDeadlines.length} hạn chót</strong> sắp tới.
            {stats.burnoutRiskLevel === 'high' && (
              <span className="ml-2" style={{ color: 'var(--color-danger)' }}>
                ⚠️ Phát hiện nguy cơ kiệt sức cao — vui lòng giãn lịch hoặc dời việc nhé.
              </span>
            )}
          </p>
        </div>
        {/* Decorative */}
        <div
          className="absolute -right-10 -top-10 w-40 h-40 rounded-full opacity-20"
          style={{ background: 'var(--color-accent)', filter: 'blur(60px)' }}
        />
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <div
              key={i}
              className="card animate-slide-up flex items-center gap-4"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: s.bg }}
              >
                <Icon size={22} style={{ color: s.color }} />
              </div>
              <div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  {s.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Calendar size={18} style={{ color: 'var(--color-accent)' }} />
              <h3 className="font-semibold text-base">Lịch trình hôm nay</h3>
            </div>
            <span className="text-sm capitalize" style={{ color: 'var(--color-text-muted)' }}>
              {format(new Date(), 'EEEE, d MMM', { locale: vi })}
            </span>
          </div>
          {todayEvents.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--color-text-muted)' }}>
              Hôm nay bạn không có lịch trình nào 🎉
            </p>
          ) : (
            <div className="space-y-3">
              {todayEvents.map((event) => {
                const cat = getCategoryConfig()[event.category] || { label: event.category, color: '#888', emoji: '📁' };
                return (
                  <div
                    key={event.id}
                    className="flex items-center gap-4 p-3 rounded-xl transition-all"
                    style={{
                      background: 'var(--color-bg-elevated)',
                      borderLeft: `3px solid ${cat.color}`,
                    }}
                  >
                    <div className="text-center flex-shrink-0" style={{ minWidth: '60px' }}>
                      <p className="text-sm font-semibold">
                        {format(parseISO(event.startTime), 'HH:mm')}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                        {format(parseISO(event.endTime), 'HH:mm')}
                      </p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{event.title}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
                        {event.description}
                      </p>
                    </div>
                    <span
                      className="badge flex-shrink-0"
                      style={{
                        background: `${cat.color}20`,
                        color: cat.color,
                      }}
                    >
                      {cat.emoji} {cat.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <AlertTriangle size={18} style={{ color: 'var(--color-warning)' }} />
            <h3 className="font-semibold text-base">Hạn chót sắp tới</h3>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--color-text-muted)' }}>
              Không có hạn chót nào sắp tới 🎉
            </p>
          ) : (
            <div className="space-y-3">
              {upcomingDeadlines.map((task) => {
                const daysLeft = differenceInDays(parseISO(task.dueDate!), new Date());
                const isUrgent = daysLeft <= 3;
                const priorityCfg = PRIORITY_CONFIG[task.priority];
                return (
                  <div
                    key={task.id}
                    className="p-3 rounded-xl"
                    style={{ background: 'var(--color-bg-elevated)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-sm">{task.title}</p>
                      <span
                        className="badge flex-shrink-0 text-[10px]"
                        style={{
                          background: `${priorityCfg.color}20`,
                          color: priorityCfg.color,
                        }}
                      >
                        {priorityCfg.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Clock size={12} style={{ color: isUrgent ? 'var(--color-danger)' : 'var(--color-text-muted)' }} />
                      <span
                        className="text-xs font-medium"
                        style={{ color: isUrgent ? 'var(--color-danger)' : 'var(--color-text-muted)' }}
                      >
                        {isToday(parseISO(task.dueDate!))
                          ? 'Hạn chót hôm nay!'
                          : isTomorrow(parseISO(task.dueDate!))
                          ? 'Hạn chót ngày mai'
                          : `Còn lại ${daysLeft} ngày`}
                      </span>
                    </div>
                    {task.subtasks.length > 0 && (
                      <div className="mt-2">
                        <div className="progress-bar">
                          <div
                            className="progress-bar-fill"
                            style={{
                              width: `${(task.subtasks.filter(s => s.completed).length / task.subtasks.length) * 100}%`,
                            }}
                          />
                        </div>
                        <p className="text-[10px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                          Đã làm {task.subtasks.filter(s => s.completed).length}/{task.subtasks.length} subtask
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Second Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Time Blocks */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <Clock size={18} style={{ color: 'var(--color-info)' }} />
            <h3 className="font-semibold text-base">Khối thời gian hôm nay</h3>
          </div>
          {todayBlocks.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{ color: 'var(--color-text-muted)' }}>
              Hôm nay chưa lập kế hoạch phân bổ thời gian
            </p>
          ) : (
            <div className="space-y-2">
              {todayBlocks.map((block) => {
                const blockColors: Record<string, string> = {
                  'deep-work': 'var(--color-deep-work)',
                  'admin-work': 'var(--color-administrative)',
                  'teaching': 'var(--color-teaching)',
                  'meetings': 'var(--color-meetings)',
                  'recovery': 'var(--color-recovery)',
                  'light-work': 'var(--color-light-work)',
                  'buffer': 'var(--color-buffer)',
                };
                const color = blockColors[block.type] || 'var(--color-accent)';
                return (
                  <div
                    key={block.id}
                    className="flex items-center gap-3 p-2.5 rounded-lg"
                    style={{
                      background: block.isCompleted ? 'rgba(16, 185, 129, 0.05)' : 'var(--color-bg-elevated)',
                      opacity: block.isCompleted ? 0.6 : 1,
                    }}
                  >
                    <div
                      className="w-2 h-8 rounded-full flex-shrink-0"
                      style={{ background: color }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${block.isCompleted ? 'line-through' : ''}`}>
                        {block.title}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                        {format(parseISO(block.startTime), 'HH:mm')} – {format(parseISO(block.endTime), 'HH:mm')}
                      </p>
                    </div>
                    {block.isCompleted && (
                      <CheckCircle2 size={16} style={{ color: 'var(--color-success)' }} />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Task Overview */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <BookOpen size={18} style={{ color: 'var(--color-accent)' }} />
            <h3 className="font-semibold text-base">Tổng quan công việc</h3>
          </div>
          <div className="space-y-4">
            {[
              { label: 'Cần làm', count: tasksByStatus.todo, color: 'var(--color-text-muted)' },
              { label: 'Đang làm', count: tasksByStatus.inProgress, color: 'var(--color-info)' },
              { label: 'Hoàn thành', count: tasksByStatus.done, color: 'var(--color-success)' },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium">{item.label}</span>
                  <span className="text-sm font-bold" style={{ color: item.color }}>
                    {item.count}
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: tasksByStatus.total > 0
                        ? `${(item.count / tasksByStatus.total) * 100}%`
                        : '0%',
                      background: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Burnout Risk */}
          <div
            className="mt-5 p-4 rounded-xl flex items-center gap-3"
            style={{
              background:
                stats.burnoutRiskLevel === 'high'
                  ? 'rgba(239, 68, 68, 0.1)'
                  : stats.burnoutRiskLevel === 'moderate'
                  ? 'rgba(245, 158, 11, 0.1)'
                  : 'rgba(16, 185, 129, 0.1)',
              border: `1px solid ${
                stats.burnoutRiskLevel === 'high'
                  ? 'rgba(239, 68, 68, 0.2)'
                  : stats.burnoutRiskLevel === 'moderate'
                  ? 'rgba(245, 158, 11, 0.2)'
                  : 'rgba(16, 185, 129, 0.2)'
              }`,
            }}
          >
            <Zap
              size={20}
              style={{
                color:
                  stats.burnoutRiskLevel === 'high'
                    ? 'var(--color-danger)'
                    : stats.burnoutRiskLevel === 'moderate'
                    ? 'var(--color-warning)'
                    : 'var(--color-success)',
              }}
            />
            <div>
              <p className="text-sm font-medium">
                Nguy cơ kiệt sức:{' '}
                <span
                  style={{
                    color:
                      stats.burnoutRiskLevel === 'high'
                        ? 'var(--color-danger)'
                        : stats.burnoutRiskLevel === 'moderate'
                        ? 'var(--color-warning)'
                        : 'var(--color-success)',
                  }}
                >
                  {stats.burnoutRiskLevel === 'low' ? 'Thấp' : stats.burnoutRiskLevel === 'moderate' ? 'Trung bình' : 'Cao'}
                </span>
              </p>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                {stats.burnoutRiskLevel === 'low'
                  ? 'Khối lượng công việc cân bằng rất tốt. Hãy duy trì nhé!'
                  : stats.burnoutRiskLevel === 'moderate'
                  ? 'Bạn nên cân nhắc lập thêm các khối thời gian nghỉ ngơi phục hồi.'
                  : 'Hãy lập tức giảm tải các việc nặng và dành thời gian nghỉ ngơi.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
