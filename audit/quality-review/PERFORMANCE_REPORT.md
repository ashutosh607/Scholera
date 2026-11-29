# Performance investigation

Baseline `ad5864db5af242b003a904c61e9e1746ba76087b`; independent snapshot, 29 November 2026. These results do not certify the later integrated application.

Fresh production build:646.84kB JavaScript,175.32kB gzip;47.50kB CSS,9.65kB gzip; self-hosted Manrope24.83kB. Vite warns that the main chunk exceeds500kB. Build passed; warning is not a measured usability failure. Consider lazy-loading rationale and heavyweight professor overlays only after profiling.

Single Chromium local cold-navigation probe with cache disabled,4x CPU,150ms simulated latency,200,000B/s download:DOMContentLoaded1350.3ms,load1350.9ms,FCP1808ms. Navigation transfer832B is HTML only, not total bundle transfer. One sample is not a benchmark or Lighthouse score; machine contention and local hosting limit generalization.

Synthetic selector tests use15 modules/120 published materials,59 required target resources and200/300 simulated students. Exact timings are in tests/synthetic-200.json and synthetic-300.json. Both unique-identity and exhaustive cohort category tests pass. These are in-process Node/jsdom calculations with replicated peer records, not browser rendering or multi-user server throughput.

Source inspection: SVG charts avoid a chart dependency; object URLs in ResourcePassport are revoked; blobs load on demand. Unused source assets do not necessarily ship in dist. Course state JSON serializes synchronously; larger histories may increase write cost. No measured memory-leak or render flamegraph supports a broad optimization. IndexedDB connection/abort concerns are in DATA_INTEGRITY_REPORT.

Unmeasured:large supported file memory use,long-history edits,real mobile CPU/network,300-student roster browser interaction,offline reload and sustained multi-user concurrency. Avoid claiming production scale.
