/**
 * MilestoneModal / MilestonePopups — the Soviet milestone popup (FR8.2).
 *
 * The session store queues every milestone newly bitten during a dispatch
 * (`soviet.maxPosition` moves forward once per milestone). This component
 * shows the front entry as a dismissible dialog; when a push crosses several
 * milestones they are shown one after another, and the queue waits for any
 * forced pending window (and is suppressed at game over) so two modal dialogs
 * are never stacked.
 */

import type { MilestonePopup } from '../store';
import { Badge, Button, Modal } from '../ui';
import { useGameSession, useGameState } from '../useGameSession';

export function MilestoneModal({
  milestone,
  remaining,
  onClose,
}: {
  milestone: MilestonePopup;
  /** Number of popups currently queued, including this one. */
  remaining: number;
  onClose: () => void;
}) {
  return (
    <Modal eyebrow="Soviet track" title="Milestone reached" onClose={onClose} maxWidth="sm">
      <div className="flex flex-col gap-4">
        <p className="font-display text-title text-ink">
          {`Soviet Track ${milestone.position} : ${milestone.name}, VP -${milestone.vpBite}`}
        </p>
        {milestone.moneyBite > 0 ? (
          <p className="text-label text-patch-red">{`Budget bite: -$${milestone.moneyBite} Money`}</p>
        ) : null}
        <p className="text-micro text-ink-soft">
          Milestone bites apply once per game; Soyuz relief can move the track back without clearing a
          reached milestone.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary" icon="arrowRight" onClick={onClose}>
            {remaining > 1 ? 'Next milestone' : 'Continue'}
          </Button>
          {remaining > 1 ? <Badge tone="red">{`1 of ${remaining}`}</Badge> : null}
        </div>
      </div>
    </Modal>
  );
}

/** Renders the queued milestone popups (mounted once in the App shell). */
export function MilestonePopups() {
  const session = useGameSession();
  const { state, milestonePopups } = useGameState();
  const milestone = milestonePopups[0];
  if (!milestone || state.pending || state.phase === 'gameOver') return null;
  return (
    <MilestoneModal
      milestone={milestone}
      remaining={milestonePopups.length}
      onClose={() => session.dismissMilestone()}
    />
  );
}
