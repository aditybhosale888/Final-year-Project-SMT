import ClassSelect from '../ui/ClassSelect.jsx';

export default function AdminSearchToolbar({
  search,
  onSearchChange,
  searchLabel,
  placeholder,
  filterClass,
  onClassChange,
  onAdd,
  addLabel,
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-1 sm:flex-row">
        <input
          type="search"
          aria-label={searchLabel}
          placeholder={placeholder}
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="ios-input min-w-0 flex-1"
        />
        {onClassChange ? (
          <ClassSelect
            aria-label="Filter by class"
            includeAll
            value={filterClass}
            onChange={(event) => onClassChange(event.target.value)}
            className="ios-input sm:w-44"
          />
        ) : null}
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="min-h-11 w-full shrink-0 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#4338CA] sm:w-auto"
      >
        + {addLabel}
      </button>
    </div>
  );
}
