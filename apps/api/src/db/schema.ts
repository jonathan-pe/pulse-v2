import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  timestamp,
  boolean,
  index,
  uniqueIndex,
  numeric,
  integer,
} from "drizzle-orm/pg-core";

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  picks: many(pick),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

export const league = pgTable("league", {
  id: text("id").primaryKey(), // fixed seed (seed-leagues.ts), never ingested
  name: text("name").notNull(),
  polymarketTagSlug: text("polymarket_tag_slug").notNull().unique(),
});

export const team = pgTable(
  "team",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    leagueId: text("league_id")
      .notNull()
      .references(() => league.id),
    name: text("name").notNull(),
    // Null until Polymarket's /teams lookup matches this team; UI falls back to an initials badge.
    logoUrl: text("logo_url"),
    color: text("color"),
    record: text("record"), // Polymarket's W-L(-T) string, e.g. "7-9-1"
  },
  (table) => [uniqueIndex("team_league_name_idx").on(table.leagueId, table.name)],
);

export const event = pgTable(
  "event",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    externalId: text("external_id").notNull().unique(),
    leagueId: text("league_id")
      .notNull()
      .references(() => league.id),
    teamAId: text("team_a_id")
      .notNull()
      .references(() => team.id),
    teamBId: text("team_b_id")
      .notNull()
      .references(() => team.id),
    title: text("title").notNull(),
    // withTimezone: bare timestamps shift by the reader's local zone, and these are real instants.
    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    status: text("status", { enum: ["scheduled", "closed", "resolved"] })
      .notNull()
      .default("scheduled"),
    // Ranks "popular" events only; never used in scoring.
    volume: numeric("volume").notNull().default("0"),
    // Set when the real game ends, usually before the market resolves.
    teamAScore: integer("team_a_score"),
    teamBScore: integer("team_b_score"),
    // No period/clock alongside this: ingestion runs every 15min, so only a boolean stays accurate.
    isLive: boolean("is_live").notNull().default(false),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("event_league_status_idx").on(table.leagueId, table.status)],
);

export const market = pgTable(
  "market",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    externalId: text("external_id").notNull().unique(),
    conditionId: text("condition_id").notNull().unique(),
    eventId: text("event_id")
      .notNull()
      .references(() => event.id),
    marketType: text("market_type", { enum: ["moneyline", "spreads", "totals"] }).notNull(),
    line: numeric("line"), // null for moneyline
    outcomeAName: text("outcome_a_name").notNull(),
    outcomeAPrice: numeric("outcome_a_price").notNull(), // 0-1 probability
    outcomeBName: text("outcome_b_name").notNull(),
    outcomeBPrice: numeric("outcome_b_price").notNull(),
    status: text("status", { enum: ["scheduled", "closed", "resolved"] })
      .notNull()
      .default("scheduled"),
    resolvedOutcomeIndex: integer("resolved_outcome_index"), // 0 | 1, null until resolved
    volume: numeric("volume").notNull().default("0"), // picks the default line client-side; never used in scoring
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("market_event_idx").on(table.eventId),
    index("market_status_idx").on(table.status),
  ],
);

export const pick = pgTable(
  "pick",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    marketId: text("market_id")
      .notNull()
      .references(() => market.id, { onDelete: "cascade" }),
    outcomeIndex: integer("outcome_index").notNull(), // 0 | 1 — matches market.outcomeA/BName
    priceAtPick: numeric("price_at_pick").notNull(), // snapshot — market prices are overwritten every sync
    // Only permanent states persist; upcoming/pending are derived live via scorePick().
    settledStatus: text("settled_status", { enum: ["won", "lost"] }),
    points: numeric("points"),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("pick_user_market_idx").on(table.userId, table.marketId),
    index("pick_market_idx").on(table.marketId),
  ],
);

export const teamRelations = relations(team, ({ one, many }) => ({
  league: one(league, {
    fields: [team.leagueId],
    references: [league.id],
  }),
  homeEvents: many(event, { relationName: "teamA" }),
  awayEvents: many(event, { relationName: "teamB" }),
}));

export const eventRelations = relations(event, ({ one, many }) => ({
  league: one(league, {
    fields: [event.leagueId],
    references: [league.id],
  }),
  teamA: one(team, {
    fields: [event.teamAId],
    references: [team.id],
    relationName: "teamA",
  }),
  teamB: one(team, {
    fields: [event.teamBId],
    references: [team.id],
    relationName: "teamB",
  }),
  markets: many(market),
}));

export const marketRelations = relations(market, ({ one, many }) => ({
  event: one(event, {
    fields: [market.eventId],
    references: [event.id],
  }),
  picks: many(pick),
}));

export const pickRelations = relations(pick, ({ one }) => ({
  user: one(user, { fields: [pick.userId], references: [user.id] }),
  market: one(market, { fields: [pick.marketId], references: [market.id] }),
}));
