/**
 * MissionRunSummary — the in-flight mission tracker embedded at the top of the
 * mission step panels (PendingWindow): mission name, phase counter, the full
 * phase chain with every drawn card, and the crew / support / ability state.
 *
 * The forced modal covers the board's MissionPanel while a window is open, so
 * this summary makes each window self-contained (spec §7 step panels): the
 * whole mission and its phases are visible where the decision is made.
 */

import { cardById, missionById } from '../../engine';
import type { GameState } from '../../engine';
import { Badge, cardName } from '../ui';
import { PhaseChain } from './PhaseChain';

export function MissionRunSummary({ state }: { state: GameState }) {
  const active = state.mission;
  if (!active) return null;
  const mission = missionById(state.content, active.missionId);

  return (
    <section aria-label={`Mission run: ${mission.name}`} className="border border-ink/20 bg-paper-edge/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-title text-ink">{mission.name}</h3>
        <Badge tone="navy">
          phase {Math.min(active.phaseIndex + 1, mission.chain.length)} / {mission.chain.length}
        </Badge>
      </div>

      <div className="mt-2 border border-ink/15 bg-paper">
        <PhaseChain
          state={state}
          mission={mission}
          results={active.results}
          current={{ index: active.phaseIndex, drawnCard: active.drawnCard }}
        />
      </div>

      <div className="mt-2 flex flex-col gap-1">
        <p className="text-micro text-ink-soft">
          <strong>Crew:</strong>{' '}
          {active.crew.map((id) => cardName(cardById(state.content, id))).join(', ') || 'none'}
        </p>
        <p className="text-micro text-ink-soft">
          <strong>Tech support:</strong>{' '}
          {active.supportTechs.map((id) => cardName(cardById(state.content, id))).join(', ') || 'none'}
        </p>
        {active.reservedPrebid.length > 0 ? (
          <p className="text-micro text-ink-soft">
            <strong>Pre-bid held:</strong> {active.reservedPrebid.join(', ')}
          </p>
        ) : null}
        <div className="mt-1 flex flex-wrap gap-2">
          <Badge tone={active.kraftUsed ? 'muted' : 'teal'}>Kraft {active.kraftUsed ? 'used' : 'ready'}</Badge>
          <Badge tone={active.rerollUsed ? 'muted' : 'teal'}>
            Kranz reroll {active.rerollUsed ? 'used' : 'ready'}
          </Badge>
        </div>
      </div>
    </section>
  );
}
