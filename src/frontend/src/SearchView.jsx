import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Markdown from "react-markdown";
import { search } from "./api.js";
import { getSpecies, getPassageBody, getTaxonLabel } from "./species.js";
import { Section, QueryForm, TEXT_PANEL, SECONDARY_BUTTON } from "./components";

const SEARCH_LIMIT = 5;
const EXAMPLES = [
  "small brown lizard with a blue belly on rocks",
  "frog calling from a pond at night",
  "water snake",
];

const RETRIEVERS = {
  dense: { label: "Dense RAG", subtitle: "Dense retrieval similarity ranking" },
  bm25: { label: "BM25 RAG", subtitle: "BM25 keyword retrieval ranking" },
};

export default function SearchView() {
  // text is search box text
  // query is the actual search
  // showAll is to whether to show 5 results or all of them
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);
  // retriever is "dense" or "bm25"
  const [retriever, setRetriever] = useState("dense");

  // Get species results from backend
  const species_list = useQuery({
    queryKey: ["search", retriever, query, "species_list"],
    queryFn: async () => {
      const result = await search(retriever, query, false);
      return getSpecies(result.sources);
    },
    enabled: query !== "",
  });
  const species = species_list.isSuccess ? species_list.data : [];

  // Get LLM answer from backend
  const answer = useQuery({
    queryKey: ["search", retriever, query, "answer"],
    queryFn: async () => {
      const result = await search(retriever, query, true);
      return result.answer;
    },
    enabled: species.length > 0,
  });

  function runSearch(text) {
    const newQuery = text.trim();
    if (!newQuery) {
      return;
    } else if (newQuery === query) {
      species_list.refetch();
    } else {
      setShowAll(false);
      setQuery(newQuery);
    }
  }

  function runExampleSearch(example) {
    setText(example);
    runSearch(example);
  }

  const visibleSpecies = showAll ? species : species.slice(0, SEARCH_LIMIT);
  return (
    <>
      <Section title="Describe">
        <QueryForm
          id="search-query"
          label="What did the animal look like?"
          buttonText="Find species"
          query={text}
          setQuery={setText}
          onSubmit={runSearch}
          busy={species_list.isFetching}
        >
          <div
            className="join"
            role="group"
            aria-label="Retrieval method"
          >
            {Object.entries(RETRIEVERS).map(([key, { label }]) => (
              <button
                key={key}
                type="button"
                className={`btn join-item ${retriever === key ? "btn-primary" : "btn-outline border-edge"}`}
                aria-pressed={retriever === key}
                onClick={() => {
                  setRetriever(key);
                  setShowAll(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>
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

      {species_list.isFetching && <p className="text-muted">Searching...</p>}
      {species_list.isError && !species_list.isFetching && (
        <p role="alert">{species_list.error.message}</p>
      )}
      {species_list.isSuccess &&
        !species_list.isFetching &&
        species.length === 0 && (
          <p className="text-muted">
            No species matched the description. Try adding more information such
            as the color, size, pattern, or habitat.
          </p>
        )}

      {species.length > 0 && !species_list.isFetching && (
        <>
          <Section
            title="Answer"
            subtitle="Reranked and explained by LLM with RAG"
          >
            <div
              className={`${TEXT_PANEL} flex flex-col gap-4`}
              aria-live="polite"
            >
              <Answer answer={answer} />
              <p role="note" className="alert alert-warning">
                Do not touch or handle an animal because of this result.
                Exercise caution.
              </p>
            </div>
          </Section>

          <Section
            title="Species"
            subtitle={RETRIEVERS[retriever].subtitle}
          >
            <ol className="border-t border-base-300">
              {visibleSpecies.map((item, index) => (
                <SpeciesRow
                  key={item.taxonId}
                  rank={index + 1}
                  species={item}
                />
              ))}
            </ol>
            {!showAll && species.length > SEARCH_LIMIT && (
              <button
                type="button"
                className={SECONDARY_BUTTON}
                onClick={() => setShowAll(true)}
              >
                Show all {species.length} species
              </button>
            )}
          </Section>
        </>
      )}
    </>
  );
}

function Answer({ answer }) {
  if (answer.isFetching) {
    return (
      <p className="flex items-center gap-3 text-muted">
        <span className="loading loading-dots loading-sm" aria-hidden="true" />
        Generating answer...
      </p>
    );
  } else if (answer.isError) {
    let message = `Error: HTTP ${answer.error.status}, ${answer.error.message}`;
    if (answer.error.retryAfter)
      message += ` Try again in ${answer.error.retryAfter} seconds.`;
    return (
      <div className="flex flex-col gap-3">
        <p>{message}</p>
        <button
          type="button"
          className={SECONDARY_BUTTON}
          onClick={() => answer.refetch()}
        >
          Try again
        </button>
      </div>
    );
  } else if (answer.isSuccess) {
    return (
      <div className="max-w-3xl text-lg leading-relaxed [&_li]:ml-6 [&_ol]:list-decimal [&_p+p]:mt-3 [&_ul]:my-2 [&_ul]:list-disc">
        <Markdown>
          {answer.data || "No answer was generated."}
        </Markdown>
      </div>
    );
  } else {
    return null;
  }
}

function SpeciesRow({ rank, species }) {
  const [bestText, ...otherTexts] = species.passages
    .map(getPassageBody)
    .filter(Boolean);

  return (
    <li className="flex gap-5 border-b border-base-300 py-4">
      <span
        className="w-9 shrink-0 font-head text-3xl leading-none font-medium text-primary"
        aria-hidden="true"
      >
        {rank}
      </span>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 self-stretch">
          <h3 className="text-xl font-semibold">
            {species.commonName || species.scientificName}
          </h3>
          {species.commonName && (
            <i className="text-muted">{species.scientificName}</i>
          )}
          <span className="text-sm text-muted sm:ml-auto">
            {getTaxonLabel(species)}
          </span>
        </div>

        <p className="max-w-2xl">
          {bestText || "There is no description text for this species."}
        </p>

        {otherTexts.length > 0 && (
          <details>
            <summary className="cursor-pointer py-1 text-sm font-medium text-primary">
              More matched text ({otherTexts.length})
            </summary>
            {otherTexts.map((text, index) => (
              <p key={index} className="mt-2 max-w-2xl">
                {text}
              </p>
            ))}
          </details>
        )}

        <a
          href={`https://www.inaturalist.org/taxa/${species.taxonId}`}
          target="_blank"
          rel="noreferrer"
          className="link link-primary text-sm font-medium"
        >
          iNaturalist page
        </a>
      </div>
    </li>
  );
}
