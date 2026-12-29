/**
 * SideMissionModal — the side-mission outcome popup (FR7.1): the mission ace,
 * the drawn fate card, the total vs difficulty with the margin, the outcome,
 * the VP delta and the perk earned.
 *
 * Dismissible; opened by HandFan right after its `flySideMission` move applies,
 * so the details the log only mentions in passing are laid out in full.
 */

import { cardById } from '../../engine';
import type { CardId, SideMissionAttempt } from '../../engine';
import { Badge, CardTile, Modal, abilityLabel, cardName } from '../ui';
import { useGameState } from '../useGameSession';

export function SideMissionModal({
  ace,
  attempt,
  onClose,
}: {
  ace: CardId;
  attempt: SideMissionAttempt;
  onClose: () => void;
}) {
  const { state } = useGameState();
  const missionCard = cardById(state.content, ace);
  const drawn = cardById(state.content, attempt.drawnCard);

  return (
    <Modal eyebrow="Side mission" title={cardName(missionCard)} onClose={onClose} maxWidth="md">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <CardTile card={missionCard} className="w-32" footnote={<Badge tone="gold">the mission</Badge>} />
          <CardTile card={drawn} className="w-32" footnote={<Badge tone="muted">fate draw</Badge>} />
          <div>
            <p className="font-display text-title text-ink">
              {attempt.total} vs {attempt.difficulty}
            </p>
            <p className="text-micro text-ink-soft">
              {`drew ${cardName(drawn)} \u00b7 margin ${attempt.margin > 0 ? '+' : ''}${attempt.margin}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {attempt.outcome === 'success' ? (
            <>
              <Badge tone="teal" srLabel="Side mission outcome">
                Success
              </Badge>
              <Badge tone="gold">+{attempt.vpDelta} VP</Badge>
              {attempt.perk && missionCard.sideMission ? (
                <Badge tone="gold">Perk: {abilityLabel(missionCard.sideMission.perk)}</Badge>
              ) : (
                <Badge tone="muted">Perk already earned — VP only</Badge>
              )}
            </>
          ) : (
            <>
              <Badge tone="red" srLabel="Side mission outcome">
                Failure
              </Badge>
              <Badge tone="red">{'\u2212'}1 VP</Badge>
              <Badge tone="muted">retry later at +1 difficulty</Badge>
            </>
          )}
        </div>

        <p className="text-micro text-ink-soft">
          {missionCard.sideMission
            ? `Flown from ${cardName(missionCard)}: ${abilityLabel(missionCard.sideMission.perk)}.`
            : null}{' '}
          The spent ace, pre-bids, boosts and the fate draw go to the discard pile.
        </p>
      </div>
    </Modal>
  );
}
