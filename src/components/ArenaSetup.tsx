import { ARENA_MAPS, POWER_UPS } from '../game/powerups';
import { ArenaMapId, GameMode, MatchSettings, PowerUpRate, PowerUpType } from '../game/types';

interface ArenaSetupProps {
  settings: MatchSettings;
  onUpdateSettings: (next: MatchSettings) => void;
  onStartFight: () => void;
}

const MODES: { id: GameMode; title: string; desc: string }[] = [
  {
    id: '1P_DUEL',
    title: '1P Duel vs AI',
    desc: 'Control Player 1 directly against a smart AI opponent.',
  },
  {
    id: '2P_LOCAL',
    title: '2P Local Versus',
    desc: 'Two players battle on the same keyboard (WASD vs Arrow Keys).',
  },
  {
    id: '4P_BRAWL',
    title: '4-Ball Brawl',
    desc: 'Free-for-all chaos with Player 1 against three rival AI fighters.',
  },
  {
    id: 'AI_SPECTATE',
    title: 'AI Spectate Arena',
    desc: 'Watch four autonomous weapon balls clash in real-time physics combat.',
  },
];

const POWERUP_RATES: { id: PowerUpRate; label: string; desc: string }[] = [
  { id: 'OFF', label: 'Off', desc: 'Pure skill duel with no floor drops.' },
  { id: 'NORMAL', label: 'Standard', desc: 'Drops every 7.5s, up to 2 active.' },
  { id: 'MAYHEM', label: 'Mayhem', desc: 'Drops every 4.2s, up to 4 active.' },
];

