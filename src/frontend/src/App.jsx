import { useState } from "react";
import SearchView from "./SearchView.jsx";
import CompareView from "./CompareView.jsx";

export default function App() {
  const [view, setView] = useState("search");

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-b border-base-300 px-5 py-1.5 sm:px-8 sm:py-2.5">
        <span className="font-head text-xl font-bold">Texas Herp Finder</span>
        <ThemeButton />
        <nav aria-label="Main" className="tabs tabs-border">
          <NavButton name="search" view={view} setView={setView}>
            Search
          </NavButton>
          <NavButton name="compare" view={view} setView={setView}>
            Compare retrievers
          </NavButton>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div hidden={view !== "search"} className="flex flex-col gap-10">
          <SearchView />
        </div>
        <div hidden={view !== "compare"} className="flex flex-col gap-10">
          <CompareView />
        </div>
      </main>

      <footer className="mx-auto max-w-6xl px-5 pt-5 pb-10 text-sm text-muted sm:px-8">
        Species text: Wikipedia. Observation records: iNaturalist and GBIF.
      </footer>
    </>
  );
}

function NavButton({ name, view, setView, children }) {
  const is_active = view === name;
  const look = is_active ? "tab-active" : "text-muted";
  return (
    <button
      type="button"
      className={`tab ${look}`}
      aria-current={is_active ? "page" : undefined}
      onClick={() => setView(name)}
    >
      {children}
    </button>
  );
}

function ThemeButton() {
  return (
    <label className="flex cursor-pointer gap-2">
      <span>Light</span>
      <input
        type="checkbox"
        value="forest"
        className="toggle theme-controller"
      />
      <span>Dark</span>
    </label>
  );
}
