# Deploy DRAXIS with GitHub Pages

1. Settings → Pages → Build and deployment → Source: GitHub Actions. This repository setting is not established merely by possessing a workflow.
2. Push to the default branch or run Deploy GitHub Pages for that branch. The workflow gates on the configured default branch.
3. The build runs npm ci from the exact lock, Python checks and Node simulation tests, then builds dist-pages using an explicit runtime allowlist. No source documents, credentials, user photos or private reference assets are included. The Three.js runtime and its license are copied locally; relative paths support the repository subpath.
4. Confirm the build and deploy jobs for the exact commit, then open https://westkitty.github.io/drakken_zoo/ and exercise arrival, map, Gridsaint gallery, network, journal and settings. Record the exact run and results in EVIDENCE.md.

If configure-pages fails, check repository-level source selection and Actions policy. If deployment authorization fails, check Pages write/id-token permissions and the github-pages environment protection rules. Do not bypass repository protections. A successful workflow without a working visitor journey is not release verification.
