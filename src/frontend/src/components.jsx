// Common UI components for SearchView and CompareView

export const TEXT_PANEL = "card border border-base-300 bg-base-100 px-6 py-5"; // for LLM answer text box
export const SECONDARY_BUTTON =
  "btn btn-outline min-h-11 self-start border-edge"; // for secondary buttons

// Component for each section of the page
export function Section({ title, subtitle, children }) {
  return (
    <section className="grid gap-x-10 gap-y-3 md:grid-cols-[150px_minmax(0,1fr)]">
      <div>
        <h2 className="font-head text-xs font-bold tracking-widest text-muted uppercase">
          {title}
        </h2>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

// Component for searching
export function QueryForm({
  id,
  label,
  buttonText,
  query,
  setQuery,
  onSubmit,
  busy,
  children,
}) {
  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(query);
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label htmlFor={id} className="text-sm font-medium">
            {label}
          </label>
          <input
            id={id}
            type="text"
            value={query}
            placeholder="small green frog near a pond"
            onChange={(event) => setQuery(event.target.value)}
            className="input input-lg w-full"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="btn btn-primary btn-lg"
        >
          {buttonText}
        </button>
      </div>
      {children}
    </form>
  );
}
