// Index both the full identifier and its parts so MMU finds ClawMMU
// without also matching "community". Hyphens and spaces are interchangeable.
function normalize(text) {
  return text.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function searchText(paper) {
  const fields = [paper.title, paper.id, paper.mechanism, paper.reason, ...paper.authors].join(" ");
  const parts = fields.replace(/[a-z](?=[A-Z])/g, "$& ");
  return " " + normalize(fields) + " " + normalize(parts);
}

export function searchTerms(input) {
  return normalize(input).split(" ").filter(Boolean).map(term => " " + term);
}
