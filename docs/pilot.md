> Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies.

# GlobalFloodBench · G2.5 Houston model pilot

17 December 2026 · Brays Bayou at USGS 08075000

**Keep the fixed HBV and Transformer baselines. The pilot gives limited support for adding RL to routing.** Across 37 held-out wet periods the first reinforcement learning policy reduced absolute peak bias by 0.60 percentage points. It won 19 blocks, lost 10 and tied 8. Timing was unchanged. The result depends on seed. Its three individual peak errors were 35.20%, 35.54% and 33.86% against 35.21% for fixed HBV. These are descriptive comparisons from one catchment.

## What the comparison measured

The table averages absolute error across eight-day wet blocks in 2018 and 2019. Average the three seed hydrographs first, then score. A smaller error is better. NSE and KGE reward larger values. The last column reports signed peak bias in a separate replay of Harvey, which informed the design. Its results do not enter model selection or holdout averages.

| Model | Peak % | Timing h | Volume % | NSE | KGE | Harvey % |
|---|---:|---:|---:|---:|---:|---:|
| HBV, fixed | 35.21 | 13.78 | 30.51 | 0.267 | 0.471 | +110.41 |
| Equal weight | 36.15 | 7.59 | 28.09 | 0.314 | 0.479 | +127.80 |
| DL1 LSTM | 40.32 | 7.89 | 33.32 | 0.162 | 0.387 | −15.86 |
| DL2 temporal convolution | 43.80 | 7.73 | 28.02 | 0.356 | 0.451 | +523.48 |
| DL3 Transformer | 37.43 | 7.86 | 23.01 | 0.360 | 0.532 | −33.98 |
| HY1 recurrent HBV routing | 50.59 | 9.76 | 30.53 | 0.045 | 0.406 | +104.70 |
| HY2 neural residual | 41.60 | 10.08 | 32.64 | 0.160 | 0.388 | +128.73 |
| HY3 supervised mixture | 41.25 | 9.76 | 24.79 | 0.316 | 0.485 | +127.05 |
| RL1 PPO routing | 34.61 | 13.78 | 30.54 | 0.270 | 0.471 | +145.04 |
| RL2 PPO and learned mixture | 37.35 | 13.73 | 30.42 | 0.265 | 0.464 | +165.82 |

RL2 reduced peak error by 3.91 percentage points relative to HY3, with 23 wins and 14 losses. It added 3.97 hours of timing error and 5.64 percentage points of volume error. The two models differ in routing as well as policy. In a supplementary comparison after scoring, I held the RL2 architecture fixed and used the central routing action and unmodified expert weights at every step. This control gave 37.03% peak error, 9.81 hours timing error and 30.45% volume error. The learned policy added no clear value over this simpler choice. See neutral.csv. The measured advantage versus HY3 cannot be attributed to the policy alone.

The highest holdout hourly flow was 620.14 m³/s in the block beginning 14 September 2019. RL2 gave 1,052.38 m³/s, 69.7% high. DL1 missed that year's maximum by only +0.20%, yet its mean absolute error on the wet blocks was 40.32%. A single peak or a single metric gives an incomplete ranking. On Harvey, DL2 simulated 6,192.47 m³/s and an event runoff to rainfall ratio of 3.32. This is a physical warning. The temporal convolution, residual and unguided mixtures do not enforce water balance. Gross runoff can also include stored water and baseflow.

## Limited observations and current mapping

Switching from a 351-cell NOAA AORC basin mean to point ERA5 increased fixed HBV peak error from 35.21% to about 73.8%. The OSM low, central and high scenarios with ERA5 gave 84.1%, 78.1% and 72.8%. RL2 went from 37.35% to 73.9% with ERA5, then 85.0%, 78.4% and 72.7% in the three scenarios. No assumption recovered the original skill. This combines a weather product and spatial sampling change. A high score on one proxy case cannot validate that assumed connectivity.

