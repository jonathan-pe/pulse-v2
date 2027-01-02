# Scoring

Points make risk-free picking feel like it matters. Always taking the favorite must not be the best strategy.

See the [glossary](../glossary.md) for pick status.

## A pick earns or loses points based on its locked-in odds

With **p** as the locked-in odds of the picked side (25% → 0.25):

- **Won:** +10 × √((1 − p) ÷ p)
- **Lost:** −0.9 × 10 × √(p ÷ (1 − p))

A loss costs 0.9× what a win at the opposite odds pays, so a user who wins half their picks slowly gains points.

| Odds | Won   | Lost  |
| ---- | ----- | ----- |
| 1%   | +99.5 | −0.9  |
| 10%  | +30.0 | −3.0  |
| 25%  | +17.3 | −5.2  |
| 50%  | +10.0 | −9.0  |
| 75%  | +5.8  | −15.6 |
| 90%  | +3.3  | −27.0 |
| 99%  | +1.0  | −89.5 |

- p is set when the pick is confirmed or last switched, never at game time.
- Markets at any odds can be picked.
- Points display with a sign and one decimal.
- There are no bonuses (streaks, multi-pick, early picks).

## A pick settles on the official result

- Upcoming becomes Pending at the scheduled start time, even if market data hasn't refreshed.
- Polymarket's resolution decides Won or Lost. The final score is informational only.
- A market Polymarket resolves 50/50 (a canceled game, or a push on the line) has no winner, so its picks stay Pending.
- Won and Lost never change afterwards.
- Win rate, streak, record, and totals count settled picks only.

## Totals always reflect the current rule

Changing the rule rescores every settled pick. Results, locked-in odds, and history stay the same.
