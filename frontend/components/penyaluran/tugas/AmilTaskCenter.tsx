'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  ListTodo,
  Search,
  Plus,
  AlertTriangle,
  Clock,
  ShieldCheck,
  User,
  Building,
  X
} from 'lucide-react';
import { api } from '@/lib/api/client';
import { useAuth } from '@/components/auth/AuthProvider';
import { normalizeAccessActor } from '@/components/auth/access';

const tabs = [
  { id: 'mine', label: 'Tugas Saya' },
  { id: 'division', label: 'Tugas Divisi' },
  { id: 'approval', label: 'Menunggu Persetujuan' },
  { id: 'active', label: 'Sedang Berjalan' },
  { id: 'completed', label: 'Selesai' },
  { id: 'overdue', label: 'Terlambat' },
] as const;

type Filter = (typeof tabs)[number]['id'];

interface Task {
  id: number | string;
  title: string;
  description?: string;
  status: string;
  due_at?: string | null;
  overdue?: boolean;
  division?: string;
  program?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  assignee_id?: string | number;
  pic_id?: string | number;
}

function deadline(value?: string | null) {
  if (!value) return 'Tanpa tenggat';
  const d = new Date(value);
  return d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}

export function AmilTaskCenter() {
  const { user } = useAuth();
  const actor = normalizeAccessActor(user);
  const [filter, setFilter] = useState<Filter>('mine');
  const [query, setQuery] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingId, setPendingId] = useState<string | number | null>(null);
  const [revision, setRevision] = useState(0);

  // New Task Modal state
  const [showNewTask, setShowNewTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDiv, setTaskDiv] = useState(user?.division || 'penyaluran');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [taskDue, setTaskDue] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getWorkTasks({ filter, ...(query.trim() ? { keyword: query.trim() } : {}) })
      .then((response) => {
        if (!active) return;
        const list = (response.data || []) as Task[];
        // F2: Sort by nearest deadline first (upcoming due dates higher)
        list.sort((a, b) => {
          if (!a.due_at) return 1;
          if (!b.due_at) return -1;
          return new Date(a.due_at).getTime() - new Date(b.due_at).getTime();
        });
        setTasks(list);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Tugas tidak dapat dimuat.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filter, query, revision]);

  async function complete(task: Task) {
    setPendingId(task.id);
    setError('');
    try {
      await api.updateWorkTask(task.id, 'completed');
      setRevision((current) => current + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Perubahan tugas gagal disimpan.');
    } finally {
      setPendingId(null);
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    setCreating(true);
    try {
      await api.createWorkTask({
        title: taskTitle.trim(),
        description: taskDesc.trim() || undefined,
        division: taskDiv,
        priority: taskPriority,
        due_at: taskDue ? new Date(taskDue).toISOString() : undefined,
      });
      setShowNewTask(false);
      setTaskTitle('');
      setTaskDesc('');
      setTaskDue('');
      setRevision((r) => r + 1);
    } catch (err: any) {
      alert(err?.message || 'Gagal membuat tugas.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-5 pb-8 font-sans">
      <header className="rounded-3xl border border-slate-200 bg-white px-5 py-6 shadow-sm sm:px-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-800">
              <ListTodo className="size-4" />
              <p className="text-xs font-black uppercase tracking-[0.16em]">
                Pusat Tugas &amp; Alur Kerja Terintegrasi
              </p>
            </div>
            <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
              Manajemen Tugas Amil
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-6 text-slate-500">
              Antrean tugas kerja operasional lintas divisi Penerimaan, Penyaluran, dan Keuangan. Tugas diurutkan berdasarkan tenggat waktu terdekat.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowNewTask(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs"
          >
            <Plus className="size-3.5" />
            Buat Tugas Baru
          </button>
        </div>

        {/* F3: All 6 Tabs available to users */}
        <div role="tablist" aria-label="Filter tugas" className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              onClick={() => setFilter(tab.id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-bold transition ${
                filter === tab.id
                  ? 'border-emerald-800 bg-emerald-800 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <label className="sr-only" htmlFor="task-search">
              Cari tugas
            </label>
            <input
              id="task-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari judul, keterangan, atau nomor kasus..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-xs outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>
        </div>

        {error && (
          <div role="alert" className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-bold text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div aria-live="polite" className="grid min-h-64 place-items-center text-xs font-bold text-slate-500">
            Memuat tugas…
          </div>
        ) : tasks.length === 0 ? (
          <div className="grid min-h-64 place-items-center p-6 text-center">
            <div>
              <CheckCircle2 className="mx-auto size-8 text-emerald-600" />
              <p className="mt-3 text-base font-black text-slate-900">Tidak ada tugas pada kategori ini</p>
              <p className="mt-1 text-xs text-slate-500">Seluruh pekerjaan dalam status terkini telah diselesaikan.</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {tasks.map((task) => {
              const isOverdue = task.overdue || (task.due_at && new Date(task.due_at).getTime() < Date.now() && task.status !== 'completed');

              return (
                <article key={task.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/60 transition">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-black text-slate-900">{task.title}</h2>

                      {/* Overdue Badge (F2) */}
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-black text-rose-800 animate-pulse border border-rose-200">
                          <CircleAlert className="size-3" />
                          MELEWATI TENGGAT (OVERDUE)
                        </span>
                      )}

                      {/* Priority Badge */}
                      {task.priority && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                            task.priority === 'urgent'
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : task.priority === 'high'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          Prioritas: {task.priority}
                        </span>
                      )}

                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {task.status}
                      </span>
                    </div>

                    {task.description && (
                      <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-600">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-500">
                      <span className={`inline-flex items-center gap-1 ${isOverdue ? 'text-rose-700 font-bold' : ''}`}>
                        <CalendarClock className="size-3.5" />
                        Tenggat: {deadline(task.due_at)}
                      </span>
                      {task.division && <span>Divisi: <strong>{task.division.toUpperCase()}</strong></span>}
                      {task.program && <span>Program: <strong>{task.program}</strong></span>}
                    </div>
                  </div>

                  {task.status !== 'completed' && task.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={pendingId === task.id}
                      onClick={() => void complete(task)}
                      className="min-h-10 shrink-0 rounded-xl bg-slate-950 px-4 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {pendingId === task.id ? 'Menyimpan…' : 'Tandai selesai'}
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* New Task Modal */}
      {showNewTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-black text-slate-900">Buat Tugas Baru Amil</h3>
              <button onClick={() => setShowNewTask(false)} className="text-slate-400 hover:text-slate-600">
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Tugas <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Contoh: Survei Faktual Mustahik ZChicken Lapangan"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-900 focus:border-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Deskripsi &amp; Instruksi Pekerjaan
                </label>
                <textarea
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Instruksi verifikasi berkas, alamat survei, had kifayah..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs text-slate-800 focus:border-emerald-500 outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Divisi Penanggung Jawab
                  </label>
                  <select
                    value={taskDiv}
                    onChange={(e) => setTaskDiv(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-800"
                  >
                    <option value="penyaluran">Penyaluran</option>
                    <option value="penerimaan">Penerimaan</option>
                    <option value="keuangan">Keuangan</option>
                    <option value="audit">Audit &amp; Pengawasan</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prioritas Tugas
                  </label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as any)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-800"
                  >
                    <option value="low">Rendah</option>
                    <option value="medium">Sedang</option>
                    <option value="high">Tinggi</option>
                    <option value="urgent">Urgent / Sangat Mendesak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tenggat Waktu Pekerjaan (Due Date)
                </label>
                <input
                  type="datetime-local"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNewTask(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {creating ? 'Menyimpan...' : 'Simpan Tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
