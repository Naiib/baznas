'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Check,
  X,
  ArrowRight,
  Flame,
  Calendar
} from 'lucide-react';
import { api } from '@/lib/api/client';

interface NotificationItem {
  id: number | string;
  entity_type: string;
  entity_id: number | string;
  event_type: string;
  is_read?: boolean;
  priority?: 'urgent' | 'high' | 'medium' | 'low';
  due_at?: string | null;
  payload: string | { title?: string; status?: string; message?: string; due_at?: string; priority?: string };
  created_at: string;
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    const fetchNotifications = async () => {
      try {
        const tasksPromise = typeof api.getWorkTasks === 'function'
          ? api.getWorkTasks({ filter: 'mine' }).catch(() => ({ success: false, data: [] }))
          : Promise.resolve({ success: false, data: [] });

        const [notifRes, tasksRes] = await Promise.all([
          api.getNotifications().catch(() => ({ success: false, data: [] })),
          tasksPromise,
        ]);

        if (alive) {
          const rawNotifs: NotificationItem[] = Array.isArray(notifRes.data) ? notifRes.data : [];
          const tasks: any[] = Array.isArray(tasksRes.data) ? tasksRes.data : [];

          // Synthesize pending/upcoming task alerts into unified notifications
          const taskNotifs: NotificationItem[] = tasks
            .filter((t) => t.status !== 'completed' && t.status !== 'Selesai')
            .map((t) => ({
              id: `task-${t.id}`,
              entity_type: 'task',
              entity_id: t.id,
              event_type: t.overdue ? 'overdue' : 'task_deadline',
              is_read: false,
              priority: t.priority || (t.overdue ? 'urgent' : 'high'),
              due_at: t.due_at,
              payload: {
                title: t.title,
                message: t.description || `Tenggat tugas: ${t.due_at || 'Mendesak'}`,
                due_at: t.due_at,
                priority: t.priority,
              },
              created_at: t.created_at || new Date().toISOString(),
            }));

          const combined = [...taskNotifs, ...rawNotifs];

          // Priority & deadline sorting: closer deadline & higher priority on top
          combined.sort((a, b) => {
            const now = Date.now();
            const aDue = a.due_at ? new Date(a.due_at).getTime() : Infinity;
            const bDue = b.due_at ? new Date(b.due_at).getTime() : Infinity;

            // 1. Overdue first
            const aOverdue = aDue < now;
            const bOverdue = bDue < now;
            if (aOverdue && !bOverdue) return -1;
            if (!aOverdue && bOverdue) return 1;

            // 2. Closer due date higher
            if (aDue !== bDue && aDue !== Infinity && bDue !== Infinity) {
              return aDue - bDue;
            }

            // 3. Priority weight
            const pWeight = { urgent: 4, high: 3, medium: 2, low: 1 };
            const aP = pWeight[a.priority as keyof typeof pWeight] || 1;
            const bP = pWeight[b.priority as keyof typeof pWeight] || 1;
            if (aP !== bP) return bP - aP;

            // 4. Newer created date
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          });

          setNotifications(combined);
          setUnreadCount(combined.filter((n) => !n.is_read).length);
        }
      } catch {
        if (alive) {
          setNotifications([]);
          setUnreadCount(0);
        }
      }
    };

    fetchNotifications();
    const timer = setInterval(fetchNotifications, 60000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent | TouchEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, [open]);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  };

  const formatDeadlineRemaining = (dueAt?: string | null) => {
    if (!dueAt) return null;
    const diff = new Date(dueAt).getTime() - Date.now();
    if (diff < 0) return { label: 'Terlambat', color: 'bg-rose-100 text-rose-800 border-rose-300' };
    const hours = Math.round(diff / (1000 * 60 * 60));
    if (hours <= 24) return { label: `Sisa ${hours} jam`, color: 'bg-amber-100 text-amber-900 border-amber-300' };
    const days = Math.round(hours / 24);
    return { label: `Sisa ${days} hari`, color: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  };

  return (
    <div className="relative" ref={bellRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onMouseUp={(e) => e.currentTarget.blur()}
        aria-label={`Notifikasi sistem (${unreadCount} belum dibaca)`}
        aria-expanded={open}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700 transition hover:bg-zinc-50 outline-none focus:outline-none ring-0 cursor-pointer"
      >
        <Bell className="size-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white shadow-xs animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl border border-zinc-200 bg-white p-3 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 px-2">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xs text-zinc-900">Notifikasi &amp; Tenggat Prioritas</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  {unreadCount} aktif
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] font-bold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100 py-1">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                Tidak ada notifikasi saat ini
              </div>
            ) : (
              notifications.map((notif) => {
                let parsed: any = notif.payload;
                if (typeof parsed === 'string') {
                  try {
                    parsed = JSON.parse(parsed);
                  } catch {
                    parsed = { title: notif.payload };
                  }
                }
                const isOverdue = notif.event_type === 'overdue' || (notif.due_at && new Date(notif.due_at).getTime() < Date.now());
                const deadlineTag = formatDeadlineRemaining(notif.due_at || parsed.due_at);

                return (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-xl transition ${
                      notif.is_read ? 'bg-white opacity-70' : 'bg-emerald-50/40'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 shrink-0">
                        {isOverdue ? (
                          <AlertTriangle className="size-4 text-rose-600" />
                        ) : notif.priority === 'urgent' ? (
                          <Flame className="size-4 text-amber-600" />
                        ) : notif.event_type === 'assigned' || notif.event_type === 'task_deadline' ? (
                          <Clock className="size-4 text-blue-600" />
                        ) : (
                          <CheckCircle2 className="size-4 text-emerald-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-bold text-zinc-900 leading-snug truncate">
                            {parsed.title || 'Pemberitahuan Tugas'}
                          </p>
                          {deadlineTag && (
                            <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-black border uppercase shrink-0 ${deadlineTag.color}`}>
                              {deadlineTag.label}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-600 leading-tight">
                          {parsed.message || parsed.description || 'Pembaruan tugas alur kerja amil'}
                        </p>
                        <p className="mt-1 text-[10px] text-zinc-400 flex items-center gap-1">
                          <Calendar className="size-3 text-zinc-400" />
                          <span>
                            {new Date(notif.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} · {new Date(notif.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-zinc-100 pt-2 px-2 text-center">
            <Link
              href="/penyaluran/tugas"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:text-emerald-950"
            >
              <span>Buka Seluruh Tugas di Task Center</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
