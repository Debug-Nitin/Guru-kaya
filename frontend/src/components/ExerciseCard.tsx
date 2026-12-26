import { useState } from 'react'
import exercisePlaceholder from '../assets/exercise-placeholder.svg'
import type { Exercise } from '../types/exercise'
import './ExerciseCard.css'

interface ExerciseCardProps {
  exercise: Exercise
  onSelect: (exercise: Exercise) => void
}

function formatDifficulty(difficulty: string): string {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1)
}

export function ExerciseCard({ exercise, onSelect }: ExerciseCardProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const imageSrc =
    exercise.media.poster && !imgFailed
      ? exercise.media.poster
      : exercisePlaceholder

  return (
    <button
      type="button"
      className="gk-exercise-card"
      onClick={() => onSelect(exercise)}
      aria-label={`View details for ${exercise.name}`}
    >
      <div className="gk-exercise-thumb">
        <img
          src={imageSrc}
          alt={exercise.name}
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
        <span
          className={`gk-difficulty-tag gk-diff-${exercise.difficulty}`}
        >
          {formatDifficulty(exercise.difficulty)}
        </span>
      </div>

      <div className="gk-exercise-body">
        <h3 className="gk-exercise-name">{exercise.name}</h3>
        <p className="gk-exercise-meta">
          <span>Target:</span> {exercise.target}
        </p>
        <p className="gk-exercise-meta">
          <span>Equipment:</span> {exercise.equipment}
        </p>
        <div className="gk-exercise-footer">
          <span className="gk-exercise-part">{exercise.bodyPart}</span>
          <span className="gk-exercise-cta">Click for Details</span>
        </div>
      </div>
    </button>
  )
}
