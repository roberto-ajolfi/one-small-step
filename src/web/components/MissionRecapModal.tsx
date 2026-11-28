/**
 * MissionRecapModal — the post-mission recap popup: every phase of the run
 * with its drawn card, total, margin and outcome (PhaseChain over the recap's
 * results), plus the VP delta and the crew that flew it.
 *
 * Dismissible (unlike the forced step panels) and opened by PendingWindow when
 * a window move ends the mission chain. At a game ending the GameOverModal
 * carries the recap duty, so the popup is suppressed there.
 */

import { cardById, missionById } from '../../engine';
import type { MissionRecap } from '../../engine';
import { Badge, Modal, cardName } from '../ui';
import { useGameState } from '../useGameSession';
import { PhaseChain } from './PhaseChain';

/** "−1 VP" for penalties, "+5 VP" for awards. */
function vpLabel(delta: number): string {
  return `${delta < 0 ? '\u2212' : '+'}${Math.abs(delta)} VP`;
}

export function MissionRecapModal({ recap, onClose }: { recap: MissionRecap; onClose: () => void }) {
  const { state } = useGameState();
  const mission = missionById(state.content, recap.missionId);

  return (
    <Modal eyebrow="Mission recap" title={mission.name} onClose={onClose} maxWidth="lg">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {recap.outcome === 'success' ? (
            <>
              <Badge tone="teal" srLabel="Mission outcome">
                Mission success
              </Badge>
              <Badge tone="gold">{vpLabel(recap.vpDelta)}</Badge>
              {recap.programBonus > 0 ? (
                <Badge tone="gold">+{recap.programBonus} program completion bonus</Badge>
              ) : null}
            </>
          ) : (
            <>
              <Badge tone="red" srLabel="Mission outcome">
                Mission failed
              </Badge>
              <Badge tone="red">{vpLabel(recap.vpDelta)}</Badge>
              <Badge tone="muted">crew injured &middot; retry at +2 difficulty</Badge>
            </>
          )}
        </div>

        <div className="border border-ink/15">
          <PhaseChain state={state} mission={mission} results={recap.results} />
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-micro text-ink-soft">
            <strong>Crew:</strong>{' '}
            {recap.crew.map((id) => cardName(cardById(state.content, id))).join(', ') || 'none'}
          </p>
          <p className="text-micro text-ink-soft">
            <strong>Tech support:</strong>{' '}
            {recap.supportTechs.map((id) => cardName(cardById(state.content, id))).join(', ') || 'none'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
