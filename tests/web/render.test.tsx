/**
 * Render smoke tests — the web UI rendered to HTML (spec §7/§9).
 *
 * These walk a whole scripted game and render the board after every move, so
 * every phase and every pending window goes through React at least once. They
 * also assert the spec §7 a11y contract for icons: every `<button>` must carry
 * visible text or an `aria-label`, so an icon-only control is never nameless.
 * The masthead (VP badge, action-log toggle), the log drawer, the card
 * red/black family cues and the two recap popups get their own checks.
 */

import { describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { cardById, type MissionRecap, type SideMissionAttempt } from '../../src/engine';
import {
  ActionLog,
  GameOverModal,
  Header,
  MilestoneModal,
  MilestonePopups,
  MissionRecapModal,
  PendingWindow,
  SideMissionModal,
  playModes,
} from '../../src/web/components';
import { BoardLayout } from '../../src/web/components';
import { CardTile, Drawer } from '../../src/web/ui';
import { GameSession } from '../../src/web/store';
import { SessionContext } from '../../src/web/useGameSession';
import { chooseMove } from '../integration/scripted';

const noop = () => undefined;

const BOARD: ReactNode = (
  <>
    <BoardLayout />
    <PendingWindow />
    <GameOverModal />
  </>
);

function render(session: GameSession, node: ReactNode = BOARD): string {
  return renderToString(<SessionContext.Provider value={session}>{node}</SessionContext.Provider>);
}

/** Buttons with neither visible text nor an accessible name (spec §7 a11y). */
function namelessButtons(html: string): string[] {
  const found: string[] = [];
  for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    const attrs = match[1];
    const text = match[2].replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    const labelled = /aria-label="[^"]+"/.test(attrs) || /title="[^"]+"/.test(attrs);
    if (!labelled && text === '') found.push(match[0].slice(0, 160));
  }
  return found;
}

