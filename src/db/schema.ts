import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  timestamp,
  boolean,
  index,
  uniqueIndex,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';
import type { InferSelectModel, InferInsertModel } from 'drizzle-orm';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const muscleGroupEnum = pgEnum('muscle_group', [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'full_body',
  'other',
]);

export const setTypeEnum = pgEnum('set_type', [
  'warmup',
  'working',
  'dropset',
  'failure',
  'amrap',
]);

// ─── Table 1: exercises (global catalog) ──────────────────────────────────────

export const exercises = pgTable(
  'exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    muscleGroup: muscleGroupEnum('muscle_group').notNull().default('other'),
    description: text('description'),
    isCustom: boolean('is_custom').notNull().default(false),
    // null = global/system exercise; Clerk userId if user-created custom exercise
    createdByUserId: text('created_by_user_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('exercises_name_idx').on(table.name),
    index('exercises_created_by_user_id_idx').on(table.createdByUserId),
    uniqueIndex('exercises_name_global_unique_idx')
      .on(table.name)
      .where(sql`created_by_user_id IS NULL`),
  ]
);

// ─── Table 2: workouts (a session) ────────────────────────────────────────────

export const workouts = pgTable(
  'workouts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id').notNull(),
    name: text('name'),
    notes: text('notes'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('workouts_user_id_started_at_idx').on(table.userId, table.startedAt),
  ]
);

// ─── Table 3: workout_exercises (join: workout <-> exercise, ordered) ──────────

export const workoutExercises = pgTable(
  'workout_exercises',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workoutId: uuid('workout_id')
      .notNull()
      .references(() => workouts.id, { onDelete: 'cascade' }),
    exerciseId: uuid('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'restrict' }),
    orderIndex: integer('order_index').notNull().default(1),
    notes: text('notes'),
  },
  (table) => [
    index('workout_exercises_workout_id_idx').on(table.workoutId),
    index('workout_exercises_exercise_id_idx').on(table.exerciseId),
  ]
);

// ─── Table 4: sets ────────────────────────────────────────────────────────────

export const sets = pgTable(
  'sets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    workoutExerciseId: uuid('workout_exercise_id')
      .notNull()
      .references(() => workoutExercises.id, { onDelete: 'cascade' }),
    setNumber: integer('set_number').notNull(),
    setType: setTypeEnum('set_type').notNull().default('working'),
    reps: integer('reps'),
    weight: real('weight'),             // kg; null for bodyweight exercises
    durationSeconds: integer('duration_seconds'), // for timed sets / planks
    rpe: real('rpe'),                   // Rate of Perceived Exertion 1–10
    completed: boolean('completed').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('sets_workout_exercise_id_idx').on(table.workoutExerciseId),
  ]
);

// ─── Relations ────────────────────────────────────────────────────────────────

export const workoutsRelations = relations(workouts, ({ many }) => ({
  workoutExercises: many(workoutExercises),
}));

export const exercisesRelations = relations(exercises, ({ many }) => ({
  workoutExercises: many(workoutExercises),
}));

export const workoutExercisesRelations = relations(workoutExercises, ({ one, many }) => ({
  workout: one(workouts, {
    fields: [workoutExercises.workoutId],
    references: [workouts.id],
  }),
  exercise: one(exercises, {
    fields: [workoutExercises.exerciseId],
    references: [exercises.id],
  }),
  sets: many(sets),
}));

export const setsRelations = relations(sets, ({ one }) => ({
  workoutExercise: one(workoutExercises, {
    fields: [sets.workoutExerciseId],
    references: [workoutExercises.id],
  }),
}));

// ─── TypeScript types ─────────────────────────────────────────────────────────

export type Exercise           = InferSelectModel<typeof exercises>;
export type NewExercise        = InferInsertModel<typeof exercises>;

export type Workout            = InferSelectModel<typeof workouts>;
export type NewWorkout         = InferInsertModel<typeof workouts>;

export type WorkoutExercise    = InferSelectModel<typeof workoutExercises>;
export type NewWorkoutExercise = InferInsertModel<typeof workoutExercises>;

export type Set                = InferSelectModel<typeof sets>;
export type NewSet             = InferInsertModel<typeof sets>;
