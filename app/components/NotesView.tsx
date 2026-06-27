'use client';

import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { vi } from 'date-fns/locale';
import {
  Plus,
  X,
  Trash2,
  Pin,
  PinOff,
  FileText,
  Users,
  BookOpen,
  Edit3,
} from 'lucide-react';
import { v4 as uuid } from 'uuid';
import { Note } from '../lib/types';
import { getNotes, addNote, updateNote, deleteNote } from '../lib/store';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  research: <BookOpen size={14} />,
  meeting: <Users size={14} />,
  journal: <Edit3 size={14} />,
  general: <FileText size={14} />,
};

const CAT_LABELS: Record<string, string> = {
  all: 'Tất cả',
  research: 'Nghiên cứu',
  meeting: 'Cuộc họp',
  journal: 'Nhật ký',
  general: 'Chung',
};

const CATEGORY_COLORS: Record<string, string> = {
  research: 'var(--color-research)',
  meeting: 'var(--color-meetings)',
  journal: 'var(--color-warning)',
  general: 'var(--color-text-muted)',
};

export default function NotesView() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<'research' | 'meeting' | 'journal' | 'general'>('general');

  useEffect(() => {
    const allNotes = getNotes();
    setNotes(allNotes);
    if (allNotes.length > 0) {
      setSelectedNote(allNotes[0]);
    }
  }, []);

  const filteredNotes = notes
    .filter(n => {
      if (filterCategory !== 'all' && n.category !== filterCategory) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  const createNewNote = () => {
    setEditTitle('');
    setEditContent('');
    setEditCategory('general');
    setSelectedNote(null);
    setIsEditing(true);
  };

  const startEdit = (note: Note) => {
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditCategory(note.category);
    setSelectedNote(note);
    setIsEditing(true);
  };

  const saveNote = () => {
    if (!editTitle.trim()) return;

    if (selectedNote) {
      const updated: Note = {
        ...selectedNote,
        title: editTitle.trim(),
        content: editContent,
        category: editCategory,
        updatedAt: new Date().toISOString(),
      };
      const newNotes = updateNote(updated);
      setNotes(newNotes);
      setSelectedNote(updated);
    } else {
      const newNote: Note = {
        id: uuid(),
        title: editTitle.trim(),
        content: editContent,
        category: editCategory,
        tags: [],
        linkedTaskIds: [],
        isPinned: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const newNotes = addNote(newNote);
      setNotes(newNotes);
      setSelectedNote(newNote);
    }
    setIsEditing(false);
  };

  const togglePin = (note: Note) => {
    const updated = { ...note, isPinned: !note.isPinned, updatedAt: new Date().toISOString() };
    const newNotes = updateNote(updated);
    setNotes(newNotes);
    if (selectedNote?.id === note.id) setSelectedNote(updated);
  };

  const handleDeleteNote = (id: string) => {
    const newNotes = deleteNote(id);
    setNotes(newNotes);
    if (selectedNote?.id === id) {
      setSelectedNote(newNotes.length > 0 ? newNotes[0] : null);
    }
    setIsEditing(false);
  };

  // Simple Markdown renderer
  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, i) => {
      if (line.startsWith('# ')) {
        return <h1 key={i} className="text-2xl font-bold mb-3 mt-4">{line.slice(2)}</h1>;
      }
      if (line.startsWith('## ')) {
        return <h2 key={i} className="text-lg font-bold mb-2 mt-3" style={{ color: 'var(--color-accent-light)' }}>{line.slice(3)}</h2>;
      }
      if (line.startsWith('### ')) {
        return <h3 key={i} className="text-base font-semibold mb-1 mt-2">{line.slice(4)}</h3>;
      }
      if (line.startsWith('- [x] ')) {
        return (
          <div key={i} className="flex items-center gap-2 ml-2 my-0.5">
            <span style={{ color: 'var(--color-success)' }}>✅</span>
            <span className="line-through text-sm" style={{ color: 'var(--color-text-muted)' }}>
              {line.slice(6)}
            </span>
          </div>
        );
      }
      if (line.startsWith('- [ ] ')) {
        return (
          <div key={i} className="flex items-center gap-2 ml-2 my-0.5">
            <span>⬜</span>
            <span className="text-sm">{line.slice(6)}</span>
          </div>
        );
      }
      if (line.startsWith('- ')) {
        return (
          <div key={i} className="flex items-start gap-2 ml-2 my-0.5">
            <span className="text-xs mt-1.5" style={{ color: 'var(--color-accent)' }}>•</span>
            <span className="text-sm">{line.slice(2)}</span>
          </div>
        );
      }
      if (line.trim() === '') {
        return <div key={i} className="h-2" />;
      }
      return <p key={i} className="text-sm leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{line}</p>;
    });
  };

  return (
    <div className="p-6 animate-fade-in" style={{ height: 'calc(100vh - 80px)' }}>
      <div className="flex gap-6 h-full">
        {/* Notes List - Left Panel */}
        <div
          className="w-[320px] flex-shrink-0 flex flex-col card"
          style={{ padding: 0, overflow: 'hidden' }}
        >
          {/* Search & Filter */}
          <div className="p-4 space-y-3" style={{ borderBottom: '1px solid var(--color-border)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Ghi chú</h3>
              <button onClick={createNewNote} className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
                <Plus size={14} /> Tạo mới
              </button>
            </div>
            <div className="relative">
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Tìm ghi chú..."
                className="pl-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex gap-1 flex-wrap">
              {['all', 'research', 'meeting', 'journal', 'general'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className="text-[10px] px-2.5 py-1 rounded-full cursor-pointer transition-all"
                  style={{
                    background: filterCategory === cat ? 'var(--color-accent)' : 'var(--color-bg-elevated)',
                    color: filterCategory === cat ? 'white' : 'var(--color-text-muted)',
                  }}
                >
                  {CAT_LABELS[cat]}
                </button>
              ))}
            </div>
          </div>

          {/* Note List */}
          <div className="flex-1 overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: 'var(--color-text-muted)' }}>
                Không tìm thấy ghi chú
              </p>
            ) : (
              filteredNotes.map(note => {
                const isSelected = selectedNote?.id === note.id;
                const catColor = CATEGORY_COLORS[note.category];
                return (
                  <div
                    key={note.id}
                    className="px-4 py-3 cursor-pointer transition-all"
                    style={{
                      background: isSelected ? 'rgba(124, 58, 237, 0.08)' : 'transparent',
                      borderLeft: isSelected ? '3px solid var(--color-accent)' : '3px solid transparent',
                      borderBottom: '1px solid var(--color-border)',
                    }}
                    onClick={() => {
                      setSelectedNote(note);
                      setIsEditing(false);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {note.isPinned && <Pin size={10} style={{ color: 'var(--color-warning)' }} />}
                          <p className="font-medium text-sm truncate">{note.title}</p>
                        </div>
                        <p className="text-xs truncate mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                          {note.content.split('\n').find(l => !l.startsWith('#') && l.trim()) || 'Ghi chú trống'}
                        </p>
                      </div>
                      <span
                        className="flex-shrink-0 mt-0.5"
                        style={{ color: catColor }}
                      >
                        {CATEGORY_ICONS[note.category]}
                      </span>
                    </div>
                    <p className="text-[10px] mt-1" style={{ color: 'var(--color-text-muted)' }}>
                      {format(parseISO(note.updatedAt), 'd MMM, HH:mm', { locale: vi })}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Note Content - Right Panel */}
        <div className="flex-1 card flex flex-col" style={{ padding: 0, overflow: 'hidden' }}>
          {isEditing ? (
            /* Edit Mode */
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
                <div className="flex items-center gap-3 flex-1">
                  <select
                    value={editCategory}
                    onChange={e => setEditCategory(e.target.value as 'research' | 'meeting' | 'journal' | 'general')}
                    className="text-xs"
                    style={{ width: 'auto' }}
                  >
                    <option value="research">📚 Nghiên cứu</option>
                    <option value="meeting">🤝 Cuộc họp</option>
                    <option value="journal">📝 Nhật ký</option>
                    <option value="general">📄 Chung</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setIsEditing(false)} className="btn btn-ghost text-xs">Hủy</button>
                  <button onClick={saveNote} className="btn btn-primary text-xs" style={{ padding: '6px 16px' }}>
                    Lưu
                  </button>
                </div>
              </div>
              <input
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                placeholder="Tiêu đề ghi chú..."
                className="text-xl font-bold px-6 py-3"
                style={{ border: 'none', borderRadius: 0, background: 'transparent' }}
                autoFocus
              />
              <textarea
                value={editContent}
                onChange={e => setEditContent(e.target.value)}
                placeholder="Bắt đầu viết... (Có hỗ trợ Markdown)"
                className="flex-1 px-6 py-2 text-sm leading-relaxed resize-none"
                style={{
                  border: 'none',
                  borderRadius: 0,
                  background: 'transparent',
                  fontFamily: "'SF Mono', 'Fira Code', monospace",
                }}
              />
            </div>
          ) : selectedNote ? (
            /* View Mode */
            <div className="flex flex-col h-full">
              <div
                className="flex items-center justify-between px-6 py-3"
                style={{ borderBottom: '1px solid var(--color-border)' }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="badge"
                    style={{
                      background: `${CATEGORY_COLORS[selectedNote.category]}20`,
                      color: CATEGORY_COLORS[selectedNote.category],
                    }}
                  >
                    {CATEGORY_ICONS[selectedNote.category]}
                    <span className="ml-1">{CAT_LABELS[selectedNote.category]}</span>
                  </span>
                  <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                    Cập nhật: {format(parseISO(selectedNote.updatedAt), 'd MMM, yyyy HH:mm', { locale: vi })}
                  </span>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => togglePin(selectedNote)}
                    className="btn btn-ghost p-1.5"
                    title={selectedNote.isPinned ? 'Bỏ ghim' : 'Ghim'}
                  >
                    {selectedNote.isPinned ? (
                      <PinOff size={16} style={{ color: 'var(--color-warning)' }} />
                    ) : (
                      <Pin size={16} />
                    )}
                  </button>
                  <button onClick={() => startEdit(selectedNote)} className="btn btn-ghost p-1.5" title="Sửa">
                    <Edit3 size={16} />
                  </button>
                  <button
                    onClick={() => handleDeleteNote(selectedNote.id)}
                    className="btn btn-ghost p-1.5"
                    title="Xóa"
                  >
                    <Trash2 size={16} style={{ color: 'var(--color-danger)' }} />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <h1 className="text-2xl font-bold mb-4">{selectedNote.title}</h1>
                <div className="prose-sm">{renderMarkdown(selectedNote.content)}</div>
              </div>
            </div>
          ) : (
            /* Empty State */
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <FileText size={48} style={{ color: 'var(--color-text-muted)', margin: '0 auto' }} />
                <p className="mt-3 font-medium" style={{ color: 'var(--color-text-muted)' }}>
                  Chọn một ghi chú hoặc tạo ghi chú mới
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
