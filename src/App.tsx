import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HouseholdProvider, useHousehold } from './store/HouseholdContext';
import { loadSession, saveSession, type Session } from './lib/auth';
import { todayStr } from './lib/dates';
import { LockScreen } from './components/LockScreen';
import { ProfilePicker } from './components/ProfilePicker';
import { TabBar, type Tab } from './components/TabBar';
import { TodayView } from './components/TodayView';
import { ZonesView } from './components/ZonesView';
import { ActivityView } from './components/ActivityView';
import { TaskSheet, type SheetState } from './components/TaskSheet';
import { SettingsSheet } from './components/SettingsSheet';
import type { PersonId, TaskFilter, ZoneId } from './types';

function Main({ onSwitch, onLock }: { onSwitch: (id: PersonId) => void; onLock: () => void }) {
  const { tasks } = useHousehold();
  const [tab, setTab] = useState<Tab>('today');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [zone, setZone] = useState<ZoneId | null>(null);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [settings, setSettings] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  const closeSheet = useCallback(() => setSheet(null), []);
  const closeSettings = useCallback(() => setSettings(false), []);
  const edit = useCallback((id: string) => setSheet({ mode: 'edit', id }), []);
  const openSettings = useCallback(() => setSettings(true), []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [tab, zone]);

  const today = todayStr();
  const badge = tasks.filter((t) => !t.completed && t.due_date <= today).length;

  return (
    <div className="fixed inset-0 bg-app">
      <div
        ref={scroller}
        className="absolute inset-0 overflow-y-auto overscroll-contain"
        style={{
          paddingTop: 'calc(env(safe-area-inset-top) + 8px)',
          paddingBottom: 'calc(env(safe-area-inset-bottom) + 120px)',
        }}
      >
        <div className="mx-auto max-w-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              {tab === 'today' && (
                <TodayView filter={filter} setFilter={setFilter} onEdit={edit} onOpenSettings={openSettings} />
              )}
              {tab === 'zones' && <ZonesView zone={zone} setZone={setZone} onEdit={edit} onOpenSettings={openSettings} />}
              {tab === 'activity' && <ActivityView onOpenSettings={openSettings} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Difuminado bajo la Dynamic Island / barra de estado */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-20"
        style={{
          height: 'env(safe-area-inset-top)',
          background: 'linear-gradient(rgb(var(--bg) / 0.94), rgb(var(--bg) / 0.6))',
          WebkitBackdropFilter: 'blur(14px)',
          backdropFilter: 'blur(14px)',
          maskImage: 'linear-gradient(#000 70%, transparent)',
          WebkitMaskImage: 'linear-gradient(#000 70%, transparent)',
        }}
      />

      <TabBar
        tab={tab}
        onTab={(t) => {
          if (t === 'zones' && tab === 'zones') setZone(null);
          setTab(t);
        }}
        onAdd={() => setSheet({ mode: 'create', zone: tab === 'zones' && zone ? zone : undefined })}
        badge={badge}
      />

      <TaskSheet state={sheet} onClose={closeSheet} />
      <SettingsSheet open={settings} onClose={closeSettings} onSwitchProfile={onSwitch} onLock={onLock} />
    </div>
  );
}

function Gate({ session, setSession }: { session: Session; setSession: (s: Session) => void }) {
  if (!session.me) return <ProfilePicker onPick={(me) => setSession({ verified: true, me })} />;
  return (
    <Main
      onSwitch={(me) => setSession({ verified: true, me })}
      onLock={() => setSession({ verified: false, me: session.me })}
    />
  );
}

export default function App() {
  const [session, setSessionState] = useState<Session>(loadSession);
  const setSession = useCallback((s: Session) => {
    saveSession(s);
    setSessionState(s);
  }, []);

  if (!session.verified) {
    return <LockScreen onUnlock={() => setSession({ verified: true, me: session.me })} />;
  }
  return (
    <HouseholdProvider me={session.me}>
      <Gate session={session} setSession={setSession} />
    </HouseholdProvider>
  );
}
