# packages/shared

Guidance specific to the shared scoring package. See the repo-root `CLAUDE.md` for overall structure, commands, and conventions.

### Scoring

**Points** (`points.ts`): win = `10 × √((1 − p) / p)`, loss = `−0.9 × 10 × √(p / (1 − p))`, where `p` is the Polymarket implied probability of the picked outcome at pick time. A loss costs 0.9× what a win on the opposite side would have paid, so longshots win big and lose little, and favorites do the reverse.

`docs/specs/scoring.spec.md` is the source of truth, and `src/points.test.ts` checks its worked examples. The API recomputes points on read (`deriveStatusAndPoints` in `apps/api/src/lib/picks.ts`), so changing the formula rescores every settled pick with no backfill. `pick.points` in the database keeps the value from settlement time and isn't displayed.
