"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
from dataclasses import dataclass
from math import isfinite
from river import forest, drift


@dataclass(frozen=True)
class Output:
    raw: float
    discharge: float
    clipped: bool


class AdaptiveFlow:
    """One estimator per split and lead. All times are UTC integer seconds."""

    def __init__(self, train_end, *, residual=False, seed=20261217, trees=16):
        self._time(train_end)
        if trees < 1:
            raise ValueError("empty forest")
        self.train_end = train_end
        self.residual = residual
        self._model = forest.ARFRegressor(
            n_models=trees, seed=seed, aggregation_method="median",
            leaf_prediction="mean", max_size=48, memory_estimate_period=5000,
            warning_detector=drift.ADWIN(delta=0.01),
            drift_detector=drift.ADWIN(delta=0.001))
        self._schema = None
        self._last = self._available = None
        self._lead = None
        self._frozen = False
        self._updates = 0

    @staticmethod
    def _time(*ts):
        if any(type(t) is not int for t in ts):
            raise ValueError("use UTC epoch seconds")

    def _inputs(self, features, issue, latest_input, target, physics_q):
        self._time(issue, latest_input, target)
        if not latest_input <= issue <= target:
            raise ValueError("noncausal inputs")
        if self._lead is not None and target - issue != self._lead:
            raise ValueError("different forecast lead")
        if not features or not all(isinstance(k, str) and isfinite(v)
                                   for k,v in features.items()):
            raise ValueError("missing or invalid features")
        x = {k: float(features[k]) for k in sorted(features)}
        if self._schema is not None and tuple(x) != self._schema:
            raise ValueError("feature schema changed")
        if self.residual:
            if physics_q is None or not isfinite(physics_q) or physics_q < 0:
                raise ValueError("causal nonnegative physics prediction required")
            return x, float(physics_q)
        if physics_q is not None:
            raise ValueError("unexpected physics baseline")
        return x, 0.0

    def learn(self, features, observed, *, issue, latest_input, target,
              available_at, quality_ok, physics_q=None):
        """Consume one quality-cleared training row in chronological order."""
        if self._frozen:
            raise RuntimeError("frozen")
        self._time(available_at)
        if not target <= available_at <= self.train_end:
            raise ValueError("label outside training window")
        if self._last is not None and (target <= self._last or available_at < self._available):
            raise ValueError("duplicate or out-of-order label")
        if quality_ok is not True or not isfinite(observed) or observed < 0:
            raise ValueError("unusable observation")
        x, base = self._inputs(features, issue, latest_input, target, physics_q)
        self._model.learn_one(x, float(observed) - base)
        self._schema = tuple(x)
        self._lead = target - issue
        self._last, self._available = target, available_at
        self._updates += 1

    def freeze(self):
        if not self._updates:
            raise RuntimeError("no training rows")
        self._frozen = True
        return self

    def predict(self, features, *, issue, latest_input, target, physics_q=None):
        if not self._frozen:
            raise RuntimeError("freeze before scoring")
        if issue <= self.train_end:
            raise ValueError("prediction issued inside training window")
        x, base = self._inputs(features, issue, latest_input, target, physics_q)
        raw = base + self._model.predict_one(x)
        if not isfinite(raw):
            raise ArithmeticError("nonfinite discharge")
        return Output(raw, max(0.0, raw), raw < 0)

    def diagnostics(self):
        return dict(training_rows=self._updates, last_target=self._last,
                    frozen=self._frozen, residual=self.residual,
                    warnings=int(self._model.n_warnings_detected()),
                    drifts=int(self._model.n_drifts_detected()))

