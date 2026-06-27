'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO, differenceInDays, isToday } from 'date-fns';
import {
  Plus,
  X,
  Trash2,
  Filter,
  CheckCircle2,
  Circle,
  Clock,
  Zap,
  ChevronDown,
  ChevronRight,
  ListFilter,
} from 'lucide-react';
import { v4 as uuid } from 'uuid';
import {
  Task,
  SubTask,
  TaskPriority,
  TaskStatus,
  EventCategory,
  getCategoryConfig,
  PRIORITY_CONFIG,
  EnergyLevel,
} from '../lib/types';
import { getTasks, addTask, updateTask, deleteTask } from '../lib/store';

export default function TasksView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<EventCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'priority' | 'dueDate' | 'created'>('priority');

  useEffect(() => {
    setTasks(getTasks());
  }, []);

  const CATEGORY_CONFIG = useMemo(() => getCategoryConfig(), []);

  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    if (filterStatus !== 'all') {
      result = result.filter(t => t.status === filterStatus);
    }
    if (filterCategory !== 'all') {
      result = result.filter(t => t.category === filterCategory);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(t =>
        t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      );
    }

    const priorityOrder: Record<TaskPriority, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    result.sort((a, b) => {
      if (sortBy === 'priority') return priorityOrder[a.priority] - priorityOrder[b.priority];
      if (sortBy === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return result;
  }, [tasks, filterStatus, filterCategory, searchQuery, sortBy]);

  const toggleTaskStatus = (task: Task) => {
    const newStatus: TaskStatus = task.status === 'done' ? 'todo' : task.status === 'todo' ? 'in-progress' : 'done';
    const updated = {
      ...task,
      status: newStatus,
      updatedAt: new Date().toISOString(),
      completedAt: newStatus === 'done' ? new Date().toISOString() : undefined,
    };
    setTasks(updateTask(updated));
  };

  const toggleSubtask = (task: Task, subtaskId: string) => {
    const updated = {
      ...task,
      subtasks: task.subtasks.map(s =>
        s.id === subtaskId ? { ...s, completed: !s.completed } : s
      ),
      updatedAt: new Date().toISOString(),
    };
    setTasks(updateTask(updated));
  };

  const handleSave = (task: Task) => {
    if (editingTask) {
      setTasks(updateTask(task));
    } else {
      setTasks(addTask(task));
    }
    setShowModal(false);
    setEditingTask(null);
  };

  const handleDelete = (id: string) => {
    setTasks(deleteTask(id));
    setShowModal(false);
    setEditingTask(null);
  };

  const taskStats = useMemo(() => ({
    total: tasks.length,
    todo: tasks.filter(t => t.status === 'todo').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    done: tasks.filter(t => t.status === 'done').length,
  }), [tasks]);

  return (
    <div className="p-6 animate-fade-in">
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Tất cả', value: taskStats.total, color: 'var(--color-accent)' },
          { label: 'Cần làm', value: taskStats.todo, color: 'var(--color-text-muted)' },
          { label: 'Đang làm', value: taskStats.inProgress, color: 'var(--color-info)' },
          { label: 'Hoàn thành', value: taskStats.done, color: 'var(--color-success)' },
        ].map((s, i) => (
          <div
            key={i}
            className="card text-center"
            style={{ padding: '16px' }}
          >
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 mb-5 flex-wrap">
        <div className="flex items-center gap-3 flex-1 min-w-0 flex-wrap">
          <div className="relative flex-1 max-w-xs" style={{ minWidth: '160px' }}>
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm công việc..."
              className="pl-3 pr-4 py-2 text-sm"
            />
          </div>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as TaskStatus | 'all')}
            className="text-sm"
            style={{ width: 'auto' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="todo">Cần làm</option>
            <option value="in-progress">Đang làm</option>
            <option value="done">Hoàn thành</option>
            <option value="cancelled">Đã hủy</option>
          </select>
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value as EventCategory | 'all')}
            className="text-sm"
            style={{ width: 'auto' }}
          >
            <option value="all">Tất cả danh mục</option>
            {Object.entries(getCategoryConfig()).map(([key, val]) => (
              <option key={key} value={key}>{val.emoji} {val.label}</option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value as 'priority' | 'dueDate' | 'created')}
            className="text-sm"
            style={{ width: 'auto' }}
          >
            <option value="priority">Sắp xếp: Độ ưu tiên</option>
            <option value="dueDate">Sắp xếp: Hạn chót</option>
            <option value="created">Sắp xếp: Mới nhất</option>
          </select>
        </div>
        <button
          onClick={() => {
            setEditingTask(null);
            setShowModal(true);
          }}
          className="btn btn-primary"
        >
          <Plus size={16} />
          Công việc mới
        </button>
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.length === 0 ? (
          <div className="card text-center py-12">
            <p style={{ color: 'var(--color-text-muted)' }}>
              {searchQuery || filterStatus !== 'all' || filterCategory !== 'all'
                ? 'Không có công việc nào khớp bộ lọc'
                : 'Chưa có công việc nào. Hãy tạo công việc đầu tiên của bạn!'}
            </p>
          </div>
        ) : (
          filteredTasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onToggleStatus={() => toggleTaskStatus(task)}
              onToggleSubtask={(subtaskId) => toggleSubtask(task, subtaskId)}
              onEdit={() => {
                setEditingTask(task);
                setShowModal(true);
              }}
              onDelete={() => handleDelete(task.id)}
            />
          ))
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <TaskModal
          task={editingTask}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => {
            setShowModal(false);
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
}

// ==========================================
// Task Card
// ==========================================
interface TaskCardProps {
  task: Task;
  onToggleStatus: () => void;
  onToggleSubtask: (id: string) => void;
  onEdit: () => void;
  onDelete: () => void;
}

function TaskCard({ task, onToggleStatus, onToggleSubtask, onEdit, onDelete }: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const allCats = useMemo(() => getCategoryConfig(), []);
  const cat = allCats[task.category] || { label: task.category, color: '#888', emoji: '📁' };
  const pri = PRIORITY_CONFIG[task.priority];
  const completedSubtasks = task.subtasks.filter(s => s.completed).length;
  const isDone = task.status === 'done';

  const daysUntilDue = task.dueDate ? differenceInDays(parseISO(task.dueDate), new Date()) : null;
  const isOverdue = daysUntilDue !== null && daysUntilDue < 0 && !isDone;
  const isUrgent = daysUntilDue !== null && daysUntilDue <= 3 && !isDone;

  return (
    <div
      className="card animate-slide-up"
      style={{
        padding: '16px 20px',
        opacity: isDone ? 0.6 : 1,
        borderLeft: `3px solid ${pri.color}`,
      }}
    >
      <div className="flex items-start gap-3">
        {/* Status toggle */}
        <button onClick={onToggleStatus} className="mt-0.5 cursor-pointer flex-shrink-0" title="Đổi trạng thái">
          {isDone ? (
            <CheckCircle2 size={20} style={{ color: 'var(--color-success)' }} />
          ) : task.status === 'in-progress' ? (
            <Clock size={20} style={{ color: 'var(--color-info)' }} />
          ) : (
            <Circle size={20} style={{ color: 'var(--color-text-muted)' }} />
          )}
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <p
                className={`font-medium text-sm ${isDone ? 'line-through' : ''}`}
                style={{ color: isDone ? 'var(--color-text-muted)' : undefined }}
              >
                {task.title}
              </p>
              {task.description && (
                <p
                  className="text-xs mt-1 line-clamp-2"
                  style={{ color: 'var(--color-text-muted)' }}
                >
                  {task.description}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <button onClick={onEdit} className="btn btn-ghost p-1.5 text-xs">
                Sửa
              </button>
              <button onClick={onDelete} className="btn btn-ghost p-1.5">
                <Trash2 size={14} style={{ color: 'var(--color-danger)' }} />
              </button>
            </div>
          </div>

          {/* Tags row */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span
              className="badge"
              style={{ background: `${cat.color}20`, color: cat.color, fontSize: '10px' }}
            >
              {cat.emoji} {cat.label}
            </span>
            <span
              className="badge"
              style={{ background: `${pri.color}20`, color: pri.color, fontSize: '10px' }}
            >
              {pri.label}
            </span>
            {task.dueDate && (
              <span
                className="badge flex items-center gap-1"
                style={{
                  background: isOverdue ? 'rgba(239,68,68,0.15)' : isUrgent ? 'rgba(245,158,11,0.15)' : 'var(--color-bg-elevated)',
                  color: isOverdue ? 'var(--color-danger)' : isUrgent ? 'var(--color-warning)' : 'var(--color-text-secondary)',
                  fontSize: '10px',
                }}
              >
                <Clock size={10} />
                {isOverdue
                  ? `Quá hạn ${Math.abs(daysUntilDue!)} ngày`
                  : isToday(parseISO(task.dueDate))
                  ? 'Hạn chót hôm nay'
                  : `Còn ${daysUntilDue} ngày`}
              </span>
            )}
            <span
              className="badge flex items-center gap-1"
              style={{
                background: 'var(--color-bg-elevated)',
                color: 'var(--color-text-muted)',
                fontSize: '10px',
              }}
            >
              <Zap size={10} />
              Năng lượng: {task.energyRequired}/5
            </span>
          </div>

          {/* Subtasks */}
          {task.subtasks.length > 0 && (
            <div className="mt-3">
              <button
                onClick={() => setExpanded(!expanded)}
                className="flex items-center gap-1 text-xs cursor-pointer"
                style={{ color: 'var(--color-text-secondary)' }}
              >
                {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                Đã hoàn thành {completedSubtasks}/{task.subtasks.length} việc con
              </button>
              {expanded && (
                <div className="mt-2 space-y-1.5 pl-1">
                  {task.subtasks.map(sub => (
                    <label
                      key={sub.id}
                      className="flex items-center gap-2 cursor-pointer text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={sub.completed}
                        onChange={() => onToggleSubtask(sub.id)}
                        className="w-3.5 h-3.5"
                        style={{ width: 'auto' }}
                      />
                      <span
                        className={sub.completed ? 'line-through' : ''}
                        style={{ color: sub.completed ? 'var(--color-text-muted)' : 'var(--color-text-secondary)' }}
                      >
                        {sub.title}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {/* Progress bar */}
              <div className="progress-bar mt-2">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${(completedSubtasks / task.subtasks.length) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// Task Create/Edit Modal
// ==========================================
interface TaskModalProps {
  task: Task | null;
  onSave: (task: Task) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function TaskModal({ task, onSave, onDelete, onClose }: TaskModalProps) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority || 'medium');
  const [category, setCategory] = useState<EventCategory>(task?.category || 'teaching');
  const [status, setStatus] = useState<TaskStatus>(task?.status || 'todo');
  const [dueDate, setDueDate] = useState(task?.dueDate ? format(parseISO(task.dueDate), "yyyy-MM-dd'T'HH:mm") : '');
  const [estimatedDuration, setEstimatedDuration] = useState(task?.estimatedDuration || 60);
  const [energyRequired, setEnergyRequired] = useState<EnergyLevel>(task?.energyRequired || 3);
  const [subtasks, setSubtasks] = useState<SubTask[]>(task?.subtasks || []);
  const [newSubtask, setNewSubtask] = useState('');

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    setSubtasks([...subtasks, { id: uuid(), title: newSubtask.trim(), completed: false }]);
    setNewSubtask('');
  };

  const removeSubtask = (id: string) => {
    setSubtasks(subtasks.filter(s => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const taskData: Task = {
      id: task?.id || uuid(),
      title: title.trim(),
      description,
      priority,
      status,
      category,
      dueDate: dueDate ? new Date(dueDate).toISOString() : undefined,
      estimatedDuration,
      energyRequired,
      tags: [],
      subtasks,
      createdAt: task?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: status === 'done' ? new Date().toISOString() : undefined,
    };
    onSave(taskData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold">{task ? 'Sửa công việc' : 'Công việc mới'}</h3>
          <button onClick={onClose} className="btn btn-ghost p-1.5">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Tiêu đề *
            </label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Tên công việc..." required autoFocus />
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Mô tả
            </label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Chi tiết..." rows={2} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Độ ưu tiên
              </label>
              <select value={priority} onChange={e => setPriority(e.target.value as TaskPriority)}>
                {Object.entries(PRIORITY_CONFIG).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Trạng thái
              </label>
              <select value={status} onChange={e => setStatus(e.target.value as TaskStatus)}>
                <option value="todo">Cần làm</option>
                <option value="in-progress">Đang làm</option>
                <option value="done">Hoàn thành</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Danh mục
              </label>
              <select value={category} onChange={e => setCategory(e.target.value as EventCategory)}>
                {Object.entries(getCategoryConfig()).map(([key, val]) => (
                  <option key={key} value={key}>{val.emoji} {val.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Hạn chót
              </label>
              <input type="datetime-local" value={dueDate} onChange={e => setDueDate(e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Thời gian dự kiến (phút)
              </label>
              <input
                type="number"
                value={estimatedDuration}
                onChange={e => setEstimatedDuration(Number(e.target.value))}
                min={5}
                step={5}
              />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Năng lượng yêu cầu (1-5)
              </label>
              <div className="flex items-center gap-1 mt-1">
                {[1, 2, 3, 4, 5].map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setEnergyRequired(level as EnergyLevel)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-all text-sm"
                    style={{
                      background: level <= energyRequired ? 'rgba(245, 158, 11, 0.2)' : 'var(--color-bg-elevated)',
                      color: level <= energyRequired ? 'var(--color-warning)' : 'var(--color-text-muted)',
                      border: `1px solid ${level <= energyRequired ? 'rgba(245, 158, 11, 0.3)' : 'var(--color-border)'}`,
                    }}
                  >
                    ⚡
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Subtasks */}
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Việc con (subtask)
            </label>
            <div className="space-y-1.5 mb-2">
              {subtasks.map(sub => (
                <div key={sub.id} className="flex items-center gap-2">
                  <span className="text-sm flex-1">{sub.title}</span>
                  <button type="button" onClick={() => removeSubtask(sub.id)} className="btn btn-ghost p-1">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newSubtask}
                onChange={e => setNewSubtask(e.target.value)}
                placeholder="Thêm việc con..."
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
              />
              <button type="button" onClick={addSubtask} className="btn btn-secondary flex-shrink-0">
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="btn btn-primary flex-1">
              {task ? 'Cập nhật' : 'Tạo công việc'}
            </button>
            {task && (
              <button type="button" onClick={() => onDelete(task.id)} className="btn btn-danger">
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
