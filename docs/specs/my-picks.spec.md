# My Picks

## Why do we need this?

Making picks is only half the fun. The other half is coming back to see how they played out: which ones hit, how many points you're up or down, whether you're on a streak, and which leagues or bet types you're actually good at. My Picks is the one place that keeps a user's full history and turns it into a record worth checking.

## Requirements

- User can see every pick they've made, with its result and points.
- User sees a summary of their pick stats
- User sees what settled since their last visit
- User sees charts which help analyze the pick performance
- User can filter their picks
- User can sort their picks
- User can page through their picks.
- User can remove an upcoming pick.

## Non-requirements

- Not calibration or Brier score anywhere on the page.
- Not viewing other users' picks or comparing with them.
- Not exporting picks.
- Not editing a pick's side here. Switching sides happens on the game card (see [sports-predictions](sports-predictions.spec.md)).

## Terminology

See [glossary](../glossary.md) for pick status (Upcoming, Pending, Won, Lost), settled, and record.

## Design

### User can see every pick they've made, with its result and points.

- The page shows every pick the user has made, whatever its status
- Each row shows:
  - **Event:** both teams' badges and names ("Team A vs. Team B").
  - **Date:** the game's date, e.g. "Sep 23".
  - **Your pick:** the side picked, with its line for spreads and totals (e.g. "Lakers −1.5", "Over 224.5"), and the market type underneath.
  - **Odds:** the odds locked in when the pick was confirmed, as a whole percentage (e.g. "38%").
  - **Score:** the final score once the game has ended ("27–7" for moneyline and spread picks; the combined total, e.g. "34", for totals picks). It shows "—" until then. The score can appear before the pick settles.
  - **Result:** an Upcoming, Pending, Won, or Lost badge (grey, amber, green, red).
  - **Points:** signed with one decimal (e.g. "+17.3", "−5.2"), green when ≥ 0 and red when negative. It shows "—" until settled.
- With no picks at all: "No picks yet — head to a league and pick your first game." Stats, charts, filters, and table are hidden.
- If loading fails: "Couldn't load picks. Try refreshing."

### User sees a summary of their pick stats

- The page opens with four figures:
  - **Total points:** the largest thing on the page. The sum of points on settled picks, signed with one decimal. It's green when positive, red when negative, and a neutral "0.0" when nothing has settled.
  - **Record:** won–lost (e.g. "42–29").
  - **Win rate:** won ÷ (won + lost) as a whole percentage.
  - **Current streak:** the number of consecutive same-result settled picks, counting back from the most recent game (e.g. "4 wins" in green, "2 losses" in red).
  - Record, win rate, and streak show "—" when nothing has settled.
- Under them, the pulse line from the home page draws the 24 most recent settled picks. It's hidden when nothing has settled.
- Upcoming and Pending picks never count toward any figure.
- The figures and pulse line follow the league, market type, and date filters, but **not** the result filter. Filtering to "Won" doesn't turn the win rate into 100%.

### User sees what settled since their last visit

- "Settled since your last visit" shows one ticket per pick that settled after the previous visit: the pick, its market and odds, Won or Lost, the matchup, the final score (once known), and the points.
- The heading also gives the won and lost count and the points they add up to.
- Up to 6 tickets show, latest game first. If there are more: "And N more in the list below."
- Opening the page again within 30 minutes counts as the same visit, so a refresh doesn't clear the tickets.
- The last visit is remembered per browser, not per account. On the first visit from a browser it shows the last 7 days, headed "Settled this week".
- It ignores the page's filters, and it's hidden when nothing has settled.

### User sees charts which help analyze the pick performance

- Three charts:
  - **Points over time:** running total of points across settled picks, ordered by game date, with a dashed zero line. The tooltip shows the date and the running total.
  - **Win rate by league:** one bar per league with settled picks, sorted highest win rate first, with a line marking 50%. Each shows its win rate, won and lost count, and points.
  - **Win rate by bet type:** the same chart for Moneylines, Spreads, and Totals.
- The two win rate charts are titled with what stands out, judged by points, because a high win rate on favorites can still lose points (see [scoring](scoring.spec.md)):
  - League: "NFL earns you the most", when the best league is above zero.
  - Bet type: "Totals cost you the most" when the worst type is below zero, otherwise "Moneylines earn you the most".
  - Only groups with at least 5 settled picks count, and there must be at least two of them. Otherwise the title is "Win rate by league" or "Win rate by bet type".
- Charts follow the league, market type, and date filters, but not the result filter, the same as the figures.
- With no settled picks in the current filters: "Charts appear once your first pick settles."
- If charts fail to load, the chart area is hidden. The rest of the page still works.

### User can filter their picks

- The filter bar has:
  - league: "All leagues" or one league
  - market type: "All markets", Moneyline, Spread, or Total
  - result: "All results", Won, Lost, Pending, or Upcoming
  - a from/to date range on the game date (either end optional, both inclusive)
- Each filter takes one value at a time.
- "Clear" appears when any filter is active and resets all of them.
- Changing any filter returns to page 1.
- With picks, but none matching the filters: "No picks match these filters." Figures and charts still show for the non-result filters.
- Filters, sort, and page live in the URL, so refresh, back/forward, and shared links keep them.

### User can sort their picks

- Date, Odds, and Points column headings are sortable. The default is Date, newest first.
- Clicking the active heading flips between descending and ascending. Clicking a different heading sorts by it, descending.
- The active heading shows an up or down arrow. The others show a neutral sort icon.
- When sorting by points, unsettled picks sort as 0.
- Changing sort returns to page 1.

### User can page through their picks

- 20 picks per page.
- The footer shows the range and total (e.g. "21–40 of 57") and "Page 2 of 3", with previous and next buttons. Each button is disabled at its end.

### User can remove an upcoming pick

- Only rows with an Upcoming result have a remove action.
- Removing asks for confirmation first. On confirm, the row disappears, and figures and charts update.
- If the game started in the meantime, removal fails with a message that the pick is locked. The row then shows as Pending.
- Removal behavior is the same as removing from the game card (see [sports-predictions](sports-predictions.spec.md)).
