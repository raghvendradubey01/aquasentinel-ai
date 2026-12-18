# AquaSentinel AI 💧
### Explainable Water Quality Intelligence & Risk Screening

A no-API-key prototype for inspecting selected water-quality measurements, comparing them with reference values, explaining flags, and exporting a preliminary report.

## MVP
- Manual pH, turbidity, TDS, nitrate, fluoride, and chloride inputs.
- Three synthetic demonstration samples.
- Deterministic, explainable parameter checks.
- Acceptable and permissible reference comparisons where applicable.
- Parameter visualization and illustrative history.
- Suggested verification steps and CSV export.
- Responsive browser-only app; no account, backend, or API key.

## CPCB/NWDP station anomaly analysis
- Open the official [CPCB chemical monitoring dataset on the National Water Data Portal](https://nwdp.nwic.gov.in/en/dataset/surface-water-quality-manual-chemical-parameters-cpcb).
- Use **Fetch official CPCB data** to retrieve the Uttar Pradesh chemical dataset (2021–2025) directly through the Vercel serverless proxy. Manual CSV import remains available as a fallback.
- Select a parameter and station. The browser parses the CSV locally; the file is not uploaded to a server.
- The latest observation is compared with the median of earlier observations. A robust deviation threshold uses 3 × 1.4826 × median absolute deviation (MAD), or 25% of the baseline median, whichever is larger.
- At least 6 historical observations plus 1 latest observation are required. This is a statistical anomaly screen, not an AI/ML prediction, safety determination, or causal pollution diagnosis.
- Dataset availability, date coverage, units, missing values, and sampling frequency vary by resource. The direct-fetch integration retrieves the published NWDP Uttar Pradesh chemical dataset (2021–2025); it is periodically published monitoring data, not a live sensor feed.

## Run locally
Open `index.html` directly, or run:
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

## Methodology and limits
Selected indicative reference values are based on BIS IS 10500:2012. This is a limited screening aid, not a certified Water Quality Index, laboratory instrument, medical device, or potability determination.

| Parameter | Acceptable | Permissible in absence of alternate source |
|---|---:|---:|
| pH | 6.5–8.5 | No relaxation |
| Turbidity | 1 NTU | 5 NTU |
| TDS | 500 mg/L | 2,000 mg/L |
| Nitrate | 45 mg/L | No relaxation |
| Fluoride | 1 mg/L | 1.5 mg/L |
| Chloride | 250 mg/L | 1,000 mg/L |

Check the current official standard and local requirements before operational use. The prototype does not test pathogens, arsenic, lead, pesticides, or many other contaminants. Normal displayed values **do not mean water is safe to drink**. Use a qualified laboratory for drinking-water decisions.

The displayed screening index is a simple normalized deviation indicator, not a validated health-risk score, predictive ML output, or official WQI. Demo readings and charts are synthetic, not sensor data.

## Architecture
HTML, CSS, and vanilla JavaScript. Analysis is local and deterministic. SVG charts and CSV export run in the browser.

## Acknowledgements
Bureau of Indian Standards (BIS), IS 10500 drinking-water specification. Fonts: DM Sans, DM Mono, Manrope (Google Fonts). Built as an original student hackathon prototype for STEM For Tomorrow 2026. Disclose AI-assisted development tools used in the final submission.

## License
MIT.
