'use client';

import React, { useState, useEffect } from 'react';
import {
  Zap,
  Sun,
  Moon,
  Battery,
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Coffee,
  Brain,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';
import { EnergyProfile, EnergyLevel } from '../lib/types';
import { getEnergyProfile, saveEnergyProfile, getStats } from '../lib/store';

export default function EnergyView() {
  const [profile, setProfile] = useState<EnergyProfile | null>(null);
  const [stats, setStats] = useState<{ burnoutRiskLevel: string; deepWorkHoursThisWeek: number }>({
    burnoutRiskLevel: 'low',
    deepWorkHoursThisWeek: 0,
  });

  useEffect(() => {
    setProfile(getEnergyProfile());
    const s = getStats();
    setStats({ burnoutRiskLevel: s.burnoutRiskLevel, deepWorkHoursThisWeek: s.deepWorkHoursThisWeek });
  }, []);

  if (!profile) return null;

  const updateProfile = (updates: Partial<EnergyProfile>) => {
    const updated = { ...profile, ...updates };
    setProfile(updated);
    saveEnergyProfile(updated);
  };

  const batteryIcon = () => {
    if (profile.currentScore >= 4) return <BatteryFull size={24} style={{ color: 'var(--color-success)' }} />;
    if (profile.currentScore >= 3) return <BatteryMedium size={24} style={{ color: 'var(--color-warning)' }} />;
    return <BatteryLow size={24} style={{ color: 'var(--color-danger)' }} />;
  };

  const burnoutColor = stats.burnoutRiskLevel === 'high'
    ? 'var(--color-danger)'
    : stats.burnoutRiskLevel === 'moderate'
      ? 'var(--color-warning)'
      : 'var(--color-success)';

  const burnoutTextMap: Record<string, string> = {
    low: 'Thấp',
    moderate: 'Trung bình',
    high: 'Cao',
  };

  return (
    <div className="p-6 animate-fade-in space-y-6">
      {/* Current Energy Status */}
      <div
        className="card relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${profile.currentScore >= 4
              ? 'rgba(16, 185, 129, 0.1)'
              : profile.currentScore >= 3
                ? 'rgba(245, 158, 11, 0.1)'
                : 'rgba(239, 68, 68, 0.1)'
            }, transparent)`,
        }}
      >
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-center gap-2">
            {batteryIcon()}
            <span className="text-3xl font-bold">{profile.currentScore}/5</span>
            <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>Năng lượng hiện tại</span>
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg mb-3">Chị đang cảm thấy thế nào?</h3>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map(level => (
                <button
                  key={level}
                  onClick={() => updateProfile({ currentScore: level as EnergyLevel })}
                  className="flex-1 py-3 rounded-xl cursor-pointer transition-all text-center"
                  style={{
                    background: level <= profile.currentScore
                      ? level >= 4
                        ? 'rgba(16, 185, 129, 0.2)'
                        : level >= 3
                          ? 'rgba(245, 158, 11, 0.2)'
                          : 'rgba(239, 68, 68, 0.2)'
                      : 'var(--color-bg-elevated)',
                    border: level === profile.currentScore
                      ? `2px solid ${level >= 4 ? 'var(--color-success)' : level >= 3 ? 'var(--color-warning)' : 'var(--color-danger)'
                      }`
                      : '2px solid transparent',
                  }}
                >
                  <span className="text-lg">
                    {level === 1 ? '😫' : level === 2 ? '😴' : level === 3 ? '😐' : level === 4 ? '😊' : '🔥'}
                  </span>
                  <p className="text-[10px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                    {level === 1 ? 'Kiệt sức' : level === 2 ? 'Mệt mỏi' : level === 3 ? 'Bình thường' : level === 4 ? 'Khỏe khoắn' : 'Tràn đầy'}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Energy Profile Settings */}
        <div className="card space-y-5">
          <div className="flex items-center gap-2">
            <Brain size={18} style={{ color: 'var(--color-accent)' }} />
            <h3 className="font-semibold">Hồ sơ năng lượng</h3>
          </div>

          {/* Preference */}
          <div>
            <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--color-text-secondary)' }}>
              Thời gian làm việc tối ưu
            </label>
            <div className="flex gap-2">
              {([
                { id: 'morning', icon: Sun, label: 'Sáng sớm', emoji: '🌅' },
                { id: 'evening', icon: Moon, label: 'Đêm muộn', emoji: '🌙' },
                { id: 'flexible', icon: Coffee, label: 'Linh hoạt', emoji: '☕' },
              ] as const).map(opt => (
                <button
                  key={opt.id}
                  onClick={() => updateProfile({ preference: opt.id })}
                  className="flex-1 p-3 rounded-xl cursor-pointer transition-all text-center"
                  style={{
                    background: profile.preference === opt.id ? 'rgba(124, 58, 237, 0.15)' : 'var(--color-bg-elevated)',
                    border: profile.preference === opt.id ? '2px solid var(--color-accent)' : '2px solid transparent',
                  }}
                >
                  <span className="text-xl">{opt.emoji}</span>
                  <p
                    className="text-xs mt-1"
                    style={{
                      color: profile.preference === opt.id ? 'var(--color-accent-light)' : 'var(--color-text-muted)',
                    }}
                  >
                    {opt.label}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* Peak Hours */}
          <div>
            <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--color-text-secondary)' }}>
              Giờ làm việc hiệu quả nhất
            </label>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>Từ</label>
                <select
                  value={profile.peakHoursStart}
                  onChange={e => updateProfile({ peakHoursStart: Number(e.target.value) })}
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                  ))}
                </select>
              </div>
              <span className="text-sm mt-4" style={{ color: 'var(--color-text-muted)' }}>→</span>
              <div className="flex-1">
                <label className="text-[10px]" style={{ color: 'var(--color-text-muted)' }}>Đến</label>
                <select
                  value={profile.peakHoursEnd}
                  onChange={e => updateProfile({ peakHoursEnd: Number(e.target.value) })}
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>{String(i).padStart(2, '0')}:00</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Deep Work Tolerance */}
          <div>
            <label className="text-xs font-medium mb-2 block" style={{ color: 'var(--color-text-secondary)' }}>
              Giờ tập trung sâu tối đa/ngày: <strong>{profile.deepWorkTolerance} giờ</strong>
            </label>
            <input
              type="range"
              min={1}
              max={8}
              value={profile.deepWorkTolerance}
              onChange={e => updateProfile({ deepWorkTolerance: Number(e.target.value) })}
              className="w-full accent-purple-500"
              style={{
                border: 'none',
                padding: 0,
                background: 'transparent',
              }}
            />
            <div className="flex justify-between text-[10px]" style={{ color: 'var(--color-text-muted)' }}>
              <span>1 giờ (nhẹ nhàng)</span>
              <span>8 giờ (cao độ)</span>
            </div>
          </div>
        </div>

        {/* Insights */}
        <div className="space-y-4">
          {/* Burnout Risk */}
          <div
            className="card"
            style={{
              borderLeft: `4px solid ${burnoutColor}`,
            }}
          >
            <div className="flex items-center gap-3">
              <AlertTriangle size={20} style={{ color: burnoutColor }} />
              <div>
                <h4 className="font-semibold text-sm">Nguy cơ kiệt sức</h4>
                <p
                  className="text-2xl font-bold capitalize"
                  style={{ color: burnoutColor }}
                >
                  {burnoutTextMap[stats.burnoutRiskLevel] || stats.burnoutRiskLevel}
                </p>
              </div>
            </div>
            <p className="text-xs mt-3" style={{ color: 'var(--color-text-muted)' }}>
              {stats.burnoutRiskLevel === 'low'
                ? '✅ Khối lượng công việc rất cân bằng. Hãy tiếp tục duy trì nhịp độ này!'
                : stats.burnoutRiskLevel === 'moderate'
                  ? '⚠️ Bạn đang làm việc khá sức. Hãy cân nhắc lên lịch các khoảng thời gian nghỉ ngơi!'
                  : '🚨 Cần hành động ngay lập tức. Hãy hủy các công việc không thiết yếu và nghỉ ngơi!'}
            </p>
          </div>

          {/* Deep Work Stats */}
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={18} style={{ color: 'var(--color-accent)' }} />
              <h4 className="font-semibold text-sm">Tập trung sâu tuần này</h4>
            </div>
            <p className="text-3xl font-bold gradient-text">{stats.deepWorkHoursThisWeek} giờ</p>
            <div className="progress-bar mt-3">
              <div
                className="progress-bar-fill"
                style={{
                  width: `${Math.min((stats.deepWorkHoursThisWeek / (profile.deepWorkTolerance * 5)) * 100, 100)}%`,
                }}
              />
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
              Mục tiêu: {profile.deepWorkTolerance * 5} giờ/tuần ({profile.deepWorkTolerance} giờ/ngày × 5 ngày)
            </p>
          </div>

          {/* Recommendations */}
          <div className="card">
            <div className="flex items-center gap-2 mb-3">
              <Zap size={18} style={{ color: 'var(--color-warning)' }} />
              <h4 className="font-semibold text-sm">Khuyến nghị điều phối</h4>
            </div>
            <div className="space-y-2">
              {[
                {
                  text: profile.preference === 'morning'
                    ? 'Lên lịch tập trung sâu trong khoảng 6-10 giờ sáng để có sự tập trung cao nhất'
                    : profile.preference === 'evening'
                      ? 'Dành các buổi tối (7-11 giờ tối) cho các phiên tập trung sâu'
                      : 'Thay đổi linh hoạt các khối tập trung sâu trong suốt cả ngày',
                  icon: '🎯',
                },
                {
                  text: `Nghỉ ngơi 15 phút sau mỗi ${profile.deepWorkTolerance <= 3 ? '45' : '90'} phút làm việc`,
                  icon: '☕',
                },
                {
                  text: profile.currentScore <= 2
                    ? 'Năng lượng của bạn đang thấp — hãy chuyển sang các việc nhẹ hoặc nghỉ ngơi'
                    : 'Mức năng lượng rất tốt — hãy bắt tay vào công việc quan trọng nhất ngay',
                  icon: profile.currentScore <= 2 ? '🔋' : '⚡',
                },
                {
                  text: 'Dành 30 phút nghỉ sau các cuộc họp để phục hồi tinh thần',
                  icon: '🧘',
                },
              ].map((rec, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 p-2.5 rounded-lg"
                  style={{ background: 'var(--color-bg-elevated)' }}
                >
                  <span>{rec.icon}</span>
                  <span className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                    {rec.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
