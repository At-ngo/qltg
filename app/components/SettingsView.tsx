'use client';

import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import {
  User,
  Bell,
  Database,
  Shield,
  Download,
  Upload,
  Trash2,
  RefreshCw,
  AlertTriangle,
  ScrollText,
  Filter,
  Info,
  AlertCircle,
  XCircle,
  FileJson,
  ChevronDown,
  ChevronRight,
  Tags,
  Plus,
  Pencil,
  X,
  Check,
} from 'lucide-react';
import { getEnergyProfile, getCustomCategories, addCustomCategory, updateCustomCategory, deleteCustomCategory } from '../lib/store';
import { seedDataIfEmpty } from '../lib/seed';
import { EnergyProfile, CategoryItem, DEFAULT_CATEGORY_CONFIG } from '../lib/types';
import {
  getActivityLogs,
  getLogStats,
  clearLogs,
  exportLogsAsJSON,
  LogEntry,
} from '../lib/logger';
import { log } from '../lib/logger';

export default function SettingsView() {
  const [profile, setProfile] = useState<EnergyProfile | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [showClearLogsConfirm, setShowClearLogsConfirm] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [logStats, setLogStats] = useState<ReturnType<typeof getLogStats> | null>(null);
  const [logFilter, setLogFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');
  const [logEntityFilter, setLogEntityFilter] = useState<string>('all');
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [showAllLogs, setShowAllLogs] = useState(false);

  // ---- Category Management State ----
  const [customCategories, setCustomCategories] = useState<CategoryItem[]>([]);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [editingCategoryKey, setEditingCategoryKey] = useState<string | null>(null);
  const [newCatLabel, setNewCatLabel] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('📌');
  const [newCatColor, setNewCatColor] = useState('#6366f1');
  const [showDeleteCatConfirm, setShowDeleteCatConfirm] = useState<string | null>(null);

  useEffect(() => {
    setProfile(getEnergyProfile());
    setCustomCategories(getCustomCategories());
    refreshLogs();
  }, []);

  // ---- Category Handlers ----
  const generateKey = (label: string) => {
    return label
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      || `cat-${Date.now()}`;
  };

  const handleAddCategory = () => {
    if (!newCatLabel.trim()) return;
    const key = generateKey(newCatLabel.trim());
    // Prevent duplicate keys
    const allKeys = [...Object.keys(DEFAULT_CATEGORY_CONFIG), ...customCategories.map(c => c.key)];
    if (allKeys.includes(key)) {
      alert('Danh mục này đã tồn tại!');
      return;
    }
    const newCat: CategoryItem = {
      key,
      label: newCatLabel.trim(),
      emoji: newCatEmoji,
      color: newCatColor,
    };
    setCustomCategories(addCustomCategory(newCat));
    setNewCatLabel('');
    setNewCatEmoji('📌');
    setNewCatColor('#6366f1');
    setShowAddCategory(false);
  };

  const handleEditCategory = (cat: CategoryItem) => {
    setEditingCategoryKey(cat.key);
    setNewCatLabel(cat.label);
    setNewCatEmoji(cat.emoji);
    setNewCatColor(cat.color);
  };

  const handleSaveEditCategory = () => {
    if (!editingCategoryKey || !newCatLabel.trim()) return;
    const updated: CategoryItem = {
      key: editingCategoryKey,
      label: newCatLabel.trim(),
      emoji: newCatEmoji,
      color: newCatColor,
    };
    setCustomCategories(updateCustomCategory(updated));
    setEditingCategoryKey(null);
    setNewCatLabel('');
    setNewCatEmoji('📌');
    setNewCatColor('#6366f1');
  };

  const handleDeleteCategory = (key: string) => {
    setCustomCategories(deleteCustomCategory(key));
    setShowDeleteCatConfirm(null);
  };

  const refreshLogs = () => {
    const allLogs = getActivityLogs();
    setLogs(allLogs);
    setLogStats(getLogStats());
  };

  const filteredLogs = logs
    .filter(l => {
      if (logFilter !== 'all' && l.level !== logFilter) return false;
      if (logEntityFilter !== 'all' && l.entity !== logEntityFilter) return false;
      if (logSearchQuery) {
        const q = logSearchQuery.toLowerCase();
        return l.summary.toLowerCase().includes(q) || l.action.toLowerCase().includes(q);
      }
      return true;
    })
    .reverse(); // Most recent first

  const displayedLogs = showAllLogs ? filteredLogs : filteredLogs.slice(0, 50);

  const exportData = () => {
    const data: Record<string, string | null> = {};
    const keys = ['qltg_events', 'qltg_tasks', 'qltg_notes', 'qltg_time_blocks', 'qltg_reflections', 'qltg_energy_profile', 'qltg_stats', 'qltg_custom_categories'];
    keys.forEach(key => {
      data[key] = localStorage.getItem(key);
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `academicos-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    log('EXPORT_DATA', 'settings', 'Exported full data backup');
  };

  const importData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string);
          const parsedObject: Record<string, any> = {};
          Object.entries(data).forEach(([key, value]) => {
            if (typeof value === 'string') {
              localStorage.setItem(key, value);
              try {
                parsedObject[key] = JSON.parse(value);
              } catch (e) {
                parsedObject[key] = value;
              }
            }
          });
          log('IMPORT_DATA', 'settings', `Imported data backup from file: ${file.name}`);
          
          // Sync manually imported data to db.json local file
          fetch('/api/data', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(parsedObject),
          })
            .catch(err => console.error('Failed to sync imported data to local file:', err))
            .finally(() => {
              window.location.reload();
            });
        } catch {
          log('IMPORT_ERROR', 'settings', `Failed to import backup: invalid JSON`, { level: 'error' });
          alert('Invalid backup file');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const clearAllData = () => {
    log('CLEAR_ALL_DATA', 'settings', 'User cleared all application data', { level: 'warn' });
    const keys = ['qltg_events', 'qltg_tasks', 'qltg_notes', 'qltg_time_blocks', 'qltg_reflections', 'qltg_energy_profile', 'qltg_stats', 'qltg_theme', 'qltg_seeded_user_data_2026_v7', 'qltg_completed_calendar_events', 'qltg_custom_categories'];
    keys.forEach(key => localStorage.removeItem(key));
    window.location.reload();
  };

  const resetWithSeedData = () => {
    log('RESET_SEED_DATA', 'settings', 'User reset to sample data', { level: 'warn' });
    const keys = ['qltg_events', 'qltg_tasks', 'qltg_notes', 'qltg_time_blocks', 'qltg_reflections', 'qltg_energy_profile', 'qltg_stats', 'qltg_seeded_user_data_2026_v7', 'qltg_completed_calendar_events', 'qltg_custom_categories'];
    keys.forEach(key => localStorage.removeItem(key));
    seedDataIfEmpty(true);
    window.location.reload();
  };

  const handleClearLogs = () => {
    clearLogs();
    refreshLogs();
    setShowClearLogsConfirm(false);
  };

  const levelIcon = (level: string) => {
    if (level === 'error') return <XCircle size={14} style={{ color: 'var(--color-danger)' }} />;
    if (level === 'warn') return <AlertCircle size={14} style={{ color: 'var(--color-warning)' }} />;
    return <Info size={14} style={{ color: 'var(--color-info)' }} />;
  };

  const levelColor = (level: string) => {
    if (level === 'error') return 'var(--color-danger)';
    if (level === 'warn') return 'var(--color-warning)';
    return 'var(--color-info)';
  };

  const entityNames = logStats ? Object.keys(logStats.entities) : [];

  return (
    <div className="p-6 animate-fade-in max-w-4xl mx-auto space-y-6">
      {/* Profile */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <User size={18} style={{ color: 'var(--color-accent)' }} />
          <h3 className="font-semibold">Hồ sơ cá nhân</h3>
        </div>
        <div className="flex items-center gap-4 mb-5">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold"
            style={{
              background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-dark))',
              color: 'white',
            }}
          >
            GV
          </div>
          <div>
            <h4 className="font-semibold text-lg">Giảng viên Đại học</h4>
            <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
              Hệ quản trị thời gian AcademicOS
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Tên hiển thị
            </label>
            <input defaultValue="Giảng viên" placeholder="Tên của bạn..." />
          </div>
          <div>
            <label className="text-xs font-medium mb-1.5 block" style={{ color: 'var(--color-text-secondary)' }}>
              Địa chỉ Email
            </label>
            <input defaultValue="lecturer@university.edu" placeholder="Email của bạn..." />
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <Bell size={18} style={{ color: 'var(--color-warning)' }} />
          <h3 className="font-semibold">Thông báo nhắc nhở</h3>
        </div>
        <div className="space-y-3">
          {[
            { label: 'Nhắc nhở sự kiện', desc: 'Gửi thông báo trước khi sự kiện bắt đầu', default: true },
            { label: 'Cảnh báo thời hạn (Deadline)', desc: 'Thông báo nhắc nhở các công việc sắp đến hạn', default: true },
            { label: 'Phát hiện nguy cơ quá tải', desc: 'Cảnh báo khi khối lượng công việc quá cao dễ gây kiệt sức', default: true },
            { label: 'Tổng kết ngày mới', desc: 'Xem nhanh lịch trình công việc vào mỗi sáng', default: false },
          ].map((item, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-3 rounded-xl"
              style={{ background: 'var(--color-bg-elevated)' }}
            >
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>{item.desc}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  defaultChecked={item.default}
                  className="sr-only peer"
                  style={{ width: 'auto' }}
                />
                <div className="w-9 h-5 bg-gray-600 rounded-full peer peer-checked:bg-purple-600 transition-all after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-full" />
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* ============================================ */}
      {/* Category Management */}
      {/* ============================================ */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Tags size={18} style={{ color: 'var(--color-accent)' }} />
            <h3 className="font-semibold">Quản lý Danh mục</h3>
            <span
              className="badge ml-1"
              style={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-muted)', fontSize: '10px' }}
            >
              {Object.keys(DEFAULT_CATEGORY_CONFIG).length + customCategories.length} danh mục
            </span>
          </div>
          {!showAddCategory && !editingCategoryKey && (
            <button
              onClick={() => setShowAddCategory(true)}
              className="btn btn-primary text-xs"
              style={{ padding: '6px 14px' }}
            >
              <Plus size={14} />
              Thêm mới
            </button>
          )}
        </div>

        {/* Add / Edit Form */}
        {(showAddCategory || editingCategoryKey) && (
          <div
            className="p-4 rounded-xl mb-4 animate-fade-in"
            style={{
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border)',
            }}
          >
            <p className="text-xs font-semibold mb-3" style={{ color: 'var(--color-text-secondary)' }}>
              {editingCategoryKey ? '✏️ Sửa danh mục' : '➕ Tạo danh mục mới'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
              <div>
                <label className="text-[10px] font-medium mb-1 block" style={{ color: 'var(--color-text-muted)' }}>
                  Tên danh mục *
                </label>
                <input
                  value={newCatLabel}
                  onChange={e => setNewCatLabel(e.target.value)}
                  placeholder="VD: Seminar, Tự học..."
                  className="text-sm"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-[10px] font-medium mb-1 block" style={{ color: 'var(--color-text-muted)' }}>
                  Emoji
                </label>
                <input
                  value={newCatEmoji}
                  onChange={e => setNewCatEmoji(e.target.value)}
                  placeholder="📌"
                  className="text-sm"
                  style={{ textAlign: 'center' }}
                  maxLength={4}
                />
              </div>
              <div>
                <label className="text-[10px] font-medium mb-1 block" style={{ color: 'var(--color-text-muted)' }}>
                  Màu sắc
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={newCatColor}
                    onChange={e => setNewCatColor(e.target.value)}
                    className="w-10 h-10 rounded-lg cursor-pointer border-0"
                    style={{ padding: 0, background: 'transparent', width: '40px' }}
                  />
                  <input
                    value={newCatColor}
                    onChange={e => setNewCatColor(e.target.value)}
                    className="text-xs flex-1 font-mono"
                    placeholder="#6366f1"
                  />
                </div>
              </div>
            </div>
            {/* Preview */}
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Xem trước:</span>
              <span
                className="badge"
                style={{
                  background: `${newCatColor}20`,
                  color: newCatColor,
                  fontSize: '11px',
                  padding: '4px 10px',
                }}
              >
                {newCatEmoji} {newCatLabel || '...'}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={editingCategoryKey ? handleSaveEditCategory : handleAddCategory}
                className="btn btn-primary text-xs flex-1"
                disabled={!newCatLabel.trim()}
              >
                <Check size={14} />
                {editingCategoryKey ? 'Lưu thay đổi' : 'Tạo danh mục'}
              </button>
              <button
                onClick={() => {
                  setShowAddCategory(false);
                  setEditingCategoryKey(null);
                  setNewCatLabel('');
                  setNewCatEmoji('📌');
                  setNewCatColor('#6366f1');
                }}
                className="btn btn-secondary text-xs"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {/* Default Categories */}
        <div className="mb-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
            Mặc định ({Object.keys(DEFAULT_CATEGORY_CONFIG).length})
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(DEFAULT_CATEGORY_CONFIG).map(([key, val]) => (
              <span
                key={key}
                className="badge"
                style={{
                  background: `${val.color}15`,
                  color: val.color,
                  fontSize: '11px',
                  padding: '5px 10px',
                  border: `1px solid ${val.color}30`,
                }}
              >
                {val.emoji} {val.label}
              </span>
            ))}
          </div>
        </div>

        {/* Custom Categories */}
        {customCategories.length > 0 && (
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider mb-2" style={{ color: 'var(--color-text-muted)' }}>
              Tùy chỉnh ({customCategories.length})
            </p>
            <div className="space-y-2">
              {customCategories.map(cat => (
                <div
                  key={cat.key}
                  className="flex items-center justify-between p-3 rounded-xl transition-all"
                  style={{
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
                      style={{ background: `${cat.color}20` }}
                    >
                      {cat.emoji}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{cat.label}</p>
                      <p className="text-[10px] font-mono" style={{ color: 'var(--color-text-muted)' }}>
                        {cat.key} · {cat.color}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {showDeleteCatConfirm === cat.key ? (
                      <>
                        <button
                          onClick={() => handleDeleteCategory(cat.key)}
                          className="btn btn-danger text-[10px]"
                          style={{ padding: '4px 10px' }}
                        >
                          Xác nhận xóa
                        </button>
                        <button
                          onClick={() => setShowDeleteCatConfirm(null)}
                          className="btn btn-secondary text-[10px]"
                          style={{ padding: '4px 10px' }}
                        >
                          Hủy
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleEditCategory(cat)}
                          className="btn btn-ghost p-1.5"
                          title="Sửa"
                        >
                          <Pencil size={14} style={{ color: 'var(--color-text-secondary)' }} />
                        </button>
                        <button
                          onClick={() => setShowDeleteCatConfirm(cat.key)}
                          className="btn btn-ghost p-1.5"
                          title="Xóa"
                        >
                          <Trash2 size={14} style={{ color: 'var(--color-danger)' }} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {customCategories.length === 0 && !showAddCategory && (
          <p className="text-xs text-center py-3" style={{ color: 'var(--color-text-muted)' }}>
            Chưa có danh mục tùy chỉnh nào. Nhấn "Thêm mới" để bắt đầu.
          </p>
        )}
      </div>

      {/* Data Management */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <Database size={18} style={{ color: 'var(--color-info)' }} />
          <h3 className="font-semibold">Quản lý dữ liệu</h3>
        </div>
        <p className="text-xs mb-4" style={{ color: 'var(--color-text-muted)' }}>
          Mọi dữ liệu của bạn đều được lưu trữ hoàn toàn cục bộ trên trình duyệt qua localStorage.
        </p>
        <div className="space-y-3">
          <div className="flex gap-3">
            <button onClick={exportData} className="btn btn-secondary flex-1">
              <Download size={16} />
              Xuất bản sao lưu
            </button>
            <button onClick={importData} className="btn btn-secondary flex-1">
              <Upload size={16} />
              Nhập bản sao lưu
            </button>
          </div>
          <button onClick={resetWithSeedData} className="btn btn-secondary w-full">
            <RefreshCw size={16} />
            Đặt lại dữ liệu mẫu
          </button>

          {!showClearConfirm ? (
            <button
              onClick={() => setShowClearConfirm(true)}
              className="btn btn-danger w-full"
            >
              <Trash2 size={16} />
              Xóa tất cả dữ liệu
            </button>
          ) : (
            <div
              className="p-4 rounded-xl"
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={16} style={{ color: 'var(--color-danger)' }} />
                <span className="text-sm font-semibold" style={{ color: 'var(--color-danger)' }}>
                  Hành động này sẽ xóa vĩnh viễn TẤT CẢ dữ liệu của bạn!
                </span>
              </div>
              <div className="flex gap-2">
                <button onClick={clearAllData} className="btn btn-danger flex-1 text-sm">
                  Đồng ý, xóa mọi thứ
                </button>
                <button onClick={() => setShowClearConfirm(false)} className="btn btn-secondary flex-1 text-sm">
                  Hủy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============================================ */}
      {/* Activity Logs */}
      {/* ============================================ */}
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <ScrollText size={18} style={{ color: 'var(--color-accent)' }} />
            <h3 className="font-semibold">Nhật ký hoạt động</h3>
            {logStats && (
              <span
                className="badge ml-2"
                style={{ background: 'var(--color-bg-elevated)', color: 'var(--color-text-muted)', fontSize: '10px' }}
              >
                {logStats.total} bản ghi
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { exportLogsAsJSON(); log('EXPORT_LOGS', 'settings', 'Exported activity logs as JSON'); }}
              className="btn btn-secondary text-xs"
              style={{ padding: '6px 12px' }}
              title="Xuất nhật ký dưới dạng file JSON"
            >
              <FileJson size={14} />
              Xuất JSON
            </button>
            <button
              onClick={refreshLogs}
              className="btn btn-ghost text-xs"
              style={{ padding: '6px 10px' }}
              title="Tải lại nhật ký"
            >
              <RefreshCw size={14} />
            </button>
          </div>
        </div>

        {/* Log Stats Summary */}
        {logStats && logStats.total > 0 && (
          <div className="grid grid-cols-4 gap-2 mb-4">
            {[
              { label: 'Tổng số', value: logStats.total, color: 'var(--color-accent)' },
              { label: 'Thông tin', value: logStats.info, color: 'var(--color-info)' },
              { label: 'Cảnh báo', value: logStats.warn, color: 'var(--color-warning)' },
              { label: 'Lỗi', value: logStats.error, color: 'var(--color-danger)' },
            ].map((s, i) => (
              <div
                key={i}
                className="text-center py-2 rounded-lg"
                style={{ background: 'var(--color-bg-elevated)' }}
              >
                <p className="text-lg font-bold" style={{ color: s.color }}>{s.value}</p>
                <p className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>{s.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Filters */}
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <Filter size={14} style={{ color: 'var(--color-text-muted)' }} />
          <select
            value={logFilter}
            onChange={e => setLogFilter(e.target.value as 'all' | 'info' | 'warn' | 'error')}
            className="text-xs"
            style={{ width: 'auto', padding: '4px 8px' }}
          >
            <option value="all">Tất cả mức độ</option>
            <option value="info">ℹ️ Thông tin</option>
            <option value="warn">⚠️ Cảnh báo</option>
            <option value="error">🔴 Lỗi</option>
          </select>
          <select
            value={logEntityFilter}
            onChange={e => setLogEntityFilter(e.target.value)}
            className="text-xs"
            style={{ width: 'auto', padding: '4px 8px' }}
          >
            <option value="all">Tất cả các mục</option>
            {entityNames.map(e => (
              <option key={e} value={e}>{e} ({logStats?.entities[e]})</option>
            ))}
          </select>
          <input
            value={logSearchQuery}
            onChange={e => setLogSearchQuery(e.target.value)}
            placeholder="Tìm kiếm nhật ký..."
            className="text-xs flex-1"
            style={{ padding: '4px 8px', minWidth: '120px' }}
          />
        </div>

        {/* Log Entries */}
        <div
          className="space-y-1 overflow-y-auto"
          style={{ maxHeight: '400px' }}
        >
          {filteredLogs.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: 'var(--color-text-muted)' }}>
              {logs.length === 0 ? 'Chưa có nhật ký hoạt động nào. Hãy sử dụng ứng dụng để bắt đầu ghi nhận.' : 'Không tìm thấy nhật ký phù hợp bộ lọc.'}
            </p>
          ) : (
            <>
              {displayedLogs.map(entry => {
                const isExpanded = expandedLogId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className="rounded-lg transition-all cursor-pointer"
                    style={{
                      background: isExpanded ? 'var(--color-bg-elevated)' : 'transparent',
                      border: isExpanded ? '1px solid var(--color-border)' : '1px solid transparent',
                    }}
                  >
                    <div
                      className="flex items-center gap-2 px-3 py-2"
                      onClick={() => setExpandedLogId(isExpanded ? null : entry.id)}
                    >
                      {/* Expand arrow */}
                      {entry.details ? (
                        isExpanded ? <ChevronDown size={12} style={{ color: 'var(--color-text-muted)' }} /> : <ChevronRight size={12} style={{ color: 'var(--color-text-muted)' }} />
                      ) : (
                        <span className="w-3" />
                      )}

                      {/* Level icon */}
                      {levelIcon(entry.level)}

                      {/* Timestamp */}
                      <span
                        className="text-[10px] font-mono flex-shrink-0"
                        style={{ color: 'var(--color-text-muted)', minWidth: '130px' }}
                      >
                        {format(parseISO(entry.timestamp), 'MM/dd HH:mm:ss')}
                      </span>

                      {/* Action badge */}
                      <span
                        className="badge flex-shrink-0"
                        style={{
                          background: `${levelColor(entry.level)}15`,
                          color: levelColor(entry.level),
                          fontSize: '9px',
                          padding: '2px 6px',
                          fontFamily: 'monospace',
                        }}
                      >
                        {entry.action}
                      </span>

                      {/* Summary */}
                      <span className="text-xs truncate flex-1" style={{ color: 'var(--color-text-secondary)' }}>
                        {entry.summary}
                      </span>

                      {/* Entity */}
                      <span
                        className="text-[10px] flex-shrink-0"
                        style={{ color: 'var(--color-text-muted)' }}
                      >
                        {entry.entity}
                      </span>
                    </div>

                    {/* Expanded details */}
                    {isExpanded && entry.details && (
                      <div
                        className="mx-3 mb-2 px-3 py-2 rounded-lg text-xs font-mono overflow-x-auto"
                        style={{
                          background: 'var(--color-bg-primary)',
                          border: '1px solid var(--color-border)',
                          color: 'var(--color-text-secondary)',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-all',
                        }}
                      >
                        {JSON.stringify(entry.details, null, 2)}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Show more */}
              {!showAllLogs && filteredLogs.length > 50 && (
                <button
                  onClick={() => setShowAllLogs(true)}
                  className="btn btn-ghost w-full text-xs mt-2"
                >
                  Hiển thị tất cả {filteredLogs.length} bản ghi nhật ký (đang hiện 50)
                </button>
              )}
            </>
          )}
        </div>

        {/* Clear logs */}
        {logs.length > 0 && (
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid var(--color-border)' }}>
            {!showClearLogsConfirm ? (
              <button
                onClick={() => setShowClearLogsConfirm(true)}
                className="btn btn-ghost text-xs w-full"
                style={{ color: 'var(--color-danger)' }}
              >
                <Trash2 size={14} />
                Xóa tất cả nhật ký
              </button>
            ) : (
              <div className="flex gap-2">
                <button onClick={handleClearLogs} className="btn btn-danger flex-1 text-xs">
                  Xác nhận xóa nhật ký
                </button>
                <button onClick={() => setShowClearLogsConfirm(false)} className="btn btn-secondary flex-1 text-xs">
                  Hủy
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* About */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <Shield size={18} style={{ color: 'var(--color-success)' }} />
          <h3 className="font-semibold">Giới thiệu</h3>
        </div>
        <div className="space-y-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          <p><strong>AcademicOS</strong> — Hệ thống Quản trị Thời gian Thông minh cho Giảng viên</p>
          <p>Phiên bản 1.0.0</p>
          <p>Mọi dữ liệu được lưu trữ hoàn toàn cục bộ. Không sử dụng máy chủ. Không theo dõi.</p>
        </div>
      </div>
    </div>
  );
}
