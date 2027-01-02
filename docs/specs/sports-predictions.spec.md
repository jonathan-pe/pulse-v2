# Sports Predictions

Browse real sports markets and make picks on them. See the [glossary](../glossary.md) for market types, pick, lock, and staged pick, and [scoring](scoring.spec.md) for points.

## Visitor can browse open games by sport and league

- Leagues by sport: Basketball (NBA, WNBA), Football (NFL), Hockey (NHL), Baseball (MLB).
- The header links to Home and to every league with open games, plus My Picks when signed in. On small screens the links get their own row, which scrolls sideways.
- A sport page shows all its leagues. A league page shows one.
- Games are grouped by date in the visitor's time zone, earliest first, two across (one on small screens).
- A game is listed from about 14 days before it starts until it starts or its markets close.
- An unknown sport or league, or a league under the wrong sport, shows a not-found page.
- Empty: "No open games right now. Check back closer to game time." Failed: "Couldn't load markets. Try refreshing."
- No sign-in needed.

## Visitor sees popular games on the home page

- Up to 6 open games from any league, by game volume.
- The top game is featured larger. If it has no open moneyline, nothing is featured and it's listed with the rest.

## User sees their recent form on the home page

- The "pulse line" draws the 14 most recent settled picks, oldest first: wins spike up, losses dip down, taller means more points.
- Their record and total points sit next to it and link to My Picks. The header shows total points on every page.
- Hidden when signed out or nothing has settled.

## Visitor sees each game's odds

- A game is a face-off: one panel per team in its color, with logo, name, season record, and chance to win. The likelier team's panel is wider.
- Each team's spread is attached under its panel. The total is a neutral row below, Under on the left and Over on the right.
- Teams with nearly the same color get distinct shades.
- Every price shows one decimal (e.g. "62.5%") and the points it earns if it hits (e.g. "+15.8").
- A missing or closed spread or total is left out. A missing or closed moneyline shows a dash.
- Of several lines, the one closest to 50/50 shows, unless the user already picked another.
  - When lines 3 or more points apart all sit within 2% of 50%, the prices aren't real yet, so that bet is left out.
- Odds refresh from Polymarket about every 15 minutes.
- A listed game that Polymarket reports as in progress shows "LIVE" and "updated Xm ago" instead of its start time.

## Visitor can build picks in a pick slip

- Clicking a price stages it, and clicking it again unstages it.
- The slip appears at the bottom of every page with games once something is staged, and keeps its picks while the visitor moves around the site.
- A moneyline and a spread on the same game can't be combined, because a dominant team usually covers both. Staging one removes the other. A total goes with either.
- Each entry shows the pick, its current odds, the market type (or the game, for a total), points if it hits or misses, and a remove button.
- The slip shows the points if every pick hits and if every pick misses. "Clear" removes them all.
- Signed out, "Sign in to confirm" replaces the confirm button.

## User can confirm staged picks

- "Confirm N picks" submits them all. Each succeeds or fails on its own.
- A pick records the market's odds at the moment of confirming.
- Confirmed picks leave the slip and appear under "Locked in" with their points and a link to My Picks. It stays until it's dismissed or another price is clicked.
- Failed picks stay in the slip with the reason.
- Picks staged during a confirm are kept and not submitted.
- A user holds one pick per market, and one moneyline or spread pick per game. Confirming the other kind replaces it, and the slip says so first.
  - If the old pick's market has closed, the old pick stays and the new one fails.
- A locked market can't be picked.

## User sees and can change their picks until the game starts

- A confirmed price is outlined with a check mark. Signed-out visitors never see one.
- Clicking the other side stages a switch. Confirming it replaces the pick at the current odds.
- Clicking the confirmed side again cancels a staged switch.
- _Not built yet:_ with no switch staged, clicking the confirmed price stages a removal, which confirming the slip carries out. Clicking again cancels it.
