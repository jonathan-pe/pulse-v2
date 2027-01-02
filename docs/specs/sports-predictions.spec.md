# Sports Predictions

## Why do we need this?

Sports are a major category when it comes to prediction markets. Pulse should support this major category that most prediction market users would be looking for

## Requirements

- Visitor can browse upcoming games by sport and league.
- Visitor sees popular games on the home page.
- User sees their recent form on the home page.
- Visitor sees each game's moneyline, spread, and total odds, kept current with the market.
- Visitor sees which games are live.
- Visitor can build picks in a pick slip before confirming them.
- User can confirm staged picks, locking in the odds shown at that moment.
- User can switch a confirmed pick to the other side until the game starts.
- User can remove a confirmed pick until the game starts.
- User sees their own confirmed picks on each game.

### Terminology

**Moneyline**: market that wins based on which team wins.
**Spread**: market that wins whether a team wins by more than, or loses by less than, the line.
**Total**: market that wins whether the combined score goes over or under the line.

## Non-requirements

- Picking a game after it starts.

## Design

### Visitor can browse upcoming games by sport and league.

- Supported leagues, grouped by sport (e.g. Basketball (NBA, WNBA), Football (NFL), Hockey (NHL), Baseball (MLB))
- The header links to Home and to every league that currently has open games. Signed in, it also links to My Picks.
  - On phones and small windows these links sit on their own row, which scrolls sideways.
- A sport page (e.g. Basketball) shows open games from every league in that sport
- A league page (e.g. NBA) shows only that league's games.
- Both pages have a "Leagues" side list with every league that has open games and a count of its open games. Below 1400 px wide it is hidden, since the header has the same links.
  - The current league is highlighted on a league page.
- Games are grouped under date headings (e.g. "Tue, September 23") in the visitor's local time zone, earliest first.
- Only games open for picks are shown
  - A game disappears once it starts or once its markets close.
- Games appear about 14 days before they start. Nothing further out is shown.
- An unknown sport or league in the URL shows a not-found page. So does a league under the wrong sport (e.g. `/sports/hockey/nba`).
- With no open games: "No open games right now. Check back closer to game time."
- If games fail to load: "Couldn't load markets. Try refreshing."
- Browsing never requires signing in.

### Visitor sees popular games on the home page.

- "Popular" shows up to 6 open games from any league, ranked by the game's total market volume, highest first.
- The most popular game is featured at the top as a face-off: one panel per team in its team color, sized by its chance to win. Its spread and total sit underneath, as they do for every game.
  - If that game has no open moneyline, nothing is featured and it's listed with the rest.
- The pick slip sits beside the Popular games and works exactly as it does on sport and league pages.
- Empty and error messages match the sport and league pages.

### User sees their recent form on the home page.

- The "pulse line" draws the user's 14 most recent settled picks, oldest first. A win spikes up, a loss dips down, and a taller spike means more points.
- Next to it are the user's overall record and total points, linking to My Picks.
- The header shows total points on every page.
- With nothing settled yet, or signed out, neither is shown.

### Visitor sees each game's moneyline, spread, and total odds, kept current with the market.

- Each game is a face-off: two panels side by side in the team colors. Each shows the team's logo (if it has one), name, season record, and chance to win, and the likelier team gets the wider panel.
  - When both teams have nearly the same color, the second team gets a darker or lighter shade of its own so the panels stay distinct.
- Each team's spread is a darker strip attached to the bottom of its panel, in the team's color and the same width, labeled "spread".
- The total is a neutral row under that, with Under on the left and Over on the right.
- A picked side fills with its full color and gets an outline: the team's color for a spread, violet for a total. A picked spread also detaches from the panel above it, so it doesn't look like a moneyline pick.
- A bet the game doesn't have, or one that has closed, is left out.
- Prices show as percentages with one decimal (e.g. "62.5%").
- Next to each price is the number of points that side earns if it hits (e.g. "+15.8"). See [scoring](scoring.spec.md).
- Every bet is visible at once on every screen size, phones included.
- When a game has several spread or total lines, only the one closest to 50/50 is shown. If the user already picked a different line, that line is shown instead.
  - When lines 3 or more points apart all sit within 2% of 50%, the prices aren't real yet, so that bet is left out until they are.
