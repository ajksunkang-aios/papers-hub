import { pickShards } from "../../../../lib/picks.js";

export function getStaticPaths() {
  const paths = [];
  for (const mode of ["published", "arxiv"]) {
    for (const { name, body } of pickShards(mode)) {
      paths.push({ params: { mode, area: name }, props: { body } });
    }
  }
  return paths;
}

export function GET({ props }) {
  return new Response(props.body, { headers: { "Content-Type": "application/json" } });
}
