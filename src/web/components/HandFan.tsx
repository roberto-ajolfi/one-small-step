/**
 * HandFan — the player's hand (spec §7 board layout).
 *
 * Tap-to-select, then pick a mode: every gesture compiles to a `Move`
 * (`playCard` with money/rd/identity, or `flySideMission` for an ace). Each
 * mode button is disabled with the engine's reason when it is not legal.
 * The strip scrolls horizontally on mobile; the page itself never does.
 */

import { useState } from 'react';
import { cardById, moneyValue, rdValue, validateMove } from '../../engine';
import type { Card, CardId, Mode, SideMissionAttempt } from '../../engine';
import { Badge, Button, CardButton, Panel, cardIdentity, cardName } from '../ui';
import { useGameSession, useGameState } from '../useGameSession';
import { SideMissionModal } from './SideMissionModal';

export type PlayModeOption = {
  mode: Mode;
  label: (card: Card) => string;
  icon: 'coin' | 'flask' | 'play';
};

const MODES: PlayModeOption[] = [
  { mode: 'money', label: (card) => `Cash $${moneyValue(card.s)}`, icon: 'coin' },
  { mode: 'rd', label: (card) => `Invest R&D ${rdValue(card.s)}`, icon: 'flask' },
  {
    mode: 'identity',
    label: (card) => (card.kind === 'action' ? 'Play identity (+1 action)' : 'Play identity'),
    icon: 'play',
  },
];

/**
 * Card modes offered by the hand. Aces keep their universal Money/R&D modes
 * (FR1.3) alongside their fly action; the UI renders the fly button separately.
 */
export function playModes(card: Card): readonly PlayModeOption[] {
  return card.kind === 'sideMission'
    ? MODES.filter(({ mode }) => mode !== 'identity')
    : MODES;
}

export function HandFan() {
  const session = useGameSession();
  const { state } = useGameState();
  const [selected, setSelected] = useState<string | null>(null);
  // The outcome popup for the last flown side mission (captured at dispatch,
  // so undo/redo never re-triggers it).
  const [sideRecap, setSideRecap] = useState<{ ace: CardId; attempt: SideMissionAttempt } | null>(null);
  const reserved = new Set(state.pendingLaunch?.reservedPrebid ?? []);
  const card = selected ? cardById(state.content, selected) : null;

  // A stale selection (card left the hand) must not linger behind a new game.
  const selectable = selected !== null && state.hand.includes(selected);
  const missionRecord = card?.kind === 'sideMission' ? state.sideMissions[card.id] : undefined;

  const modeButtons = (target: Card) =>
    playModes(target).map(({ mode, label, icon }) => (
      <Button
        key={mode}
        icon={icon}
        disabledReason={validateMove(state, { t: 'playCard', card: target.id, mode }) ?? undefined}
        onClick={() => {
          session.dispatch({ t: 'playCard', card: target.id, mode });
          setSelected(null);
        }}
      >
        {label(target)}
      </Button>
    ));

  return (
    <>
      <Panel title="Hand" note={`${state.hand.length} card(s)`}>
      {selectable && card ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-ink/20 bg-paper-edge/30 p-3">
          <div className="min-w-0 grow">
            <p className="font-display text-sm text-ink">{cardName(card)}</p>
            <p className="text-micro text-ink-soft">{cardIdentity(card)}</p>
            {missionRecord?.status === 'flown' ? (
              <p className="text-micro text-ink-faint">
                Already flown — another copy grants +2 VP only (perk already earned).
              </p>
            ) : null}
          </div>

          {card.kind === 'sideMission' ? (
            <>
              <Button
                variant="gold"
                icon="rocket"
                disabledReason={validateMove(state, { t: 'flySideMission', ace: card.id }) ?? undefined}
                onClick={() => {
                  const reason = session.dispatch({ t: 'flySideMission', ace: card.id });
                  if (reason === null) {
                    const attempt = session.getState().state.sideMissions[card.id]?.lastAttempt;
                    if (attempt) setSideRecap({ ace: card.id, attempt });
                  }
                  setSelected(null);
                }}
              >
                {missionRecord?.status === 'flown'
                  ? 'Fly again (+2 VP)'
                  : missionRecord && missionRecord.fails > 0
                    ? 'Retry side mission'
                    : 'Fly side mission'}
              </Button>
              {modeButtons(card)}
            </>
          ) : (
            modeButtons(card)
          )}

          <Button variant="ghost" icon="x" onClick={() => setSelected(null)}>
            Cancel
          </Button>
        </div>
      ) : null}

      <div className="flex gap-2 overflow-x-auto p-3">
        {state.hand.length === 0 ? (
          <p className="text-micro text-ink-faint">No cards in hand — resolve the draw phase.</p>
        ) : (
          state.hand.map((id, index) => {
            const row = cardById(state.content, id);
            const isReserved = reserved.has(id);
            return (
              <CardButton
                key={`${id}-${index}`}
                card={row}
                compact
                pressed={selected === id}
                label={`${cardName(row)} — tap to choose how to play it`}
                footnote={isReserved ? <Badge tone="gold">reserved</Badge> : undefined}
                className="w-32 shrink-0 sm:w-36"
                onClick={() => setSelected(selected === id ? null : id)}
              />
            );
          })
        )}
      </div>

      {selectable && card ? null : (
        <p className="hidden px-3 pb-3 text-micro text-ink-faint sm:block">
          Tap a card to choose Cash, Invest or its identity mode. <ModeGloss /> Reserved cards stay in
          hand until the mission pre-bid resolves.
        </p>
      )}
      </Panel>
      {sideRecap ? (
        <SideMissionModal
          ace={sideRecap.ace}
          attempt={sideRecap.attempt}
          onClose={() => setSideRecap(null)}
        />
      ) : null}
    </>
  );
}

/** Inline gloss so the mode vocabulary is explained where it is used. */
function ModeGloss() {
  return (
    <span className="text-ink-soft">
      Cash pays <strong>s</strong>, Invest pays <strong>&#8968;s/2&#8969;</strong>.
    </span>
  );
}
