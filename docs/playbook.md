> Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies.

# Where flood estimates fail with sparse data

**G4 recovery playbook · 17 December 2026**

[Open the scarcity lab](./#scarcity) · [Trial data](data/trials.csv) · [Full contrasts](data/comparisons.csv)

## Decisions for a new Indian catchment

Begin with a documented outlet, a drainage polygon, an event clock and a simple uncorrected baseline. **Spend the first field visit on getting independent water levels, flow measurements and surveyed flood limits with times and datums.** In the Mithi example, ten rainfall treatments produced peaks between **149 and 278 m³/s** and every treatment had zero overlap with the early radar proxy. No verified discharge series could distinguish them. Even apparently useful rainfall corrections and higher-resolution terrain sometimes made scores worse in the four comparisons.

1. **Define the site.** Use [the watershed guide](method.md) and basin.yaml. Check the outlet against the polygon and record its source, area, CRS, time zone, upstream reservoirs, flow diversions and tidal limit. Confirm that a gauge drains that polygon. The five benchmark sites use fixed study areas and 2.1 km urban windows. A window, map of streets or municipal boundary cannot establish a catchment. New sites need their own source adapters, rating checks and tests. Never silently substitute a downstream station.
2. **Make an evidence ledger.** Copy the eight dimensions in the example profile. Record product, location, units, time support, quality flags, rights, URL, acquisition date, version, hash, uncertainty and exclusions. Distinguish agency observations, satellite proxies, reanalyses, mapped features and assumed parameters. Mark any absence as a gap in the audit. Keep a separate status for restricted sources. The dashboard uses g4_status and g4_used alongside the original audit.
3. **Build the open baseline.** Use basin-weighted rain where possible. Check whether station stamps begin or end the interval, convert local civil time including the Indian half-hour offset and preserve day totals. Pair the same accumulation windows. With only daily totals, include a uniform case. With only coarse surfaces, start with the unmodified DSM and mark uncertain bridges, river isolation and vertical offsets. Compare at fixed support.
4. **Audit OpenStreetMap in the field.** Retain source IDs, snapshot dates, waterways, drains, culverts, bridges, roads, buildings, barriers and storage features where present. Trace connectivity, directions and outlets against terrain. Missing tags are unknown. Measure a few pipe inverts, widths, pump schedules and blocked crossings before setting capacities. Retain several plausible effective impervious fractions. Modern map coverage cannot reconstruct flood-year development.
5. **Keep candidate repairs separate.** Try physically similar donor parameters without the target hydrograph. Fit a station adjustment only with earlier overlaps. Tune drainage only with earlier mild rain. Compare unmodified, lowered-channel and barrier surfaces. Obtain any release log and matched tide record before interpreting residual peaks. Do not add up gains from separate runs.
6. **Reserve independent evidence.** Freeze choices before the next event. Seek a time-stamped wet and dry perimeter with permanent water excluded, high-water marks tied to a datum and a rated section with extrapolation uncertainty. Keep a later event completely untouched. A spatial holdout within one event cannot validate future events. With no target, report scenario range, omitted processes and what would distinguish them.
7. **Stop when evidence runs out.** If conditioning harms spatial overlap or the correction is unstable, keep the simpler comparator. If interval coverage fails, retain misses, expand the calibration archive and retest by regime. With a missing release record, present alternatives and retain the unobserved human-control flag. Do not infer a release from residuals.

## What was compared

Each site contributes one historical flood. G3 weather, warm-up, observations, exclusions and event windows are retained. HBV and SCS are the controlled rainfall and gauge experiments. The G3 results remain the reference for other model families and the independent hydraulic solver. G4 terrain tests use a fast static HAND stage screen. None of these are real-time forecasts. Houston is a development case. Modern maps, later reanalyses and retrospectively visible rainfall totals were available. The between-city contrasts are descriptive.

| Site and start | Flow evidence | Spatial evidence and principal risk |
|---|---|---|
| Houston · 25 Aug 2017 | USGS 08075000, 192 hourly bins | Late radar change proxy, 30 Aug 12 UTC. Unknown controls and urban radar shadow. |
| Carlisle · 5 Dec 2015 | EA Great Corby, 70 of 72 hours | EA maximum outline. Missing flow bins preclude whole-event peak and volume scores. |
| Calgary · 18 Jun 2013 | ECCC 05BH004, eight agency days | Post-peak aerial outline at assumed noon MDT. Unknown reservoir operations. |
| Boulder · 11 Sep 2013 | USGS 06730200, 120 hours | Downstream gauge and no matched flood mask. Report area only. |
| Mumbai · 28 Aug 2017 | Mithi, no verified discharge | Early Sentinel-1 change proxy on 29 Aug around 01 UTC. No local flow skill or measured tide. |

Times are UTC except the fixed Calgary agency clock (UTC−7). Calgary model output is aggregated to daily means for flow scoring. A peak on a daily series is the largest daily mean. Extreme rating-curve errors remain unquantified. GloFAS daily hindcasts with uncertain reach correspondence cannot replace gauge truth.

Nash–Sutcliffe efficiency (NSE) compares squared errors with a constant observed mean. Negative values score worse than that mean. Flow CSI uses the same G3 short-record two-year proxy threshold in each pair. Spatial CSI and intersection over union (IoU) are identical under a common valid mask. Both divide hits by hits plus misses plus false alarms. Missing scores are left blank. In comparisons.csv, delta is after minus before. Absolute peak error reduction is |bias before| − |bias after| in percentage points. Positive reduction is favourable. The lab reverses absolute error and Winkler changes so favourable changes point upward. Other changes keep their physical direction. See the full precision CSV before interpreting small differences.

## Rainfall, timing and sparse correction

Only Carlisle supplied a complete qualified 15-minute point rain record in this test. Hourly aggregation of those EA values gave HBV NSE **0.034**, uniform daily redistribution **−0.040**, and distribution with satellite timing **0.037**. This is one station. Elsewhere the reference is hourly AORC for Houston and ERA5 for the other sites. Those runs test temporal aggregation of an existing product. They cannot quantify the full cost of losing a basin-wide radar network.

[Direct IMERG](https://gpm.nasa.gov/data/imerg) retrieval through [NOAA](https://erddap.aoml.noaa.gov/hdb/erddap/griddap/precipitation_2017.html) timed out at all five sites. A separate GES DISC probe did not yield a usable file. We sampled the centre of small [NASA GIBS](https://gibs.earthdata.nasa.gov/colormaps/v1.3/GPM_Precipitation_Rate.xml) images, decoded class midpoints and averaged consecutive half-hour rates. These are classified point estimates. All 1,344 event timestamps returned images. Transparent pixels can mean dry, trace or missing, so every site fails strict completeness. The dry sensitivity assigns zero to transparency. Additional 0.1 and 1 mm/h cases preserve that uncertainty in the lab. Calgary’s peak moved from 425 to 433 to 878 m³/s. There is no measured upper bound. No top-coded event samples were encountered.

The [JAXA catalogue](https://data.earth.jaxa.jp/en/) and [use terms](https://earth.jaxa.jp/en/data/policy/) did not establish a qualifying open historical hourly GSMaP product for this run. The requested GSMaP blend is listed as skipped. The tested equal mean uses the IMERG classes, ERA5 and NASA POWER PRECTOTCORR (MERRA-2 based). These products have different footprints and can share information. Their spread is not a probability distribution.

For each site the prior-year 42-day window supplies daily IMERG classes and hourly reanalysis. The procedure spreads daily rates uniformly to match accepted nonconflicting NOAA ISD AA1 accumulations, rounds station end stamps to hours and divides paired station total by paired product total. Multiply the event rates by that factor. The ratio can amplify station sampling bias, particularly for subdaily station matches to a daily satellite product. Uniform-day, training-period wet-day shape and satellite-weighted disaggregations preserve each reference daily total. Use uniform weights on days without a detected satellite signal.

| HBV site | Paired intervals | Factor | Peak bias before → after (%) | CSI before → after |
|---|---:|---:|---:|---:|
| Houston | 956 × 1 h | 0.179 | −1.98 → −89.30 | 0.475 → 0.000 |
| Carlisle | 84 × 6 h | 1.257 | — | 0.784 → 0.775 |
| Calgary | 164 × 6 h | 1.082 | −75.74 → −69.78 | 0.750 → 0.750 |
| Boulder | 1,000 × 1 h | 1.797 | −71.08 → +56.62 | 0.075 → 0.097 |
| Mumbai | 37 × 24 h | 0.859 | — | — |

Houston is the clearest warning. The station adjustment reduced 661 mm to 118 mm, erasing most of the simulated peak. Boulder’s absolute peak error shrank but changed sign and its NSE worsened. Calgary’s satellite timing recovered the peak bias from −46.53% under uniform daily distribution to −0.31% while NSE fell from −0.18 to −0.99. A peak alone can hide a poor hydrograph.

Across four cities and eight frozen deep, hybrid and reinforcement-learning architectures, the station adjustment improved NSE in **15 of 32** paired means. Satellite timing improved NSE over uniform redistribution in **9 of 32**. Each architecture has three seeds. Checkpoints and G3 replays were verified with flow inputs masked. Outcomes on the same flood are dependent. The numerical record contains all 720 seed cases, including poor fits.

Adaptive random forests and fixed LightGBM models each ran alone and as HBV residual hybrids. The forests learned chronologically from eligible labels and then froze. All four reproduced the G3 predictions before perturbation. Across two variants and four gauged sites, only **one of eight** improved after station adjustment in each family. In the adaptive family one tied. The three-source blend improved four of eight in each family. Several tied predictions can arise when rainfall rearrangement leaves daily predictors unchanged. There were no new flow labels at the Mumbai target.

## What survived loss of a gauge

The two dry years are selected by precipitation within the first five training years. Generic parameters use no target discharge. Predictions in ungauged basins (PUB) use the nearest eligible donor with at least three earlier years, training truncated at the recipient calibration boundary. Similarity uses the root mean square of scaled differences in log area, median urban-tile slope, OSM-based impervious fraction, PET/rain and shallow clay where complete across candidates. The first four scales are 2, 0.10, 0.20 and 1. Clay has scale 20 percentage points. Soil was excluded for all five rankings because Houston and Mumbai lookups remained unavailable. Slope and modern map coverage are proxies for basin attributes. Rescale the additive flow term by the area ratio.

| Site | Donor | HBV local | Two dry years | Generic | PUB | SCS generic → PUB |
|---|---|---:|---:|---:|---:|---:|
| Houston | Boulder | 0.469 | 0.401 | 0.511 | 0.874 | 0.580 → 0.842 |
| Carlisle | Houston | −0.308 | −0.261 | −0.645 | −0.514 | −0.871 → −0.706 |
| Calgary | Carlisle | −0.494 | −1.373 | −1.384 | 0.349 | −2.974 → −3.378 |
| Boulder | Calgary | −1.267 | −1.153 | −0.285 | −0.936 | 0.031 → −0.137 |
| Mumbai | Houston | — | — | — | — | — |

HBV transfer improved NSE over generic in three cities and SCS in two. Boulder’s transferred HBV still underestimated the peak by 93%. Calgary’s contrasting HBV and SCS results make the choice of model consequential. **All 24 new optimization starts reached the iteration limit**. The best finite candidates are retained, with both starts per fit in data/optimization.csv. Dry versus full fits also change optimization effort and selected weather regimes. These estimates do not isolate record length alone.

## Surface resolution and flood extent

Each map is sampled on the same 210 × 210 grid at 10 m centres, with depth above 0.10 m considered wet. DTM10 and DTM30 are means of local terrain. GLO-30 and GLO-90 are separate Copernicus surface models, with different acquisition and treatment of buildings and trees. GLO-90 is resampled to 24 cells across 2.1 km (87.5 m). Separate source effects from the pure DTM aggregation. Urban tile width, bed, slope, resistance and no-surge assumptions restrict interpretation.

| Site | DTM1 IoU | DTM10 | DTM30 | GLO-30 | GLO-90 | Burn | Subgrid |
|---|---:|---:|---:|---:|---:|---:|---:|
| Houston · late | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Carlisle · maximum | 0.412 | 0.419 | 0.552 | 0.178 | 0.691 | 0.093 | 0.098 |
| Calgary · late | 0.311 | 0.327 | 0.324 | 0.238 | 0.302 | 0.199 | 0.209 |
| Boulder | — | — | — | — | — | — | — |
| Mumbai · early | — | — | — | 0 | 0.003 | 0 | 0.002 |

The 1 m channel lowering includes mapped culverts. The building case adds 3 m weighted by mapped footprint cover. The canopy offset removes 2 m on tagged woodland. The subgrid case regrids the DSM to 10 m and lowers a narrow band around the mapped channel by 0.75 m. The combined case includes burn, building and canopy. All offsets are assumptions. Forest and building cases tied the unmodified reference on mean IoU across the three reference sites. Lowering the channel reduced mean IoU by 0.041. Carlisle’s coarse surface happened to match more surveyed wet cells. A single match does not establish terrain accuracy.

**Can a map constrain parameters?** Search 36 curve number and Manning resistance pairs on the western 950 m, exclude 200 m, and evaluate the eastern 950 m with no gauge fit. Carlisle IoU improved from **0.161 to 0.730** against its surveyed outline. This is spatial reuse of the same event. The Houston and Mumbai radar comparisons remained at zero and cannot identify the parameters. Calgary lacked reliable acquisition time and Boulder lacked a matching mask. Spatially adjacent pixels share information. Do not count pixels as independent floods.

The Mumbai radar comparison uses Sentinel-1 RTC VV before and during the event. Exclude the immediate river corridor, require pre-event backscatter above −16 dB, event backscatter below −16 dB and a drop of at least 3 dB, then retain clusters of at least three cells. There were 126 flagged cells in 39,080 eligible cells. Layover, permanent water, wet surfaces and the early overpass can all distort this comparison. A zero IoU shows disagreement with a proxy and cannot establish a dry city.

## Uncertainty, drainage and controls

Use non-overlapping blocks of the target duration in the first two years following the applicable training cutoff, before the target test year. Require complete observations and at least 25 mm per eight days prorated to block length. Align donor and target to the coarser reporting interval. Scale peak and volume errors by relative area. For each nominal level p, take sorted absolute error number ceil((n + 1)p), starting at one. Suppress unavailable ranks. Widen by the square root of event rain divided by the calibration 90th percentile, clipped to [1, 4], then multiply by 1 + 0.25 × donor distance for transfer. Truncate negative limits and restrict peak time to the event. These stress intervals use full event rainfall. Exchangeability across climates and extreme events is unsupported.

| Target | Native or paired step | PUB 90% peak width, fixed → widened (m³/s) | Observed event peak inside |
|---|---|---:|---|
| Houston | hourly | 17 → 69 | missed both |
| Carlisle | hourly | 1,434 → 1,547 | incomplete |
| Calgary | daily | 1,025 → 1,502 | inside both |
| Boulder | daily with Calgary donor | 49 → 69 | missed both |
| Mumbai | hourly | 144 → 283 | unscored |

Only one of three eligible peaks was inside either band. Widening added no hits. A single-event hit is a binary diagnostic, never a coverage guarantee. Check width alongside the Winkler score (width plus a penalty for misses). Time and volume bounds are in trials.csv in hours from the first bin and million m³.

The synthetic capacity experiment routes HBV flow above 0, 0.05, 0.2, 0.5, 1 or 2 mm/h through a six-hour linear store. Volume is conserved including water still in storage. Select the smallest mean absolute error across complete three-day training windows receiving 5–25 mm. A zero cap delays all flow, while bypass leaves it unchanged. This is an effective delay hypothesis, with no measured pipe sizes. Selected capacities were 2 in Houston (130 windows), 0 in Carlisle (287), 0.05 in Calgary (136) and 0.2 in Boulder (177). Houston NSE rose from 0.469 to 0.790. Carlisle worsened from −0.308 to −0.358. Calgary improved from −0.494 to −0.180 even as its peak moved farther from the observation. Boulder barely changed. Houston’s transferred setting lowered the Mumbai peak from 278 to 215 m³/s.

**Unobserved human-control flag on at all five sites.** No release time series was available to apportion error. Houston’s centred NOAA Manchester 8770777 harmonic prediction, linearly attenuated across the screen, shifted wet area at the overpass from 0.100 to 0.101 km². It excludes surge. Four hypothetical Mumbai semidiurnal phases with 1 m amplitude gave 0.230–0.261 km² compared with 0.244 km² without tide. These are static sensitivities. A coupled hydraulic boundary needs a verified time series, datum and channel geometry.

## Mithi River worked example

The area assumption is 72.95 km². The terrain clip uses the Copernicus surfaces. The modern OSM window contains 735 mapped building geometries, two named river segments, one tagged culvert segment and no tagged woodland in the selected classes. A single segment is not a drainage inventory. Current urban form, roof offset, connectivity, tidal phase, infiltration, capacity and parameter transfer must remain separate from observed inputs.

The exploratory choice among alternatives gives each eligible reference city one vote through its paired score change. It includes the unchanged option. No Mumbai outcome enters that choice. Ranked on four-site mean HBV NSE relative to unadjusted IMERG classes, the equal blend lost 0.029, ERA5 lost 0.085, MERRA-2 lost 0.229, adjusted ERA5 lost 0.337 and adjusted IMERG lost 0.353. With known daily totals, the historical storm shape and satellite timing lost 0.041 and 0.318 on average relative to uniform redistribution. Mean IoU across three sites favoured keeping GLO-30, tied with building and canopy cases. The three outlines differ in quality and overpass time. This is an exploratory ranking within the tested choices, without independent selection validation.

| Houston HBV transfer to Mumbai | Rain mm | Peak m³/s | Widened donor interval m³/s |
|---|---:|---:|---:|
| ERA5 | 304 | 278 | 136–419 |
| Same daily totals spread uniformly | 304 | 173 | 31–314 |
| Same totals with satellite timing | 304 | 262 | 121–403 |
| IMERG classes, dry assumption | 244 | 198 | 71–325 |
| Airport-adjusted classes | 210 | 170 | 52–287 |
| Three-source mean | 270 | 204 | 70–337 |

The table reports alternative inputs to one transferred model. Its spread excludes other model structures. The chosen source under this ranking was the unadjusted classified product. The separate map-only search tied all 36 candidates at zero fit in Mumbai and Houston. It retained the default CN 75 and n 0.04. Carlisle’s best fit reached the search boundary at CN 95 and n 0.08. None of these findings establishes a local Indian recovery percentage.

