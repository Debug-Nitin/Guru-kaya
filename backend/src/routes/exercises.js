import { Router } from 'express'
import { connectDB } from '../db/connect.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { getExercises, getExerciseById } from '../services/workoutx.js'

const router = Router()

// All exercise routes require a valid access token
router.use(requireAuth)

// ── GET /api/exercises ────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    await connectDB()

    const { q, category, difficulty, equipment, page = '1', limit = '9' } = req.query

    const filters = {
      query: typeof q === 'string' ? q : '',
      category: typeof category === 'string' ? category : '',
      difficulty: typeof difficulty === 'string' ? difficulty : '',
      equipment: typeof equipment === 'string' ? equipment : 'All',
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1)
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9))

    const { total, results, source } = await getExercises(filters, pageNum, limitNum)

    return res.json({
      total,
      limit: limitNum,
      offset: (pageNum - 1) * limitNum,
      results,
      source,
    })
  } catch (err) {
    console.error('GET /api/exercises error:', err)
    return res.status(500).json({ error: 'Failed to fetch exercises.' })
  }
})

// ── GET /api/exercises/:id ────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    await connectDB()

    const result = await getExerciseById(req.params.id)
    if (!result) {
      return res.status(404).json({ error: 'Exercise not found.' })
    }

    return res.json(result)
  } catch (err) {
    console.error('GET /api/exercises/:id error:', err)
    return res.status(500).json({ error: 'Failed to fetch exercise.' })
  }
})

export default router
