# My Picks

The one place that keeps a user's full history and turns it into a record worth checking. See the [glossary](../glossary.md) for pick status, settled, and record.

Not included: calibration or Brier scores, other users' picks, exports, or switching sides (that happens on the [game](sports-predictions.spec.md)).

## User sees every pick they've made

| Column    | Shows                                                                                    |
| --------- | ---------------------------------------------------------------------------------------- |
| Event     | Both teams' badges and names                                                             |
| Date      | The game's date                                                                          |
| Your pick | The side with its line ("Lakers −1.5"), and the market type                              |
| Odds      | The locked-in odds as a whole percentage                                                 |
| Score     | The final score, or the combined score for a total. "—" until the game ends              |
| Result    | Upcoming, Pending, Won, or Lost                                                          |
| Points    | Signed, one decimal. "—" until settled                                                   |

- No picks at all: "No picks yet — head to a league and pick your first game.", and nothing else.
- Failed: "Couldn't load picks. Try refreshing."

## User sees a summary of their results

- **Total points** is the largest thing on the page, with **Record**, **Win rate**, and **Current streak** (consecutive same-result picks back from the most recent game).
- With nothing settled, total points is a neutral "0.0" and the rest show "—".
- Below, the pulse line draws the 24 most recent settled picks.

## User sees what settled since their last visit

- One ticket per pick, up to 6, latest game first, then "And N more in the list below." The heading adds up wins, losses, and points.
- Reopening within 30 minutes counts as the same visit.
- The last visit is remembered per browser. The first visit shows the last 7 days as "Settled this week".
- It ignores the page's filters, and it's hidden when nothing has settled.

## User sees charts of their performance

- **Points over time:** the running total by game date, with a zero line.
- **Win rate by league** and **by bet type:** a bar per group, highest first, with a line at 50%, plus its record and points.
- The win rate charts are titled by points, because a high win rate on favorites can still lose points: "NFL earns you the most", "Moneylines earn you the most", or "Totals cost you the most" when the worst type is below zero.
  - This needs two groups with at least 5 settled picks each. Otherwise the title is the chart's plain name.
- With nothing settled: "Charts appear once your first pick settles." If charts fail to load, they're hidden.

## User can filter, sort, and page through picks

- Filters: league, market type, result, and a from/to game date (whole days in the user's time zone, both included). "Clear" resets them.
- The summary and charts follow every filter except result, so filtering to "Won" doesn't make the win rate 100%.
- Date, Odds, and Points sort, newest first by default. Clicking the active column flips it. Unsettled picks count as 0 points.
- 20 picks per page. Changing a filter or the sort returns to page 1.
- No matches: "No picks match these filters."
- Filters, sort, and page live in the URL.

## User can remove an upcoming pick

_Not built yet._

- Upcoming rows have a remove action that asks for confirmation, then deletes the pick and updates the page.
- If the game has started, it fails with a locked message and the row shows as Pending.
