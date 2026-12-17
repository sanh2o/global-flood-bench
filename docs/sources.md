> Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies.

# Evidence, data credits and limitations

The benchmark was compiled on 17 December 2026. Geographic coverage is uneven. One flood per comparison site and shared inputs across many models prevent a general inference about global ranking, nominal interval coverage or the payoff from buying additional data.

## Source register

[Acquisition records](data/receipts.json) preserve public request locations where available, timestamps, licence labels, hashes, response codes and unsuccessful requests. Window hashes can describe decoded raster pixels. A hash verifies the specified representation only. Clipped outputs and upstream bytes can have separate hashes. Local source paths, temporary access parameters, request headers and raw tracebacks are omitted. Source probes indicate what was checked and may include restricted or rejected products. A probe does not mean that a source was used.

The optional command `python tools/fetch.py STAGE ID DESTINATION` fetches a single eligible small HTTPS response from the register. It requires a successful complete response and a matching original hash. A changed upstream response, partial range, authenticated request, server-side query or clip may prevent replay. Check applicable terms and attribution first. There is no automatic bulk download.

- [USGS Water Data](https://waterdata.usgs.gov/) and [3DEP](https://www.usgs.gov/3d-elevation-program) for US stations, boundaries and terrain. NOAA AORC, NWM retrospective, [NCEI](https://www.ncei.noaa.gov/) station archives and [CO-OPS](https://tidesandcurrents.noaa.gov/) predictions. NOAA USA and USGS data are credited to the originating agencies.
- [Environment Agency hydrology](https://environment.data.gov.uk/hydrology/) and flood mapping for England. Contains public sector information under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/), including Environment Agency data © Environment Agency copyright and/or database right. See individual source records for coverage.
- [Environment and Climate Change Canada](https://wateroffice.ec.gc.ca/) and [Natural Resources Canada](https://natural-resources.canada.ca/) terrain, [Open Government Licence Canada](https://open.canada.ca/en/open-government-licence-canada). [City of Calgary Open Data](https://data.calgary.ca/) aerial flood outline. No agency endorsement.
- Contains modified Copernicus Sentinel data (2017). Copernicus DEM GLO-30 and GLO-90 surface products © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. SAR change is an interpreted proxy. [Microsoft Planetary Computer](https://planetarycomputer.microsoft.com/) provided catalogue and window access.
- ERA5 weather and GloFAS reanalysis via [Open-Meteo](https://open-meteo.com/) (CC BY 4.0). Contains modified Copernicus Climate Change Service and Emergency Management Service information. Neither the European Commission nor ECMWF is responsible for use of these results. Hindcasts and simulated discharge cannot replace local observations.
- [NASA GPM](https://gpm.nasa.gov/data/imerg), NASA GIBS colour classes and [NASA POWER](https://power.larc.nasa.gov/) precipitation. The [playbook](playbook.md) documents why raw IMERG and the planned GSMaP blend were unavailable. [ISRIC SoilGrids](https://soilgrids.org/) (CC BY 4.0) soil coverage was incomplete.
- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License 1.0. Geometry summaries and assumed hydraulic effects are distinct. The code licence does not relicense the underlying map database. [D3](https://d3js.org/) is bundled under its [own licence](D3-LICENSE.txt).

## File guide

The five city files have series keyed by 1 and 24 hours. Maps use row-major arrays from the north, with 0 dry, 1 model only, 2 reference only, 3 overlap and 4 masked. Without a reference, 1 means simulated wet only. The separate footprints are big-endian packed bits encoded as hex, 210 × 210, using truth and valid layers where eligible. Map-only calibration uses a within-event geographic split. It cannot establish future performance.

The pilot files describe the first Houston study. Extended tables separate the later Houston experiment, cases, seeds and intervals. Training histories cover 96 fitted neural runs. The 120 five-city seed outputs include reused and transferred models. The job register omits host-specific traces but keeps attempt, disposition and reason. The daily monitoring infrastructure is outside the research release. Use the full numerical downloads to inspect ties, exclusions, poor fits, matched masks and seed dependence.

The MIT licence applies to original code and CC BY 4.0 to original writing and benchmark summaries. Upstream data and software retain their own terms and attribution. No raw elevation tiles, bulk satellite images, full station archives or serialized models are included.

## Comparative daily study

See the [CAMELS-IND release, attribution and reproduction notes](experiment.md). New local surface screens use the DEM and OpenStreetMap credits above.