export function ArenaSetup({
  settings,
  onUpdateSettings,
  onStartFight,
}: ArenaSetupProps) {
  const togglePowerUp = (type: PowerUpType) => {
    const exists = settings.enabledPowerUps.includes(type);
    const next = exists
      ? settings.enabledPowerUps.filter((t) => t !== type)
      : [...settings.enabledPowerUps, type];
    if (next.length === 0) return;
    onUpdateSettings({ ...settings, enabledPowerUps: next });
  };

  return (
    <main className="mx-auto max-w-[1200px] px-3 sm:px-6 py-5 sm:py-8">
      <div className="mb-6 sm:mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-amber-500/20 pb-4 sm:pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-50">
            Arena & Match Rules
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-emerald-200/75">
            Configure the medieval arena stage, AI intensity, round length, and relic power-up pool.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartFight}
          className="rounded-lg border border-amber-400/50 bg-emerald-500 px-5 py-2.5 text-sm font-bold text-emerald-950 transition-colors hover:bg-emerald-400"
        >
          Start Fight
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:gap-8 lg:grid-cols-2">
        <section className="rounded-xl border border-amber-500/25 bg-[#0A1A13] p-5">
          <h2 className="font-display text-xl font-bold text-amber-100">
            Battle Mode
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {MODES.map((m) => {
              const active = settings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, mode: m.id })}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-amber-400 bg-[#122D21]'
                      : 'border-emerald-900/70 bg-[#08140E] hover:border-amber-500/40'
                  }`}
                >
                  <div className="font-semibold text-amber-50">{m.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-emerald-200/70">
                    {m.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-amber-500/25 bg-[#0A1A13] p-5">
          <h2 className="font-display text-xl font-bold text-amber-100">
            Arena Stage
          </h2>
          <div className="mt-4 space-y-3">
            {ARENA_MAPS.map((map) => {
              const active = settings.arenaId === map.id;
              return (
                <button
                  key={map.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, arenaId: map.id as ArenaMapId })
                  }
                  className={`flex w-full items-center justify-between gap-4 rounded-lg border p-3.5 text-left transition-colors ${
                    active
                      ? 'border-amber-400 bg-[#122D21]'
                      : 'border-emerald-900/70 bg-[#08140E] hover:border-amber-500/40'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-amber-50">{map.name}</div>
                    <p className="mt-0.5 text-xs text-emerald-200/70">
                      {map.subtitle}
                    </p>
                  </div>
                  <span
                    className="h-6 w-10 shrink-0 rounded border"
                    style={{
                      backgroundColor: map.floorColor,
                      borderColor: map.borderColor,
                    }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-amber-500/25 bg-[#0A1A13] p-5 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-100">
              Rounds to Win
            </h2>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, roundsToWin: r })}
                  className={`flex-1 rounded-lg border py-2.5 text-sm font-semibold transition-colors ${
                    settings.roundsToWin === r
                      ? 'border-amber-400 bg-emerald-500 text-emerald-950'
                      : 'border-emerald-900/70 bg-[#08140E] text-emerald-200 hover:border-amber-500/40'
                  }`}
                >
                  {r === 1 ? 'Single Round' : `First to ${r}`}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-amber-100">
              AI Difficulty
            </h2>
            <div className="mt-3 flex gap-2">
              {(['CASUAL', 'PRO', 'NIGHTMARE'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, aiDifficulty: diff })
                  }
                  className={`flex-1 rounded-lg border py-2.5 text-sm font-semibold transition-colors ${
                    settings.aiDifficulty === diff
                      ? 'border-amber-400 bg-emerald-500 text-emerald-950'
                      : 'border-emerald-900/70 bg-[#08140E] text-emerald-200 hover:border-amber-500/40'
                  }`}
                >
                  {diff === 'CASUAL'
                    ? 'Casual'
                    : diff === 'PRO'
                    ? 'Pro'
                    : 'Nightmare'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-amber-100">
              Battle Assists
            </h2>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ ...settings, autoAim: !settings.autoAim })
                }
                className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                  settings.autoAim
                    ? 'border-amber-400 bg-[#122D21] text-amber-50'
                    : 'border-emerald-900/70 bg-[#08140E] text-emerald-200/60'
                }`}
              >
                <div className="font-semibold">
                  Auto-Aim: {settings.autoAim ? 'ON' : 'OFF'}
                </div>
                <div className="mt-0.5 text-[11px] text-emerald-200/70">
                  Locks aim onto nearest enemy ball.
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    autoAttack: !settings.autoAttack,
                  })
                }
                className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
                  settings.autoAttack
                    ? 'border-amber-400 bg-[#122D21] text-amber-50'
                    : 'border-emerald-900/70 bg-[#08140E] text-emerald-200/60'
                }`}
              >
                <div className="font-semibold">
                  Auto-Attack: {settings.autoAttack ? 'ON' : 'OFF'}
                </div>
                <div className="mt-0.5 text-[11px] text-emerald-200/70">
                  Strikes automatically when in range.
                </div>
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-amber-500/25 bg-[#0A1A13] p-4 sm:p-5">
          <h2 className="font-display text-xl font-bold text-amber-100">
            Power-Up Frequency & Pool
          </h2>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            {POWERUP_RATES.map((rate) => {
              const active = settings.powerUpRate === rate.id;
              return (
                <button
                  key={rate.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ ...settings, powerUpRate: rate.id })
                  }
                  className={`rounded-lg border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-amber-400 bg-[#122D21]'
                      : 'border-emerald-900/70 bg-[#08140E] hover:border-amber-500/40'
                  }`}
                >
                  <div className="text-sm font-semibold text-amber-50">
                    {rate.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-emerald-200/70">
                    {rate.desc}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4">
            <div className="mb-2 text-xs font-medium text-emerald-200/70">
              Active Power-Ups in Arena ({settings.enabledPowerUps.length}/7)
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {POWER_UPS.map((pu) => {
                const enabled = settings.enabledPowerUps.includes(pu.type);
                return (
                  <button
                    key={pu.type}
                    type="button"
                    onClick={() => togglePowerUp(pu.type)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      enabled
                        ? 'border-amber-500/35 bg-[#122D21] text-amber-50'
                        : 'border-emerald-950 bg-[#08140E] text-emerald-200/40'
                    }`}
                  >
                    <span className="truncate">{pu.name}</span>
                    <span
                      className="ml-2 font-mono-num text-[11px]"
                      style={{ color: enabled ? pu.color : '#475569' }}
                    >
                      {enabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
