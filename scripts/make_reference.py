"""Write tests/fixtures/reference.json from SciPy (reference values for tests)."""
import json, pathlib
from scipy import stats

ref = {
    "norm_ppf": [[p, float(stats.norm.ppf(p))] for p in (0.8, 0.9, 0.95, 0.975, 0.995, 0.9995)],
    "norm_cdf": [[x, float(stats.norm.cdf(x))] for x in (-3, -1.96, 0, 1, 2.5)],
    "t_ppf": [[0.975, df, float(stats.t.ppf(0.975, df))] for df in (1, 2, 5, 10, 30, 100)],
    "t_cdf": [[x, df, float(stats.t.cdf(x, df))] for x, df in ((2.228, 10), (-1, 5))],
}
out = pathlib.Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "reference.json"
out.write_text(json.dumps(ref, indent=2) + "\n")
print("wrote", out)