- USGS gauge area is 245.79 km². The clipped GAGES-II polygon covers 261.58 km². Use the former to convert discharge and the latter for rainfall clipping and mapped fractions.
- The contemporary OSM query retained 85,211 building objects, 46,423 road ways, 475 drainage or related objects, 201 water polygons and 2,679 land features in the basin. There were 91 culvert tags, 213 drain tags and 62 ditch tags. A feature may have several tags. Four invalid or open building geometries and one land feature were excluded. Attribution [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.
- The building union covers 36.25 km². Road centerlines total 5,605.56 km. Only two road ways in this query had a width tag. Assumed widths of 4, 7 and 10 m, additional hard cover on the remaining land of 5%, 18% and 35%, and connectivity of 45%, 70% and 95% give effective impervious fractions of 11.84%, 29.16% and 55.04%. These replace HBV's 48.24% fitted value in the sensitivity runs. Width times length can double count intersections. No drainage capacity was inferred. Hydraulics and operating decisions remain unknown. All maps postdate the held-out storms.
- A separate CLI check supplied only the boundary and 1,200 hours of measured-period AORC forcing with discharge, temperature, PET and mapping withheld. It produced 480 post-warm-up rows with missing layers and assumptions flagged. This verifies the adapter. It cannot establish skill in a second basin. See CATCHMENT.md for the transfer workflow.

## Evaluation and limitations

The 2010–12 period supplied HBV parameters and base training targets. HBV optimization reached its iteration limit. January–June 2013 selected base epochs. July 2013 through September 2014 trained HY3 and the PPO policies, with the last quarter of 2014 used for selection. Selection used 96-hour neural windows with a 32-hour loss warm-up, or 192-hour PPO episodes. Continuous neural replay uses successive 48-hour outputs with 48 hours of prior context and left padding at the record start. The first hours are spin-up. HY1 learns the final routing release fraction with a differentiable recurrence. Other HBV stores use fixed parameters. HY2 scales HBV by a positive learned multiplier. HY3 blends six frozen experts, HBV, DL1–3, HY1 and HY2. The equal-weight control uses the same six.

RL1 changes the routing rate every six hours. RL2 also tilts the supervised weights toward lower or higher estimates. The hourly release mixes 45% of rate-based flow and 55% of guidance above the external base flow, limited to 85% of stored water. PPO uses clipped probability ratios, temporal discount 0.985 and advantage decay 0.94. Episode rewards penalize absolute peak and volume errors scaled by observed levels, capped timing error, high-flow classification errors, and hourly log and squared error. No test flow feeds back into the state. HBV and guided routing conserve the simulated store with a separate fitted base flow. Training used observed-period weather, without issued lead times.

Calibration uses 37 complete, non-overlapping wet blocks in 2015–16. Three others had missing labels. Test windows are fixed eight-day periods anchored at 1 January of each year with ≥25 mm AORC rain, identical in every scenario. Blocks can cut storms or share antecedent conditions. The 37 test blocks are not 37 independent extreme events. Calendar diagnostics retain even the three gaps in the 2017 hourly record. Test years 2018 and 2019 have complete hourly discharge. Only a few blocks have a nonzero 2-year CSI denominator. No bankfull threshold was verified.

Each scenario, model and seed or ensemble uses a separate split-conformal absolute error radius for peak, timing and runoff volume. Nonnegative bounds and the 191-hour limit for timing are enforced. DL3 covered 37 of 37 peaks at 90% with mean width 373.4 m³/s. RL2 covered 36 with mean width 492.2 m³/s. Wide intervals and a small sample limit conclusions. The intervals concern event statistics. No hourly uncertainty band, new spatial skill, operational forecasting, or cross-city ranking was tested. The controls use an earlier training split than G1. G1 skill and G2.5 skill should be read separately.

## Execution and evidence

All eight models ran with seeds 41, 73 and 109 in the study using CPU PyTorch. The initial indexing fault caused 15 early stops and three downstream dependency failures. After correction all 24 runs completed. Thirteen OSM request attempts failed or returned unusable data. Scoped retries eventually supplied all five layers. Checkpoints were reloaded with all gauge labels hidden and predictions matched. The daily snapshot at 06:10 Berlin time recorded the completed training before scenario scoring.

