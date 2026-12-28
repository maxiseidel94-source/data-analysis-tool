"""Write tests/fixtures/reference.json from SciPy (reference values for tests)."""
import argparse, json, math, pathlib
from scipy import stats


def planning():
    """Headline planning values computed with SciPy (used by scripts/compare_planning.mjs)."""
    def z(c): return float(stats.norm.ppf(1 - (1 - c) / 2))
    def ceil(x): return math.ceil(round(x, 9))
    def n_prop(c, m, p=0.5, N=None):
        n0 = z(c) ** 2 * p * (1 - p) / m ** 2
        if N: return max(1, min(N, ceil(n0 / (1 + (n0 - 1) / N))))
        return ceil(n0)
    wil = lambda x, n: stats.binomtest(x, n).proportion_ci(confidence_level=0.95, method="wilson")
    out = {
        "n_prop_95_5_none": n_prop(.95, .05), "n_prop_95_5_N1000": n_prop(.95, .05, N=1000),
        "n_prop_95_5_N10000": n_prop(.95, .05, N=10000), "n_prop_95_5_N50": n_prop(.95, .05, N=50),
        "n_prop_99_3_none": n_prop(.99, .03),
        "n_mean_95_m2_sd10": ceil((z(.95) * 10 / 2) ** 2),
        "moe_95_n385": z(.95) * math.sqrt(.25 / 385),
        "adjust_385_0.4": math.ceil(round(385 / 0.4, 9)),
    }
    for x, n in ((45, 100), (0, 20), (20, 20)):
        w = wil(x, n); out[f"wilson_{x}_{n}_low"] = float(w.low); out[f"wilson_{x}_{n}_high"] = float(w.high)
    t = stats.t.ppf(0.975, 24); se = 10 / math.sqrt(25)
    out["meanci_50_10_25_low"] = 50 - float(t) * se; out["meanci_50_10_25_high"] = 50 + float(t) * se
    return out

ap = argparse.ArgumentParser()
ap.add_argument("--planning", action="store_true", help="print headline planning values as JSON and exit")
if ap.parse_args().planning:
    print(json.dumps(planning(), indent=2)); raise SystemExit

ref = {
    "norm_ppf": [[p, float(stats.norm.ppf(p))] for p in (0.8, 0.9, 0.95, 0.975, 0.995, 0.9995)],
    "norm_cdf": [[x, float(stats.norm.cdf(x))] for x in (-3, -1.96, 0, 1, 2.5)],
    "t_ppf": [[0.975, df, float(stats.t.ppf(0.975, df))] for df in (1, 2, 5, 10, 30, 100)],
    "t_cdf": [[x, df, float(stats.t.cdf(x, df))] for x, df in ((2.228, 10), (-1, 5))],
}
out = pathlib.Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "reference.json"
out.write_text(json.dumps(ref, indent=2) + "\n")
print("wrote", out)
