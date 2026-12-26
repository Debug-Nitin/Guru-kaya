import { useEffect, useState } from 'react'
import chevronDownIcon from '../assets/icons/chevron-down.svg'
import closeIcon from '../assets/icons/close.svg'
import filterIcon from '../assets/icons/filter.svg'
import searchIcon from '../assets/icons/search.svg'
import sparkIcon from '../assets/icons/spark.svg'
import { ComingSoonModal } from '../components/ComingSoonModal'
import { ExerciseCard } from '../components/ExerciseCard'
import { ExerciseDetailModal } from '../components/ExerciseDetailModal'
import { FilterSidebar } from '../components/FilterSidebar'
import { GuruAIChatDrawer } from '../components/GuruAIChatDrawer'
import { Header } from '../components/Header'
import { fetchExercises, PAGE_LIMIT } from '../services/exercisesApi'
import type { UserProfile } from '../types/auth'
import type {
  Exercise,
  ExerciseFilterState,
  SortOption,
} from '../types/exercise'
import './ExplorePage.css'

interface ExplorePageProps {
  user: UserProfile
  onSignOut: () => void
}

const INITIAL_FILTERS: ExerciseFilterState = {
  query: '',
  category: '',
  difficulty: '',
  equipment: 'All',
}

export function ExplorePage({ user, onSignOut }: ExplorePageProps) {
  const [filters, setFilters] = useState<ExerciseFilterState>(INITIAL_FILTERS)
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [sort, setSort] = useState<SortOption>('default')
  const [page, setPage] = useState(1)

  const [exercises, setExercises] = useState<Exercise[]>([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [dataSource, setDataSource] = useState<'mock' | 'db-cache' | 'workoutx'>('mock')

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null)
  const [chatOpen, setChatOpen] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1280px)').matches
      : false,
  )
  const [chatContext, setChatContext] = useState<Exercise | null>(null)
  const [comingSoonTab, setComingSoonTab] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(filters.query)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [filters.query])

  useEffect(() => {
    let active = true
    const run = async () => {
      setIsLoading(true)
      const response = await fetchExercises(
        { ...filters, query: debouncedQuery },
        page,
        sort,
      )
      if (!active) return
      setExercises(response.results)
      setTotal(response.total)
      setDataSource(response.source)
      setIsLoading(false)
    }
    void run()
    return () => {
      active = false
    }
  }, [debouncedQuery, filters.category, filters.difficulty, filters.equipment, page, sort])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT))

  const activeFilterCount =
    (filters.category ? 1 : 0) +
    (filters.difficulty ? 1 : 0) +
    (filters.equipment && filters.equipment !== 'All' ? 1 : 0)

  function updateFilters(next: ExerciseFilterState) {
    setFilters(next)
    setPage(1)
  }

  function resetFilters() {
    setFilters({ ...INITIAL_FILTERS, query: filters.query })
    setPage(1)
  }

  function resetAll() {
    setFilters(INITIAL_FILTERS)
    setDebouncedQuery('')
    setSort('default')
    setPage(1)
  }

  function handleAskGuru(exercise: Exercise) {
    setSelectedExercise(null)
    setChatContext(exercise)
    setChatOpen(true)
  }

  return (
    <div id="top" className="gk-explore-page">
      <Header
        userEmail={user.email}
        onSignOut={onSignOut}
        searchQuery={filters.query}
        onSearchChange={(query) => updateFilters({ ...filters, query })}
        showExploreNav
        onComingSoonTab={(tabName) => setComingSoonTab(tabName)}
      />

      <main id="explore" className="gk-explore-main">
        <div className="gk-explore-layout">
          <FilterSidebar
            filters={filters}
            onChange={updateFilters}
            onReset={resetFilters}
            mobileOpen={mobileFiltersOpen}
            onCloseMobile={() => setMobileFiltersOpen(false)}
          />

          <section className="gk-explore-content" aria-label="Exercise catalog">
            {/* Mobile-only search box */}
            <div className="gk-mobile-search" role="search">
              <img
                src={searchIcon}
                alt=""
                width={17}
                height={17}
                aria-hidden="true"
                className="gk-mobile-search-icon"
              />
              <input
                type="search"
                className="gk-mobile-search-input"
                placeholder="Search exercises, muscles..."
                value={filters.query}
                onChange={(e) =>
                  updateFilters({ ...filters, query: e.target.value })
                }
                aria-label="Search exercises"
              />
              {filters.query ? (
                <button
                  type="button"
                  className="gk-mobile-search-clear"
                  onClick={() => updateFilters({ ...filters, query: '' })}
                  aria-label="Clear search"
                >
                  <img src={closeIcon} alt="" width={14} height={14} />
                </button>
              ) : null}
            </div>

            <div className="gk-explore-toolbar">
              <div className="gk-toolbar-left">
                <button
                  type="button"
                  className="gk-mobile-filter-btn"
                  onClick={() => setMobileFiltersOpen(true)}
                >
                  <img src={filterIcon} alt="" width={16} height={16} />
                  Filters
                  {activeFilterCount > 0 ? (
                    <span className="gk-filter-badge">{activeFilterCount}</span>
                  ) : null}
                </button>

                <div className="gk-sort-wrap">
                  <label htmlFor="exercise-sort" className="sr-only">
                    Sort exercises
                  </label>
                  <select
                    id="exercise-sort"
                    className="gk-sort-select"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value as SortOption)
                      setPage(1)
                    }}
                  >
                    <option value="default">Sort by: Default</option>
                    <option value="name-asc">Sort by: Name (A–Z)</option>
                    <option value="difficulty">Sort by: Difficulty</option>
                    <option value="calories">Sort by: Highest Burn</option>
                  </select>
                  <img
                    src={chevronDownIcon}
                    alt=""
                    width={16}
                    height={16}
                    className="gk-sort-chevron"
                    aria-hidden="true"
                  />
                </div>

                <span className="gk-results-count">
                  {total} {total === 1 ? 'exercise' : 'exercises'}
                  {dataSource === 'mock' ? ' (preview data)' : ''}
                </span>
              </div>

              <button
                type="button"
                className={`gk-guru-toggle-btn ${chatOpen ? 'is-open' : ''}`}
                onClick={() => setChatOpen((prev) => !prev)}
                aria-expanded={chatOpen}
              >
                <img src={sparkIcon} alt="" width={16} height={16} />
                {chatOpen ? 'Hide Guru AI' : 'Guru AI'}
              </button>
            </div>

            {isLoading ? (
              <div className="gk-exercise-grid" aria-busy="true">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="gk-skeleton-card" />
                ))}
              </div>
            ) : exercises.length === 0 ? (
              <div className="gk-empty-state">
                <h3>No matching exercises found</h3>
                <p>
                  Try clearing a filter or searching for another muscle group or
                  movement.
                </p>
                <button
                  type="button"
                  className="gk-empty-reset-btn"
                  onClick={resetAll}
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <>
                <div className="gk-exercise-grid">
                  {exercises.map((exercise) => (
                    <ExerciseCard
                      key={exercise.id}
                      exercise={exercise}
                      onSelect={setSelectedExercise}
                    />
                  ))}
                </div>

                {totalPages > 1 ? (
                  <nav
                    className="gk-pagination"
                    aria-label="Exercise pages"
                  >
                    <button
                      type="button"
                      className="gk-page-btn"
                      disabled={page <= 1}
                      onClick={() => {
                        setPage((prev) => Math.max(1, prev - 1))
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    >
                      Previous
                    </button>
                    <span className="gk-page-status">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      className="gk-page-btn"
                      disabled={page >= totalPages}
                      onClick={() => {
                        setPage((prev) => Math.min(totalPages, prev + 1))
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                    >
                      Next
                    </button>
                  </nav>
                ) : null}
              </>
            )}
          </section>

          <GuruAIChatDrawer
            open={chatOpen}
            onClose={() => setChatOpen(false)}
            exerciseContext={chatContext}
            onClearContext={() => setChatContext(null)}
          />
        </div>
      </main>

      <ExerciseDetailModal
        exercise={selectedExercise}
        onClose={() => setSelectedExercise(null)}
        onAskGuru={handleAskGuru}
      />

      <ComingSoonModal
        open={Boolean(comingSoonTab)}
        onClose={() => setComingSoonTab(null)}
        title={comingSoonTab ? `${comingSoonTab} Coming Soon` : 'Coming Soon'}
        description={`The ${comingSoonTab ?? 'requested'} section is on the roadmap. Right now you can explore exercises and chat with Guru AI.`}
        icon="none"
      />
    </div>
  )
}
