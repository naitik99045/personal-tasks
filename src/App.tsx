import React, { useState, useEffect, useCallback } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { TaskProvider, useTasks } from './context/TaskContext';
import { ScoreHeader } from './components/ScoreHeader';
import { TimepieceDial } from './components/TimepieceDial';
import { SprintBanner } from './components/SprintBanner';
import { StartSprintModal } from './components/StartSprintModal';
import { SprintReportModal } from './components/SprintReportModal';
import { TaskCard } from './components/TaskCard';
import { CreateTaskModal } from './components/CreateTaskModal';
import { EndTaskModal } from './components/EndTaskModal';
import { ScoreHistoryModal } from './components/ScoreHistoryModal';
import { AuthModal } from './components/AuthModal';
import { MorningBriefingModal } from './components/MorningBriefingModal';
import { WidgetsModal } from './components/WidgetsModal';
import { Plus, Clock } from 'lucide-react';
import { initNotificationEngine } from './services/notifications';
import { checkWidgetLaunchIntent } from './services/widgetBridge';
import './styles/theme.css';

const MainScreen: React.FC = () => {
  const {
    tasks,
    profile,
    isSprintReportModalOpen,
    setIsSprintReportModalOpen,
    setTaskToEnd
  } = useTasks();

  const [activeTab, setActiveTab] = useState<'active' | 'completed' | 'missed'>('active');
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isStartSprintOpen, setIsStartSprintOpen] = useState(false);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);
  const [isWidgetsOpen, setIsWidgetsOpen] = useState(false);

  const handleWidgetIntent = useCallback(async () => {
    const intent = await checkWidgetLaunchIntent();
    if (intent.openModal === 'create_task') {
      setIsNewTaskOpen(true);
    } else if (intent.navigate === 'score') {
      setIsHistoryOpen(true);
    } else if (intent.navigate === 'active') {
      setActiveTab('active');
    } else if (intent.openTaskId) {
      const target = tasks.find(t => t.id === intent.openTaskId && t.status === 'active');
      if (target) {
        setTaskToEnd(target);
      } else {
        setActiveTab('active');
      }
    }
  }, [tasks, setTaskToEnd]);

  useEffect(() => {
    initNotificationEngine();
    handleWidgetIntent();

    if (Capacitor.isNativePlatform()) {
      const listenerPromise = CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          handleWidgetIntent();
        }
      });
      return () => {
        listenerPromise.then(l => l.remove());
      };
    }
  }, [handleWidgetIntent]);

  const activeTasks = tasks.filter(t => t.status === 'active');
  const completedTasks = tasks.filter(t => t.status === 'completed');
  const missedTasks = tasks.filter(t => t.status === 'missed');

  const filteredTasks =
    activeTab === 'active'
      ? activeTasks
      : activeTab === 'completed'
      ? completedTasks
      : missedTasks;

  return (
    <div className="app-shell">
      <ScoreHeader
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenBriefing={() => setIsBriefingOpen(true)}
        onOpenWidgets={() => setIsWidgetsOpen(true)}
      />

      {/* Main Content Flow (4px Grid, 16px Rhythms) */}
      <div
        style={{
          flex: 1,
          padding: '8px 16px 88px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px'
        }}
      >
        <TimepieceDial
          score={profile.score}
          activeCount={activeTasks.length}
          completedCount={profile.tasksCompleted}
          missedCount={profile.tasksMissed}
          onOpenScore={() => setIsHistoryOpen(true)}
        />

        <SprintBanner
          onOpenStartModal={() => setIsStartSprintOpen(true)}
          onOpenReportModal={() => setIsSprintReportModalOpen(true)}
        />

        {/* Segmented Filter Track */}
        <nav
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: '4px',
            padding: '4px',
            backgroundColor: 'var(--bg-recessed)',
            borderRadius: '10px',
            border: '1px solid var(--border-hairline)'
          }}
        >
          <button
            onClick={() => setActiveTab('active')}
            style={{
              height: '36px',
              borderRadius: '6px',
              backgroundColor: activeTab === 'active' ? 'var(--bg-raised)' : 'transparent',
              boxShadow: activeTab === 'active' ? 'var(--highlight-top)' : 'none',
              color: activeTab === 'active' ? 'var(--text-primary)' : 'var(--text-muted)',
              fontSize: 'var(--text-xs)'
            }}
          >
            Active <span className="mono">({activeTasks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('completed')}
            style={{
              height: '36px',
              borderRadius: '6px',
              backgroundColor: activeTab === 'completed' ? 'var(--bg-raised)' : 'transparent',
              boxShadow: activeTab === 'completed' ? 'var(--highlight-top)' : 'none',
              color: activeTab === 'completed' ? 'var(--positive)' : 'var(--text-muted)',
              fontSize: 'var(--text-xs)'
            }}
          >
            Done <span className="mono">({completedTasks.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('missed')}
            style={{
              height: '36px',
              borderRadius: '6px',
              backgroundColor: activeTab === 'missed' ? 'var(--bg-raised)' : 'transparent',
              boxShadow: activeTab === 'missed' ? 'var(--highlight-top)' : 'none',
              color: activeTab === 'missed' ? 'var(--negative)' : 'var(--text-muted)',
              fontSize: 'var(--text-xs)'
            }}
          >
            Missed <span className="mono">({missedTasks.length})</span>
          </button>
        </nav>

        {/* Task Feed */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {filteredTasks.length === 0 ? (
            <div
              className="card"
              style={{
                padding: '32px 16px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Clock size={20} strokeWidth={1.5} color="var(--text-muted)" />
              <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--text-secondary)' }}>
                {activeTab === 'active'
                  ? 'No active tasks'
                  : activeTab === 'completed'
                  ? 'No completed tasks yet'
                  : 'No missed timers'}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                {activeTab === 'active'
                  ? 'Tap Add task below to set a timer and notes.'
                  : activeTab === 'completed'
                  ? 'Finish a task on time to log work and gain +10 pts.'
                  : 'Tasks completed before their timer ends stay off this list.'}
              </div>
            </div>
          ) : (
            filteredTasks.map(task => <TaskCard key={task.id} task={task} />)
          )}
        </main>
      </div>

      {/* Primary Action Bar (Clean, off-white, zero colored shadow glow) */}
      <div
        style={{
          position: 'fixed',
          bottom: 'max(20px, env(safe-area-inset-bottom, 20px))',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 'var(--max-app-width)',
          padding: '0 16px',
          display: 'flex',
          justifyContent: 'flex-end',
          pointerEvents: 'none',
          zIndex: 100
        }}
      >
        <button
          onClick={() => setIsNewTaskOpen(true)}
          className="btn-primary"
          style={{
            pointerEvents: 'auto',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)'
          }}
        >
          <Plus size={16} strokeWidth={1.75} />
          <span>Add task</span>
        </button>
      </div>

      {/* Bottom Sheets */}
      <CreateTaskModal isOpen={isNewTaskOpen} onClose={() => setIsNewTaskOpen(false)} />
      <EndTaskModal />
      <ScoreHistoryModal isOpen={isHistoryOpen} onClose={() => setIsHistoryOpen(false)} />
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <StartSprintModal isOpen={isStartSprintOpen} onClose={() => setIsStartSprintOpen(false)} />
      <SprintReportModal
        isOpen={isSprintReportModalOpen}
        onClose={() => setIsSprintReportModalOpen(false)}
      />
      <MorningBriefingModal isOpen={isBriefingOpen} onClose={() => setIsBriefingOpen(false)} />
      <WidgetsModal isOpen={isWidgetsOpen} onClose={() => setIsWidgetsOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <TaskProvider>
      <MainScreen />
    </TaskProvider>
  );
}
