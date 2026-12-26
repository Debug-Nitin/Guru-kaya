import { Exercise } from '../models/Exercise.js'

const WORKOUTX_BASE = 'https://api.workoutxapp.com/v2'
const CACHE_LIMIT = 40

function getWorkoutXKey() {
  const key = process.env.WORKOUTX_KEY
  if (!key) return null
  return key.trim().replace(/^["']|["']$/g, '')
}

/**
 * Fetch exercises from WorkoutX API v2.
 * Returns an array of raw exercise objects, or throws on non-retriable errors.
 */
async function fetchFromWorkoutX(params = {}) {
  const apiKey = getWorkoutXKey()
  if (!apiKey) throw new Error('WORKOUTX_KEY is not configured.')

  const qs = new URLSearchParams()
  if (params.bodyPart) qs.set('bodyPart', params.bodyPart)
  if (params.target) qs.set('target', params.target)
  if (params.equipment) qs.set('equipment', params.equipment)
  if (params.limit) qs.set('limit', String(params.limit))
  if (params.offset) qs.set('offset', String(params.offset))

  const url = `${WORKOUTX_BASE}/exercises${qs.toString() ? `?${qs}` : ''}`
  try {
    const response = await fetch(url, {
    headers: { 'X-WorkoutX-Key': apiKey },
  })

  if (response.status === 429) {
    const err = new Error('WorkoutX rate limit exceeded.')
    err.status = 429
    throw err
  }

  if (!response.ok) {
    const err = new Error(`WorkoutX API error: HTTP ${response.status}`)
    err.status = response.status
    throw err
  }

  return response.json()
  }
  catch(err){
    return ""
  }
  
}

/**
 * Normalize a WorkoutX v2 exercise payload to our Exercise schema shape.
 */
function normalizeExercise(raw) {
  return {
    workoutxId: String(raw.id ?? raw._id ?? raw.workoutxId ?? ''),
    name: raw.name ?? '',
    model: raw.model ?? 'male',
    category: raw.category ?? '',
    bodyPart: raw.bodyPart ?? '',
    target: raw.target ?? '',
    equipment: raw.equipment ?? '',
    primaryMuscles: Array.isArray(raw.primaryMuscles) ? raw.primaryMuscles : [],
    secondaryMuscles: Array.isArray(raw.secondaryMuscles) ? raw.secondaryMuscles : [],
    instructions: Array.isArray(raw.instructions) ? raw.instructions : [],
    tips: Array.isArray(raw.tips) ? raw.tips : [],
    difficulty: raw.difficulty ?? 'beginner',
    mechanic: raw.mechanic ?? '',
    force: raw.force ?? '',
    caloriesPerMinute: Number(raw.caloriesPerMinute ?? 5),
    isUnilateral: Boolean(raw.isUnilateral),
    recommendedSets: String(raw.recommendedSets ?? '3'),
    recommendedReps: String(raw.recommendedReps ?? '10–12'),
    description: raw.description ?? '',
    media: {
      poster: raw.media?.poster ?? null,
      mp4: raw.media?.mp4 ?? null,
      expiresAt: raw.media?.expiresAt ?? null,
      watermarked: raw.media?.watermarked ?? false,
    },
    cachedAt: new Date(),
    mediaExpiresAt: raw.media?.expiresAt ? new Date(raw.media.expiresAt) : null,
  }
}

/**
 * Evict oldest cached exercises to keep the collection at or under CACHE_LIMIT.
 */
async function evictIfNeeded() {
  const count = await Exercise.countDocuments()
  const excess = count - CACHE_LIMIT
  if (excess <= 0) return

  const oldest = await Exercise.find({}, { _id: 1 })
    .sort({ cachedAt: 1 })
    .limit(excess)
    .lean()

  const ids = oldest.map((e) => e._id)
  if (ids.length > 0) {
    await Exercise.deleteMany({ _id: { $in: ids } })
  }
}

/**
 * Get exercises for a query, trying DB cache first then WorkoutX upstream.
 * Falls back to stale cache if WorkoutX returns 429 or any retriable error.
 */
export async function getExercises(filters = {}, page = 1, limit = 9) {
  const offset = (page - 1) * limit

  // Build MongoDB query from filters
  const query = {}
  if (filters.bodyPart) query.bodyPart = new RegExp(filters.bodyPart, 'i')
  if (filters.category) {
    if (filters.category.toLowerCase() === 'cardio') {
      query.category = /cardio/i
    } else {
      query.bodyPart = new RegExp(filters.category, 'i')
    }
  }
  if (filters.difficulty) query.difficulty = filters.difficulty
  if (filters.equipment && filters.equipment !== 'All') {
    query.equipment = new RegExp(filters.equipment, 'i')
  }
  if (filters.query) {
    const q = filters.query.trim()
    query.$or = [
      { name: new RegExp(q, 'i') },
      { bodyPart: new RegExp(q, 'i') },
      { target: new RegExp(q, 'i') },
      { equipment: new RegExp(q, 'i') },
      { category: new RegExp(q, 'i') },
    ]
  }

  const cachedCount = await Exercise.countDocuments(query)

  // Serve from cache if we have enough
  if (cachedCount >= limit) {
    const results = await Exercise.find(query)
      .sort({ cachedAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean()

    return { total: cachedCount, results, source: 'db-cache' }
  }

  // Try fetching from WorkoutX
  try {
    const apiKey = getWorkoutXKey()
    if (!apiKey) {
      // No API key — serve whatever is in cache
      const results = await Exercise.find(query).sort({ name: 1 }).lean()
      return { total: results.length, results, source: 'db-cache' }
    }

    const rawList = await fetchFromWorkoutX({
      bodyPart: filters.bodyPart || filters.category,
      equipment: filters.equipment !== 'All' ? filters.equipment : undefined,
      limit: 10,
      offset: 0,
    })

    const list = Array.isArray(rawList) ? rawList : (rawList?.results ?? rawList?.exercises ?? [])

    // Upsert each exercise into the cache
    for (const raw of list) {
      const doc = normalizeExercise(raw)
      if (!doc.workoutxId) continue
      await Exercise.updateOne({ workoutxId: doc.workoutxId }, { $set: doc }, { upsert: true })
    }

    // Evict excess documents
    await evictIfNeeded()

    // Now re-query from cache
    const total = await Exercise.countDocuments(query)
    const results = await Exercise.find(query)
      .sort({ cachedAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean()

    return { total, results, source: 'workoutx' }
  } catch (err) {
    // On quota/rate-limit errors, serve stale cache gracefully
    if (err.status === 429 || err.status >= 500) {
      const results = await Exercise.find(query)
        .sort({ cachedAt: -1 })
        .skip(offset)
        .limit(limit)
        .lean()
      return { total: cachedCount, results, source: 'db-cache' }
    }
    throw err
  }
}

/**
 * Get a single exercise by workoutxId, with cache-first logic.
 */
export async function getExerciseById(workoutxId) {
  const cached = await Exercise.findOne({ workoutxId }).lean()
  if (cached) return { exercise: cached, source: 'db-cache' }

  const apiKey = getWorkoutXKey()
  if (!apiKey) return null

  try {
    const response = await fetch(`${WORKOUTX_BASE}/exercises/${workoutxId}`, {
      headers: { 'X-WorkoutX-Key': apiKey },
    })
    if (!response.ok) return null

    const raw = await response.json()
    const doc = normalizeExercise(raw)

    await evictIfNeeded()
    const exercise = await Exercise.findOneAndUpdate(
      { workoutxId: doc.workoutxId },
      { $set: doc },
      { upsert: true, new: true },
    ).lean()
    return { exercise, source: 'workoutx' }
  } catch {
    return null
  }
}
