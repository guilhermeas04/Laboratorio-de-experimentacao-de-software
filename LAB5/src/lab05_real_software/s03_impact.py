"""Project accumulated server execution time from the full S02 campaign."""

import argparse
import json
import math
from pathlib import Path

from .s02_descriptive import DEFAULT_TABLES, artifact_label


PRIMARY = DEFAULT_TABLES / "s02_paired_primary_inference.json"
OUTPUT = DEFAULT_TABLES / "s03_operational_impact.json"


def project_impact(primary: dict, daily_volumes: list[int], days: int) -> dict:
    if days <= 0 or not daily_volumes or any(volume <= 0 for volume in daily_volumes):
        raise ValueError("dias e volumes devem ser positivos")
    delta_ms = primary["mean_difference_a_minus_b"]
    if primary["metric"] != "query_latency_ms" or delta_ms is None or not math.isfinite(delta_ms):
        raise ValueError("a projeção exige uma diferença média finita de latência no servidor")
    relevance = primary["practical_relevance"]
    return {
        "scenario": primary["scenario"],
        "versions_baseline_and_comparison": primary["versions"],
        "n_pairs": primary["n_pairs"],
        "difference_baseline_minus_comparison_ms": delta_ms,
        "observed_reduction_percent": relevance["observed_relative_change_percent"],
        "minimum_relevant_reduction_percent": 100 * relevance["minimum_relative_reduction"],
        "inference_status": primary["inference_status"],
        "operating_days_per_year": days,
        "projections": [
            {
                "matching_queries_per_day": volume,
                "annual_accumulated_server_hours_difference": delta_ms * volume * days / 3_600_000,
            }
            for volume in daily_volumes
        ],
        "assumption": "Mesmo perfil de consulta e diferença média constante. Os volumes são hipotéticos.",
        "interpretation": "Valores positivos indicam menor tempo acumulado no servidor para a versão comparada. A projeção não mede custo, capacidade ou tempo de espera de usuários.",
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--primary", type=Path, default=PRIMARY)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    parser.add_argument("--days", type=int, default=250)
    parser.add_argument("--daily-volumes", type=int, nargs="+", default=[100_000, 1_000_000, 10_000_000])
    args = parser.parse_args()
    primary = json.loads(args.primary.read_text(encoding="utf-8"))
    report = {"source": artifact_label(args.primary), **project_impact(primary, args.daily_volumes, args.days)}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8")
    print(args.output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
