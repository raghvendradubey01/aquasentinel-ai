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
