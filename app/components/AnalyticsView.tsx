'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  Calendar,
  CheckCircle2,
  Clock,
  Target,
  Flame,
  Award,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { format } from 'date-fns';
import { getTasks, getEvents, getTimeBlocks } from '../lib/store';
import { Task, CalendarEvent, TimeBlock, getCategoryConfig, BLOCK_TYPE_CONFIG } from '../lib/types';

export default function AnalyticsView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);

  useEffect(() => {
    setTasks(getTasks());
    setEvents(getEvents());
    setBlocks(getTimeBlocks());
  }, []);

  const categoryDistribution = useMemo(() => {
    const dist: Record<string, number> = {};
    events.forEach(e => {
      dist[e.category] = (dist[e.category] || 0) + 1;
    });
    const allCats = getCategoryConfig();
    return Object.entries(dist)
      .map(([category, count]) => ({
        category,
        count,
        config: allCats[category] || { label: category, color: '#888', emoji: '📁' },
      }))
      .sort((a, b) => b.count - a.count);
  }, [events]);

  const blockTypeDistribution = useMemo(() => {
    const dist: Record<string, number> = {};
    blocks.forEach(b => {
      const mins = (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 60000;
      dist[b.type] = (dist[b.type] || 0) + mins;
    });
    return Object.entries(dist)
      .map(([type, minutes]) => ({
        type,
        hours: Math.round(minutes / 60 * 10) / 10,
        config: BLOCK_TYPE_CONFIG[type as keyof typeof BLOCK_TYPE_CONFIG],
      }))
      .sort((a, b) => b.hours - a.hours);
  }, [blocks]);

  const priorityDistribution = useMemo(() => {
    const result = { critical: 0, high: 0, medium: 0, low: 0 };
    tasks.forEach(t => { result[t.priority]++; });
    return result;
  }, [tasks]);

  const completionRate = useMemo(() => {
    if (tasks.length === 0) return 0;
    return Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100);
  }, [tasks]);

  // 1. Tính số giờ tập trung sâu tuần này từ tệp tin cơ sở dữ liệu
  const deepWorkHoursThisWeek = useMemo(() => {
    const startOfWeek = new Date();
    const currentDay = startOfWeek.getDay();
    const distance = currentDay === 0 ? -6 : 1 - currentDay; // 1 represents Monday
    startOfWeek.setDate(startOfWeek.getDate() + distance);
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const mins = blocks
      .filter(b => {
        const date = new Date(b.date + 'T00:00:00');
        return b.isCompleted && b.type === 'deep-work' && date >= startOfWeek && date < endOfWeek;
      })
      .reduce((acc, b) => {
        const start = new Date(b.startTime).getTime();
        const end = new Date(b.endTime).getTime();
        return acc + (end - start) / 60000;
      }, 0);
    return Math.round((mins / 60) * 10) / 10;
  }, [blocks]);

  // 2. Chuỗi ngày năng suất (Productive Streaks)
  const productiveDates = useMemo(() => {
    const dates = new Set<string>();
    
    // Thu thập từ công việc hoàn thành
    tasks.forEach(t => {
      if (t.status === 'done' && t.completedAt) {
        dates.add(t.completedAt.split('T')[0]);
      }
    });
    
    // Thu thập từ các khối thời gian hoàn thành
    blocks.forEach(b => {
      if (b.isCompleted) {
        dates.add(b.date);
      }
    });
    
    return Array.from(dates).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  }, [tasks, blocks]);

  const streaks = useMemo(() => {
    if (productiveDates.length === 0) return { current: 0, longest: 0 };
    
    const dateObjects = productiveDates
      .map(d => new Date(d + 'T00:00:00'))
      .sort((a, b) => a.getTime() - b.getTime()); // oldest to newest
    
    let longest = 0;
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
          if (tempStreak > longest) longest = tempStreak;
          tempStreak = 1;
        }
      }
      prevDate = currDate;
    }
    if (tempStreak > longest) longest = tempStreak;
    
    // Chuỗi ngày liên tiếp hiện tại
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = format(yesterday, 'yyyy-MM-dd');
    
    const hasProductiveToday = productiveDates.includes(todayStr);
    const hasProductiveYesterday = productiveDates.includes(yesterdayStr);
    
    let current = 0;
    if (hasProductiveToday || hasProductiveYesterday) {
      let currentTemp = 0;
      let checkDate = new Date();
      if (!hasProductiveToday && hasProductiveYesterday) {
        checkDate = yesterday;
      }
      
      while (true) {
        const checkStr = format(checkDate, 'yyyy-MM-dd');
        if (productiveDates.includes(checkStr)) {
          currentTemp++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
      current = currentTemp;
    }
    
    return { current, longest: Math.max(longest, current) };
  }, [productiveDates]);

  // 3. Điểm cân bằng năng suất
  const workloadBalanceScore = useMemo(() => {
    const overdueTasksCount = tasks.filter(t => t.dueDate && new Date(t.dueDate).getTime() < Date.now() && t.status !== 'done').length;
    const criticalTasksCount = tasks.filter(t => t.priority === 'critical' && t.status !== 'done').length;
    return Math.max(10, 100 - overdueTasksCount * 15 - criticalTasksCount * 10);
  }, [tasks]);

  const maxCategoryCount = Math.max(...categoryDistribution.map(c => c.count), 1);
  const maxBlockHours = Math.max(...blockTypeDistribution.map(b => b.hours), 1);

  return (
    <div className="p-6 animate-fade-in space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Tỷ lệ hoàn thành',
            value: `${completionRate}%`,
            icon: Target,
            color: completionRate >= 70 ? 'var(--color-success)' : 'var(--color-warning)',
            trend: completionRate >= 70 ? 'up' : 'down',
          },
          {
            label: 'Tập trung sâu tuần này',
            value: `${deepWorkHoursThisWeek} giờ`,
            icon: Clock,
            color: 'var(--color-deep-work)',
            trend: 'up',
          },
          {
            label: 'Chuỗi ngày hiện tại',
            value: `${streaks.current} ngày`,
            icon: Flame,
            color: 'var(--color-warning)',
            trend: streaks.current >= streaks.longest ? 'up' : 'down',
          },
          {
            label: 'Chuỗi ngày dài nhất',
            value: `${streaks.longest} ngày`,
            icon: Award,
            color: 'var(--color-accent)',
            trend: 'up',
          },
        ].map((metric, i) => {
          const Icon = metric.icon;
          return (
            <div key={i} className="card animate-slide-up" style={{ animationDelay: `${i * 0.05}s` }}>
              <div className="flex items-start justify-between">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{ background: `${metric.color}20` }}
                >
                  <Icon size={20} style={{ color: metric.color }} />
                </div>
                {metric.trend === 'up' ? (
                  <ArrowUp size={16} style={{ color: 'var(--color-success)' }} />
                ) : (
                  <ArrowDown size={16} style={{ color: 'var(--color-danger)' }} />
                )}
              </div>
              <p className="text-2xl font-bold mt-3">{metric.value}</p>
              <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{metric.label}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Category Distribution */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <Calendar size={18} style={{ color: 'var(--color-accent)' }} />
            <h3 className="font-semibold">Sự kiện theo Danh mục</h3>
          </div>
          {categoryDistribution.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: 'var(--color-text-muted)' }}>
              Chưa có dữ liệu sự kiện
            </p>
          ) : (
            <div className="space-y-3">
              {categoryDistribution.map(item => (
                <div key={item.category}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm flex items-center gap-1.5">
                      <span>{item.config.emoji}</span>
                      {item.config.label}
                    </span>
                    <span className="text-sm font-bold" style={{ color: item.config.color }}>
                      {item.count}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(item.count / maxCategoryCount) * 100}%`,
                        background: item.config.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Time Block Distribution */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 size={18} style={{ color: 'var(--color-info)' }} />
            <h3 className="font-semibold">Phân bổ thời gian (giờ)</h3>
          </div>
          {blockTypeDistribution.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: 'var(--color-text-muted)' }}>
              Chưa có dữ liệu khối thời gian
            </p>
          ) : (
            <div className="space-y-3">
              {blockTypeDistribution.map(item => (
                <div key={item.type}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm flex items-center gap-1.5">
                      <span>{item.config.emoji}</span>
                      {item.config.label}
                    </span>
                    <span className="text-sm font-bold" style={{ color: item.config.color }}>
                      {item.hours} giờ
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(item.hours / maxBlockHours) * 100}%`,
                        background: item.config.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Task Priority Distribution */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <CheckCircle2 size={18} style={{ color: 'var(--color-success)' }} />
            <h3 className="font-semibold">Công việc theo Độ ưu tiên</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Khẩn cấp', value: priorityDistribution.critical, color: '#ef4444' },
              { label: 'Cao', value: priorityDistribution.high, color: '#f97316' },
              { label: 'Trung bình', value: priorityDistribution.medium, color: '#eab308' },
              { label: 'Thấp', value: priorityDistribution.low, color: '#22c55e' },
            ].map(p => (
              <div
                key={p.label}
                className="p-4 rounded-xl text-center"
                style={{
                  background: `${p.color}10`,
                  border: `1px solid ${p.color}25`,
                }}
              >
                <p className="text-3xl font-bold" style={{ color: p.color }}>{p.value}</p>
                <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>{p.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Summary Card */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp size={18} style={{ color: 'var(--color-accent)' }} />
            <h3 className="font-semibold">Tổng hợp năng suất</h3>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)' }}>
              <span className="text-sm">Tổng số sự kiện</span>
              <span className="text-lg font-bold">{events.length}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)' }}>
              <span className="text-sm">Tổng số công việc</span>
              <span className="text-lg font-bold">{tasks.length}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)' }}>
              <span className="text-sm">Công việc đã hoàn thành</span>
              <span className="text-lg font-bold" style={{ color: 'var(--color-success)' }}>
                {tasks.filter(t => t.status === 'done').length}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)' }}>
              <span className="text-sm">Khối thời gian đã lên lịch</span>
              <span className="text-lg font-bold">{blocks.length}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'var(--color-bg-elevated)' }}>
              <span className="text-sm">Cân bằng lượng công việc</span>
              <span
                className="text-lg font-bold"
                style={{
                  color: workloadBalanceScore >= 70 ? 'var(--color-success)' : 'var(--color-warning)',
                }}
              >
                {workloadBalanceScore}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
