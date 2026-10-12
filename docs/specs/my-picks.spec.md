# My Picks

## Why do we need this?

Making picks is only half the fun. The other half is coming back to see how they played out: which ones hit, how many points you're up or down, whether you're on a streak, and which leagues or bet types you're actually good at. My Picks is the one place that keeps a user's full history and turns it into a record worth checking.

## Requirements

- User can see every pick they've made, with its result and points.
- User sees a summary of their pick stats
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

- Three tiles:
  - **Win rate:** won ÷ (won + lost) as a whole percentage, captioned "W–L settled" (e.g. "7–3 settled"). It shows "—" and "No settled picks yet" when nothing has settled.
  - **Total points:** the sum of points on settled picks, signed with one decimal. It's green when positive, red when negative, and neutral at zero.
  - **Streak:** the number of consecutive same-result settled picks, counting back from the most recent game. It's captioned "wins in a row" (green) or "losses in a row" (red), and shows "—" and "No streak yet" when nothing has settled.
- Upcoming and Pending picks never count toward any tile.
- Tiles follow the league, market type, and date filters, but **not** the result filter. Filtering to "Won" doesn't turn the win rate into 100%.

### User sees charts which help analyze the pick performance

- Three charts:
  - **Points over time:** running total of points across settled picks, ordered by game date, with a dashed zero line. The tooltip shows the date and the running total.
  - **Win rate by league:** one bar per league with settled picks, sorted highest win rate first, each labeled with its percentage. The tooltip shows win rate & W–L
  - **Win rate by market type:** the same chart for Moneyline, Spread, and Total.
- Charts follow the league, market type, and date filters, but not the result filter, the same as the tiles.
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
- With picks, but none matching the filters: "No picks match these filters." Tiles and charts still show for the non-result filters.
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
- Removing asks for confirmation first. On confirm, the row disappears, and tiles, charts, and totals update.
- If the game started in the meantime, removal fails with a message that the pick is locked. The row then shows as Pending.
- Removal behavior is the same as removing from the game card (see [sports-predictions](sports-predictions.spec.md)).
