import { MOCK_EXERCISES } from '../data/mockExercises'
import { apiFetch } from './apiClient'
import type {
  Exercise,
  ExerciseDifficulty,
  ExerciseFilterState,
  ExercisesResponse,
  SortOption,
} from '../types/exercise'

/**
 * Exercise data boundary.
 *
 * Phase 1 (USE_MOCK_EXERCISES = true): serves curated WorkoutX v2-shaped mock data.
 * Phase 2 (USE_MOCK_EXERCISES = false): calls GET /api/exercises (MongoDB cache + WorkoutX proxy).
 *
 * To switch to live backend, set VITE_USE_MOCK_EXERCISES=false in frontend/.env
 * (or change the default below).
 */
const USE_MOCK_EXERCISES =
  (import.meta.env.VITE_USE_MOCK_EXERCISES ?? 'false') !== 'false'

export const PAGE_LIMIT = 9

const DIFFICULTY_RANK: Record<ExerciseDifficulty, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
}

function matchesCategory(exercise: Exercise, category: string): boolean {
  if (!category) return true
  if (category.toLowerCase() === 'cardio') {
    return exercise.category.toLowerCase() === 'cardio'
  }
  return exercise.bodyPart.toLowerCase() === category.toLowerCase()
}

function sortExercises(list: Exercise[], sort: SortOption): Exercise[] {
  const copy = [...list]
  switch (sort) {
    case 'name-asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name))
    case 'difficulty':
      return copy.sort(
        (a, b) => DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty],
      )
    case 'calories':
      return copy.sort((a, b) => b.caloriesPerMinute - a.caloriesPerMinute)
    default:
      return copy
  }
}

// ── Mock implementation ───────────────────────────────────────────────────────

function fetchExercisesMock(
  filters: ExerciseFilterState,
  page: number,
  sort: SortOption,
): ExercisesResponse {
  const q = filters.query.trim().toLowerCase()

  const filtered = MOCK_EXERCISES.filter((exercise) => {
    if (q) {
      const haystack = [
        exercise.name,
        exercise.bodyPart,
        exercise.target,
        exercise.equipment,
        exercise.category,
        ...exercise.primaryMuscles.map((m) => m.group),
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }

    if (!matchesCategory(exercise, filters.category)) return false

    if (filters.difficulty && exercise.difficulty !== filters.difficulty) {
      return false
    }

    if (
      filters.equipment &&
      filters.equipment !== 'All' &&
      exercise.equipment.toLowerCase() !== filters.equipment.toLowerCase()
    ) {
      return false
    }

    return true
  })

  const sorted = sortExercises(filtered, sort)
  const offset = Math.max(0, (page - 1) * PAGE_LIMIT)
  const results = sorted.slice(offset, offset + PAGE_LIMIT)

  return {
    total: sorted.length,
    limit: PAGE_LIMIT,
    offset,
    results,
    source: 'mock',
  }
}

// ── Live API implementation ───────────────────────────────────────────────────

async function fetchExercisesAPI(
  filters: ExerciseFilterState,
  page: number,
  sort: SortOption,
): Promise<ExercisesResponse> {
  const params = new URLSearchParams()
  if (filters.query) params.set('q', filters.query)
  if (filters.category) params.set('category', filters.category)
  if (filters.difficulty) params.set('difficulty', filters.difficulty)
  if (filters.equipment && filters.equipment !== 'All') {
    params.set('equipment', filters.equipment)
  }
  params.set('page', String(page))
  params.set('limit', String(PAGE_LIMIT))
  if (sort !== 'default') params.set('sort', sort)

  const res = await apiFetch(`/api/exercises?${params.toString()}`)

  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error ?? `HTTP ${res.status}`)
  }

  const data = await res.json() as {
    total: number
    limit: number
    offset: number
    results: Exercise[]
    source: 'db-cache' | 'workoutx' | 'mock'
  }

  // Client-side sort (the backend returns in cache order; sort field is advisory)
  const sorted = sortExercises(data.results, sort)

  return {
    total: data.total,
    limit: data.limit,
    offset: data.offset,
    results: sorted,
    source: data.source,
  }
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function fetchExercises(
  filters: ExerciseFilterState,
  page: number,
  sort: SortOption,
): Promise<ExercisesResponse> {
  if (USE_MOCK_EXERCISES) {
    return fetchExercisesMock(filters, page, sort)
  }
  return fetchExercisesAPI(filters, page, sort)
}
