import React, { useState, useEffect, useRef } from 'react';
import { 
  Atom, 
  LayoutDashboard, 
  BookOpen, 
  GraduationCap, 
  Users, 
  PlusCircle, 
  History, 
  LogOut, 
  User as UserIcon, 
  Shield, 
  Menu, 
  X, 
  Bell,
  ChevronRight,
  Plus,
  RefreshCw,
  FolderPlus,
  FileText,
  FileCode
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { QuestionBankView } from './components/QuestionBankView';
import { AddQuestionView } from './components/AddQuestionView';
import { WordImportView } from './components/WordImportView';
import { JsonImportView } from './components/JsonImportView';
import { CreateSetView } from './components/CreateSetView';
import { ExamManagerView } from './components/ExamManagerView';
import { AssignmentsManager } from './components/AssignmentsManager';
import { ClassesManager } from './components/ClassesManager';
import { StudentHomeView } from './components/StudentHomeView';
import { StudentClassView } from './components/StudentClassView';
import { PracticeView } from './components/PracticeView';
import { StudentHistoryView } from './components/StudentHistoryView';
import { TetDecorations } from './components/TetDecorations';
import { Question, UserRole } from './types';

const MainLayout: React.FC = () => {
  const { user, loading, isStudent, isTeacher, isAdmin, logout } = useAuth();
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [showStudentPreviewNav, setShowStudentPreviewNav] = useState<boolean>(false);
  const mainContainerRef = useRef<HTMLElement>(null);
  
  // Parameter passing between screens
  const [activeSetId, setActiveSetId] = useState<string>('set-chuong1-basic');
  const [activeAssignmentId, setActiveAssignmentId] = useState<string | undefined>(undefined);
  const [activeChapterId, setActiveChapterId] = useState<string | undefined>(undefined);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [preselectedQuestionIds, setPreselectedQuestionIds] = useState<string[]>([]);
  const [preselectedClassId, setPreselectedClassId] = useState<string | undefined>(undefined);
  const [bankChapterId, setBankChapterId] = useState<string | undefined>(undefined);
  const [preselectedChapterId, setPreselectedChapterId] = useState<string | undefined>(undefined);
  const [selectedOpenSetId, setSelectedOpenSetId] = useState<string | undefined>(undefined);
  const [jsonImportMode, setJsonImportMode] = useState<'bank' | 'exam'>('bank');

  // Automatically scroll main container to top whenever tab changes
  useEffect(() => {
    if (mainContainerRef.current) {
      mainContainerRef.current.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  }, [currentTab]);

  // Automatically redirect based on role when user authenticates
  useEffect(() => {
    if (user) {
      if (user.role === 'admin' || user.role === 'teacher') {
        if (['student_home', 'student_class', 'practice_view', 'student_history'].includes(currentTab) && currentTab !== 'practice_view') {
          // Keep current if intentional, or set to dashboard
        }
      } else {
        // Strict guard: student must only access student tabs
        if (!['student_home', 'exam_manager', 'student_class', 'practice_view', 'student_history'].includes(currentTab)) {
          setCurrentTab('student_home');
        }
      }
    }
  }, [user?.uid, user?.role, currentTab]);

  // Loading state while checking authentication
  if (loading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#FFFBF5] ambient-glow text-slate-800 font-sans">
        <TetDecorations />
        <div className="flex flex-col items-center gap-5 p-8 bg-white/95 backdrop-blur-md rounded-3xl border border-amber-200/90 shadow-xl shadow-red-500/10 max-w-xs w-full text-center relative z-10">
          <div className="relative">
            <div className="w-16 h-16 bg-gradient-to-tr from-red-600 via-rose-600 to-amber-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-red-500/30 animate-pulse-subtle">
              <Atom className="w-9 h-9 animate-spin text-amber-100" style={{ animationDuration: '4s' }} />
            </div>
            <div className="absolute -inset-1 bg-amber-400/25 rounded-2xl blur-md -z-10 animate-pulse" />
          </div>
          <div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 mb-2 rounded-full bg-red-50 border border-amber-200 text-[10px] font-bold text-red-700">
              🏮 Xuân Đinh Mùi 2027
            </div>
            <h3 className="text-xl font-extrabold tracking-tight text-slate-900 flex items-center justify-center gap-1.5">
              <span>CHEM10</span>
              <span className="bg-gradient-to-r from-red-600 to-amber-600 bg-clip-text text-transparent">AI PRO</span>
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1.5 flex items-center gap-2 justify-center">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-red-600" />
              <span>Đang đồng bộ dữ liệu...</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // If unauthenticated, display dedicated full-page LoginView
  if (!user) {
    return <LoginView />;
  }

  const handleNavigate = (tab: string, param?: any) => {
    // Strict RBAC Navigation Guard
    if (!isTeacher && !['student_home', 'exam_manager', 'student_class', 'practice_view', 'student_history'].includes(tab)) {
      setCurrentTab('student_home');
      setIsMobileMenuOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (tab === 'question_bank') {
      setBankChapterId(param?.initialChapterId || undefined);
    }
    if (tab === 'add_question') {
      setEditingQuestion(param?.editQuestion || null);
      setPreselectedChapterId(param?.preselectedChapterId || undefined);
    }
    if (tab === 'create_set') {
      setPreselectedQuestionIds(param?.preselectedIds || []);
    }
    if (tab === 'assignments_manager') {
      setPreselectedClassId(param?.classId || undefined);
      setSelectedOpenSetId(param?.openSetId || undefined);
    }
    if (tab === 'json_import') {
      setJsonImportMode(param?.mode || 'bank');
      if (param?.initialChapterId) setBankChapterId(param.initialChapterId);
    }
    setCurrentTab(tab);
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPractice = (setId: string, assignmentId?: string, chapterId?: string) => {
    setActiveSetId(setId);
    setActiveAssignmentId(assignmentId);
    setActiveChapterId(chapterId);
    setCurrentTab('practice_view');
    setIsMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // DISTRACTION-FREE FOCUS MODE FOR EXAMS / PRACTICE
  if (currentTab === 'practice_view') {
    return (
      <div className="w-full min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased flex flex-col">
        <ErrorBoundary>
          <PracticeView
            setId={activeSetId}
            assignmentId={activeAssignmentId}
            chapterId={activeChapterId}
            onFinish={() => {
              setCurrentTab('student_history');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onExit={() => {
              setCurrentTab(isTeacher ? 'exam_manager' : 'student_home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </ErrorBoundary>
      </div>
    );
  }

  const getPageTitle = () => {
    switch (currentTab) {
      case 'dashboard': return isAdmin ? 'Admin Dashboard - Tổng quan Hệ thống' : 'Bảng điều khiển Giảng dạy';
      case 'question_bank': return 'Ngân hàng câu hỏi';
      case 'exam_manager': return 'Kho Đề thi & Khảo thí';
      case 'add_question': return editingQuestion ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới';
      case 'word_import': return 'Nạp câu hỏi vào Ngân hàng từ File Word (.docx)';
      case 'json_import': return 'Nạp Dữ liệu qua File JSON (Ngân hàng / Đề thi)';
      case 'create_set': return 'Soạn & Tạo Đề thi mới';
      case 'assignments_manager': return 'Quản lý Giao bài & Giám sát Kiểm tra';
      case 'classes_manager': return 'Quản lý Lớp học';
      case 'student_home': return 'Góc Học Sinh Luyện Tập';
      case 'student_class': return 'Lớp học của tôi';
      case 'practice_view': return 'Phòng Làm Bài Thi';
      case 'student_history': return 'Lịch Sử & Tiến Độ Học Tập';
      default: return 'Trang chủ';
    }
  };

  return (
    <div className="flex min-h-dvh lg:h-screen w-full lg:overflow-hidden bg-[#FFFBF5] ambient-glow font-sans text-slate-800 relative">
      <TetDecorations />
      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div 
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/45 lg:hidden"
        />
      )}

      {/* Festive LMS Aside Sidebar (Tết 2027) */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 lg:z-20 ${isTeacher ? 'w-[82vw] max-w-72 lg:w-72' : 'w-[80vw] max-w-64 lg:w-64'} bg-white flex flex-col text-slate-700 border-r border-amber-200/80 shadow-md lg:shadow-xs transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-4 flex items-center justify-between border-b border-amber-100 bg-gradient-to-r from-red-50/80 via-amber-50/50 to-transparent">
          <div 
            onClick={() => handleNavigate(isStudent ? 'student_home' : 'dashboard')}
            className="flex items-center gap-3.5 cursor-pointer select-none group"
          >
            <div className="w-11 h-11 bg-gradient-to-tr from-red-600 via-rose-600 to-amber-500 rounded-2xl flex items-center justify-center font-bold text-white text-xl shadow-md shadow-red-500/25 group-hover:scale-105 group-hover:shadow-red-500/40 transition-all">
              <Atom className="w-6 h-6 text-amber-100" />
            </div>
            <div>
              <h1 className="text-slate-900 font-black leading-tight tracking-tight flex items-center gap-1.5 text-lg">
                <span>CHEM10</span>
                <span className="bg-gradient-to-r from-red-600 to-amber-600 bg-clip-text text-transparent">LMS</span>
              </h1>
              <p className="text-[11px] text-red-700/85 uppercase tracking-wider font-bold">🏮 Xuân Đinh Mùi 2027</p>
            </div>
          </div>

          <button 
            onClick={() => setIsMobileMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-amber-50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 px-3.5 py-4 space-y-1.5 overflow-y-auto">
          {/* Teacher & Admin LMS Navigation */}
          {isTeacher && (
            <>
              <div className="px-3 pt-1 pb-1.5 text-[11px] font-extrabold text-red-700/75 uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-red-600" />
                <span>{isAdmin ? 'Tổng quan Quản trị' : 'Tổng quan Giảng dạy'}</span>
              </div>

              <button
                onClick={() => handleNavigate('dashboard')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  currentTab === 'dashboard'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-700 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${currentTab === 'dashboard' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <LayoutDashboard className="w-4 h-4" />
                </div>
                <span>{isAdmin ? 'Admin Dashboard' : 'Bảng điều khiển'}</span>
              </button>

              {/* LMS Group: Lớp học & Giao bài */}
              <div className="px-3 pt-4 pb-1.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-amber-600" />
                <span>Lớp học & Giao bài</span>
              </div>

              <button
                onClick={() => handleNavigate('classes_manager')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  currentTab === 'classes_manager'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-700 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${currentTab === 'classes_manager' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <Users className="w-4 h-4" />
                </div>
                <span>Quản lý lớp học</span>
              </button>

              <button
                onClick={() => handleNavigate('assignments_manager')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  currentTab === 'assignments_manager'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-700 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${currentTab === 'assignments_manager' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span>Quản lý giao bài</span>
              </button>

              {/* LMS Group: Học liệu & Khảo thí */}
              <div className="px-3 pt-4 pb-1.5 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-red-600" />
                <span>Học liệu & Đề thi</span>
              </div>

              <button
                onClick={() => handleNavigate('question_bank')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  currentTab === 'question_bank'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-700 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${currentTab === 'question_bank' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <BookOpen className="w-4 h-4" />
                </div>
                <span>Ngân hàng câu hỏi</span>
              </button>

              <button
                onClick={() => handleNavigate('exam_manager')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  currentTab === 'exam_manager'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-700 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${currentTab === 'exam_manager' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <FileText className="w-4 h-4" />
                </div>
                <span className="flex-1 text-left">Kho Đề thi</span>
              </button>

              <button
                onClick={() => handleNavigate('create_set')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                  currentTab === 'create_set'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-700 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg ${currentTab === 'create_set' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <FolderPlus className="w-4 h-4" />
                </div>
                <span className="flex-1 text-left">Soạn bộ đề mới</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  onClick={() => handleNavigate('word_import')}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    currentTab === 'word_import'
                      ? 'bg-red-600 text-white border-red-600 shadow-xs'
                      : 'bg-amber-50/60 text-slate-700 border-amber-200/70 hover:bg-amber-100/70'
                  }`}
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Nạp Word</span>
                </button>
                <button
                  onClick={() => handleNavigate('json_import', { mode: 'bank' })}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    currentTab === 'json_import'
                      ? 'bg-red-600 text-white border-red-600 shadow-xs'
                      : 'bg-amber-50/60 text-slate-700 border-amber-200/70 hover:bg-amber-100/70'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5 shrink-0" />
                  <span>Nạp JSON</span>
                </button>
              </div>

              {/* Collapsible Student Preview Section for Teachers */}
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => setShowStudentPreviewNav(prev => !prev)}
                  className="w-full px-3 py-2 rounded-xl text-[11px] font-extrabold text-amber-800 bg-amber-50/70 hover:bg-amber-100/80 border border-amber-200/70 uppercase tracking-wider flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-red-600" />
                    Xem như Học sinh
                  </span>
                  <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showStudentPreviewNav ? 'rotate-90' : ''}`} />
                </button>
              </div>
            </>
          )}

          {/* Student Portal Navigation (Always visible for students; collapsible preview for teachers) */}
          {(!isTeacher || showStudentPreviewNav) && (
            <div className="space-y-1.5 pt-1">
              {!isTeacher && (
                <div className="px-3 pt-2 pb-1.5 text-[11px] font-extrabold text-amber-700/80 uppercase tracking-wider flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-red-600" />
                  <span>Học sinh Luyện tập</span>
                </div>
              )}

              <button
                onClick={() => handleNavigate('student_home')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  currentTab === 'student_home'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-600 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 ${currentTab === 'student_home' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="whitespace-nowrap truncate">Góc học sinh</span>
              </button>

              {!isTeacher && (
                <button
                  onClick={() => handleNavigate('exam_manager')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    currentTab === 'exam_manager'
                      ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                      : 'text-slate-600 hover:bg-amber-50/70 hover:text-slate-900'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg shrink-0 ${currentTab === 'exam_manager' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                    <FileText className="w-4 h-4" />
                  </div>
                  <span className="flex-1 text-left whitespace-nowrap truncate">Kho Đề thi thử</span>
                  <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded-md font-bold shrink-0">THI THỬ</span>
                </button>
              )}

              <button
                onClick={() => handleNavigate('student_class')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  currentTab === 'student_class'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-600 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 ${currentTab === 'student_class' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="whitespace-nowrap truncate leading-snug">Lớp học của tôi</div>
                  {user?.classId && (
                    <div
                      title={user.classId}
                      className="text-[11px] font-bold text-red-700/85 truncate leading-tight mt-0.5"
                    >
                      {user.classId}
                    </div>
                  )}
                </div>
              </button>

              <button
                onClick={() => handleNavigate('student_history')}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                  currentTab === 'student_history'
                    ? 'bg-gradient-to-r from-red-50 to-amber-50 text-red-800 border border-amber-300/90 shadow-xs font-bold'
                    : 'text-slate-600 hover:bg-amber-50/70 hover:text-slate-900'
                }`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 ${currentTab === 'student_history' ? 'bg-red-600 text-white shadow-xs' : 'bg-slate-100 text-slate-500'}`}>
                  <History className="w-4 h-4" />
                </div>
                <span className="whitespace-nowrap truncate">Lịch sử & Tiến độ</span>
              </button>
            </div>
          )}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-amber-100 bg-amber-50/50">
          <div className="flex items-center justify-between mb-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Trực tuyến</span>
            </span>
            <span className="text-[11px] font-extrabold text-red-700 uppercase px-2 py-0.5 bg-amber-100/90 rounded-md">
              {user.role === 'admin' ? 'Admin' : user.role === 'teacher' ? 'Giáo viên' : 'Học sinh'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-red-600 via-rose-600 to-amber-500 flex items-center justify-center font-bold text-white text-sm shrink-0 shadow-xs ring-2 ring-amber-100">
              {user.displayName ? user.displayName.slice(0, 2).toUpperCase() : 'ND'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">{user.displayName || user.email}</p>
              <p className="text-xs text-slate-500 font-medium truncate">{user.email}</p>
              {user.role === 'student' && user.classId && (
                <p className="text-xs text-red-700 font-bold truncate">Lớp: {user.classId}</p>
              )}
            </div>
            <button
              onClick={() => logout()}
              title="Đăng xuất"
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area — native window scroll on mobile for 60fps smoothness, inner scroll on lg+ */}
      <main
        ref={mainContainerRef}
        className={`flex-1 flex flex-col min-w-0 lg:overflow-y-auto bg-transparent pb-24 lg:pb-0 ${isTeacher ? 'teacher-lms-workspace' : ''}`}
      >
        {/* Compact Mobile / Spacious Desktop LMS Top Header Bar */}
        <header className="h-14 sm:h-[70px] bg-white border-b border-amber-200/80 px-3 sm:px-8 flex items-center justify-between gap-2 sticky top-0 z-30 shrink-0 shadow-[0_1px_3px_0_rgba(185,28,28,0.05)]">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Mở menu"
              className="p-2 text-slate-700 hover:text-red-700 lg:hidden rounded-xl hover:bg-amber-50 active:bg-amber-100 transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm sm:text-lg font-black text-slate-900 tracking-tight truncate">{getPageTitle()}</h2>
              <span className="hidden xl:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-red-50 to-amber-50 border border-amber-200/90 text-xs font-bold text-red-700 shrink-0">
                🌸 Xuân Đinh Mùi 2027
              </span>
            </div>
          </div>

          {/* Header Action Zone */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Status & User Info Pill */}
            <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 bg-white border border-amber-200/90 shadow-xs rounded-full text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-slate-800 truncate max-w-[160px]">{user.displayName}</span>
              <span
                title={user.role === 'student' && user.classId ? `Lớp ${user.classId}` : undefined}
                className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-50 text-red-700 uppercase max-w-[150px] truncate"
              >
                {user.role === 'admin' ? 'Admin' : user.role === 'teacher' ? 'Giáo viên' : `Lớp ${user.classId || 'Học sinh'}`}
              </span>
            </div>

            {isTeacher ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  onClick={() => handleNavigate('add_question')}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white text-xs sm:text-sm font-bold rounded-full shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Thêm câu hỏi</span>
                </button>
                <button
                  onClick={() => handleNavigate('assignments_manager')}
                  className="hidden sm:flex px-4 py-2 bg-red-950 hover:bg-red-900 text-amber-200 text-xs sm:text-sm font-bold rounded-full shadow-xs transition-colors items-center gap-1.5 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4 text-amber-400" />
                  <span>Giao bài</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => handleNavigate('student_home')}
                className="px-3 sm:px-4 py-1.5 sm:py-2 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white text-xs sm:text-sm font-bold rounded-full shadow-xs transition-colors cursor-pointer"
              >
                Ôn tập
              </button>
            )}

            <button
              onClick={() => logout()}
              title="Đăng xuất"
              className="p-2 sm:px-3.5 sm:py-2 border border-amber-200 hover:bg-red-50 hover:border-red-300 hover:text-red-600 text-slate-700 text-xs sm:text-sm font-bold rounded-full transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        {/* Content Canvas wrapped in ErrorBoundary with strict view authorization */}
        <div className="flex-1 p-3.5 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
          <ErrorBoundary>
            {/* Admin and Teacher restricted views */}
            {isTeacher && currentTab === 'dashboard' && <DashboardView onNavigate={handleNavigate} />}
            {isTeacher && currentTab === 'question_bank' && (
              <QuestionBankView onNavigate={handleNavigate} initialChapterId={bankChapterId} />
            )}
            {isTeacher && currentTab === 'add_question' && (
              <AddQuestionView 
                onNavigate={handleNavigate} 
                editQuestion={editingQuestion} 
                preselectedChapterId={preselectedChapterId} 
              />
            )}
            {isTeacher && currentTab === 'word_import' && (
              <WordImportView 
                onNavigate={handleNavigate} 
                preselectedChapterId={preselectedChapterId || bankChapterId} 
              />
            )}
            {isTeacher && currentTab === 'json_import' && (
              <JsonImportView 
                onNavigate={handleNavigate} 
                initialMode={jsonImportMode}
                initialChapterId={preselectedChapterId || bankChapterId} 
              />
            )}
            {isTeacher && currentTab === 'exam_manager' && (
              <ExamManagerView onNavigate={handleNavigate} onStartPractice={handleStartPractice} />
            )}
            {isTeacher && currentTab === 'create_set' && (
              <CreateSetView onNavigate={handleNavigate} preselectedIds={preselectedQuestionIds} />
            )}
            {isTeacher && currentTab === 'assignments_manager' && (
              <AssignmentsManager 
                onNavigate={handleNavigate} 
                initialClassId={preselectedClassId} 
                openSetId={selectedOpenSetId} 
              />
            )}
            {isTeacher && currentTab === 'classes_manager' && <ClassesManager onNavigate={handleNavigate} />}
            
            {/* Student accessible views */}
            {currentTab === 'student_home' && (
              <StudentHomeView onStartPractice={handleStartPractice} onNavigate={handleNavigate} />
            )}
            {currentTab === 'exam_manager' && !isTeacher && (
              <ExamManagerView onNavigate={handleNavigate} onStartPractice={handleStartPractice} />
            )}
            {currentTab === 'student_class' && (
              <StudentClassView onStartPractice={handleStartPractice} onNavigate={handleNavigate} />
            )}
            {currentTab === 'practice_view' && (
              <PracticeView
                setId={activeSetId}
                assignmentId={activeAssignmentId}
                chapterId={activeChapterId}
                onFinish={() => setCurrentTab('student_history')}
                onExit={() => setCurrentTab('student_home')}
              />
            )}
            {currentTab === 'student_history' && <StudentHistoryView onNavigate={handleNavigate} />}

            {/* Fallback guard if non-teacher somehow lands on an admin tab */}
            {!isTeacher && !['student_home', 'exam_manager', 'student_class', 'practice_view', 'student_history'].includes(currentTab) && (
              <StudentHomeView onStartPractice={handleStartPractice} onNavigate={handleNavigate} />
            )}
          </ErrorBoundary>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar — Solid white (zero blur lag), supports BOTH Teacher LMS & Student */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-amber-200/90 px-1.5 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-[0_-2px_10px_rgba(185,28,28,0.06)]"
      >
        {isTeacher ? (
          <>
            {[
              { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
              { id: 'classes_manager', label: 'Lớp học', icon: Users },
              { id: 'assignments_manager', label: 'Giao bài', icon: GraduationCap },
              { id: 'question_bank', label: 'Câu hỏi', icon: BookOpen },
            ].map(item => {
              const Icon = item.icon;
              const active = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavigate(item.id)}
                  className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                    active ? 'text-red-700 bg-red-50' : 'text-slate-500 active:bg-amber-50'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'text-red-600' : 'text-slate-400'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-500 active:bg-amber-50 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5 text-slate-400" />
              <span>Thêm</span>
            </button>
          </>
        ) : (
          [
            { id: 'student_home', label: 'Ôn tập', icon: BookOpen },
            { id: 'exam_manager', label: 'Thi thử', icon: FileText },
            { id: 'student_class', label: 'Lớp học', icon: GraduationCap },
            { id: 'student_history', label: 'Lịch sử', icon: History },
          ].map(item => {
            const Icon = item.icon;
            const active = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  active ? 'text-red-700 bg-red-50' : 'text-slate-500 active:bg-amber-50'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-red-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })
        )}
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainLayout />
      </AuthProvider>
    </ErrorBoundary>
  );
}
