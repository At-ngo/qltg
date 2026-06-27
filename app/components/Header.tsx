'use client';

import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { Bell, Plus } from 'lucide-react';
import { getTasks, getEvents } from '../lib/store';

interface HeaderProps {
  activeTab: string;
  onQuickAdd: () => void;
}

interface NotificationItem {
  id: string;
  type: 'danger' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  time: string;
  read: boolean;
}

const TAB_TITLES: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Tổng quan', subtitle: 'Tổng quan năng suất học tập và làm việc của bạn' },
  calendar: { title: 'Lịch trình', subtitle: 'Lập lịch và quản lý thời gian giảng dạy, nghiên cứu' },
  tasks: { title: 'Công việc', subtitle: 'Quản lý nhiệm vụ, công việc và hạn chót (deadline)' },
  'time-blocks': { title: 'Khối thời gian', subtitle: 'Lập kế hoạch phân bổ thời gian hàng ngày' },
  notes: { title: 'Ghi chú', subtitle: 'Ghi chú nghiên cứu, họp hành và nhật ký' },
  energy: { title: 'Năng lượng & Sức khỏe', subtitle: 'Theo dõi mức độ năng lượng và phòng ngừa kiệt sức' },
  analytics: { title: 'Thống kê năng suất', subtitle: 'Phân tích hiệu suất và phân bổ thời gian' },
  'weekly-review': { title: 'Tổng kết cuối tuần', subtitle: 'Đánh giá thành tựu, bài học kinh nghiệm và lập kế hoạch tuần mới' },
  settings: { title: 'Cài đặt hệ thống', subtitle: 'Cấu hình các tùy chọn cá nhân và dữ liệu' },
};