- If the moneyline is missing or has closed, the panels show a dash instead of a price.
- Odds refresh from Polymarket about every 15 minutes.

### Visitor sees which games are live.

- A game that's in progress shows a pulsing "LIVE" label and "updated Xm ago" (or "just now" / "Xh ago") in place of its start time. This is an honest signal that data refreshes about every 15 minutes, not in real time.
- A live game is still listed only while at least one of its markets is open for picks.
- Games that aren't live show their start time (e.g. "7:30 PM").

### Visitor can build picks in a pick slip before confirming them

- Clicking a price stages it and the pick is added to the pick slip
- A user can stage several markets from the same game (e.g. moneyline and total)
  - The moneyline and the spread can't be combined, because a dominant team usually covers both. Staging one takes the other out of the slip. Either one can go with the total.
- The slip groups staged picks by game, in the order each game was first staged
- Each slip entry shows:
  - team badge (or an up/down arrow for Over/Under)
  - pick (e.g. "Lakers −1.5", "Over 224.5")
  - market type
  - current price as a percentage
  - points if it hits and points if it misses
  - remove button
- The slip header shows how many picks are staged.
- Below the entries, the slip totals the points if every pick hits and if every pick misses.
- On phones and small windows, the slip is a bar fixed to the bottom of the screen with the pick count, both totals, and the confirm button. It appears once something is staged, and tapping it opens the full list.
- "Clear" removes every staged pick.
- Signed-out visitors can stage picks. The slip then shows "Sign in to confirm your picks." with "Sign in" and "Clear" instead of a confirm button.

### User can confirm staged picks, locking in the odds shown at that moment.

- "Confirm N picks" (or "Confirm 1 pick") submits every staged pick
- Each pick succeeds or fails on its own
  - Successful picks leave the slip and show as confirmed on the game
  - The slip then shows "Locked in" with the confirmed picks at the odds that were recorded, the points if they all hit, and a link to My Picks. It stays until it's dismissed or another price is clicked.
  - Failed picks stay in the slip with the reason underneath (e.g. the market locked because the game started).
- Picks staged while a confirm is in progress are kept and aren't also submitted
- The odds recorded for a pick are the market's odds at the moment of confirming
- A user holds at most one pick per market, and at most one moneyline or spread pick per game.
  - Confirming a moneyline or spread pick replaces a confirmed one of the other kind on that game. The slip says which pick it replaces.
  - Until it's confirmed, the old pick still counts. Clicking the old pick again cancels the replacement.
  - If the old pick's market has already closed, it stays and the new pick fails with the reason.
- A pick can't be confirmed once its game has started or its market has closed

### User can switch a confirmed pick to the other side until the game starts.

- Clicking the other side of a confirmed market stages the switch in the slip
  - Confirming replaces the old pick with the new side at the odds at the moment of confirming.
- Once the game starts, the pick can no longer be switched.

### User can remove a confirmed pick until the game starts.

- **From the game card:** clicking your confirmed price stages a removal.
  - The slip shows the entry marked as a removal, and the cell shows it's pending removal. 
  - Confirming the slip deletes the pick. 
  - Clicking the price again, or removing the entry from the slip, cancels the removal.
- **From My Picks:** every Upcoming pick has a remove action. It asks for confirmation, then deletes the pick.
- Once the game starts, removal is not offered
  - Any removal still in the slip at that point fails with the same locked message as other picks.

### User sees their own confirmed picks on each game.

- A confirmed price cell has a solid fill
- Staged cells are outlined
- A signed-out visitor never sees confirmed styling.
