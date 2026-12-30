import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  BarChart3,
  Users,
  CheckCircle2,
  BookOpen,
  FileText,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Plus,
  RefreshCw,
  Zap,
  Sparkles,
  Clock,
  Award,
  GraduationCap,
  FolderPlus,
  Layers,
  ChevronRight
} from 'lucide-react';
import { questionService, questionSetService, assignmentService, submissionService, classService, dbCache } from '../services/dbService';
import { CHEMISTRY_10_CURRICULUM, normalizeChapterId } from '../data/curriculum';
import { useAuth } from '../context/AuthContext';
import { Question, QuestionSet, Assignment, Submission, ClassRoom } from '../types';

interface DashboardViewProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [sets, setSets] = useState<QuestionSet[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadDurationMs, setLoadDurationMs] = useState<number | null>(null);
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  const loadData = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      dbCache.invalidateAll();
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setFailedSources([]);
    const startTime = performance.now();

    try {
      const results = await Promise.allSettled([
        questionService.getQuestions(),
        questionSetService.getSets(),
        assignmentService.getAssignments(),
        submissionService.getAllSubmissions(),
        classService.getClasses()
      ]);

      const sourceLabels = ['Ngân hàng câu hỏi', 'Bộ đề thi', 'Bài giao', 'Bài nộp', 'Lớp học'];
      const errors: string[] = [];

      if (results[0].status === 'fulfilled') setQuestions(results[0].value);
      else errors.push(sourceLabels[0]);

      if (results[1].status === 'fulfilled') setSets(results[1].value);
      else errors.push(sourceLabels[1]);

      if (results[2].status === 'fulfilled') setAssignments(results[2].value);
      else errors.push(sourceLabels[2]);

      if (results[3].status === 'fulfilled') setSubmissions(results[3].value);
      else errors.push(sourceLabels[3]);

      if (results[4].status === 'fulfilled') setClasses(results[4].value);
      else errors.push(sourceLabels[4]);

      setFailedSources(errors);
      setLoadDurationMs(Math.max(1, Math.round(performance.now() - startTime)));
      setLastSyncedAt(new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setFailedSources(['Hệ thống Firestore']);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
    const unsubscribe = submissionService.subscribeToAllSubmissions((liveSubs) => {
      setSubmissions(liveSubs);
    });
    return () => {
      unsubscribe();
    };
  }, [loadData]);

  // Greeting by time of day
  const greetingText = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Chào buổi sáng';
    if (h < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  }, []);

  const totalStudents = classes.reduce((sum, c) => sum + (c.studentCount || c.studentEmails?.length || 0), 0);
  const totalSubmissions = submissions.length;
  const avgScore = submissions.length > 0
    ? (submissions.reduce((acc, cur) => acc + (cur.score || 0), 0) / submissions.length).toFixed(1)
    : '0.0';
  const passRate = submissions.length > 0
    ? Math.round((submissions.filter(s => (s.score || 0) >= 5).length / submissions.length) * 100)
    : 0;
  const approvedCount = questions.filter(q => q.status === 'APPROVED').length;
  const activeAssignments = assignments.filter(a => {
    const st = (a.status || '').toUpperCase();
    return st !== 'ENDED' && st !== 'CLOSED';
  });

  // Build fast email -> real className lookup from Firestore classes (overrides stale hardcoded "10A1" in old submissions)
  const studentRealClassMap = useMemo(() => {
    const map = new Map<string, string>();
    classes.forEach(c => {
      if (Array.isArray(c.studentEmails)) {
        c.studentEmails.forEach(em => {
          const norm = em.toLowerCase().trim();
          if (norm && !map.has(norm)) {
            map.set(norm, c.name);
          }
        });
      }
    });
    return map;
  }, [classes]);

  const hasClass10A1 = useMemo(
    () => classes.some(c => c.name.trim().toUpperCase() === '10A1'),
    [classes]
  );

  const resolveSubmissionClass = useCallback((sub: Submission): string => {
    const emailNorm = (sub.studentEmail || '').toLowerCase().trim();
    if (emailNorm && studentRealClassMap.has(emailNorm)) {
      return studentRealClassMap.get(emailNorm)!;
    }
    const raw = (sub.studentClass || '').trim();
    if (raw && (raw.toUpperCase() !== '10A1' || hasClass10A1)) {
      return raw;
    }
    return '';
  }, [studentRealClassMap, hasClass10A1]);

  // Question distribution by 7 Chapters
  const chapterStats = useMemo(() => {
    const counts: Record<string, number> = {};
    CHEMISTRY_10_CURRICULUM.forEach(c => { counts[c.id] = 0; });
    questions.forEach(q => {
      const norm = normalizeChapterId(q.chapterId);
      if (norm && counts[norm] !== undefined) counts[norm]++;
    });
    const maxCount = Math.max(1, ...Object.values(counts));
    return CHEMISTRY_10_CURRICULUM.map((c, idx) => ({
      id: c.id,
      short: `C${idx + 1}`,
      name: c.name,
      count: counts[c.id] || 0,
      pct: Math.round(((counts[c.id] || 0) / maxCount) * 100)
    }));
  }, [questions]);

  // Cognitive levels
  const totalQ = questions.length || 1;
  const nbCount = questions.filter(q => q.level === 'nhan_biet' || (q.level as any) === 'NHAN_BIET' || (q.level as any) === 'EASY' || (q.level as any) === '1').length;
  const thCount = questions.filter(q => q.level === 'thong_hieu' || (q.level as any) === 'THONG_HIEU' || (q.level as any) === 'MEDIUM' || (q.level as any) === '2').length;
  const vdCount = questions.filter(q => q.level === 'van_dung' || (q.level as any) === 'VAN_DUNG' || (q.level as any) === 'HARD' || (q.level as any) === '3').length;
  const vdcCount = questions.filter(q => q.level === 'van_dung_cao' || (q.level as any) === 'VAN_DUNG_CAO' || (q.level as any) === 'EXPERT' || (q.level as any) === '4').length;
  const nbPct = questions.length > 0 ? Math.round((nbCount / totalQ) * 100) : 0;
  const thPct = questions.length > 0 ? Math.round((thCount / totalQ) * 100) : 0;
  const vdPct = questions.length > 0 ? Math.round((vdCount / totalQ) * 100) : 0;
  const vdcPct = questions.length > 0 ? Math.round((vdcCount / totalQ) * 100) : 0;

  // Weak topics
  const weakTopics = useMemo(() => {
    const wrongMap = new Map<string, number>();
    submissions.forEach(sub => {
      if (Array.isArray(sub.details)) {
        sub.details.forEach(d => {
          if (!d.isCorrect && d.questionId) {
            wrongMap.set(d.questionId, (wrongMap.get(d.questionId) || 0) + 1);
          }
        });
      }
    });
    return Array.from(wrongMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([qId, count]) => {
        const q = questions.find(item => item.id === qId);
        const failRate = totalSubmissions > 0 ? Math.round((count / totalSubmissions) * 100) : 0;
        return {
          id: qId,
          topic: q?.content ? (q.content.length > 85 ? q.content.slice(0, 85) + '…' : q.content) : `Câu hỏi #${qId.slice(0, 6)}`,
          chapter: q?.chapterId ? `Chương ${q.chapterId.replace(/\D/g, '') || q.chapterId}` : 'Chưa phân chương',
          failRate,
          count,
          suggestion: q?.explanation || 'Cần củng cố lại lý thuyết trọng tâm của câu hỏi này.'
        };
      });
  }, [submissions, questions, totalSubmissions]);

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      {/* 1. COMPACT TOP GREETING & SYNC BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white rounded-2xl border border-amber-200/80 px-4 sm:px-6 py-4 shadow-xs">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-50 border border-amber-200 text-xs font-bold text-red-700">
              🏮 Xuân Đinh Mùi 2027
            </span>
            {loading ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-600" />
                Đang đồng bộ Firestore...
              </span>
            ) : failedSources.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                <AlertTriangle className="w-3.5 h-3.5" />
                Lỗi: {failedSources.join(', ')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Đồng bộ {loadDurationMs ?? 0} ms</span>
                {lastSyncedAt && <span className="text-slate-400 hidden sm:inline">• {lastSyncedAt}</span>}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1.5 truncate">
            {greetingText}, {user?.displayName || 'Thầy/Cô'}!
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            onClick={() => loadData(true)}
            disabled={loading || refreshing}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              failedSources.length > 0
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-amber-50 hover:bg-amber-100 text-red-800 border border-amber-200'
            } disabled:opacity-50`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{failedSources.length > 0 ? 'Thử lại' : 'Làm mới'}</span>
          </button>
          <button
            onClick={() => onNavigate('assignments_manager')}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <GraduationCap className="w-4 h-4" />
            <span>Giao bài mới</span>
          </button>
        </div>
      </div>

      {/* 2. MODERN BENTO HERO GRID (8 cols Analytics Hub + 4 cols Tết Quick Command) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left 8 cols: KPI Strip + 7-Chapter Bank Coverage */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-amber-200/80 shadow-xs overflow-hidden flex flex-col justify-between">
          <div className="h-1.5 w-full bg-gradient-to-r from-red-600 via-amber-400 to-red-600" />
          <div className="p-5 sm:p-6 space-y-6">
            {/* 4 Clean Interactive Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onNavigate('question_bank')}
                className="p-3.5 rounded-2xl bg-red-50/50 hover:bg-red-50 border border-red-100 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <BookOpen className="w-5 h-5 text-red-600" />
                  <ChevronRight className="w-4 h-4 text-red-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">{loading ? '—' : questions.length}</div>
                <div className="text-xs font-bold text-slate-600 mt-0.5">Câu hỏi</div>
                <div className="text-[11px] font-semibold text-emerald-700 mt-1">{approvedCount} đã duyệt</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('exam_manager')}
                className="p-3.5 rounded-2xl bg-amber-50/60 hover:bg-amber-50 border border-amber-200/70 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <FileText className="w-5 h-5 text-amber-600" />
                  <ChevronRight className="w-4 h-4 text-amber-500 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">{loading ? '—' : sets.length}</div>
                <div className="text-xs font-bold text-slate-600 mt-0.5">Bộ đề thi</div>
                <div className="text-[11px] font-semibold text-amber-700 mt-1">{activeAssignments.length} đang mở</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('classes_manager')}
                className="p-3.5 rounded-2xl bg-emerald-50/60 hover:bg-emerald-50 border border-emerald-200/70 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <Users className="w-5 h-5 text-emerald-600" />
                  <ChevronRight className="w-4 h-4 text-emerald-500 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">{loading ? '—' : totalStudents}</div>
                <div className="text-xs font-bold text-slate-600 mt-0.5">Học sinh</div>
                <div className="text-[11px] font-semibold text-emerald-700 mt-1">{classes.length} lớp học</div>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('assignments_manager')}
                className="p-3.5 rounded-2xl bg-rose-50/50 hover:bg-rose-50 border border-rose-200/70 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <Award className="w-5 h-5 text-rose-600" />
                  <ChevronRight className="w-4 h-4 text-rose-400 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                  {loading ? '—' : avgScore}
                  <span className="text-xs font-bold text-slate-400">/10</span>
                </div>
                <div className="text-xs font-bold text-slate-600 mt-0.5">Điểm TB</div>
                <div className="text-[11px] font-semibold text-rose-700 mt-1">Đạt {passRate}% • {totalSubmissions} bài</div>
              </button>
            </div>

            {/* Interactive 7-Chapter Question Bank Coverage */}
            <div className="pt-4 border-t border-amber-100">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                  <Layers className="w-4 h-4 text-red-600" />
                  <span>Phân bổ ngân hàng theo 7 Chương Hóa 10</span>
                </div>
                <button
                  onClick={() => onNavigate('question_bank')}
                  className="text-xs font-bold text-red-700 hover:underline cursor-pointer"
                >
                  Xem tất cả →
                </button>
              </div>
              <div className="grid grid-cols-7 gap-2 items-end">
                {chapterStats.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    title={`${ch.name}: ${ch.count} câu hỏi`}
                    onClick={() => onNavigate('question_bank', { initialChapterId: ch.id })}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer"
                  >
                    <span className="text-[11px] font-extrabold text-slate-700 group-hover:text-red-700">
                      {ch.count}
                    </span>
                    <div className="w-full h-16 bg-amber-50 rounded-xl flex items-end p-1 border border-amber-100 group-hover:border-red-300 transition-colors">
                      <div
                        className="w-full rounded-lg bg-gradient-to-t from-red-600 to-amber-400 transition-all"
                        style={{ height: `${Math.max(14, ch.pct)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 group-hover:text-red-700">
                      {ch.short}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 cols: Festive Tết 2027 Quick Command Bento */}
        <div className="xl:col-span-4 bg-gradient-to-br from-red-700 via-rose-700 to-amber-600 rounded-2xl p-5 sm:p-6 text-white shadow-md flex flex-col justify-between border border-amber-300/30">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 border border-amber-200/40 text-[11px] font-bold text-amber-100">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Tác vụ nhanh LMS
              </span>
              <span className="text-2xl select-none">🧧</span>
            </div>
            <h2 className="text-lg font-black tracking-tight">Điều hành lớp học 1 chạm</h2>
            <p className="text-xs text-amber-50/90 mt-1">
              Tạo câu hỏi, soạn bộ đề, nạp file Word hoặc quản lý lớp nhanh chóng.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mt-5">
            {[
              { label: 'Thêm câu hỏi', sub: 'Soạn thủ công', icon: Plus, tab: 'add_question', primary: true },
              { label: 'Soạn bộ đề', sub: 'Từ 7 chương', icon: FolderPlus, tab: 'create_set', primary: false },
              { label: 'Nhập Word', sub: 'File .docx', icon: FileText, tab: 'word_import', primary: false },
              { label: 'Quản lý lớp', sub: `${classes.length} lớp học`, icon: Users, tab: 'classes_manager', primary: false },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.tab}
                  type="button"
                  onClick={() => onNavigate(act.tab)}
                  className={`p-3.5 rounded-xl text-left transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                    act.primary
                      ? 'bg-amber-300 hover:bg-amber-200 text-red-950 shadow-xs'
                      : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${act.primary ? 'text-red-800' : 'text-amber-200'}`} />
                  <div>
                    <div className="text-xs font-black leading-tight">{act.label}</div>
                    <div className={`text-[11px] mt-0.5 ${act.primary ? 'text-red-900/80' : 'text-amber-100/80'}`}>
                      {act.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. MAIN LMS WORKSPACE: Active Assignments + Live Submissions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Active Assignments (7 cols) */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-amber-200/80 p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-red-50 text-red-600">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Bài kiểm tra đang quản lý</h3>
                <p className="text-xs text-slate-500">{activeAssignments.length} bài đang mở • {assignments.length} tổng số bài giao</p>
              </div>
            </div>
            <button
              onClick={() => onNavigate('assignments_manager')}
              className="text-xs font-bold text-red-700 hover:text-red-800 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 transition-colors cursor-pointer shrink-0"
            >
              Xem tất cả →
            </button>
          </div>

          <div className="space-y-3 flex-1">
            {assignments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 bg-amber-50/40 rounded-2xl border border-dashed border-amber-200">
                Chưa có bài kiểm tra nào được giao. Bấm <strong>"Giao bài mới"</strong> ở trên để bắt đầu.
              </div>
            ) : (
              assignments.slice(0, 4).map((a) => {
                const subCount = submissions.filter(s => s.assignmentId === a.id).length;
                const isClosed = (a.status || '').toUpperCase() === 'ENDED' || (a.status || '').toUpperCase() === 'CLOSED';
                return (
                  <div
                    key={a.id}
                    className="p-4 rounded-2xl border border-slate-200/80 hover:border-amber-300 bg-slate-50/50 hover:bg-amber-50/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-800 border border-red-200">
                          {a.className}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${isClosed ? 'bg-slate-200 text-slate-600' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                          {isClosed ? 'Đã đóng' : 'Đang mở'}
                        </span>
                        <span className="text-xs font-semibold text-slate-600">
                          {subCount} bài nộp
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 truncate">{a.title}</h4>
                      <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {a.durationMinutes === 0 ? 'Tự do' : `${a.durationMinutes} phút`}
                        </span>
                        <span>Hạn: <strong className="text-rose-700">{a.endAt ? a.endAt.split('T')[0] : a.deadline}</strong></span>
                      </div>
                    </div>
                    <button
                      onClick={() => onNavigate('assignments_manager')}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors shrink-0 cursor-pointer"
                    >
                      Chi tiết
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Live Submissions Feed (5 cols) */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-amber-200/80 p-5 sm:p-6 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Nộp bài gần đây</h3>
                <p className="text-xs text-slate-500">Cập nhật tự động theo thời gian thực</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          </div>

          <div className="space-y-2.5 flex-1">
            {submissions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500 bg-slate-50/70 rounded-2xl border border-dashed border-slate-200">
                Chưa có học sinh nào nộp bài.
              </div>
            ) : (
              submissions.slice(0, 5).map((sub) => {
                const scoreVal = Number(sub.score || 0);
                const scoreClass =
                  scoreVal >= 8
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : scoreVal >= 5
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-rose-50 text-rose-800 border-rose-300';
                const initials = (sub.studentName || sub.studentEmail || 'HS').slice(0, 2).toUpperCase();
                const realClassName = resolveSubmissionClass(sub);
                return (
                  <div
                    key={sub.id}
                    className="p-3 rounded-xl border border-slate-200/70 hover:border-amber-200 bg-slate-50/50 flex items-center gap-3 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 to-amber-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {sub.studentName || sub.studentEmail}
                        </span>
                        {realClassName && (
                          <span
                            title={realClassName}
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-red-800 shrink-0 max-w-[110px] truncate"
                          >
                            {realClassName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 truncate">{sub.questionSetTitle || 'Bài luyện tập'}</p>
                    </div>
                    <div className={`px-2.5 py-1 rounded-lg border font-black text-sm shrink-0 ${scoreClass}`}>
                      {scoreVal.toFixed(1)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 4. BOTTOM ANALYTICS: Weak Topics + Stacked Cognitive Bar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Weak Topics (7 cols) */}
        <div className="xl:col-span-7 bg-white border border-amber-200/80 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-amber-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-500 text-white rounded-xl">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Câu hỏi học sinh hay sai nhất</h3>
                <p className="text-xs text-slate-500">Gợi ý kiến thức cần ôn tập bổ sung trên lớp</p>
              </div>
            </div>
          </div>

          {weakTopics.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
              Chưa có đủ dữ liệu bài làm để thống kê câu sai phổ biến.
            </div>
          ) : (
            <div className="space-y-3">
              {weakTopics.map((item) => (
                <div key={item.id} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                        {item.chapter}
                      </span>
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                        Sai {item.failRate}% ({item.count} lượt)
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 leading-snug">{item.topic}</p>
                  </div>
                  <button
                    onClick={() => onNavigate('question_bank')}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-200 text-xs font-bold text-red-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <span>Củng cố</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cognitive Level Distribution with Segmented Stacked Bar (5 cols) */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-amber-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-amber-100">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-red-600" />
                <h3 className="font-extrabold text-slate-900 text-base">Ma trận mức độ nhận thức</h3>
              </div>
              <span className="text-xs font-bold text-slate-500">{questions.length} câu</span>
            </div>

            {/* Segmented Stacked Progress Bar */}
            <div className="w-full h-4 rounded-full bg-slate-100 overflow-hidden flex mb-5">
              {nbPct > 0 && <div className="bg-emerald-500 h-full" style={{ width: `${nbPct}%` }} title={`Nhận biết: ${nbPct}%`} />}
              {thPct > 0 && <div className="bg-amber-400 h-full" style={{ width: `${thPct}%` }} title={`Thông hiểu: ${thPct}%`} />}
              {vdPct > 0 && <div className="bg-orange-500 h-full" style={{ width: `${vdPct}%` }} title={`Vận dụng: ${vdPct}%`} />}
              {vdcPct > 0 && <div className="bg-red-600 h-full" style={{ width: `${vdcPct}%` }} title={`Vận dụng cao: ${vdcPct}%`} />}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Nhận biết', pct: nbPct, count: nbCount, dot: 'bg-emerald-500' },
                { label: 'Thông hiểu', pct: thPct, count: thCount, dot: 'bg-amber-400' },
                { label: 'Vận dụng', pct: vdPct, count: vdCount, dot: 'bg-orange-500' },
                { label: 'Vận dụng cao', pct: vdcPct, count: vdcCount, dot: 'bg-red-600' },
              ].map((lvl) => (
                <div key={lvl.label} className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/70">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <span className={`w-2.5 h-2.5 rounded-full ${lvl.dot}`} />
                    <span>{lvl.label}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-lg font-black text-slate-900">{lvl.pct}%</span>
                    <span className="text-xs font-semibold text-slate-500">{lvl.count} câu</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigate('question_bank')}
            className="mt-5 w-full py-2.5 bg-amber-50 hover:bg-amber-100 text-red-800 rounded-xl text-xs font-bold border border-amber-200 transition-colors cursor-pointer"
          >
            Mở Ngân hàng câu hỏi →
          </button>
        </div>
      </div>
    </div>
  );
};
