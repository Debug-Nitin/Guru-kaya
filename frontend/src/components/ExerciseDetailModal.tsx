import { useState } from 'react'
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react'
import exercisePlaceholder from '../assets/exercise-placeholder.svg'
import closeIcon from '../assets/icons/close.svg'
import sparkIcon from '../assets/icons/spark.svg'
import type { Exercise } from '../types/exercise'
import './ExerciseDetailModal.css'

interface ExerciseDetailModalProps {
  exercise: Exercise | null
  onClose: () => void
  onAskGuru: (exercise: Exercise) => void
}

export function ExerciseDetailModal({
  exercise,
  onClose,
  onAskGuru,
}: ExerciseDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false)
  const [lastExerciseId, setLastExerciseId] = useState<string | null>(null)

  if (exercise && exercise.id !== lastExerciseId) {
    setLastExerciseId(exercise.id)
    if (imgFailed) setImgFailed(false)
  }

  return (
    <Dialog
      open={Boolean(exercise)}
      onClose={onClose}
      className="gk-detail-root"
    >
      <DialogBackdrop className="gk-detail-backdrop" />
      <div className="gk-detail-positioner">
        {exercise ? (
          <DialogPanel className="gk-detail-panel">
            <div className="gk-detail-header">
              <div>
                <DialogTitle className="gk-detail-title">
                  {exercise.name}
                </DialogTitle>
                <p className="gk-detail-subtitle">
                  {exercise.bodyPart} &middot; {exercise.target} &middot;{' '}
                  {exercise.equipment}
                </p>
              </div>
              <button
                type="button"
                className="gk-detail-close"
                onClick={onClose}
                aria-label="Close exercise details"
              >
                <img src={closeIcon} alt="" width={18} height={18} />
              </button>
            </div>

            <div className="gk-detail-scroll">
              <div className="gk-detail-media">
                {exercise.media.mp4 ? (
                  <video
                    src={exercise.media.mp4}
                    poster={exercise.media.poster ?? exercisePlaceholder}
                    autoPlay
                    loop
                    muted
                    playsInline
                    controls
                  />
                ) : (
                  <img
                    src={
                      exercise.media.poster && !imgFailed
                        ? exercise.media.poster
                        : exercisePlaceholder
                    }
                    alt={exercise.name}
                    onError={() => setImgFailed(true)}
                  />
                )}
              </div>

              <div className="gk-detail-stats">
                <div className="gk-stat-box">
                  <span className="gk-stat-label">Difficulty</span>
                  <span className="gk-stat-value gk-cap">
                    {exercise.difficulty}
                  </span>
                </div>
                <div className="gk-stat-box">
                  <span className="gk-stat-label">Sets &times; Reps</span>
                  <span className="gk-stat-value">
                    {exercise.recommendedSets} &times; {exercise.recommendedReps}
                  </span>
                </div>
                <div className="gk-stat-box">
                  <span className="gk-stat-label">Burn</span>
                  <span className="gk-stat-value">
                    {exercise.caloriesPerMinute} kcal/min
                  </span>
                </div>
                <div className="gk-stat-box">
                  <span className="gk-stat-label">Force / Type</span>
                  <span className="gk-stat-value gk-cap">
                    {exercise.force} &middot; {exercise.mechanic}
                  </span>
                </div>
              </div>

              <p className="gk-detail-desc">{exercise.description}</p>

              <div className="gk-detail-muscles">
                <div>
                  <h4>Primary Muscles</h4>
                  <ul>
                    {exercise.primaryMuscles.map((muscle) => (
                      <li key={muscle.group}>
                        <strong>{muscle.group}</strong>
                        {muscle.anatomical.length > 0
                          ? ` (${muscle.anatomical.join(', ')})`
                          : ''}
                      </li>
                    ))}
                  </ul>
                </div>
                {exercise.secondaryMuscles.length > 0 ? (
                  <div>
                    <h4>Secondary Muscles</h4>
                    <ul>
                      {exercise.secondaryMuscles.map((muscle) => (
                        <li key={muscle.group}>
                          <strong>{muscle.group}</strong>
                          {muscle.anatomical.length > 0
                            ? ` (${muscle.anatomical.join(', ')})`
                            : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="gk-detail-section">
                <h4>Step-by-Step Instructions</h4>
                <ol className="gk-detail-steps">
                  {exercise.instructions.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              {exercise.tips.length > 0 ? (
                <div className="gk-detail-tips">
                  <h4>Warrior Form Tips</h4>
                  <ul>
                    {exercise.tips.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="gk-detail-footer">
              <button
                type="button"
                className="gk-ask-guru-btn"
                onClick={() => onAskGuru(exercise)}
              >
                <img src={sparkIcon} alt="" width={18} height={18} />
                Ask Guru AI (Chat &amp; Voice)
              </button>
            </div>
          </DialogPanel>
        ) : null}
      </div>
    </Dialog>
  )
}
