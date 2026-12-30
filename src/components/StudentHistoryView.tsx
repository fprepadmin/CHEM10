import React, { useState, useEffect, useMemo } from 'react';
import { 
  Award, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  ChevronRight, 
  BookOpen, 
  AlertCircle, 
  Eye, 
  X, 
  HelpCircle, 
  Check,
  BarChart2,
  FileText,
  Sparkles,
  Layers,
  Send,
  UserCheck
} from 'lucide-react';
import { submissionService, questionService } from '../services/dbService';
import { useAuth } from '../context/AuthContext';
import { Submission, Question } from '../types';
import { formatStudentAnswer, formatCorrectAnswer, isAnswerFilled } from '../utils/answerFormatting';
import { SubmissionDetailReview } from './SubmissionDetailReview';
import { analyzeStudentCompetency } from '../utils/competencyAnalyzer';
import { StudentCompetencyReport } from './StudentCompetencyReport';

interface StudentHistoryViewProps {
  onNavigate: (tab: string, param?: any) => void;
}

export const StudentHistoryView: React.FC<StudentHistoryViewProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | 'ASSIGNMENTS' | 'PRACTICE' | 'COMPETENCY'>('ALL');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const results = await Promise.allSettled([
          user?.email ? submissionService.getSubmissionsByStudent(user.email) : Promise.resolve([]),
          questionService.getQuestions()
        ]);
        setSubmissions(results[0].status === 'fulfilled' ? results[0].value : []);
        setQuestions(results[1].status === 'fulfilled' ? results[1].value : []);
      } catch (err) {
        console.error("Error loading history:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  // Compute pedagogical competency analysis
  const competencyAnalysis = useMemo(() => {
    return analyzeStudentCompetency(submissions, questions);
  }, [submissions, questions]);

  // Filtered submissions list
  const filteredSubmissions = useMemo(() => {
    if (activeTab === 'ASSIGNMENTS') {
      return submissions.filter(s => s.assignmentId && s.assignmentId.trim() !== '');
    }
    if (activeTab === 'PRACTICE') {
      return submissions.filter(s => !s.assignmentId || s.assignmentId.trim() === '');
    }
    return submissions;
  }, [submissions, activeTab]);

  const assignmentCount = submissions.filter(s => s.assignmentId && s.assignmentId.trim() !== '').length;
  const practiceCount = submissions.length - assignmentCount;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Header Banner */}
      <div className="bg-white/95 backdrop-blur-md p-6 rounded-2xl border border-amber-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Lịch sử làm bài & Phân tích năng lực</h1>
          <p className="text-xs text-slate-500 mt-1">
            Theo dõi chi tiết bài tập được giao, bài tự luyện theo chương và chẩn đoán năng lực Hóa học 10
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-3 bg-red-50 border border-amber-200 rounded-xl text-center">
            <div className="text-[10px] text-red-800 font-bold uppercase tracking-wider">Tổng bài đã nộp</div>
            <div className="text-xl font-black text-slate-900">{submissions.length}</div>
          </div>
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
            <div className="text-[10px] text-emerald-800 font-bold uppercase tracking-wider">Điểm trung bình</div>
            <div className="text-xl font-black text-slate-900">{competencyAnalysis.averageScore} / 10</div>
          </div>
        </div>
      </div>

      {/* 4 Tabs Filter Toolbar */}
      <div className="bg-white/95 backdrop-blur-md p-1.5 rounded-2xl border border-amber-200/80 shadow-xs flex items-center overflow-x-auto gap-1">
        <button
          onClick={() => setActiveTab('ALL')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            activeTab === 'ALL'
              ? 'bg-red-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Tất cả bài làm ({submissions.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('ASSIGNMENTS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            activeTab === 'ASSIGNMENTS'
              ? 'bg-red-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'
          }`}
        >
          <Send className="w-3.5 h-3.5 text-amber-400" />
          <span>Bài kiểm tra được giao ({assignmentCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('PRACTICE')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            activeTab === 'PRACTICE'
              ? 'bg-red-700 text-white shadow-xs'
              : 'text-slate-600 hover:bg-amber-50 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-emerald-400" />
          <span>Bài tự luyện theo chương ({practiceCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('COMPETENCY')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
            activeTab === 'COMPETENCY'
              ? 'bg-gradient-to-r from-red-600 to-amber-600 text-white shadow-md shadow-red-600/20'
              : 'text-red-700 bg-amber-50/80 hover:bg-amber-100'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Phân tích năng lực cá nhân hóa</span>
        </button>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200">
          Đang tải dữ liệu học tập...
        </div>
      ) : activeTab === 'COMPETENCY' ? (
        /* Tab 4: Pedagogical Competency Report */
        <StudentCompetencyReport
          analysis={competencyAnalysis}
          studentName={user?.displayName}
          studentEmail={user?.email}
          onNavigateToPractice={(chapterId) => onNavigate('practice', { chapterId })}
        />
      ) : submissions.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Chưa có bài thi nào được hoàn thành</h3>
          <p className="text-xs text-slate-500 mt-1 mb-4">Hãy bắt đầu ôn tập bài đầu tiên để ghi nhận điểm số nhé!</p>
          <button
            onClick={() => onNavigate('student_home')}
            className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-full text-xs font-bold shadow-md shadow-cyan-600/20 uppercase tracking-wide transition-all"
          >
            Đến Góc học sinh làm bài →
          </button>
        </div>
      ) : filteredSubmissions.length === 0 ? (
        <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
          Không có bài làm nào trong mục này.
        </div>
      ) : (
        /* List of Submissions */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {filteredSubmissions.map((sub, idx) => {
            const isAssignment = !!(sub.assignmentId && sub.assignmentId.trim() !== '');
            return (
              <div key={sub.id || idx} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-1.5">
                    <span className="font-bold text-slate-900 text-sm">{sub.questionSetTitle}</span>
                    
                    {isAssignment ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 text-cyan-800 border border-cyan-200 flex items-center gap-1">
                        <Send className="w-2.5 h-2.5" />
                        <span>Bài giáo viên giao</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                        <Layers className="w-2.5 h-2.5" />
                        <span>Bài tự luyện</span>
                      </span>
                    )}

                    {sub.attemptNumber && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        Lần {sub.attemptNumber}
                      </span>
                    )}
                    <span className="text-slate-400 text-[11px]">
                      • {new Date(sub.submittedAt).toLocaleDateString('vi-VN')} {new Date(sub.submittedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span>Số câu đúng: <strong className="text-slate-800 font-bold">{sub.correctCount} / {sub.totalQuestions}</strong></span>
                    <span>Thời gian làm: <strong className="text-slate-800">{Math.floor(sub.durationSeconds / 60)}p {sub.durationSeconds % 60}s</strong></span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Điểm số</span>
                    <div className={`text-2xl font-black ${
                      sub.score >= 8.0 ? 'text-emerald-600' : sub.score >= 5.0 ? 'text-cyan-600' : 'text-amber-600'
                    }`}>
                      {sub.score}
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedSubmission(sub)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-xs font-bold flex items-center gap-1.5 uppercase tracking-wide transition-all shadow-2xs"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Xem lại</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Submission Modal */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-slate-900">
                    {selectedSubmission.questionSetTitle}
                  </h3>
                  {selectedSubmission.assignmentId ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-50 text-cyan-800 border border-cyan-200">
                      Bài được giao
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Bài tự luyện
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-400">
                  Nộp lúc: {new Date(selectedSubmission.submittedAt).toLocaleString('vi-VN')}
                </span>
              </div>
              <button
                onClick={() => setSelectedSubmission(null)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs p-3 bg-slate-50 rounded-2xl">
              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Điểm số</span>
                <strong className="text-lg text-cyan-600 font-black">{selectedSubmission.score}/10</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Thời gian làm</span>
                <strong className="text-slate-800 font-bold">{Math.floor(selectedSubmission.durationSeconds / 60)}p {selectedSubmission.durationSeconds % 60}s</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] font-bold uppercase">Số câu đúng</span>
                <strong className="text-emerald-600 font-bold">{selectedSubmission.correctCount}/{selectedSubmission.totalQuestions}</strong>
              </div>
            </div>

            <div className="pt-2">
              <SubmissionDetailReview
                submission={selectedSubmission}
                isAnswerReviewAllowed={true}
                isSolutionVisible={true}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
