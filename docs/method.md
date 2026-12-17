> Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies.

# Assess a watershed

[Interactive tool](https://sanh2o.github.io/global-flood-bench/#watershed) · [Recovery evidence](playbook.md) · [Data credits](sources.md)

## Decide what can be tested

Use an upstream hydrologic boundary with a named outlet and verified contributing area. Time support matters. A daily gauge cannot validate an hourly crest. Separate discharge from stage, record the datum and rating, and mark uncertain high flows as missing. Specify each input as detailed (direct and fit for this time and spatial scale), coarse (measured at a different support), proxy (indirect, modelled or assumed), restricted, or missing. Controls include reservoirs, gates and pumps. Treat unknown operation as missing. Select tidal or uncertain unless the site is known to be inland.

The evidence score is a **transparent heuristic**, never a probability or a calibration of prediction accuracy. Weights reflect which inputs are necessary to check a result. The five floods do not justify fitting an accuracy predictor. Compare model performance separately on independent observations.

| Input | Flow weight | Extent weight |
|---|---:|---:|
| Precipitation | 4 | 2 |
| Streamflow | 5 | 2 |
| Terrain | 1 | 5 |
| Drainage | 2 | 3 |
| Operations | 3 | 2 |
| Coastal boundary | 2 | 3 |
| Land use | 2 | 2 |
| Flood outline | 0 | 5 |

Scores are 100 times the weighted mean level divided by three, rounded to an integer. Levels are 3, 2, 1, 0 and 0 in the order above. Remove the coastal row for inland sites. At full weight, a missing gauge accounts for 25 of 100 inland flow points. Missing or indirect validation evidence always gives **Unverified**. Any unresolved rain or relevant boundary, weak extent terrain, flagged partial target or assumed weather limits confidence to Low, as does a score below 50. Scores from 50 to 79 are Moderate. At 80 or above, a direct detailed target and at least coarse operations evidence are also required for Strong. A grade reflects the inventory you supply. It does not certify model structure, spatial alignment or sample independence.

## How the tool learns from the comparisons

For each task, the starting priority is the evidence points gained if one field reached detailed. An unverified target goes first (+100 priority units). With at least two eligible events the priority before this bonus is multiplied by 1 plus mean absolute change capped at 0.25. The interface shows the signed evidence, including losses, ties and the individual sites. These changes measure sensitivity to the tested contrast. They cannot estimate the causal benefit of purchasing data. The score itself does not change when model skill changes.

Each city contributes at most one paired change. A selected example is excluded from its own recommendations. Mumbai is always excluded as a reference. Score flow changes in NSE and map changes in IoU. Differences are first minus second.

| Field | Pair |
|---|---|
| Rain | Hourly benchmark vs the same totals spread uniformly by day, HBV |
| Gauge | Local HBV vs generic HBV |
| Terrain | Local DTM1 vs GLO-30 |
| Drainage | Minor-storm delay proxy vs bypass |
| Operations | No isolated data contrast, gap weight only |
| Coast | NOAA prediction vs no tide, one late proxy only |
| Land cover | High vs low OSM impervious assumption |
| Extent | Western map fit vs generic parameters, scoring only the eastern holdout |

A single site cannot increase the priority multiplier. The direction of a sensitivity experiment is not the direction of an accuracy improvement from surveying the input. The extent fit shares an event with its test area. A pair of OSM assumptions contains no surveyed validation of connected area. Give priority to observations that can falsify a result.

## Run the comparison in a browser

Download [the 912-hour example](data/example.csv). Enter 245.789871639 km² and 720 spin-up hours. The weather drives the models during spin-up. The remaining 192 hours include measured flow and one saved LSTM trace. On this example, generic HBV gives NSE about 0.506, SCS about 0.580 and sim_reference about 0.775. These runs have different initialization and parameters from the multi-year fitted baselines.

Use UTF-8 comma-delimited data in increasing UTC order, with exact consecutive hours. For example, the first hour of the event is 2017-08-25T00:00:00Z. Time denotes the beginning of each bin. No silent time interpolation. Convert local daily and civil times before use. The columns are time, rain in mm/h, optionally temp in °C, pet in mm/h, q in m³/s, and up to 30 user predictions named sim_NAME in m³/s. Use blank observations for gaps. Resolve negative sentinels and reverse flows separately. Incomplete user predictions are listed as excluded. Missing rain stops the run. Missing weather defaults are counted. The comparison uses at most 100,000 hours, with at least two evaluation bins. Limit the evaluation segment to the flood of interest.

The browser and batch command apply the same generic hourly HBV-style model with snow, soil and routing stores and the curve-number model with 12-hour dry reset, Clark transform and fixed reach routing. Neither is a calibrated catchment model. In compressed watersheds or on unusual terrain their time constants may be unsuitable. Enter independent predictions to compare other models on matched bins. NSE, KGE and RMSE use paired valid observations. Peak bias, timing and volume bias require complete event data. The first occurrence defines a tied peak. No annual frequency threshold is inferred from an uploaded event. Avoid comparing results with different masks or time steps.

## Prepare a polygon, map audit and batch

The following commands run from the repository root. The browser and batch path need no model downloads. Use Node.js 18 or later for batch mode. For the optional geometry audit, use a fresh Python environment with the packages in requirements.txt. Copy basin.yaml and change its ID, boundary, source, date and assumptions. Use one WGS84 GeoJSON Polygon or MultiPolygon, longitude first. The polygon should match the outlet (within 500 m of the polygon). Check the drainage divide independently. It cannot be inferred from a box. Split date-line crossings first. With no area override, a local equal-area projection supplies area.

```bash
mkdir -p inputs outputs
python -m tools.catchment basin.yaml > outputs/audit.json
node tools/compare.js example.json > outputs/result.json
node tests/evidence.js
```

For local OSM inventory, place clipped Overpass JSON with way geometry and tags in the configured osm_cache directory under drainage, water, roads, land and buildings, without extensions. The explicit --fetch option on tools.catchment sends the bounding box to the public Overpass service, with limits of 600 km² and 0.08 square degrees. Supply local clipped extracts for larger areas. Missing layers remain unknown. Building roofs are unioned. Roads use assumed widths. Nonclosed rings, relations, assets crossing the box without a node inside, partial tags and outdated features can be missed. Current maps cannot reconstruct historical conditions. Mapped counts and source hashes are separate from assumed width, uncovered hard fraction and effective connectivity. Combined hard area may double-count overlaps. Missing roads or buildings suppresses the low, central and high runs. Supply audit.json to the browser or set audit in the batch manifest. Verify its area and identity against the event before use.

Copy example.json per site, set name, provenance, area_km2, hourly, spinup and profile. Omit exclude for a new site. For an inventory-only analysis omit hourly. Supply multiple manifest paths to tools/compare.js for a batch. Outputs include complete model series, missingness, evidence inputs, action rankings and the reference events behind them. Your manifests and results may contain private coordinates. Keep them local.

For a separate spatial check, provide already aligned binary GeoTIFF masks with 1 wet, 0 dry and explicit nodata outside the valid footprint. Require a common extent, time, projection, pixel grid and wet-depth definition. The script checks grid alignment but cannot verify acquisition time.

```bash
python -m tools.extent inputs/reference.tif inputs/hypothesis1.tif inputs/hypothesis2.tif
```

## Optional local learning

For a site with historical labels install the optional ML dependencies in requirements-ml.txt including CPU PyTorch. Use strictly increasing UTC boundaries (write dates without a zone) for base training end, policy training start, policy training end, validation end and test start. Supply at least 192 hours per block and enough complete, quality-cleared windows. Include all five weather and gauge columns. The fifth boundary begins the held-out flood. The intervening calibration block is reserved and is not used to claim interval coverage. Default spin-up for the exported event is 720 hours.

```bash
python -m tools.train inputs/history.csv outputs/event.csv 245.79 2013-01-01 2013-07-01 2014-10-01 2015-01-01 2017-08-25 --epochs 12 --seed 41
```

The generic HBV parameters, locally trained LSTM, temporal convolution, Transformer, three physics hybrids, two PPO policies, equal mixture, adaptive forests and boosted trees are compared with test flow hidden. Only after inference is the held-out label restored for scoring. The tree features and generic physics initialization here are portable baselines. The archived studies used separate local fitting and feature protocols. No claim of bitwise retraining equivalence is intended. Retain failures in the adjacent JSON report. Repeat with different seeds and distinct output names. Select models before seeing the test. Use the generated CSV with the matching spin-up and area. Repeating a single trial does not validate a method for a new regime.

Observe the limits in the [five-site study](baselines.md) and [Houston pilot](pilot.md). Hydrodynamic simulation, reach matching, rating development and event-specific tide reconstruction require site preparation beyond this portable tool.

