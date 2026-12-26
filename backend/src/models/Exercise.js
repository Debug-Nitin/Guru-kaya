import mongoose from 'mongoose'

/**
 * WorkoutX v2-shaped exercise document.
 * Hard cap: 40 documents (enforced in workoutx.js service).
 * mediaExpiresAt drives signed-URL refresh logic.
 */
const muscleGroupSchema = new mongoose.Schema(
  {
    group: String,
    anatomical: [String],
  },
  { _id: false },
)

const exerciseSchema = new mongoose.Schema(
  {
    workoutxId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: { type: String, required: true },
    model: { type: String, enum: ['male', 'female'], default: 'male' },
    category: { type: String, default: '' },
    bodyPart: { type: String, default: '' },
    target: { type: String, default: '' },
    equipment: { type: String, default: '' },
    primaryMuscles: [muscleGroupSchema],
    secondaryMuscles: [muscleGroupSchema],
    instructions: [String],
    tips: [String],
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner',
    },
    mechanic: { type: String, default: '' },
    force: { type: String, default: '' },
    caloriesPerMinute: { type: Number, default: 5 },
    isUnilateral: { type: Boolean, default: false },
    recommendedSets: { type: String, default: '3' },
    recommendedReps: { type: String, default: '10–12' },
    description: { type: String, default: '' },
    media: {
      poster: { type: String, default: null },
      mp4: { type: String, default: null },
      expiresAt: { type: String, default: null },
      watermarked: { type: Boolean, default: false },
    },
    // Cache bookkeeping
    cachedAt: { type: Date, default: Date.now, index: true },
    mediaExpiresAt: { type: Date, default: null },
  },
  { timestamps: false },
)

export const Exercise = mongoose.model('Exercise', exerciseSchema)
