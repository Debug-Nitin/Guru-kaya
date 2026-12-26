export interface MuscleGroup {
  group: string
  anatomical: string[]
}

export interface ExerciseMedia {
  poster: string | null
  mp4: string | null
  expiresAt?: string
  watermarked?: boolean
}

export type ExerciseDifficulty = 'beginner' | 'intermediate' | 'advanced'

export interface Exercise {
  id: string
  name: string
  model?: 'male' | 'female'
  category: string
  bodyPart: string
  target: string
  equipment: string
  primaryMuscles: MuscleGroup[]
  secondaryMuscles: MuscleGroup[]
  instructions: string[]
  tips: string[]
  difficulty: ExerciseDifficulty
  mechanic: string
  force: string
  caloriesPerMinute: number
  isUnilateral: boolean
  recommendedSets: string
  recommendedReps: string
  description: string
  media: ExerciseMedia
}

export interface ExerciseFilterState {
  query: string
  category: string
  difficulty: '' | ExerciseDifficulty
  equipment: string
}

export type SortOption = 'default' | 'name-asc' | 'difficulty' | 'calories'

export interface ExercisesResponse {
  total: number
  limit: number
  offset: number
  results: Exercise[]
  source: 'mock' | 'db-cache' | 'workoutx'
}

export interface CategoryFilterOption {
  label: string
  value: string
  kind: 'all' | 'bodyPart' | 'category'
}

export const CATEGORY_OPTIONS: CategoryFilterOption[] = [
  { label: 'All Exercises', value: '', kind: 'all' },
  { label: 'Chest', value: 'Chest', kind: 'bodyPart' },
  { label: 'Back', value: 'Back', kind: 'bodyPart' },
  { label: 'Shoulders', value: 'Shoulders', kind: 'bodyPart' },
  { label: 'Upper Arms', value: 'Upper Arms', kind: 'bodyPart' },
  { label: 'Upper Legs', value: 'Upper Legs', kind: 'bodyPart' },
  { label: 'Lower Legs', value: 'Lower Legs', kind: 'bodyPart' },
  { label: 'Core / Waist', value: 'Waist', kind: 'bodyPart' },
  { label: 'Cardio', value: 'cardio', kind: 'category' },
]

export const DIFFICULTY_OPTIONS: Array<{
  label: string
  value: '' | ExerciseDifficulty
}> = [
  { label: 'All', value: '' },
  { label: 'Beginner', value: 'beginner' },
  { label: 'Intermediate', value: 'intermediate' },
  { label: 'Advanced', value: 'advanced' },
]

export const EQUIPMENT_OPTIONS = [
  'All',
  'Body Weight',
  'Barbell',
  'Dumbbell',
  'Kettlebell',
  'Cable',
  'Band',
] as const
