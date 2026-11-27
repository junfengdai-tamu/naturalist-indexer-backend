// Searches the backend

const ENDPOINTS = {
  dense: "/api/v1/passages/search/embedding",
  bm25: "/api/v1/passages/search/bm25",
};

// retriever: 'dense' or 'bm25'
// generate: false = species list only, true = LLM answer also
export async function search(retriever, query, generate) {
  let response;
  try {
    response = await fetch(ENDPOINTS[retriever], {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, generate }),
    });
  } catch {
    throw apiError(0, "Could not connect to the server.");
  }

  if (response.ok) {
    return response.json();
  } else {
    console.log(response);
    const body = await response.json().catch(() => ({}));
    const message =
      body.error ||
      `The request failed (HTTP ${response.status}). Is the backend running?`;
    const error = apiError(response.status, message);
    error.retryAfter = Number(response.headers.get("Retry-After")) || null;
    throw error;
  }
}

function apiError(status, message) {
  const error = new Error(message);
  error.status = status;
  error.retryAfter = null;
  return error;
}
