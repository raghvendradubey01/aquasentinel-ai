// Vercel serverless proxy for the official NWDP/CPCB Uttar Pradesh chemical dataset.
const DATASETS = {
  UP: "https://nwdp.nwic.gov.in/dataset/d54d7702-d21f-408f-8dc0-2665bde47201/resource/fb147bf0-f952-4153-84ad-ef5cb39f6517/download/swq_chemical_parameter_manual_cpcb_up_2021_2025.csv"
};
module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const state = String(req.query.state || "UP").toUpperCase();
  const source = DATASETS[state];
  if (!source) return res.status(400).json({ error: "Currently supported state: UP (Uttar Pradesh)." });
  try {
    const upstream = await fetch(source, { headers: { "Accept": "text/csv,*/*", "User-Agent": "AquaSentinelAI/1.0" } });
    if (!upstream.ok) throw new Error("NWDP returned HTTP " + upstream.status);
    const csv = await upstream.text();
    if (!csv || !csv.includes(",")) throw new Error("NWDP returned an empty or unexpected response.");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("X-Data-Source", "National Water Data Portal / CPCB");
    res.setHeader("X-Source-Resource", "UP chemical parameters 2021-2025");
    return res.status(200).send(csv);
  } catch (error) {
    return res.status(502).json({ error: "Could not fetch CPCB data from NWDP right now.", details: error.message });
  }
};
