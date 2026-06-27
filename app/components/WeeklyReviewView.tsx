'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { format, startOfWeek, endOfWeek, parseISO, subWeeks } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Trophy, Plus, X, ChevronLeft, ChevronRight, Star, TrendingUp,
  CheckCircle2, Clock, Calendar, Sparkles, Target, Trash2, Pencil, Save,
} from 'lucide-react';
import { v4 as uuid } from 'uuid';
import { WeeklyReflection } from '../lib/types';
import {
  getReflections, addReflection, updateReflection, deleteReflection,
  getTasks, getTimeBlocks, getEvents,
} from '../lib/store';

function getWeekRange(date: Date) {
  const start = startOfWeek(date, { weekStartsOn: 1 });
  const end = endOfWeek(date, { weekStartsOn: 1 });
  return { start, end, startStr: format(start, 'yyyy-MM-dd'), endStr: format(end, 'yyyy-MM-dd') };
}

function computeWeekStats(weekStartStr: string, weekEndStr: string) {
  const tasks = getTasks();
  const blocks = getTimeBlocks();
  const events = getEvents();
  const ws = new Date(weekStartStr + 'T00:00:00');
  const we = new Date(weekEndStr + 'T23:59:59');

  const weekTasks = tasks.filter(t => {
    if (t.status !== 'done' || !t.completedAt) return false;
    const d = new Date(t.completedAt);
    return d >= ws && d <= we;
  });
  const totalTasks = tasks.filter(t => {
    if (!t.dueDate) return t.createdAt && new Date(t.createdAt) >= ws && new Date(t.createdAt) <= we;
    const d = new Date(t.dueDate);
    return d >= ws && d <= we;
  });
  const deepMins = blocks
    .filter(b => {
      const bd = new Date(b.date + 'T00:00:00');
      return b.isCompleted && b.type === 'deep-work' && bd >= ws && bd <= we;
    })
    .reduce((a, b) => a + (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 60000, 0);
  const attended = events.filter(e => {
    const d = new Date(e.startTime);
    return d >= ws && d <= we;
  }).length;
  const total = Math.max(totalTasks.length, 1);
  return {
    tasksCompleted: weekTasks.length,
    tasksTotal: totalTasks.length,
    deepWorkHours: Math.round((deepMins / 60) * 10) / 10,
    eventsAttended: attended,
    completionRate: Math.round((weekTasks.length / total) * 100),
  };
}

const MOOD_EMOJIS = ['😫', '😟', '😐', '🙂', '🤩'];
const MOOD_LABELS = ['Rất mệt', 'Khó khăn', 'Bình thường', 'Tốt', 'Xuất sắc'];
const MOOD_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#10b981'];

export default function WeeklyReviewView() {
  const [reflections, setReflections] = useState<WeeklyReflection[]>([]);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [editing, setEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Form state
  const [moodRating, setMoodRating] = useState<1|2|3|4|5>(3);
  const [highlights, setHighlights] = useState('');
  const [accomplishments, setAccomplishments] = useState<string[]>([]);
  const [newAccomplishment, setNewAccomplishment] = useState('');
  const [delays, setDelays] = useState('');
  const [energyDrains, setEnergyDrains] = useState('');
  const [underestimated, setUnderestimated] = useState('');
  const [lessonsLearned, setLessonsLearned] = useState('');
  const [toDelegateOrReschedule, setToDelegateOrReschedule] = useState('');
  const [nextWeekGoals, setNextWeekGoals] = useState<string[]>([]);
  const [newGoal, setNewGoal] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => { setReflections(getReflections()); }, []);

  const week = useMemo(() => {
    const d = new Date();
    if (currentWeekOffset !== 0) d.setDate(d.getDate() + currentWeekOffset * 7);
    return getWeekRange(d);
  }, [currentWeekOffset]);

  const existingReflection = useMemo(() =>
    reflections.find(r => r.weekStart === week.startStr), [reflections, week.startStr]);

  const weekStats = useMemo(() => computeWeekStats(week.startStr, week.endStr), [week]);

  const autoDetectedData = useMemo(() => {
    if (typeof window === 'undefined') return { completed: [], pending: [], eventsThisWeek: [], nextWeekTasks: [], nextWeekEvents: [] };
    const ws = new Date(week.startStr + 'T00:00:00');
    const we = new Date(week.endStr + 'T23:59:59');
    const allTasks = getTasks();
    const allEvents = getEvents();

    const completed = allTasks.filter(t => {
      if (t.status !== 'done' || !t.completedAt) return false;
      const d = new Date(t.completedAt);
      return d >= ws && d <= we;
    });

    const pending = allTasks.filter(t => {
      if (t.status === 'done' || t.status === 'cancelled') return false;
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate);
      return d >= ws && d <= we;
    });

    const eventsThisWeek = allEvents.filter(e => {
      const d = new Date(e.startTime);
      return d >= ws && d <= we;
    });

    // Next week range (current week ws/we + 7 days)
    const nws = new Date(ws);
    nws.setDate(nws.getDate() + 7);
    const nwe = new Date(we);
    nwe.setDate(nwe.getDate() + 7);

    const nextWeekTasks = allTasks.filter(t => {
      if (t.status === 'done' || t.status === 'cancelled') return false;
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate);
      return d >= nws && d <= nwe;
    });

    const nextWeekEvents = allEvents.filter(e => {
      const d = new Date(e.startTime);
      return d >= nws && d <= nwe;
    });

    return { completed, pending, eventsThisWeek, nextWeekTasks, nextWeekEvents };
  }, [week]);

  const isSunday = new Date().getDay() === 0;
  const isCurrentWeek = currentWeekOffset === 0;

  useEffect(() => {
    if (existingReflection) {
      setMoodRating(existingReflection.moodRating);
      setHighlights(existingReflection.highlights);
      setAccomplishments(existingReflection.accomplishments || []);
      setDelays(existingReflection.delays);
      setEnergyDrains(existingReflection.energyDrains);
      setUnderestimated(existingReflection.underestimated);
      setLessonsLearned(existingReflection.lessonsLearned || '');
      setToDelegateOrReschedule(existingReflection.toDelegateOrReschedule);
      setNextWeekGoals(existingReflection.nextWeekGoals || []);
      setNotes(existingReflection.notes);
      setEditing(false);
    } else {
      setMoodRating(3);
      setHighlights('');
      
      // Auto-fill achievements with completed tasks
      const autoAccs = autoDetectedData.completed.map(t => `Hoàn thành nhiệm vụ: ${t.title}`);
      setAccomplishments(autoAccs);
      
      setDelays('');
      setEnergyDrains('');
      setUnderestimated('');
      setLessonsLearned('');
      setToDelegateOrReschedule('');
      
      // Auto-fill goals with next week's scheduled tasks and events
      const autoGoals = [
        ...autoDetectedData.nextWeekTasks.map(t => `Nhiệm vụ: ${t.title}`),
        ...autoDetectedData.nextWeekEvents.map(e => `Lịch trình: ${e.title}`),
      ];
      setNextWeekGoals(autoGoals);
      
      setNotes('');
      setEditing(true);
    }
  }, [existingReflection, autoDetectedData]);

  const handleSave = () => {
    const data: WeeklyReflection = {
      id: existingReflection?.id || uuid(),
      weekStart: week.startStr, weekEnd: week.endStr,
      moodRating, highlights, accomplishments,
      delays, energyDrains, underestimated, lessonsLearned,
      toDelegateOrReschedule, nextWeekGoals, notes,
      statsSnapshot: weekStats,
      createdAt: existingReflection?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (existingReflection) {
      setReflections(updateReflection(data));
    } else {
      setReflections(addReflection(data));
    }
    setEditing(false);
  };

  const handleDelete = () => {
    if (!existingReflection) return;
    setReflections(deleteReflection(existingReflection.id));
    setShowDeleteConfirm(false);
  };

  const addAccomplishment = () => {
    if (!newAccomplishment.trim()) return;
    setAccomplishments([...accomplishments, newAccomplishment.trim()]);
    setNewAccomplishment('');
  };

  const addGoal = () => {
    if (!newGoal.trim()) return;
    setNextWeekGoals([...nextWeekGoals, newGoal.trim()]);
    setNewGoal('');
  };

  const weekLabel = `${format(week.start, 'd MMM', { locale: vi })} – ${format(week.end, 'd MMM, yyyy', { locale: vi })}`;
  const statsCards = [
    { label: 'Công việc hoàn thành', value: weekStats.tasksCompleted, icon: CheckCircle2, color: '#10b981' },
    { label: 'Tỷ lệ hoàn thành', value: `${weekStats.completionRate}%`, icon: Target, color: '#7c3aed' },
    { label: 'Giờ tập trung sâu', value: `${weekStats.deepWorkHours}h`, icon: Clock, color: '#3b82f6' },
    { label: 'Sự kiện tham gia', value: weekStats.eventsAttended, icon: Calendar, color: '#f59e0b' },
  ];

  return (
    <div className="p-6 animate-fade-in max-w-4xl mx-auto space-y-6">
      {/* Week Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => setCurrentWeekOffset(currentWeekOffset - 1)} className="btn btn-ghost p-2"><ChevronLeft size={20} /></button>
          <button onClick={() => setCurrentWeekOffset(currentWeekOffset + 1)} className="btn btn-ghost p-2" disabled={isCurrentWeek}><ChevronRight size={20} /></button>
          {!isCurrentWeek && <button onClick={() => setCurrentWeekOffset(0)} className="btn btn-secondary text-sm">Tuần này</button>}
        </div>
        <h3 className="text-lg font-bold capitalize">{weekLabel}</h3>
        <div className="flex items-center gap-2">
          {existingReflection && !editing && (
            <>
              <button onClick={() => setEditing(true)} className="btn btn-secondary text-xs"><Pencil size={14} /> Sửa</button>
              {!showDeleteConfirm ? (
                <button onClick={() => setShowDeleteConfirm(true)} className="btn btn-ghost p-1.5"><Trash2 size={14} style={{ color: 'var(--color-danger)' }} /></button>
              ) : (
                <div className="flex gap-1">
                  <button onClick={handleDelete} className="btn btn-danger text-[10px]" style={{ padding: '4px 8px' }}>Xóa</button>
                  <button onClick={() => setShowDeleteConfirm(false)} className="btn btn-secondary text-[10px]" style={{ padding: '4px 8px' }}>Hủy</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Sunday Banner */}
      {isSunday && isCurrentWeek && !existingReflection && (
        <div className="relative rounded-2xl p-5 overflow-hidden" style={{ background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(16,185,129,0.1))', border: '1px solid rgba(124,58,237,0.2)' }}>
          <div className="flex items-center gap-3">
            <Sparkles size={24} style={{ color: 'var(--color-accent)' }} />
            <div>
              <h3 className="font-bold text-base">🎉 Chủ nhật — Hãy nhìn lại tuần vừa qua!</h3>
              <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>Dành vài phút để review thành tựu, bài học và lên kế hoạch tuần mới.</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statsCards.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={i} className="card text-center animate-slide-up" style={{ padding: '16px', animationDelay: `${i*0.05}s` }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: `${s.color}15` }}>
                <Icon size={20} style={{ color: s.color }} />
              </div>
              <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
              <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>{s.label}</p>
            </div>
          );
        })}
      </div>

      {/* VIEW MODE: Show existing reflection */}
      {existingReflection && !editing ? (
        <div className="space-y-4">
          {/* Mood */}
          <div className="card">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-3xl">{MOOD_EMOJIS[existingReflection.moodRating - 1]}</span>
              <div>
                <p className="font-semibold">Cảm nhận tuần này: <span style={{ color: MOOD_COLORS[existingReflection.moodRating - 1] }}>{MOOD_LABELS[existingReflection.moodRating - 1]}</span></p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Đã tạo {format(parseISO(existingReflection.createdAt), 'd MMM yyyy, HH:mm', { locale: vi })}</p>
              </div>
            </div>
          </div>

          {/* Accomplishments */}
          {existingReflection.accomplishments?.length > 0 && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3"><Trophy size={18} style={{ color: '#f59e0b' }} /><h4 className="font-semibold">Thành tựu đạt được</h4></div>
              <div className="space-y-2">
                {existingReflection.accomplishments.map((a, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 rounded-lg" style={{ background: 'var(--color-bg-elevated)' }}>
                    <CheckCircle2 size={16} className="mt-0.5 flex-shrink-0" style={{ color: 'var(--color-success)' }} />
                    <span className="text-sm">{a}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Highlights & Reflection texts */}
          {[
            { title: '✨ Điểm sáng trong tuần', value: existingReflection.highlights },
            { title: '📝 Bài học rút ra', value: existingReflection.lessonsLearned },
            { title: '⏳ Những gì bị trì hoãn', value: existingReflection.delays },
            { title: '🔋 Những gì tiêu hao năng lượng', value: existingReflection.energyDrains },
            { title: '📋 Ghi chú thêm', value: existingReflection.notes },
          ].filter(item => item.value).map((item, i) => (
            <div key={i} className="card">
              <h4 className="font-semibold text-sm mb-2">{item.title}</h4>
              <p className="text-sm whitespace-pre-wrap" style={{ color: 'var(--color-text-secondary)' }}>{item.value}</p>
            </div>
          ))}

          {/* Next Week Goals */}
          {existingReflection.nextWeekGoals?.length > 0 && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3"><Target size={18} style={{ color: 'var(--color-accent)' }} /><h4 className="font-semibold">Mục tiêu tuần tới</h4></div>
              <div className="space-y-1.5">
                {existingReflection.nextWeekGoals.map((g, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm"><span style={{ color: 'var(--color-accent)' }}>→</span>{g}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* EDIT/CREATE MODE */
        <div className="space-y-5">
          {/* Mood Rating */}
          <div className="card">
            <h4 className="font-semibold text-sm mb-3">Cảm nhận chung về tuần này</h4>
            <div className="flex items-center justify-center gap-3">
              {MOOD_EMOJIS.map((emoji, i) => (
                <button key={i} type="button" onClick={() => setMoodRating((i + 1) as 1|2|3|4|5)}
                  className="flex flex-col items-center gap-1 p-3 rounded-xl cursor-pointer transition-all"
                  style={{
                    background: moodRating === i + 1 ? `${MOOD_COLORS[i]}15` : 'var(--color-bg-elevated)',
                    border: moodRating === i + 1 ? `2px solid ${MOOD_COLORS[i]}` : '2px solid transparent',
                    transform: moodRating === i + 1 ? 'scale(1.1)' : 'scale(1)',
                  }}>
                  <span className="text-2xl">{emoji}</span>
                  <span className="text-[10px]" style={{ color: MOOD_COLORS[i] }}>{MOOD_LABELS[i]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Accomplishments */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Trophy size={18} style={{ color: '#f59e0b' }} />
                <h4 className="font-semibold text-sm">Thành tựu đạt được tuần này</h4>
              </div>
              {autoDetectedData.completed.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const titles = autoDetectedData.completed.map(t => `Hoàn thành nhiệm vụ: ${t.title}`);
                    const newAccs = Array.from(new Set([...accomplishments, ...titles]));
                    setAccomplishments(newAccs);
                  }}
                  className="btn btn-secondary text-xs flex items-center gap-1"
                  style={{ padding: '4px 10px' }}
                >
                  <Sparkles size={12} style={{ color: '#f59e0b' }} />
                  Tự động thêm tất cả việc đã xong ({autoDetectedData.completed.length})
                </button>
              )}
            </div>

            {/* List of achievements */}
            {accomplishments.length > 0 ? (
              <div className="space-y-1.5 mb-3">
                {accomplishments.map((a, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: 'var(--color-bg-elevated)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--color-success)' }} />
                    <span className="text-sm flex-1">{a}</span>
                    <button type="button" onClick={() => setAccomplishments(accomplishments.filter((_, j) => j !== i))} className="btn btn-ghost p-1"><X size={12} /></button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-center py-2 mb-2" style={{ color: 'var(--color-text-muted)' }}>
                Chưa có thành tựu nào. Hãy tự nhập hoặc chọn gợi ý bên dưới!
              </p>
            )}

            <div className="flex gap-2 mb-4">
              <input value={newAccomplishment} onChange={e => setNewAccomplishment(e.target.value)} placeholder="VD: Hoàn thành bài giảng chương 5..." className="text-sm flex-1" onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addAccomplishment())} />
              <button type="button" onClick={addAccomplishment} className="btn btn-secondary flex-shrink-0"><Plus size={14} /></button>
            </div>

            {/* System suggestions */}
            {autoDetectedData.completed.length > 0 && (
              <div className="pt-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
                <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
                  💡 Gợi ý từ hệ thống (Bấm để thêm nhanh)
                </p>
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                  {autoDetectedData.completed.map(t => {
                    const isAdded = accomplishments.includes(`Hoàn thành nhiệm vụ: ${t.title}`);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        disabled={isAdded}
                        onClick={() => setAccomplishments([...accomplishments, `Hoàn thành nhiệm vụ: ${t.title}`])}
                        className="badge text-left flex items-center gap-1 cursor-pointer transition-all hover:scale-[1.02]"
                        style={{
                          background: isAdded ? 'var(--color-bg-elevated)' : 'rgba(16, 185, 129, 0.1)',
                          color: isAdded ? 'var(--color-text-muted)' : 'var(--color-success)',
                          border: `1px solid ${isAdded ? 'var(--color-border)' : 'rgba(16, 185, 129, 0.2)'}`,
                          fontSize: '11px',
                          padding: '4px 8px',
                          opacity: isAdded ? 0.6 : 1,
                        }}
                      >
                        {isAdded ? '✓' : '+'} {t.title}
                      </button>
                    );
                  })}
                  {autoDetectedData.eventsThisWeek.map(e => {
                    const isAdded = accomplishments.includes(`Tham gia sự kiện: ${e.title}`);
                    return (
                      <button
                        key={e.id}
                        type="button"
                        disabled={isAdded}
                        onClick={() => setAccomplishments([...accomplishments, `Tham gia sự kiện: ${e.title}`])}
                        className="badge text-left flex items-center gap-1 cursor-pointer transition-all hover:scale-[1.02]"
                        style={{
                          background: isAdded ? 'var(--color-bg-elevated)' : 'rgba(59, 130, 246, 0.1)',
                          color: isAdded ? 'var(--color-text-muted)' : 'var(--color-info)',
                          border: `1px solid ${isAdded ? 'var(--color-border)' : 'rgba(59, 130, 246, 0.2)'}`,
                          fontSize: '11px',
                          padding: '4px 8px',
                          opacity: isAdded ? 0.6 : 1,
                        }}
                      >
                        {isAdded ? '✓' : '+'} {e.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Highlights */}
          <div className="card">
            <h4 className="font-semibold text-sm mb-2">✨ Điểm sáng trong tuần</h4>
            <textarea value={highlights} onChange={e => setHighlights(e.target.value)} placeholder="Khoảnh khắc tốt đẹp, điều bạn tự hào..." rows={2} />
          </div>

          {/* Reflection Prompts */}
          <div className="card">
            <h4 className="font-semibold text-sm mb-3">🔍 Nhìn lại & Rút kinh nghiệm</h4>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--color-text-muted)' }}>Những gì bị trì hoãn / chậm tiến độ?</label>
                <textarea value={delays} onChange={e => setDelays(e.target.value)} placeholder="Ghi lại để tránh lặp lại..." rows={2} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--color-text-muted)' }}>Điều gì tiêu hao năng lượng nhất?</label>
                <textarea value={energyDrains} onChange={e => setEnergyDrains(e.target.value)} placeholder="Họp dài, multitask, thiếu ngủ..." rows={2} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--color-text-muted)' }}>Điều gì bị đánh giá thấp hơn thực tế?</label>
                <textarea value={underestimated} onChange={e => setUnderestimated(e.target.value)} placeholder="Việc tưởng nhanh nhưng mất rất lâu..." rows={2} />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block" style={{ color: 'var(--color-text-muted)' }}>Bài học rút ra tuần này</label>
                <textarea value={lessonsLearned} onChange={e => setLessonsLearned(e.target.value)} placeholder="Kinh nghiệm quý giá để áp dụng..." rows={2} />
              </div>
            </div>
          </div>

          {/* Next Week Goals */}
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Target size={18} style={{ color: 'var(--color-accent)' }} />
                <h4 className="font-semibold text-sm">Mục tiêu tuần tới</h4>
              </div>
              {(autoDetectedData.nextWeekTasks.length > 0 || autoDetectedData.nextWeekEvents.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    const autoGoals = [
                      ...autoDetectedData.nextWeekTasks.map(t => `Nhiệm vụ: ${t.title}`),
                      ...autoDetectedData.nextWeekEvents.map(e => `Lịch trình: ${e.title}`),
                    ];
                    const newGoals = Array.from(new Set([...nextWeekGoals, ...autoGoals]));
                    setNextWeekGoals(newGoals);
                  }}
                  className="btn btn-secondary text-xs flex items-center gap-1"
                  style={{ padding: '4px 10px' }}
                >
                  <Sparkles size={12} style={{ color: 'var(--color-accent)' }} />
                  Tự động thêm việc đã lên lịch tuần tới ({autoDetectedData.nextWeekTasks.length + autoDetectedData.nextWeekEvents.length})
                </button>
              )}
            </div>

            {nextWeekGoals.length > 0 ? (
              <div className="space-y-1.5 mb-3">
                {nextWeekGoals.map((g, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-lg" style={{ background: 'var(--color-bg-elevated)' }}>
                    <span style={{ color: 'var(--color-accent)' }}>→</span>
                    <span className="text-sm flex-1">{g}</span>
                    <button type="button" onClick={() => setNextWeekGoals(nextWeekGoals.filter((_, j) => j !== i))} className="btn btn-ghost p-1"><X size={12} /></button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-center py-2 mb-2" style={{ color: 'var(--color-text-muted)' }}>
                Chưa có mục tiêu nào. Hãy tự nhập hoặc chọn gợi ý bên dưới!
              </p>
            )}

            <div className="flex gap-2 mb-4">
              <input value={newGoal} onChange={e => setNewGoal(e.target.value)} placeholder="VD: Nộp bài báo, chuẩn bị slide..." className="text-sm flex-1" onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addGoal())} />
              <button type="button" onClick={addGoal} className="btn btn-secondary flex-shrink-0"><Plus size={14} /></button>
            </div>

            {/* Suggestions for next week goals */}
            {(autoDetectedData.nextWeekTasks.length > 0 || autoDetectedData.nextWeekEvents.length > 0 || autoDetectedData.pending.length > 0) && (
              <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--color-border)' }}>
                {/* 1. Next week scheduled tasks */}
                {autoDetectedData.nextWeekTasks.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      📅 Nhiệm vụ đã có lịch tuần tới (Bấm để thêm nhanh)
                    </p>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                      {autoDetectedData.nextWeekTasks.map(t => {
                        const isAdded = nextWeekGoals.includes(`Nhiệm vụ: ${t.title}`);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            disabled={isAdded}
                            onClick={() => setNextWeekGoals([...nextWeekGoals, `Nhiệm vụ: ${t.title}`])}
                            className="badge text-left flex items-center gap-1 cursor-pointer transition-all hover:scale-[1.02]"
                            style={{
                              background: isAdded ? 'var(--color-bg-elevated)' : 'rgba(124, 58, 237, 0.1)',
                              color: isAdded ? 'var(--color-text-muted)' : 'var(--color-accent)',
                              border: `1px solid ${isAdded ? 'var(--color-border)' : 'rgba(124, 58, 237, 0.2)'}`,
                              fontSize: '11px',
                              padding: '4px 8px',
                              opacity: isAdded ? 0.6 : 1,
                            }}
                          >
                            {isAdded ? '✓' : '+'} {t.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Next week scheduled calendar events */}
                {autoDetectedData.nextWeekEvents.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      🤝 Lịch trình / Sự kiện đã lên kế hoạch tuần tới (Bấm để thêm nhanh)
                    </p>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                      {autoDetectedData.nextWeekEvents.map(e => {
                        const isAdded = nextWeekGoals.includes(`Lịch trình: ${e.title}`);
                        return (
                          <button
                            key={e.id}
                            type="button"
                            disabled={isAdded}
                            onClick={() => setNextWeekGoals([...nextWeekGoals, `Lịch trình: ${e.title}`])}
                            className="badge text-left flex items-center gap-1 cursor-pointer transition-all hover:scale-[1.02]"
                            style={{
                              background: isAdded ? 'var(--color-bg-elevated)' : 'rgba(59, 130, 246, 0.1)',
                              color: isAdded ? 'var(--color-text-muted)' : 'var(--color-info)',
                              border: `1px solid ${isAdded ? 'var(--color-border)' : 'rgba(59, 130, 246, 0.2)'}`,
                              fontSize: '11px',
                              padding: '4px 8px',
                              opacity: isAdded ? 0.6 : 1,
                            }}
                          >
                            {isAdded ? '✓' : '+'} {e.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. Uncompleted pending tasks from this week */}
                {autoDetectedData.pending.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      ⏳ Việc tồn đọng chưa hoàn thành tuần này (Bấm để dời)
                    </p>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                      {autoDetectedData.pending.map(t => {
                        const isAdded = nextWeekGoals.includes(t.title) || nextWeekGoals.includes(`Nhiệm vụ: ${t.title}`);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            disabled={isAdded}
                            onClick={() => setNextWeekGoals([...nextWeekGoals, t.title])}
                            className="badge text-left flex items-center gap-1 cursor-pointer transition-all hover:scale-[1.02]"
                            style={{
                              background: isAdded ? 'var(--color-bg-elevated)' : 'rgba(239, 68, 68, 0.1)',
                              color: isAdded ? 'var(--color-text-muted)' : 'var(--color-danger)',
                              border: `1px solid ${isAdded ? 'var(--color-border)' : 'rgba(239, 68, 68, 0.2)'}`,
                              fontSize: '11px',
                              padding: '4px 8px',
                              opacity: isAdded ? 0.6 : 1,
                            }}
                          >
                            {isAdded ? '✓' : '+'} {t.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="card">
            <h4 className="font-semibold text-sm mb-2">📋 Ghi chú thêm</h4>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Bất kỳ điều gì muốn ghi lại..." rows={2} />
          </div>

          {/* Save */}
          <button onClick={handleSave} className="btn btn-primary w-full text-base py-3">
            <Save size={18} /> {existingReflection ? 'Cập nhật tổng kết' : 'Lưu tổng kết tuần'}
          </button>
        </div>
      )}

      {/* Past Reflections */}
      {reflections.filter(r => r.weekStart !== week.startStr).length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4"><TrendingUp size={18} style={{ color: 'var(--color-accent)' }} /><h4 className="font-semibold">Lịch sử tổng kết</h4></div>
          <div className="space-y-2">
            {reflections.filter(r => r.weekStart !== week.startStr).sort((a, b) => b.weekStart.localeCompare(a.weekStart)).slice(0, 8).map(r => (
              <button key={r.id} onClick={() => {
                const diff = Math.round((new Date(r.weekStart).getTime() - startOfWeek(new Date(), { weekStartsOn: 1 }).getTime()) / (7*24*60*60*1000));
                setCurrentWeekOffset(diff);
              }} className="w-full flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-3">
                  <span className="text-xl">{MOOD_EMOJIS[r.moodRating - 1]}</span>
                  <div className="text-left">
                    <p className="text-sm font-medium">Tuần {format(parseISO(r.weekStart), 'd/MM', { locale: vi })} – {format(parseISO(r.weekEnd), 'd/MM/yyyy', { locale: vi })}</p>
                    <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>{r.accomplishments?.length || 0} thành tựu • {r.statsSnapshot?.tasksCompleted || 0} việc</p>
                  </div>
                </div>
                <ChevronRight size={16} style={{ color: 'var(--color-text-muted)' }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
