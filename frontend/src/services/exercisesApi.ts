import { MOCK_EXERCISES } from '../data/mockExercises'
import type {
  Exercise,
  ExerciseDifficulty,
  ExerciseFilterState,
  ExercisesResponse,
  SortOption,
} from '../types/exercise'

/**
 * Exercise data boundary.
 * Phase 1 uses curated WorkoutX v2-shaped mock data so the Explore page works without MongoDB.
 * Phase 2 will switch this service to call GET /api/exercises (MongoDB 40-exercise cache + WorkoutX proxy).
 */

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

export async function fetchExercises(
  filters: ExerciseFilterState,
  page: number,
  sort: SortOption,
): Promise<ExercisesResponse> {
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
