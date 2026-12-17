> Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies.

# GlobalFloodBench

[Interactive dashboard](https://sanh2o.github.io/global-flood-bench/) · [Assess a watershed](https://sanh2o.github.io/global-flood-bench/#watershed) · [All failures](https://sanh2o.github.io/global-flood-bench/#audit) · [Recovery playbook](docs/playbook.md)

## Where better data helped

[Rank five urban cases](https://sanh2o.github.io/global-flood-bench/#rank) · [Explore 242 Indian stations](https://sanh2o.github.io/global-flood-bench/#regions) · [Engineering explainer](https://sanh2o.github.io/global-flood-bench/#engineering) · [Daily experiment and reproduction](docs/experiment.md)

On 203 qualifying Indian stations, adding yesterday’s flow reduced high-day mean absolute error at 169. Adaptive residual correction worsened it at 137. All 39 excluded stations have reasons. Landscape matching failed to improve directional accuracy over the pooled comparison. Four additional historical daily checks are reported separately. These daily experiments use reconstructed rainfall and cannot establish forecast skill.

The city ranking displays evidence coverage separately from observed model performance. Inspect local terrain, drainage hypotheses, mapped surface and material gaps, a monitoring checklist and up to four suggested data additions per target. All previous failures remain available. Use tools.local_daily on local daily data or the browser worksheet for a new catchment.

Compare historical discharge and inundation estimates across five floods. Try a new basin with your own observations or predictions. Every chart runs in your browser. The tool separates measured skill, simulated magnitudes and confidence in the evidence.

| Catchment | Event | Key limitation |
|---|---|---|
| Brays Bayou, Houston | Harvey 2017 | Development event, late satellite pass |
| River Eden, Carlisle | Desmond 2015 | 70 of 72 hours, incomplete peak reference |
| Bow River, Calgary | 2013 flood | Daily means, unobserved operations |
| Boulder Creek | Front Range 2013 | Downstream outlet, no matched outline |
| Mithi River, Mumbai | Monsoon 2017 | No verified discharge, early radar proxy |

**No single model led everywhere.** In the scarcity study, HBV parameter transfer improved NSE versus generic parameters in three of four gauged catchments. SCS improved in two. Widened donor intervals still missed Houston and Boulder. A map-only fit improved Carlisle overlap within the same event and could not identify parameters from either radar comparison. Mumbai's ten HBV rainfall cases gave 149–278 m³/s. These are scenarios with no local discharge validation.

## Use the tool

Open the [watershed guide](docs/method.md) for the confidence rubric, limitations and steps to run a new catchment. The public app uses two generic physical models, user-supplied predictions and optional map-derived scenarios. For longer histories, Python tools support chronological local learning, spatial mask evaluation and OpenStreetMap audit. Run the example without Python dependencies using Node.js 18+.

```bash
node tests/evidence.js
node tools/compare.js example.json
python3 -m http.server 8000 --bind ::1 --directory docs
```

Open the IPv6 loopback address at port 8000. Try docs/data/example.csv with area 245.789871639 km² and 720 spin-up hours. Keep your own inputs outside version control. The model and evidence code is in docs/model.js. No server inference or analytics service is required.

## Audit the evidence

- [Five-site methods](docs/baselines.md), [Houston study](docs/houston.md), [extended pilot](docs/pilot.md), [sources and release boundaries](docs/sources.md).
- [374 score rows](docs/data/metrics.csv), [1,568 trial rows](docs/data/trials.csv), [812 paired changes](docs/data/comparisons.csv), [24 unconverged optimizer starts](docs/data/optimization.csv).
- [436 queue attempts](docs/data/jobs.json) include 391 completions, 41 skips and four recovered failures. The [18 pilot incidents](docs/data/pilot-failures.json) are separate. The source register includes retrieval errors. These counts overlap across different reporting levels.
- Each city JSON includes event series and scores, masks, fitted inputs, seed diagnostics, intervals, perturbations and failure reasons. The extended pilot has 15,200 event scores and 45,600 interval records in Parquet. Check SHA256SUMS from the repository root.

This is a research release of code, derived evidence and selected event series. Reconstructing all original fits and hydraulic simulations needs separately acquired data, aligned reaches and site-specific setup. No redistribution of bulk source archives, fitted weights or operational records. Read the [data credits](docs/sources.md) and [license](LICENSE).
