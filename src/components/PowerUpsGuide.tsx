import { POWER_UPS } from '../game/powerups';

export function PowerUpsGuide() {
  return (
    <main className="mx-auto max-w-[1200px] px-3 sm:px-6 py-5 sm:py-8">
      <div className="mb-6 sm:mb-8 border-b border-amber-500/20 pb-4 sm:pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-50">
          Arena Power-Ups, Domains & Interactive Field
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-emerald-200/75">
          Seven tactical relics drop onto the arena floor, alongside Surge Pads and Dominant Ball Domains that transform the battlefield.
        </p>
      </div>

      <section
        aria-label="Power-Ups List"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {POWER_UPS.map((pu) => (
          <div
            key={pu.type}
            className="flex flex-col justify-between rounded-xl border border-amber-500/25 bg-[#0A1A13] p-5"
          >
            <div>
              <div className="flex items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 bg-[#06110C] font-mono-num text-[10px] font-bold"
                  style={{ borderColor: pu.color, color: pu.color }}
                >
                  {pu.shortLabel.split(' ')[0]}
                </div>
                <div>
                  <h2 className="font-display text-xl font-bold text-amber-50">
                    {pu.name}
                  </h2>
                  <div className="text-xs text-emerald-200/70 font-mono-num">
                    <span>{pu.shortLabel}</span>
                    <span className="mx-1.5 text-amber-500/50" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      {pu.duration > 0
                        ? `${pu.duration}s duration`
                        : 'Instant effect'}
                    </span>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
                {pu.description}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="mt-8 sm:mt-10 rounded-xl border border-amber-500/25 bg-[#0A1A13] p-4 sm:p-6">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-amber-100">
          Combat Controls, Domains & Arena Interactions
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-amber-500/20 bg-[#08140E] p-4">
            <h3 className="font-semibold text-emerald-400">
              PC Controls & Mobile Touch Pad
            </h3>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">PC Move & Aim</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  W A S D / Arrows · Mouse
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">PC Attack & Skill</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  Click / Space / F · Right Click / E / Shift
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">Mobile Joystick</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  Left Virtual Stick (Move & Aim)
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">Mobile Action Pad</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  Right Attack & Skill Buttons (Pad Toggle)
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-lg border border-amber-500/20 bg-[#08140E] p-4">
            <h3 className="font-semibold text-amber-300">
              2P Local, Domains & Interactive Arena
            </h3>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">Player 1 (2P Mode)</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  W A S D · F · G (or Bottom Touch Pad)
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">Player 2 (2P Mode)</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  Arrows · K · L (or Top Touch Pad · Flip P2)
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">Surge Pads (Floor)</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  +45% Speed & -1.2s Ability CD
                </dd>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-4">
                <dt className="text-emerald-200/70">Dominant Arena Domain</dt>
                <dd className="font-mono-num font-semibold text-amber-50">
                  Leader transforms stage & passive aura
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </main>
  );
}
