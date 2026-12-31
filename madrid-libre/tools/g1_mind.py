"""The get-up network of the Robotics Lab (policies/g1-rise) in the small format of g1/minds.*: one byte a weight, one scale a row.
python tools/g1_mind.py PATH_TO/policies/g1-rise   (run in madrid-libre/)"""
import json, sys
from pathlib import Path
import numpy as np, onnx, yaml
from onnx import numpy_helper as nh
src = Path(sys.argv[1]); c = yaml.safe_load((src / "policy.yaml").read_text()); I = {i.name: nh.to_array(i) for i in onnx.load(str(src / "policy.onnx")).graph.initializer}
M, B = json.loads(Path("g1/minds.json").read_text()), Path("g1/minds.bin").read_bytes(); names = [j + "_joint" for j in json.loads(Path("g1/clips.json").read_text())["joints"]]; out = bytearray()
def put(s, b, w):
    at = len(out); out.extend(np.asarray(s, "<f4").tobytes() + np.asarray(b, "<f4").tobytes() + np.asarray(w, "i1").tobytes()); out.extend(b"\0" * (-len(out) % 4)); return [*np.shape(w), at]
new = {}
for k in ("walk", "liedown"):   # carried over byte for byte
    o = new[k] = M[k]; o["layers"] = [put(np.frombuffer(B, "<f4", r, at), np.frombuffer(B, "<f4", r, at + r * 4), np.frombuffer(B, "i1", r * n, at + r * 8).reshape(r, n)) for r, n, at in o["layers"]]
L = []
for k in (0, 2, 4, 6): w = I[f"mlp.{k}.weight"]; s = np.abs(w).max(1) / 127; L.append(put(s, I[f"mlp.{k}.bias"], np.round(w / s[:, None])))
r5 = lambda v: [round(float(x), 5) for x in v]; J = c["joints"]
new["rise"] = dict(layers=L, mu=r5(I["obs_normalizer._mean"][0]), sd=r5(next(v for k, v in I.items() if "Div" in k)[0]), order=[names.index(j) for j in J], kp=[c["gains"]["kp"][j] for j in J], kd=[c["gains"]["kd"][j] for j in J], q0=[c["default_pose"][j] for j in J], scale=c["action_scale"], history=c["history"], catches=c["catches"], rest=c["others"])
Path("g1/minds.bin").write_bytes(out); Path("g1/minds.json").write_text(json.dumps(new, separators=(",", ":"))); print({k: len(v["layers"]) for k, v in new.items()}, len(out) // 1000, "kB")
