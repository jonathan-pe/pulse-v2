# Glossary

Shared terms used across the [specs](specs/). A spec's own `## Terminology` section is only for terms specific to that spec.

- **Game**: one real-world matchup between two teams in a supported league (NBA, WNBA, NFL, NHL, MLB).
- **Market**: one yes/no question about a game with exactly two sides, each with its own odds. Pulse offers three market types per game:
- **Line**: the number a spread or total market is built around (e.g. −1.5, 224.5). A game can have several lines per market type; Pulse offers one.
- **Odds**: the market's current chance for a side, shown as a percentage. Sourced from Polymarket.
- **Volume**: how much has been traded on Polymarket for a game or market. Used only to rank popularity, never in scoring.
- **Pick**: a user's confirmed side on one market, with the odds locked in at confirmation. One per user per market, and only one moneyline or spread pick per game.
- **Staged pick**: a side sitting in the pick slip that hasn't been confirmed yet. It isn't saved and doesn't count.
- **Pick slip**: the bar at the bottom of the screen where staged picks are reviewed, then confirmed or cleared.
- **Lock**: the point after which a market can't be picked, switched, or have its pick removed. That's when the game starts or the market closes, whichever comes first.
- **Pick status**:
  - **Upcoming**: not locked yet.
  - **Pending**: locked, result not official yet.
  - **Won** / **Lost**: result official. See [scoring](specs/scoring.spec.md).
- **Settled**: a pick that is Won or Lost.
- **Record**: a user's settled wins–losses (e.g. "7–3"), overall or per league.
- **Live**: a game Polymarket reports as currently in progress.
