import { sql } from 'drizzle-orm'
import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  date,
  varchar,
  json,
  uniqueIndex,
  index,
  check,
} from 'drizzle-orm/pg-core'

/** Von connect-pg-simple verwaltete Session-Tabelle, siehe Plan Abschnitt 3 ("session"). */
export const session = pgTable(
  'session',
  {
    sid: varchar('sid').primaryKey(),
    sess: json('sess').notNull(),
    expire: timestamp('expire', { precision: 6 }).notNull(),
  },
  (table) => [index('idx_session_expire').on(table.expire)],
)

export const clubs = pgTable('clubs', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  name: text('name').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    clubId: uuid('club_id')
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    username: text('username').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    role: text('role').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('users_club_id_idx').on(table.clubId),
    uniqueIndex('users_club_role_unique').on(table.clubId, table.role),
    check('users_role_check', sql`${table.role} IN ('trainer', 'member')`),
  ],
)

export const members = pgTable(
  'members',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    clubId: uuid('club_id')
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    archived: boolean('archived').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('members_club_id_idx').on(table.clubId)],
)

export const trainingDays = pgTable(
  'training_days',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    clubId: uuid('club_id')
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    fieldCount: integer('field_count').notNull(),
    status: text('status').notNull(),
    strengthOrder: jsonb('strength_order').notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('training_days_one_running_per_club')
      .on(table.clubId)
      .where(sql`${table.status} = 'running'`),
    check('training_days_status_check', sql`${table.status} IN ('running', 'finished')`),
  ],
)

export const rounds = pgTable(
  'rounds',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    trainingDayId: uuid('training_day_id')
      .notNull()
      .references(() => trainingDays.id, { onDelete: 'cascade' }),
    sequence: integer('sequence').notNull(),
    pausedPlayerIds: jsonb('paused_player_ids').notNull().default([]),
    singlesFieldNumber: integer('singles_field_number'),
    singlesPlayerA: uuid('singles_player_a').references(() => members.id),
    singlesPlayerB: uuid('singles_player_b').references(() => members.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('rounds_training_day_sequence_idx').on(table.trainingDayId, table.sequence)],
)

export const doubleCourts = pgTable(
  'double_courts',
  {
    id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
    roundId: uuid('round_id')
      .notNull()
      .references(() => rounds.id, { onDelete: 'cascade' }),
    fieldNumber: integer('field_number').notNull(),
    teamAPlayer1: uuid('team_a_player1')
      .notNull()
      .references(() => members.id),
    teamAPlayer2: uuid('team_a_player2')
      .notNull()
      .references(() => members.id),
    teamBPlayer1: uuid('team_b_player1')
      .notNull()
      .references(() => members.id),
    teamBPlayer2: uuid('team_b_player2')
      .notNull()
      .references(() => members.id),
  },
  (table) => [uniqueIndex('double_courts_round_field_idx').on(table.roundId, table.fieldNumber)],
)
