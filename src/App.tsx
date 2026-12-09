import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArenaSetup } from './components/ArenaSetup';
import { ArenaView } from './components/ArenaView';
import { FighterSelect } from './components/FighterSelect';
import { PowerUpsGuide } from './components/PowerUpsGuide';
import { RecordsView } from './components/RecordsView';
import { TopBar } from './components/TopBar';
import { FIGHTERS } from './game/fighters';
import { computeAllFighterRankings } from './game/ranking';
import { sound } from './game/sound';
import {
  clearAllRecords,
  loadFighterRecords,
  loadMatchHistory,
  loadMuted,
  loadSettings,
  saveMatchOutcome,
  saveMuted,
  saveSettings,
} from './game/storage';
import {
  FighterRecord,
  GameMode,
  GameView,
  MatchHistoryEntry,
  MatchSettings,
} from './game/types';

export default function App() {
  const [activeView, setActiveView] = useState<GameView>('ROSTER');
  const [inArena, setInArena] = useState(false);

  const [settings, setSettings] = useState<MatchSettings>(() => loadSettings());
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [selectedSlots, setSelectedSlots] = useState<string[]>([
    'blade',
    'titan',
    'volt',
    'reaper',
  ]);
  const [activeSlotIndex, setActiveSlotIndex] = useState(0);

  const [records, setRecords] = useState<Record<string, FighterRecord>>(() =>
    loadFighterRecords()
  );
  const [history, setHistory] = useState<MatchHistoryEntry[]>(() =>
    loadMatchHistory()
  );

  const rankings = useMemo(() => computeAllFighterRankings(records), [records]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    void sound.preloadDomainVoice();
  }, []);

  const handleUpdateSettings = (next: MatchSettings) => {
    setSettings(next);
    saveSettings(next);
    const maxSlots =
      next.mode === '4P_BRAWL' || next.mode === 'AI_SPECTATE' ? 4 : 2;
    if (activeSlotIndex >= maxSlots) {
      setActiveSlotIndex(0);
    }
  };

  const handleChangeMode = (mode: GameMode) => {
    handleUpdateSettings({ ...settings, mode });
  };

  const handleAssignFighter = (fighterId: string) => {
    setSelectedSlots((prev) => {
      const next = [...prev];
      next[activeSlotIndex] = fighterId;
      return next;
    });
  };

  const handleRandomize = () => {
    const shuffled = [...FIGHTERS].sort(() => Math.random() - 0.5);
    setSelectedSlots(shuffled.slice(0, 4).map((f) => f.id));
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      saveMuted(next);
      return next;
    });
  };

  const slotCount =
    settings.mode === '4P_BRAWL' || settings.mode === 'AI_SPECTATE' ? 4 : 2;
  const activeFighterIds = selectedSlots.slice(0, slotCount);

  const handleMatchFinished = useCallback(
    (
      winnerFighterId: string,
      winnerName: string,
      durationSec: number,
      stats: { fighterId: string; kos: number; damageDealt: number; won: boolean }[]
    ) => {
      const entry: MatchHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        mode: settings.mode,
        arenaId: settings.arenaId,
        winnerId: winnerFighterId,
        winnerName,
        participants: activeFighterIds,
        durationSec,
      };
      const updated = saveMatchOutcome(winnerFighterId, stats, entry);
      setRecords(updated.records);
      setHistory(updated.history);
    },
    [settings.mode, settings.arenaId, activeFighterIds]
  );

  const handleClearRecords = () => {
    const cleared = clearAllRecords();
    setRecords(cleared.records);
    setHistory(cleared.history);
  };

  if (inArena) {
    return (
      <ArenaView
        fighterIds={activeFighterIds}
        settings={settings}
        rankings={rankings}
        muted={muted}
        onToggleMute={handleToggleMute}
        onUpdateSettings={handleUpdateSettings}
        onExitToRoster={() => setInArena(false)}
        onMatchFinished={handleMatchFinished}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#06110C] text-emerald-50">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onStartFight={() => setInArena(true)}
      />

      {activeView === 'ROSTER' && (
        <FighterSelect
          selectedSlots={selectedSlots}
          activeSlotIndex={activeSlotIndex}
          settings={settings}
          rankings={rankings}
          onSelectSlotIndex={setActiveSlotIndex}
          onAssignFighter={handleAssignFighter}
          onRandomize={handleRandomize}
          onChangeMode={handleChangeMode}
          onStartFight={() => setInArena(true)}
        />
      )}

      {activeView === 'ARENA_SETUP' && (
        <ArenaSetup
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onStartFight={() => setInArena(true)}
        />
      )}

      {activeView === 'POWERUPS' && <PowerUpsGuide />}

      {activeView === 'RECORDS' && (
        <RecordsView
          rankings={rankings}
          history={history}
          onClearRecords={handleClearRecords}
        />
      )}
    </div>
  );
}
