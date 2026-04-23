'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { Dumbbell, Clock, Timer, ChevronRight } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';

// ─── Types ────────────────────────────────────────────────────────────────────

type SetSummary = {
  setNumber: number;
  setType: string;
  reps: number | null;
  weight: number | null;
  durationSeconds: number | null;
};

type ExerciseWithSets = {
  name: string;
  muscleGroup: string;
  sets: SetSummary[];
};

type WorkoutWithExercises = {
  id: string;
  name: string | null;
  notes: string | null;
  startedAt: string;
  finishedAt: string | null;
  exercises: ExerciseWithSets[];
};

type Props = {
  workouts: WorkoutWithExercises[];
  selectedDate: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(date: Date): string {
  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day !== 11 ? 'st'
    : day % 10 === 2 && day !== 12 ? 'nd'
    : day % 10 === 3 && day !== 13 ? 'rd'
    : 'th';
  return `${day}${suffix} ${format(date, 'MMM yyyy')}`;
}

function formatTime(iso: string): string {
  return format(new Date(iso), 'h:mm a');
}

function formatDuration(start: string, end: string | null): string {
  if (!end) return 'In progress';
  const mins = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

function summarizeSets(sets: SetSummary[]): string {
  if (sets.length === 0) return '—';
  const working = sets.filter(
    (s) => s.setType === 'working' || s.setType === 'amrap' || s.setType === 'failure'
  );
  const display = working.length > 0 ? working : sets;

  const groups: { label: string; count: number }[] = [];
  for (const s of display) {
    let label = '';
    if (s.durationSeconds) label = `${s.durationSeconds}s`;
    else if (s.reps && s.weight) label = `${s.weight}kg × ${s.reps}`;
    else if (s.reps) label = `${s.reps} reps`;
    else if (s.weight) label = `${s.weight}kg`;
    else label = 'set';

    const last = groups[groups.length - 1];
    if (last && last.label === label) last.count++;
    else groups.push({ label, count: 1 });
  }

  return groups.map((g) => (g.count > 1 ? `${g.count} × ${g.label}` : g.label)).join(' · ');
}

const MUSCLE_LABELS: Record<string, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  core: 'Core',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  full_body: 'Full Body',
  other: 'Other',
};

// ─── Main component ───────────────────────────────────────────────────────────

export default function WorkoutList({ workouts, selectedDate }: Props) {
  const router = useRouter();
  const [date, setDate] = useState<Date>(() => new Date(selectedDate + 'T00:00:00'));

  const totalSets = workouts.reduce(
    (acc, w) => acc + w.exercises.reduce((a, e) => a + e.sets.length, 0),
    0
  );
  const totalExercises = workouts.reduce((acc, w) => acc + w.exercises.length, 0);

  const isToday =
    new Date().toISOString().slice(0, 10) === date.toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-background">
      {/* Top nav bar */}
      <div className="border-b border-border bg-card">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-3">
          <Dumbbell className="w-5 h-5 text-primary" />
          <span className="font-semibold text-base tracking-tight">LiftDiary</span>
          <Separator orientation="vertical" className="h-4 mx-1" />
          <span className="text-sm text-muted-foreground">Training Log</span>
        </div>
      </div>

      {/* Main layout */}
      <div className="max-w-5xl mx-auto px-6 py-8 flex gap-8 items-start">

        {/* Left — calendar + stats */}
        <div className="flex flex-col gap-4 shrink-0">
          {/* Calendar card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Pick a Date</CardTitle>
              <CardDescription className="text-xs">
                {isToday ? 'Viewing today' : formatDate(date)}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-2 pt-0">
              <Calendar
                mode="single"
                selected={date}
                defaultMonth={date}
                today={new Date()}
                onSelect={(d) => {
                  if (!d) return;
                  setDate(d);
                  router.push(`/dashboard?date=${d.toISOString().slice(0, 10)}`);
                }}
              />
            </CardContent>
          </Card>

          {/* Daily stats card */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Day Summary</CardTitle>
              <CardDescription className="text-xs">{formatDate(date)}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <StatRow label="Sessions" value={workouts.length} />
              <Separator />
              <StatRow label="Exercises" value={totalExercises} />
              <Separator />
              <StatRow label="Total Sets" value={totalSets} />
            </CardContent>
          </Card>
        </div>

        {/* Right — workout list */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          <div className="flex items-baseline justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                {isToday ? "Today's Workouts" : `Workouts — ${formatDate(date)}`}
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {workouts.length === 0
                  ? 'No sessions logged for this day'
                  : `${workouts.length} ${workouts.length === 1 ? 'session' : 'sessions'} recorded`}
              </p>
            </div>
            {workouts.length > 0 && (
              <Badge variant="secondary">{totalSets} sets total</Badge>
            )}
          </div>

          <ScrollArea className="h-[calc(100vh-220px)]">
            <div className="flex flex-col gap-4 pr-4">
              {workouts.length === 0 ? (
                <EmptyState date={date} />
              ) : (
                workouts.map((workout, i) => (
                  <WorkoutCard key={workout.id} workout={workout} index={i} />
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}

// ─── Stat row ─────────────────────────────────────────────────────────────────

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}

// ─── Workout card ─────────────────────────────────────────────────────────────

function WorkoutCard({ workout, index }: { workout: WorkoutWithExercises; index: number }) {
  const title = workout.name ?? 'Unnamed Workout';
  const duration = formatDuration(workout.startedAt, workout.finishedAt);
  const startTime = formatTime(workout.startedAt);
  const endTime = workout.finishedAt ? formatTime(workout.finishedAt) : null;
  const totalSets = workout.exercises.reduce((a, e) => a + e.sets.length, 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Badge variant="outline" className="shrink-0 text-xs font-mono w-6 h-6 flex items-center justify-center p-0 rounded-full">
              {index + 1}
            </Badge>
            <div className="min-w-0">
              <CardTitle className="text-base truncate">{title}</CardTitle>
              <CardDescription className="flex items-center gap-1.5 mt-0.5">
                <Clock className="w-3 h-3" />
                <span className="text-xs">
                  {startTime}{endTime ? ` – ${endTime}` : ' – ongoing'}
                </span>
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="secondary" className="flex items-center gap-1">
              <Timer className="w-3 h-3" />
              {duration}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {totalSets} sets
            </Badge>
          </div>
        </div>
      </CardHeader>

      {workout.notes && (
        <>
          <Separator />
          <CardContent className="py-3">
            <p className="text-xs text-muted-foreground italic leading-relaxed">
              {workout.notes}
            </p>
          </CardContent>
        </>
      )}

      <Separator />

      <CardContent className="p-0">
        {workout.exercises.length === 0 ? (
          <p className="px-5 py-4 text-xs text-muted-foreground">No exercises recorded.</p>
        ) : (
          <div className="divide-y divide-border">
            {workout.exercises.map((ex, ei) => (
              <div key={ei} className="flex items-center justify-between px-5 py-3.5 gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium">{ex.name}</span>
                    <Badge variant="outline" className="text-[10px] uppercase tracking-wide shrink-0">
                      {MUSCLE_LABELS[ex.muscleGroup] ?? ex.muscleGroup}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">
                    {summarizeSets(ex.sets)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-muted-foreground">
                  <span className="text-xs font-mono">
                    {ex.sets.length} {ex.sets.length === 1 ? 'set' : 'sets'}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ date }: { date: Date }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-20 text-center">
        <Dumbbell className="w-10 h-10 text-muted-foreground/40 mb-4" />
        <CardTitle className="text-base mb-1">No workouts logged</CardTitle>
        <CardDescription className="text-sm max-w-[220px] leading-relaxed">
          Nothing recorded for {formatDate(date)}. Pick another day or log a session.
        </CardDescription>
      </CardContent>
    </Card>
  );
}
