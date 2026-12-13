# Keep the React client and Express API in one Bun workspace

The assessment requires a React SPA and a REST API. We chose a TypeScript client in `apps/web` and a Node.js, TypeScript and Express API in `apps/api`. A single workspace lets us test changes to both sides in one commit while keeping authorization and booking rules in the API. We accept separate build steps so reviewers can run the API independently.
