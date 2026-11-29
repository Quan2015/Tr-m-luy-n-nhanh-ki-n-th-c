import { useMemo, useState } from 'react';
import { ToastContainer } from './components/ui/ToastContainer';
import { PracticeRunner } from './features/practice/PracticeRunner';
import { PracticeSetupModal } from './features/practice/PracticeSetupModal';
import { PracticeSummaryView } from './features/practice/PracticeSummaryView';
import { useAppStore } from './hooks/useAppStore';
import { AppLayout } from './layouts/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { LibraryPage } from './pages/LibraryPage';
import { QuestionManagerPage } from './pages/QuestionManagerPage';
import { SettingsPage } from './pages/SettingsPage';
import { StatisticsPage } from './pages/StatisticsPage';
import {
  AppView,
  PracticeConfig,
  PracticeMode,
  PracticeSessionRecord,
  Question,
} from './types';
import {
  getQuestionMasteryStatus,
  selectQuestionsForSession,
} from './utils/practiceEngine';

interface ActivePracticeState {
  sessionKey: number;
  config: PracticeConfig;
  topicName: string;
  subjectName: string;
  questions: Question[];
  notice: string | null;
}

export default function App() {
  const store = useAppStore();
  const { data } = store;

  const [currentView, setCurrentView] = useState<AppView>('dashboard');
  const [selectedTopicId, setSelectedTopicId] = useState<string>(data.topics[0]?.id ?? '');

  // Practice setup modal state
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [setupInitialTopicId, setSetupInitialTopicId] = useState<string | undefined>(undefined);
  const [setupInitialMode, setSetupInitialMode] = useState<PracticeMode>('normal');

  // Active quiz & summary state
  const [activePractice, setActivePractice] = useState<ActivePracticeState | null>(null);
  const [completedSession, setCompletedSession] = useState<PracticeSessionRecord | null>(null);

  const needsReviewCount = useMemo(() => {
    let count = 0;
    for (const q of data.questions) {
      if (getQuestionMasteryStatus(data.questionStats[q.id]) === 'needs_review') {
        count += 1;
      }
    }
    return count;
  }, [data.questions, data.questionStats]);

  const handleNavigate = (view: AppView) => {
    setActivePractice(null);
    setCompletedSession(null);
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTopicQuestions = (topicId: string) => {
    setSelectedTopicId(topicId);
    setActivePractice(null);
    setCompletedSession(null);
    setCurrentView('questions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPracticeSetup = (topicId?: string, mode: PracticeMode = 'normal') => {
    if (data.topics.length === 0) {
      store.pushToast(
        'info',
        'Bạn chưa có chủ đề nào. Hãy tạo chủ đề trong Thư viện hoặc khôi phục bộ mẫu trong Cài đặt.'
      );
      setCurrentView('library');
      return;
    }
    setSetupInitialTopicId(topicId);
    setSetupInitialMode(mode);
    setSetupModalOpen(true);
  };

  const launchPracticeSession = (config: PracticeConfig) => {
    const topic = data.topics.find((t) => t.id === config.topicId);
    if (!topic) {
      store.pushToast('error', 'Không tìm thấy chủ đề để bắt đầu luyện tập.');
      return;
    }

    const topicQuestions = data.questions.filter((q) => q.topicId === topic.id);
    const selection = selectQuestionsForSession(topicQuestions, data.questionStats, config);

    if (selection.emptyReason || selection.questions.length === 0) {
      store.pushToast('info', selection.emptyReason ?? 'Không có câu hỏi phù hợp để luyện tập.');
      return;
    }

    const subjectName =
      data.subjects.find((s) => s.id === topic.subjectId)?.name ?? 'Môn học';

    setCompletedSession(null);
    setActivePractice({
      sessionKey: Date.now(),
      config,
      topicName: topic.name,
      subjectName,
      questions: selection.questions,
      notice: selection.notice,
    });
    setCurrentView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishSession = (record: PracticeSessionRecord) => {
    store.recordSessionCompleted(record);
    setActivePractice(null);
    setCompletedSession(record);
    setCurrentView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetryWrongFromSummary = (wrongQuestionIds: string[]) => {
    if (!completedSession || wrongQuestionIds.length === 0) return;
    launchPracticeSession({
      topicId: completedSession.topicId,
      mode: 'retry_wrong',
      questionCount: 'all',
      timeLimitSeconds: 0,
      customQuestionIds: wrongQuestionIds,
    });
  };

  const isRunningQuiz = currentView === 'practice' && activePractice !== null;

  return (
    <>
      <AppLayout
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenQuickPractice={() => handleOpenPracticeSetup(undefined, 'normal')}
        needsReviewCount={needsReviewCount}
        isPracticing={isRunningQuiz}
      >
        {currentView === 'dashboard' && (
          <DashboardPage
            data={data}
            onNavigate={handleNavigate}
            onOpenTopicQuestions={handleOpenTopicQuestions}
            onStartPracticeSetup={handleOpenPracticeSetup}
          />
        )}

        {currentView === 'library' && (
          <LibraryPage
            store={store}
            onOpenTopicQuestions={handleOpenTopicQuestions}
            onStartPracticeSetup={handleOpenPracticeSetup}
          />
        )}

        {currentView === 'questions' && (
          <QuestionManagerPage
            store={store}
            topicId={selectedTopicId}
            onSelectTopic={setSelectedTopicId}
            onBackToLibrary={() => handleNavigate('library')}
            onStartPracticeSetup={handleOpenPracticeSetup}
          />
        )}

        {currentView === 'practice' && activePractice && (
          <PracticeRunner
            key={activePractice.sessionKey}
            topicName={activePractice.topicName}
            subjectName={activePractice.subjectName}
            config={activePractice.config}
            questions={activePractice.questions}
            notice={activePractice.notice}
            onRecordAnswer={store.recordQuestionAnswer}
            onFinishSession={handleFinishSession}
            onExitSession={() => handleNavigate('dashboard')}
          />
        )}

        {currentView === 'practice' && !activePractice && completedSession && (
          <PracticeSummaryView
            record={completedSession}
            onRetryWrongQuestions={handleRetryWrongFromSummary}
            onPracticeTopicAgain={() =>
              handleOpenPracticeSetup(completedSession.topicId, 'normal')
            }
            onGoHome={() => handleNavigate('dashboard')}
          />
        )}

        {currentView === 'statistics' && (
          <StatisticsPage
            data={data}
            onStartPracticeSetup={handleOpenPracticeSetup}
          />
        )}

        {currentView === 'settings' && <SettingsPage store={store} />}
      </AppLayout>

      <PracticeSetupModal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        data={data}
        initialTopicId={setupInitialTopicId}
        initialMode={setupInitialMode}
        onStartSession={launchPracticeSession}
      />

      <ToastContainer toasts={store.toasts} onDismiss={store.dismissToast} />
    </>
  );
}
