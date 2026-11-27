import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { search } from "./api.js";
import { getSpecies } from "./species.js";
import { Section, QueryForm, TEXT_PANEL } from "./components.jsx";

const SEARCH_LIMIT = 5;
const EXAMPLES = [
  "small brown lizard with a blue belly on rocks",
  "frog calling from a pond at night",
  "water snake",
];

export default function CompareView() {
  // text is search box text
  // query is the actual search
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");

  const bm25 = useColumn("bm25", query);
  const dense = useColumn("dense", query);
  const busy = bm25.isFetching || dense.isFetching;

  function runSearch(text) {
    const newQuery = text.trim();
    if (!newQuery) {
      return;
    } else if (newQuery === query) {
      bm25.refetch();
      dense.refetch();
    } else {
      setQuery(newQuery);
    }
  }

  function runExampleSearch(example) {
    setText(example);
    runSearch(example);
  }

  return (
    <>
      <Section title="Describe">
        <QueryForm
          id="compare-query"
          label="What did the animal look like?"
          buttonText="Run both"
          query={text}
          setQuery={setText}
          onSubmit={runSearch}
          busy={busy}
        >
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>Examples:</span>
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className="btn btn-outline min-h-11 rounded-full border-edge font-normal"
                onClick={() => runExampleSearch(example)}
              >
                {example}
              </button>
            ))}
          </div>
        </QueryForm>
      </Section>

      {busy && <p className="text-muted">Searching...</p>}

      {query !== "" && !busy && (
        <Section title={`Top ${SEARCH_LIMIT} species`}>
          <div className="grid gap-6 lg:grid-cols-2">
            <Column
              title="BM25"
              subtitle="Keyword match"
              column={bm25}
              otherName="Dense"
              other={dense}
            />
            <Column
              title="Dense"
              subtitle="Embedding match"
              column={dense}
              otherName="BM25"
              other={bm25}
            />
          </div>
          {bm25.isSuccess && dense.isSuccess && (
            <p>
              Number of species in the two lists:{" "}
              {getCount(bm25.data.species, dense.data.species)}
            </p>
          )}
        </Section>
      )}
    </>
  );
}

function useColumn(retriever, query) {
  return useQuery({
    queryKey: ["compare", retriever, query],
    queryFn: async () => {
      const result = await search(retriever, query, false);
      const details =
        retriever === "bm25"
          ? `Keywords: ${(result.keywords || []).join(" · ") || "none"}`
          : `Model: ${result.model}`;
      return {
        species: getSpecies(result.sources).slice(0, SEARCH_LIMIT),
        details,
      };
    },
    enabled: query !== "",
  });
}

function getRank(speciesList, species) {
  return speciesList.findIndex((item) => item.taxonId === species.taxonId) + 1;
}

function getCount(listA, listB) {
  return listA.filter((species) => getRank(listB, species) > 0).length;
}

function Column({ title, subtitle, column, otherName, other }) {
  return (
    <div className={`${TEXT_PANEL} flex flex-col gap-3`}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h3 className="font-head text-2xl font-bold">{title}</h3>
        <span className="text-muted">{subtitle}</span>
      </div>

      {column.isError && <p role="alert">{column.error.message}</p>}

      {column.isSuccess && (
        <>
          <p className="text-sm text-muted">{column.data.details}</p>
          {column.data.species.length === 0 && <p>No species found.</p>}
          <ol>
            {column.data.species.map((species, index) => (
              <li
                key={species.taxonId}
                className="grid grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1.5 border-t border-base-300 py-2.5 sm:grid-cols-[1.25rem_minmax(0,1fr)_auto]"
              >
                <span
                  className="font-head text-xl font-medium text-primary"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <div className="flex flex-col">
                  <b className="font-semibold">
                    {species.commonName || species.scientificName}
                  </b>
                  {species.commonName && (
                    <i className="text-sm text-muted">
                      {species.scientificName}
                    </i>
                  )}
                </div>
                {other.isSuccess && (
                  <OtherRank
                    rank={getRank(other.data.species, species)}
                    otherName={otherName}
                  />
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}

function OtherRank({ rank, otherName }) {
  const shape = "badge col-start-2 justify-self-start sm:col-start-3";
  if (rank > 0) {
    return (
      <span className={`${shape} badge-accent`}>
        {otherName}: rank {rank}
      </span>
    );
  }
  return (
    <span className={`${shape} badge-outline text-muted`}>
      Not in {otherName} top {SEARCH_LIMIT}
    </span>
  );
}
