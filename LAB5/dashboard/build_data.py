"""Create the dashboard's offline data bundle from versioned experiment results."""

import csv
import json
from pathlib import Path

LAB = Path(__file__).resolve().parents[1]
CAMPAIGN = "lab05s02-20261121-01"
TABLES = LAB / "reports" / "tables"
METRICS = (
    "query_latency_ms", "throughput_queries_per_second", "cpu_percent",
    "memory_mb", "client_latency_ms", "resource_window_seconds",
)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def main():
    with (LAB / "data" / "processed" / f"{CAMPAIGN}_validated.csv").open(encoding="utf-8", newline="") as stream:
        rows = [
            {
                "block": int(row["block"]), "position": int(row["position"]),
                "version": row["software_version"], "scenario": row["scenario"], "source": row["source"],
                **{metric: float(row[metric]) if row[metric] else None for metric in METRICS},
            }
            for row in csv.DictReader(stream)
        ]
    primary = read_json(TABLES / "s02_paired_primary_inference.json")
    validity = read_json(LAB / "reports" / "validity" / f"{CAMPAIGN}_validity.json")
    data = {
        "campaign": CAMPAIGN, "rows": rows, "primary": primary,
        "config": read_json(LAB / "config" / "collection-s02.json"),
        "collection": validity["collection"],
        "impact": read_json(TABLES / "s03_operational_impact.json"),
    }
    output = Path(__file__).with_name("data.js")
    output.write_text("window.LAB05 = " + json.dumps(data, indent=2, ensure_ascii=False, allow_nan=False) + ";\n",
                      encoding="utf-8")


if __name__ == "__main__":
    main()
