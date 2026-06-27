'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO, setHours, setMinutes } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Plus,
  X,
  Trash2,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { v4 as uuid } from 'uuid';
import {
  TimeBlock,
  BlockType,
  EnergyLevel,
  BLOCK_TYPE_CONFIG,
} from '../lib/types';
import { getTimeBlocks, addTimeBlock, updateTimeBlock, deleteTimeBlock } from '../lib/store';

export default function TimeBlocksView() {
  const [blocks, setBlocks] = useState<TimeBlock[]>([]);
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [showModal, setShowModal] = useState(false);
  const [editingBlock, setEditingBlock] = useState<TimeBlock | null>(null);
  const [defaultHour, setDefaultHour] = useState<number | null>(null);

  useEffect(() => {
    setBlocks(getTimeBlocks());
  }, []);

  const dayBlocks = useMemo(() => {
    return blocks
      .filter(b => b.date === selectedDate)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [blocks, selectedDate]);

  const hours = Array.from({ length: 16 }, (_, i) => i + 6);

  const navigateDay = (dir: 1 | -1) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + dir);
    setSelectedDate(format(d, 'yyyy-MM-dd'));
  };

  const toggleComplete = (block: TimeBlock) => {
    const updated = { ...block, isCompleted: !block.isCompleted };
    setBlocks(updateTimeBlock(updated));
  };

  const handleSave = (block: TimeBlock) => {
    if (editingBlock) {
      setBlocks(updateTimeBlock(block));
    } else {
      setBlocks(addTimeBlock(block));
    }
    setShowModal(false);
    setEditingBlock(null);
  };

  const handleDelete = (id: string) => {
    setBlocks(deleteTimeBlock(id));
    setShowModal(false);
    setEditingBlock(null);
  };

  // Stats for the day
  const dayStats = useMemo(() => {
    const totalMinutes = dayBlocks.reduce((acc, b) => {
      return acc + (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 60000;
    }, 0);
    const deepWorkMinutes = dayBlocks
      .filter(b => b.type === 'deep-work')
      .reduce((acc, b) => acc + (new Date(b.endTime).getTime() - new Date(b.startTime).getTime()) / 60000, 0);
    const completedCount = dayBlocks.filter(b => b.isCompleted).length;
    return {
      totalHours: (totalMinutes / 60).toFixed(1),
      deepWorkHours: (deepWorkMinutes / 60).toFixed(1),
      completedCount,
      totalCount: dayBlocks.length,
    };
  }, [dayBlocks]);

  return (
    <div className="p-6 animate-fade-in">
      {/* Date navigation */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigateDay(-1)} className="btn btn-ghost p-2">
            <ChevronLeft size={20} />
          </button>
          <h3 className="text-lg font-bold min-w-[200px] text-center capitalize">
            {format(new Date(selectedDate), 'EEEE, d MMMM, yyyy', { locale: vi })}
          </h3>
          <button onClick={() => navigateDay(1)} className="btn btn-ghost p-2">
            <ChevronRight size={20} />
          </button>
          <button
            onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
            className="btn btn-secondary text-sm"
          >
            Hôm nay
          </button>
        </div>
        <button
          onClick={() => {
            setEditingBlock(null);
            setDefaultHour(null);
            setShowModal(true);
          }}
          className="btn btn-primary"
        >
          <Plus size={16} />
          Thêm khối
        </button>
      </div>

      {/* Day Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Tổng kế hoạch', value: `${dayStats.totalHours} giờ`, color: 'var(--color-accent)' },
          { label: 'Tập trung sâu', value: `${dayStats.deepWorkHours} giờ`, color: 'var(--color-deep-work)' },
          { label: 'Đã hoàn thành', value: `${dayStats.completedCount}/${dayStats.totalCount}`, color: 'var(--color-success)' },
          {
            label: 'Tiến độ',
            value: dayStats.totalCount > 0 ? `${Math.round((dayStats.completedCount / dayStats.totalCount) * 100)}%` : '0%',
            color: 'var(--color-info)',
          },
        ].map((s, i) => (
          <div key={i} className="card text-center" style={{ padding: '16px' }}>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Time Grid */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="overflow-y-auto" style={{ maxHeight: '65vh' }}>
          {hours.map(hour => {
            const hourBlocks = dayBlocks.filter(b => {
              const startHour = parseISO(b.startTime).getHours();
              return startHour === hour;
            });

            return (
              <div
                key={hour}
                className="flex"
                style={{
                  minHeight: '60px',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                {/* Time label */}
                <div
                  className="w-16 flex-shrink-0 flex items-start justify-end pr-3 pt-2 text-xs"
                  style={{
                    color: 'var(--color-text-muted)',
                    borderRight: '1px solid var(--color-border)',
                  }}
                >
                  {format(setMinutes(setHours(new Date(), hour), 0), 'HH:mm')}
                </div>

                {/* Block area */}
                <div
                  className="flex-1 p-1 relative cursor-pointer min-h-[60px]"
                  onClick={() => {
                    setEditingBlock(null);
                    setDefaultHour(hour);
                    setShowModal(true);
                  }}
                >
                  {hourBlocks.map(block => {
                    const config = BLOCK_TYPE_CONFIG[block.type];
                    const durationMin = (new Date(block.endTime).getTime() - new Date(block.startTime).getTime()) / 60000;
                    return (
                      <div
                        key={block.id}
                        className="rounded-xl p-3 mb-1 cursor-pointer transition-all"
                        style={{
                          background: `${config.color}15`,
                          borderLeft: `4px solid ${config.color}`,
                          opacity: block.isCompleted ? 0.5 : 1,
                          minHeight: `${Math.max(durationMin * 1, 50)}px`,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingBlock(block);
                          setShowModal(true);
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm">{config.emoji}</span>
                              <p
                                className={`text-sm font-semibold ${block.isCompleted ? 'line-through' : ''}`}
                                style={{ color: config.color }}
                              >
                                {block.title}
                              </p>
                            </div>
                            <p className="text-xs mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                              {format(parseISO(block.startTime), 'HH:mm')} – {format(parseISO(block.endTime), 'HH:mm')}
                              <span className="ml-2">({Math.round(durationMin)} phút)</span>
                            </p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleComplete(block);
                            }}
                            className="cursor-pointer flex-shrink-0"
                            title={block.isCompleted ? 'Đánh dấu chưa xong' : 'Đánh dấu hoàn thành'}
                          >
                            {block.isCompleted ? (
                              <CheckCircle2 size={18} style={{ color: 'var(--color-success)' }} />
                            ) : (
                              <Clock size={18} style={{ color: 'var(--color-text-muted)' }} />
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Block Type Legend */}
      <div className="mt-4 flex items-center gap-4 flex-wrap">
        {Object.entries(BLOCK_TYPE_CONFIG).map(([key, val]) => (
          <div key={key} className="flex items-center gap-1.5">
            <div
              className="w-3 h-3 rounded-sm"
              style={{ background: val.color }}
            />
            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
              {val.emoji} {val.label}
            </span>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <TimeBlockModal
          block={editingBlock}
          selectedDate={selectedDate}
          defaultHour={defaultHour}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => {
            setShowModal(false);
            setEditingBlock(null);
          }}
        />
      )}
    </div>
  );
}

// ==========================================
// Time Block Modal
// ==========================================
interface TimeBlockModalProps {
  block: TimeBlock | null;
  selectedDate: string;
  defaultHour: number | null;
  onSave: (block: TimeBlock) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function TimeBlockModal({ block, selectedDate, defaultHour, onSave, onDelete, onClose }: TimeBlockModalProps) {
  const dh = defaultHour ?? 8;
  const [type, setType] = useState<BlockType>(block?.type || 'deep-work');
  const [title, setTitle] = useState(block?.title || '');
  const [startTime, setStartTime] = useState(
    block ? format(parseISO(block.startTime), 'HH:mm') : `${String(dh).padStart(2, '0')}:00`
  );
  const [endTime, setEndTime] = useState(
    block ? format(parseISO(block.endTime), 'HH:mm') : `${String(dh + 1).padStart(2, '0')}:00`
  );
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>(block?.energyLevel || 3);
  const [isCompleted, setIsCompleted] = useState(block?.isCompleted || false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const config = BLOCK_TYPE_CONFIG[type];
    const blockData: TimeBlock = {
      id: block?.id || uuid(),
      type,
      title: title.trim() || config.label,
      startTime: new Date(`${selectedDate}T${startTime}:00`).toISOString(),
      endTime: new Date(`${selectedDate}T${endTime}:00`).toISOString(),
      date: selectedDate,
      energyLevel,
      isCompleted,
      createdAt: block?.createdAt || new Date().toISOString(),
    };
    onSave(blockData);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-bold">{block ? 'Sửa khối thời gian' : 'Khối thời gian mới'}</h3>
          <button onClick={onClose} className="btn btn-ghost p-1.5">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Block Type */}
          <div>
            <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--color-text-secondary)' }}>
              Loại khối
            </label>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(BLOCK_TYPE_CONFIG).map(([key, val]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setType(key as BlockType);
                    if (!title) setTitle(val.label);
                  }}
                  className="p-2.5 rounded-xl text-center cursor-pointer transition-all"
                  style={{
                    background: type === key ? `${val.color}20` : 'var(--color-bg-elevated)',
                    border: type === key ? `2px solid ${val.color}` : '2px solid transparent',
                  }}
                >
                  <span className="text-lg">{val.emoji}</span>
                  <p className="text-[10px] mt-0.5" style={{ color: type === key ? val.color : 'var(--color-text-muted)' }}>
                    {val.label}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Tiêu đề
            </label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Tên khối thời gian..." />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Bắt đầu
              </label>
              <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} />
            </div>
            <div>
              <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
                Kết thúc
              </label>
              <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Mức năng lượng
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map(level => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setEnergyLevel(level as EnergyLevel)}
                  className="w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer transition-all"
                  style={{
                    background: level <= energyLevel ? 'rgba(245, 158, 11, 0.2)' : 'var(--color-bg-elevated)',
                    color: level <= energyLevel ? 'var(--color-warning)' : 'var(--color-text-muted)',
                    border: `1px solid ${level <= energyLevel ? 'rgba(245, 158, 11, 0.3)' : 'var(--color-border)'}`,
                    fontSize: '16px',
                  }}
                >
                  ⚡
                </button>
              ))}
            </div>
          </div>

          {block && (
            <div className="flex items-center justify-between p-3.5 rounded-xl transition-all" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)' }}>
              <span className="text-xs font-semibold" style={{ color: 'var(--color-text-secondary)' }}>Trạng thái hoàn thành</span>
              <button
                type="button"
                onClick={() => setIsCompleted(!isCompleted)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${isCompleted ? 'bg-emerald-500/20 text-emerald-500' : 'bg-zinc-500/20 text-zinc-400'}`}
              >
                {isCompleted ? '✓ Đã hoàn thành' : '○ Chưa hoàn thành'}
              </button>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="btn btn-primary flex-1">
              {block ? 'Cập nhật' : 'Tạo khối'}
            </button>
            {block && (
              <button type="button" onClick={() => onDelete(block.id)} className="btn btn-danger">
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