describe('web UI renders', () => {
  it('renders the full board for a fresh game', () => {
    const session = new GameSession({}, 'RENDER-1');
    const html = render(session);
    expect(html).toContain('Soviet track');
    expect(html).toContain('Mission');
    expect(html).toContain('Hardware');
    expect(html).toContain('Crew pool');
    expect(html).toContain('Hand');
  });

  it('renders every phase and pending window across a whole game', () => {
    const session = new GameSession({}, 'RENDER-2');
    const seen = new Set<string>();

    for (let step = 0; step < 260; step++) {
      const state = session.getState().state;
      seen.add(`${state.phase}:${state.pending?.kind ?? '-'}`);
      const html = render(session);
      expect(html.length).toBeGreaterThan(200);
      // Mission windows are self-contained: the run summary (name, phase
      // chain, in-flight crew) renders inside the modal, not only on the board.
      if (state.pending && state.pending.kind !== 'handLimit') {
        expect(html, `mission summary in the ${state.pending.kind} window`).toContain('Mission run:');
      }
      if (state.phase === 'gameOver') break;
      expect(session.dispatch(chooseMove(state))).toBeNull();
    }

    // The scripted player must actually reach the interesting windows.
    for (const key of ['draw:-', 'actions:-', 'prebid:prebid', 'repair:repair', 'upkeep:handLimit']) {
      expect(seen.has(key), `expected to render state ${key}`).toBe(true);
    }
  });

  it('renders the ability window (Kraft / Kranz prompt)', () => {
    // The scripted player skips abilities, so rig the window open on a real
    // in-flight mission and render the step panel through a stub session.
    const session = new GameSession({}, 'RENDER-5');
    let state = session.getState().state;
    for (let step = 0; step < 260 && !state.mission; step++) {
      expect(session.dispatch(chooseMove(state))).toBeNull();
      state = session.getState().state;
    }
    expect(state.mission, 'scripted play should put a mission in flight').toBeTruthy();

    const rigged = {
      ...state,
      phase: 'mission',
      pending: { kind: 'ability', phaseIndex: 0, canKraft: true, canReroll: true },
    } as typeof state;
    const stub = {
      subscribe: () => () => undefined,
      getState: () => ({ ...session.getState(), state: rigged }),
      dispatch: () => null,
    } as unknown as GameSession;

    const html = renderToString(
      <SessionContext.Provider value={stub}>
        <PendingWindow />
      </SessionContext.Provider>,
    );
    expect(html).toContain('Kraft');
    expect(html).toContain('Reroll');
    expect(html).toContain('Mission run:'); // the window carries the whole run
    expect(namelessButtons(html)).toEqual([]);
  });

  it('renders the masthead with the VP badge and the action-log toggle', () => {
    const session = new GameSession({}, 'RENDER-7');
    const html = render(
      session,
      <Header onSave={noop} onRules={noop} onToggleLog={noop} logOpen={false} onTuning={noop} />,
    );
    expect(html).toContain('Current victory points');
    expect(html).toMatch(/VP <!-- -->\d+/);
    expect(html).toContain('id="action-log-toggle"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-controls="action-log-drawer"');
    expect(namelessButtons(html)).toEqual([]);
  });

  it('renders the action-log drawer with the log feed and refusal trail', () => {
    const session = new GameSession({}, 'RENDER-8');
    expect(session.dispatch({ t: 'payRepair', cards: [] })).not.toBeNull(); // refused → trail
    const html = render(
      session,
      <Drawer id="action-log-drawer" title="Action log" onClose={noop} returnFocusTo="action-log-toggle">
        <ActionLog />
      </Drawer>,
    );
    expect(html).toContain('id="action-log-drawer"');
    expect(html).toContain('Action log');
    expect(html).toContain('Why illegal?');
    expect(html).toContain('New game (seed RENDER-8)');
    expect(namelessButtons(html)).toEqual([]);
  });

  it('encodes the red/black card families with tint and shape cues', () => {
    const session = new GameSession({}, 'RENDER-9');
    const content = session.getState().state.content;

    const hearts = render(session, <CardTile card={cardById(content, '2H')} />);
    expect(hearts).toContain('text-patch-red'); // rank line tint
    expect(hearts).toContain('rounded-full bg-patch-red/15'); // round filled chip
    expect(hearts).toContain('bg-patch-red'); // solid edge stripe

    const diamonds = render(session, <CardTile card={cardById(content, '2D')} />);
    expect(diamonds).toContain('text-patch-red-deep');

    const spades = render(session, <CardTile card={cardById(content, '2S')} />);
    expect(spades).toContain('rounded-none border border-ink/40'); // square hollow chip
    expect(spades).not.toContain('bg-patch-red/15');
  });

  it('renders the side-mission outcome popup with the drawn card', () => {
    const session = new GameSession({}, 'RENDER-10');
    const failure: SideMissionAttempt = {
      drawnCard: '2H',
      total: 2,
      difficulty: 4,
      margin: -2,
      outcome: 'failure',
      vpDelta: -1,
    };
    const html = render(session, <SideMissionModal ace="AH" attempt={failure} onClose={noop} />);
    expect(html).toContain('Side mission');
    expect(html).toContain('Failure');
    expect(html).toContain('fate draw');
    expect(html).toContain('margin -2');
    expect(namelessButtons(html)).toEqual([]);

    const success: SideMissionAttempt = { ...failure, outcome: 'success', vpDelta: 2, margin: 1, perk: 'AH' };
    const won = render(session, <SideMissionModal ace="AH" attempt={success} onClose={noop} />);
    expect(won).toContain('Perk:');
    expect(won).toMatch(/\+<!-- -->2/); // "+2 VP" badge (SSR text-node boundary)

    const repeat: SideMissionAttempt = { ...success, perk: undefined };
    const again = render(session, <SideMissionModal ace="AH" attempt={repeat} onClose={noop} />);
    expect(again).toContain('Perk already earned');
  });

  it('offers Cash and Invest on side-mission aces, plus the extra-action label', () => {
    const session = new GameSession({}, 'RENDER-12');
    const content = session.getState().state.content;
    expect(playModes(cardById(content, 'AH')).map((option) => option.mode)).toEqual(['money', 'rd']);
    const action = cardById(content, '2C');
    const identity = playModes(action).find((option) => option.mode === 'identity');
    expect(identity?.label(action)).toContain('+1 action');
  });

  it('renders the Soviet milestone popup with position, name and VP bite', () => {
    const session = new GameSession({ drawPerTurn: 0, sovietDrift: 3 }, 'RENDER-13');
    expect(session.dispatch({ t: 'resolvePhase' })).toBeNull();
    expect(session.dispatch({ t: 'endTurn' })).toBeNull();
    const html = render(session, <MilestonePopups />);
    expect(html).toContain('Soviet Track 3 : Gagarin orbits, VP -1');
    expect(html).toContain('Continue');
    expect(namelessButtons(html)).toEqual([]);

    const multi = render(
      session,
      <MilestoneModal
        milestone={{ position: 6, name: 'Titov', vpBite: 1, moneyBite: 3 }}
        remaining={2}
        onClose={noop}
      />,
    );
    expect(multi).toContain('Soviet Track 6 : Titov, VP -1');
    expect(multi).toContain('Budget bite: -$3 Money');
    expect(multi).toContain('1 of 2');
    expect(multi).toContain('Next milestone');
  });

  it('renders the mission recap popup over the finished run', () => {
    const session = new GameSession({}, 'RENDER-11');
    const recap: MissionRecap = {
      missionId: 'freedom-7',
      crew: ['5H'],
      supportTechs: ['KS'],
      results: [
        { phase: 'booster', drawnCard: '2H', total: 5, difficulty: 4, margin: 1, outcome: 'success', repairPaid: [] },
      ],
      outcome: 'success',
      vpDelta: 2,
      programBonus: 0,
    };
    const html = render(session, <MissionRecapModal recap={recap} onClose={noop} />);
    expect(html).toContain('Mission recap');
    expect(html).toContain('Mission success');
    expect(html).toContain('not yet resolved'); // the rest of the chain
    expect(namelessButtons(html)).toEqual([]);
  });

  it('gives every button an accessible name', () => {
    const session = new GameSession({}, 'RENDER-3');
    expect(namelessButtons(render(session, <BoardLayout />))).toEqual([]);

    // …including the step panels, which are icon-heavy.
    const played = new GameSession({}, 'RENDER-4');
    for (let step = 0; step < 60 && played.getState().state.phase !== 'gameOver'; step++) {
      played.dispatch(chooseMove(played.getState().state));
    }
    expect(namelessButtons(render(played, <PendingWindow />))).toEqual([]);
  });

  it('never emits an empty aria-label', () => {
    const session = new GameSession({}, 'RENDER-6');
    const html = render(session);
    expect(html).not.toMatch(/aria-label="\s*"/);
  });
});
