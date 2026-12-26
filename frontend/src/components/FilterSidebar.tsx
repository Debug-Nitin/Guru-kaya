import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react'
import closeIcon from '../assets/icons/close.svg'
import {
  CATEGORY_OPTIONS,
  DIFFICULTY_OPTIONS,
  EQUIPMENT_OPTIONS,
  type ExerciseFilterState,
} from '../types/exercise'
import './FilterSidebar.css'

interface FilterSidebarProps {
  filters: ExerciseFilterState
  onChange: (next: ExerciseFilterState) => void
  onReset: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
}

function FilterControls({
  filters,
  onChange,
  onReset,
}: Pick<FilterSidebarProps, 'filters' | 'onChange' | 'onReset'>) {
  const hasActiveFilters = Boolean(
    filters.category ||
      filters.difficulty ||
      (filters.equipment && filters.equipment !== 'All'),
  )

  return (
    <div className="gk-filter-body">
      <div className="gk-filter-header-row">
        <h2 className="gk-filter-heading">Search &amp; Filters</h2>
        {hasActiveFilters ? (
          <button
            type="button"
            className="gk-filter-reset"
            onClick={onReset}
          >
            Clear
          </button>
        ) : null}
      </div>

      <fieldset className="gk-filter-group">
        <legend className="gk-filter-legend">Categories</legend>
        <div className="gk-filter-radio-list">
          {CATEGORY_OPTIONS.map((option) => {
            const active = filters.category === option.value
            return (
              <label
                key={option.label}
                className={`gk-filter-radio ${active ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="filter-category"
                  value={option.value}
                  checked={active}
                  onChange={() =>
                    onChange({ ...filters, category: option.value })
                  }
                />
                <span className="gk-radio-dot" aria-hidden="true" />
                <span>{option.label}</span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="gk-filter-group">
        <legend className="gk-filter-legend">Difficulty</legend>
        <div className="gk-difficulty-pills">
          {DIFFICULTY_OPTIONS.map((option) => {
            const active = filters.difficulty === option.value
            return (
              <button
                key={option.label}
                type="button"
                className={`gk-diff-pill ${active ? 'is-active' : ''}`}
                aria-pressed={active}
                onClick={() =>
                  onChange({ ...filters, difficulty: option.value })
                }
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="gk-filter-group">
        <legend className="gk-filter-legend">Equipment</legend>
        <div className="gk-equipment-list">
          {EQUIPMENT_OPTIONS.map((equip) => {
            const active =
              (filters.equipment || 'All').toLowerCase() === equip.toLowerCase()
            return (
              <label
                key={equip}
                className={`gk-filter-radio ${active ? 'is-active' : ''}`}
              >
                <input
                  type="radio"
                  name="filter-equipment"
                  value={equip}
                  checked={active}
                  onChange={() => onChange({ ...filters, equipment: equip })}
                />
                <span className="gk-radio-dot" aria-hidden="true" />
                <span>{equip}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
    </div>
  )
}

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  mobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  return (
    <>
      <aside className="gk-filter-rail" aria-label="Exercise filters">
        <FilterControls
          filters={filters}
          onChange={onChange}
          onReset={onReset}
        />
      </aside>

      <Dialog
        open={mobileOpen}
        onClose={onCloseMobile}
        className="gk-filter-drawer-root"
      >
        <DialogBackdrop className="gk-filter-drawer-backdrop" />
        <div className="gk-filter-drawer-wrap">
          <DialogPanel className="gk-filter-drawer-panel">
            <div className="gk-filter-drawer-top">
              <DialogTitle className="gk-filter-drawer-title">
                Filters
              </DialogTitle>
              <button
                type="button"
                className="gk-drawer-close-btn"
                onClick={onCloseMobile}
                aria-label="Close filters"
              >
                <img src={closeIcon} alt="" width={18} height={18} />
              </button>
            </div>
            <FilterControls
              filters={filters}
              onChange={onChange}
              onReset={onReset}
            />
            <button
              type="button"
              className="gk-filter-apply-btn"
              onClick={onCloseMobile}
            >
              Show Results
            </button>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  )
}
