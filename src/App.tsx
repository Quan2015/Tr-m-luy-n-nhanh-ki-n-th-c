import { useEffect, useState } from 'react';
import { AuthModal, AuthModalMode } from './components/auth/AuthModal';
import { LevelUpModal } from './components/gamification/LevelUpModal';
import { ToastContainer } from './components/ui/ToastContainer';
import { PracticeRunner } from './features/practice/PracticeRunner';
import { PracticeSetupModal } from './features/practice/PracticeSetupModal';
import { PracticeSummaryView } from './features/practice/PracticeSummaryView';
import { useAppStore } from './hooks/useAppStore';
import { AppLayout } from './layouts/AppLayout';
import { AchievementsPage } from './pages/AchievementsPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { LibraryPage } from './pages/LibraryPage';
import { ProfilePage } from './pages/ProfilePage';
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
import { selectQuestionsForSession } from './utils/practiceEngine';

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

  // Auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');

  // Practice setup modal state
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [setupInitialTopicId, setSetupInitialTopicId] = useState<string | undefined>(undefined);
  const [setupInitialMode, setSetupInitialMode] = useState<PracticeMode>('normal');

  // Active quiz & summary state
  const [activePractice, setActivePractice] = useState<ActivePracticeState | null>(null);
  const [completedSession, setCompletedSession] = useState<PracticeSessionRecord | null>(null);

  // Clear session / topic context whenever the active account changes so data never leaks across accounts
  const activeAccountUid = store.authUser?.uid ?? null;
  useEffect(() => {
    setActivePractice(null);
    setCompletedSession(null);
    setSetupModalOpen(false);
    setSelectedTopicId((prevTopicId) => {
      if (data.topics.some((t) => t.id === prevTopicId)) return prevTopicId;
      return data.topics[0]?.id ?? '';
    });
    setCurrentView((prev) => (prev === 'practice' || prev === 'questions' ? 'library' : prev));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAccountUid]);

  // Keep selectedTopicId synced after cloud data finishes hydrating for the active account
  useEffect(() => {
    if (selectedTopicId && !data.topics.some((t) => t.id === selectedTopicId)) {
      setSelectedTopicId(data.topics[0]?.id ?? '');
    } else if (!selectedTopicId && data.topics.length > 0) {
      setSelectedTopicId(data.topics[0].id);
    }
  }, [data.topics, selectedTopicId]);

  const handleOpenAuth = (mode: AuthModalMode) => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };

  const handleNavigate = (view: AppView) => {
    store.refreshDailyQuestsIfNeeded();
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
    store.refreshDailyQuestsIfNeeded();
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

  const handleFinishSession = (
    rawRecord: PracticeSessionRecord,
    questionXpEarnedInSession: number,
    maxCombo: number
  ) => {
    const enrichedRecord = store.recordSessionCompleted(
      rawRecord,
      questionXpEarnedInSession,
      maxCombo
    );
    setActivePractice(null);
    setCompletedSession(enrichedRecord);
    setCurrentView('practice');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetryWrongIds = (topicId: string, wrongQuestionIds: string[]) => {
    if (wrongQuestionIds.length === 0) return;
    launchPracticeSession({
      topicId,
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
        data={data}
        authUser={store.authUser}
        cloudSyncStatus={store.cloudSyncStatus}
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenQuickPractice={() => handleOpenPracticeSetup(undefined, 'normal')}
        onOpenAuth={handleOpenAuth}
        onSignOut={() => void store.signOutUser()}
        isPracticing={isRunningQuiz}
      >
        {currentView === 'dashboard' && (
          <DashboardPage
            data={data}
            authUser={store.authUser}
            cloudSyncStatus={store.cloudSyncStatus}
            onNavigate={handleNavigate}
            onOpenTopicQuestions={handleOpenTopicQuestions}
            onStartPracticeSetup={handleOpenPracticeSetup}
            onUpdateProfile={store.updateProfile}
            onOpenAuth={handleOpenAuth}
            onResendVerification={() => void store.resendVerificationEmail()}
            onRecheckVerification={() => void store.recheckEmailVerification()}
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
            onRetryWrongQuestions={(ids) => handleRetryWrongIds(completedSession.topicId, ids)}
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

        {currentView === 'achievements' && <AchievementsPage data={data} />}

        {currentView === 'history' && (
          <HistoryPage
            data={data}
            onStartPracticeSetup={handleOpenPracticeSetup}
            onRetryWrongIds={handleRetryWrongIds}
          />
        )}

        {currentView === 'profile' && (
          <ProfilePage
            store={store}
            onNavigate={handleNavigate}
            onOpenAuth={handleOpenAuth}
          />
        )}

        {currentView === 'settings' && (
          <SettingsPage store={store} onOpenAuth={handleOpenAuth} />
        )}
      </AppLayout>

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={(message) => store.pushToast('success', message)}
      />

      <PracticeSetupModal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        data={data}
        initialTopicId={setupInitialTopicId}
        initialMode={setupInitialMode}
        onStartSession={launchPracticeSession}
      />

      <LevelUpModal event={store.levelUpEvent} onClose={store.dismissLevelUp} />

      <ToastContainer toasts={store.toasts} onDismiss={store.dismissToast} />
    </>
  );
}
