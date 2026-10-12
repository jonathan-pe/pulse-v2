# Scoring

## Why do we need this?

Points are what make Pulse's risk-free picking feel like it matters. Without a fair score, the best strategy would be to always take the favorite, which is boring and not what "real odds" should reward.

## Requirements

- User earns or loses points on each pick based on the odds they locked in.
- User sees a pick settle as Won or Lost after the real game's result is known.
- User's totals always reflect the current scoring rule.

## Non-requirements

- Not bonuses of any kind (streaks, multi-pick, early picks).

## Terminology

- **p:** the locked-in odds of the side the user picked, as a probability between 0 and 1 (e.g. 25% → 0.25).

## Design

### User earns or loses points on each pick based on the odds they locked in.

- **Won:** +10 × √((1 − p) ÷ p) points.
- **Lost:** −0.9 × 10 × √(p ÷ (1 − p)) points.
- A loss should _almost_ mirror a win: losing at odds p costs 0.9× what winning at the opposite odds (1 − p) pays
  - This allows users to slowly gain points positively as they play (assuming a 50% win rate).
  - This also makes it so that picking the favorite isn't the only viable option.
- Worked examples:

  | Odds locked in | Points if won | Points if lost |
  | -------------- | ------------- | -------------- |
  | 1%             | +99.5         | −0.9           |
  | 10%            | +30.0         | −3.0           |
  | 25%            | +17.3         | −5.2           |
  | 50%            | +10.0         | −9.0           |
  | 75%            | +5.8          | −15.6          |
  | 90%            | +3.3          | −27.0          |
  | 99%            | +1.0          | −89.5          |

- There's no limit on odds. Markets at any price can be picked and are scored exactly by the rule.
- p is always the odds at the moment the pick was confirmed (or last switched), never the odds at game time.
- Points display with one decimal and a sign.

### User sees a pick settle as Won or Lost after the real game's result is known.

- A pick's status moves through:
  - **Upcoming:** the game hasn't started and the market is open.
  - **Pending:** the game has started or the market has closed, and the result isn't official yet.
  - **Won** or **Lost:** the result is official.
- A pick becomes Upcoming → Pending the moment the game's scheduled start time passes, even if the market data hasn't refreshed yet.
- Won/Lost is decided by Polymarket's official resolution of that market, not by Pulse's own reading of the score. The final score shown on My Picks is informational only.
- Once Won or Lost, a pick's status never changes. Its points change only when the rule itself changes (see below).
- Win rate, streak, record, and totals count Won and Lost picks only.

### User's totals always reflect the current scoring rule.

- When the scoring rule changes, every settled pick (past and future) is rescored under the new rule. No user's total mixes two rules.
- Rescoring changes points only. Won/Lost results, odds locked in, and pick history stay the same.