export default function Header({ activeTab, onQuickAdd }: HeaderProps) {
  const tabInfo = TAB_TITLES[activeTab] || { title: 'AcademicOS', subtitle: '' };
  const [today, setToday] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setToday(format(new Date(), 'EEEE, d MMMM, yyyy', { locale: vi }));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    try {
      const allTasks = getTasks();
      const allEvents = getEvents();
      const alerts: NotificationItem[] = [];
      const nowTime = new Date();
      
      // 1. Check for overdue tasks
      const overdueTasks = allTasks.filter(t => t.status !== 'done' && t.dueDate && new Date(t.dueDate) < nowTime);
      overdueTasks.slice(0, 2).forEach(t => {
        alerts.push({
          id: `task-overdue-${t.id}`,
          type: 'danger',
          title: 'Nhiệm vụ trễ hạn!',
          description: `"${t.title}" đã quá hạn chót. Cần xử lý ngay!`,
          time: 'Hôm nay',
          read: false,
        });
      });
      
      // 2. Check for critical/high priority tasks
      const criticalTasks = allTasks.filter(t => t.status !== 'done' && (t.priority === 'critical' || t.priority === 'high') && !overdueTasks.some(ot => ot.id === t.id));
      criticalTasks.slice(0, 2).forEach(t => {
        alerts.push({
          id: `task-critical-${t.id}`,
          type: 'warning',
          title: 'Công việc khẩn cấp',
          description: `Nhiệm vụ "${t.title}" cần tập trung năng lượng cao.`,
          time: 'Hạn gần',
          read: false,
        });
      });
      
      // 3. Upcoming major calendar events (like exam proctoring)
      const examEvents = allEvents.filter(e => e.title.toLowerCase().includes('coi thi') || e.title.toLowerCase().includes('gác thi'));
      examEvents.slice(0, 1).forEach(e => {
        alerts.push({
          id: `event-${e.id}`,
          type: 'info',
          title: 'Lịch coi thi học kỳ',
          description: `Sắp tới ca coi thi: "${e.title}". Hãy chuẩn bị trước 15 phút.`,
          time: 'Sắp diễn ra',
          read: false,
        });
      });
      
      // 4. Default fallbacks if empty
      if (alerts.length === 0) {
        alerts.push({
          id: 'welcome',
          type: 'success',
          title: 'Hệ thống sẵn sàng',
          description: 'Chào mừng giảng viên đến với AcademicOS. Dữ liệu của bạn được bảo mật tuyệt đối.',
          time: 'Hệ thống',
          read: false,
        });
        alerts.push({
          id: 'sync-active',
          type: 'info',
          title: 'Đồng bộ dữ liệu cục bộ',
          description: 'Dữ liệu được lưu trữ an toàn trong tệp db.json tại workspace.',
          time: 'Đã kết nối',
          read: false,
        });
      }
      
      setNotifications(alerts);
    } catch (e) {
      console.error(e);
    }
  }, [activeTab]);

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleToggleRead = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: !n.read } : n));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header
      className="sticky top-0 z-40 flex items-center justify-between px-8 py-4 glass"
      style={{ borderBottom: '1px solid var(--color-border)' }}
    >
      <div>
        <h2 className="text-xl font-bold" style={{ color: 'var(--color-text-primary)' }}>
          {tabInfo.title}
        </h2>
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {tabInfo.subtitle}{today ? ` • ${today}` : ''}
        </p>
      </div>

      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative hidden md:block">
          <input
            type="text"
            placeholder="Tìm kiếm..."
            className="pl-4 pr-4 py-2 text-sm rounded-xl"
            style={{
              width: '220px',
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border)',
            }}
          />
        </div>

        {/* Quick Add */}
        <button
          onClick={onQuickAdd}
          className="btn btn-primary"
          style={{ padding: '8px 16px' }}
        >
          <Plus size={18} />
          <span className="hidden sm:inline">Thêm nhanh</span>
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:opacity-90"
            style={{
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border)',
              color: isOpen ? 'var(--color-accent)' : 'var(--color-text-secondary)',
            }}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-[10px] font-bold flex items-center justify-center animate-pulse"
                style={{ background: 'var(--color-danger)', color: 'white' }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {isOpen && (
            <>
              {/* Overlay */}
              <div
                className="fixed inset-0 z-40 cursor-default"
                onClick={() => setIsOpen(false)}
              />
              
              {/* Dropdown Card */}
              <div
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl z-50 glass overflow-hidden border"
                style={{
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-bg-elevated)',
                }}
              >
                <div
                  className="flex items-center justify-between px-5 py-3 border-b"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <span className="font-bold text-xs" style={{ color: 'var(--color-text-primary)' }}>
                    Thông báo ({unreadCount})
                  </span>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--color-accent)' }}
                    >
                      Đọc tất cả
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto py-1">
                  {notifications.map(n => (
                    <div
                      key={n.id}
                      onClick={(e) => handleToggleRead(n.id, e)}
                      className="px-5 py-3 flex gap-3 cursor-pointer hover:bg-[rgba(0,0,0,0.03)] dark:hover:bg-[rgba(255,255,255,0.03)] transition-all border-b last:border-0"
                      style={{
                        borderColor: 'var(--color-border)',
                        opacity: n.read ? 0.6 : 1,
                      }}
                    >
                      <div className="flex-shrink-0 mt-1.5">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor:
                              n.type === 'danger'
                                ? 'var(--color-danger)'
                                : n.type === 'warning'
                                ? 'var(--color-warning)'
                                : n.type === 'info'
                                ? 'var(--color-accent)'
                                : 'var(--color-success)',
                          }}
                        />
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4
                            className="text-xs font-bold"
                            style={{ color: 'var(--color-text-primary)' }}
                          >
                            {n.title}
                          </h4>
                          <span
                            className="text-[10px] font-medium"
                            style={{ color: 'var(--color-text-muted)' }}
                          >
                            {n.time}
                          </span>
                        </div>
                        <p
                          className="text-[11px] mt-1 leading-normal"
                          style={{ color: 'var(--color-text-secondary)' }}
                        >
                          {n.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Avatar */}
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm"
          style={{
            background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-dark))',
            color: 'white',
          }}
        >
          GV
        </div>
      </div>
    </header>
  );
}
