/**
 * CardTile / CardButton — the playing-card tile used by the hand fan, the
 * pending step panels, and the mission panel (spec §7 "No raster images:
 * suits are Unicode symbols, everything else type/icons").
 *
 * Suits are encoded as symbol + text so the tile reads correctly in greyscale
 * and for colourblind players (spec §7 a11y).
 */

import type { ReactNode } from 'react';
import type { Card } from '../../engine';
import { cardIdentity, cardName, cardValues, kindLabel, rankLabel, suitMeta } from './format';

export interface CardTileProps {
  card: Card;
  /** Hand-fan density: identity line hidden until the card is selected. */
  compact?: boolean;
  selected?: boolean;
  /** Extra line under the tile, e.g. "reserved for the pre-bid". */
  footnote?: ReactNode;
  className?: string;
}

export function CardTile({ card, compact = false, selected = false, footnote, className = '' }: CardTileProps) {
  const suit = suitMeta(card.suit);
  // Shape cue for the red/black families (grayscale-safe): red suits get a
  // round filled glyph chip and a solid edge stripe, black suits a square
  // hollow chip and a double stripe; the Joker stays plain.
  const chip =
    suit.family === 'red'
      ? 'rounded-full bg-patch-red/15'
      : suit.family === 'black'
        ? 'rounded-none border border-ink/40'
        : 'rounded-full border border-ink/30';
  const stripe = suit.family === 'red' ? 'bg-patch-red' : 'bg-ink';
  return (
    <article
      className={[
        'relative flex min-w-0 flex-col gap-1 border bg-paper py-1.5 pl-3 pr-2 text-left',
        selected ? 'border-patch-navy ring-2 ring-patch-navy' : 'border-ink/25',
        className,
      ].join(' ')}
    >
      {suit.family === 'other' ? null : (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 flex w-[3px] flex-col gap-[2px]">
          <span className={`flex-1 ${stripe}`} />
          {suit.family === 'black' ? <span className={`flex-1 ${stripe}`} /> : null}
        </span>
      )}
      <div className="flex items-baseline justify-between gap-2">
        <span className={`font-display text-base font-bold leading-none ${suit.tint}`}>
          {rankLabel(card)}
          <span className={`mx-0.5 inline-flex items-center justify-center px-1 text-sm ${chip} ${suit.tint}`}>
            {suit.symbol}
          </span>
        </span>
        <span className="text-micro uppercase text-ink-faint">{kindLabel(card.kind)}</span>
      </div>
      <p className="font-display text-xs leading-tight text-ink">{cardName(card)}</p>
      {compact ? null : <p className="text-micro leading-snug text-ink-soft">{cardIdentity(card)}</p>}
      <p className="text-micro text-ink-faint">{cardValues(card)}</p>
      {footnote}
    </article>
  );
}

export interface CardButtonProps extends CardTileProps {
  /** Accessible name for the tile, e.g. "Play 9 of Hearts as Money". */
  label: string;
  onClick?: () => void;
  /** Why this card cannot be used right now (spec §7: shown, never swallowed). */
  disabledReason?: string;
  /** Marks the tile as the current selection (`aria-pressed`). */
  pressed?: boolean;
}

export function CardButton({
  label,
  onClick,
  disabledReason,
  pressed,
  className = '',
  ...tile
}: CardButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={Boolean(disabledReason)}
      aria-label={label}
      aria-pressed={pressed}
      title={disabledReason}
      className={[
        'block min-h-target rounded-none text-left transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-45',
        className,
      ].join(' ')}
    >
      <CardTile {...tile} selected={pressed ?? tile.selected} className="h-full" />
    </button>
  );
}
