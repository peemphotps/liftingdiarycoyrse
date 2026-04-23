import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import { db } from '@/src/db';
import { workouts, workoutExercises, exercises, sets } from '@/src/db/schema';
import { eq, and, gte, lt } from 'drizzle-orm';
import WorkoutList from './WorkoutList';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');

  const { date: dateParam } = await searchParams;
  const selectedDate = dateParam ?? new Date().toISOString().slice(0, 10);

  const dayStart = new Date(selectedDate + 'T00:00:00.000Z');
  const dayEnd = new Date(selectedDate + 'T23:59:59.999Z');

  const rows = await db
    .select({
      workoutId: workouts.id,
      workoutName: workouts.name,
      workoutNotes: workouts.notes,
      startedAt: workouts.startedAt,
      finishedAt: workouts.finishedAt,
      exerciseName: exercises.name,
      muscleGroup: exercises.muscleGroup,
      orderIndex: workoutExercises.orderIndex,
      setNumber: sets.setNumber,
      setType: sets.setType,
      reps: sets.reps,
      weight: sets.weight,
      durationSeconds: sets.durationSeconds,
    })
    .from(workouts)
    .leftJoin(workoutExercises, eq(workoutExercises.workoutId, workouts.id))
    .leftJoin(exercises, eq(exercises.id, workoutExercises.exerciseId))
    .leftJoin(sets, eq(sets.workoutExerciseId, workoutExercises.id))
    .where(
      and(
        eq(workouts.userId, userId),
        gte(workouts.startedAt, dayStart),
        lt(workouts.startedAt, dayEnd),
      )
    )
    .orderBy(workouts.startedAt, workoutExercises.orderIndex, sets.setNumber);

  type ExerciseEntry = { name: string; muscleGroup: string; sets: { setNumber: number; setType: string; reps: number | null; weight: number | null; durationSeconds: number | null }[] };
  type WorkoutEntry = { id: string; name: string | null; notes: string | null; startedAt: string; finishedAt: string | null; exercises: Map<string, ExerciseEntry> };

  const workoutMap = new Map<string, WorkoutEntry>();

  for (const row of rows) {
    if (!workoutMap.has(row.workoutId)) {
      workoutMap.set(row.workoutId, {
        id: row.workoutId,
        name: row.workoutName,
        notes: row.workoutNotes,
        startedAt: row.startedAt.toISOString(),
        finishedAt: row.finishedAt?.toISOString() ?? null,
        exercises: new Map(),
      });
    }
    const workout = workoutMap.get(row.workoutId)!;

    if (row.exerciseName && row.muscleGroup) {
      const exKey = `${row.orderIndex}-${row.exerciseName}`;
      if (!workout.exercises.has(exKey)) {
        workout.exercises.set(exKey, { name: row.exerciseName, muscleGroup: row.muscleGroup, sets: [] });
      }
      if (row.setNumber !== null) {
        workout.exercises.get(exKey)!.sets.push({
          setNumber: row.setNumber,
          setType: row.setType!,
          reps: row.reps,
          weight: row.weight,
          durationSeconds: row.durationSeconds,
        });
      }
    }
  }

  const workoutList = Array.from(workoutMap.values()).map((w) => ({
    id: w.id,
    name: w.name,
    notes: w.notes,
    startedAt: w.startedAt,
    finishedAt: w.finishedAt,
    exercises: Array.from(w.exercises.values()).map((e) => ({
      name: e.name,
      muscleGroup: e.muscleGroup,
      sets: e.sets,
    })),
  }));

  return <WorkoutList selectedDate={selectedDate} workouts={workoutList} />;
}
