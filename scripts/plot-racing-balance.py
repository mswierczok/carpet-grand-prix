"""Standalone figures from validated native JSON, optional Matplotlib tool."""
import gzip
import json
import os
from pathlib import Path
os.environ.setdefault("MPLCONFIGDIR", "/tmp/cgp-racing-mpl")
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

root = Path("docs/racing-balance-v3")
summary = json.loads((root / "summary.json").read_text())
def unpack(name):
    with gzip.open(root / (name + ".json.gz"), "rt") as file:
        return json.load(file)
before, after, controls = unpack("before"), unpack("after"), unpack("controls")
plt.rcParams.update({"font.size": 10, "figure.facecolor": "#faf6ed",
                    "axes.facecolor": "#faf6ed", "axes.spines.top": False,
                    "axes.spines.right": False, "svg.hashsalt": "cgp-racing-balance-v3"})
old, new, human = "#ad8872", "#286b60", "#b64b35"
def save(fig, name):
    fig.savefig(root / (name + ".svg"), bbox_inches="tight", metadata={"Date": None})
    fig.savefig(root / (name + ".png"), bbox_inches="tight", dpi=160)
    plt.close(fig)

tracks = summary["tracks"]
x = np.arange(len(tracks))
fig, axes = plt.subplots(2, 1, figsize=(11.5, 7.5), sharex=True)
for ax, metric, title in [(axes[0], "p1p13", "Gesamtes 13er-Feld: P1–P13"),
                          (axes[1], "p1p5", "Spitzengruppe: P1–P5")]:
    a = [row["before"][metric] for row in tracks]
    b = [row["after"][metric] for row in tracks]
    ax.bar(x - .19, a, .36, color=old, label="PR #58 · KI V3 / Fahrzeug V2")
    ax.bar(x + .19, b, .36, color=new, label="Racing Balance V3 · KI V5 / Fahrzeug V2")
    for at, value in zip(x - .19, a):
        ax.text(at, value + .2, f"{value:.1f}", ha="center", fontsize=8)
    for at, value in zip(x + .19, b):
        ax.text(at, value + .2, f"{value:.1f}", ha="center", fontsize=8)
    ax.set_ylabel("Offizieller Zielabstand (s)")
    ax.set_title(title, loc="left")
    ax.grid(axis="y", alpha=.18)
    ax.set_axisbelow(True)
axes[0].set_ylim(top=max(max(row["before"]["p1p13"], row["after"]["p1p13"]) for row in tracks) * 1.22)
axes[0].legend(frameon=False, fontsize=9)
axes[1].set_xticks(x, [row["name"] for row in tracks], rotation=15)
fig.suptitle("Echte Standardrennen · Mittel aus 2 Seeds × Hilfe aus/an pro Strecke", y=1.02)
fig.tight_layout()
save(fig, "field-gaps")

fig, axes = plt.subplots(1, 2, figsize=(12, 5.3))
for dataset, color, label in [(before, old, "PR #58"), (after, new, "KI V5")]:
    rows = [r for r in dataset["weekends"] if r["trackId"] == "bahrain"]
    for index, row in enumerate(rows):
        q = sorted(e["bestLap"] for e in row["qualifying"] if e["id"] != "t13")
        race = sorted(e["finishTime"] for e in row["order"] if e["id"] != "t13")
        axes[0].plot(range(1, 13), q, color=color, alpha=.65, marker=".",
                     linewidth=1.3, label=label if index == 0 else None)
        axes[1].plot(range(1, 13), race, color=color, alpha=.65, marker=".",
                     linewidth=1.3, label=label if index == 0 else None)
axes[0].axhline(summary["references"]["after"][0]["qualifying"]["human"],
                color=human, linestyle="--", label="Mensch: 32,635 s")
axes[1].axhline(summary["references"]["after"][0]["race"]["human"],
                color=human, linestyle="--", label="Mensch: 260,773 s")
for ax, title in zip(axes, ["Eine echte schnelle Qualifying-Runde", "Acht-Runden-Rennen"]):
    ax.set_title(title, loc="left")
    ax.set_xlabel("Zeit-Rang unter den zwölf tatsächlichen KI-Gegnern")
    ax.set_ylabel("Tatsächlich gemessene Zeit (s)")
    ax.set_xticks(range(1, 13))
    ax.grid(alpha=.18)
    ax.legend(frameon=False, fontsize=9)
fig.suptitle("Bahrain · Experte · 2 Seeds, jeweils Hilfe aus/an\nExterne menschliche Referenz, keine nachgespielte menschliche Fahrt", y=1.05)
fig.tight_layout()
save(fig, "bahrain-reference")

fig = plt.figure(figsize=(11, 8))
grid = fig.add_gridspec(2, 2, height_ratios=[1.2, 1])
ax = fig.add_subplot(grid[0, :])
colors = {100: "#365d79", 90: "#45866c", 65: "#b68a3b", 42: "#a54e42"}
for data in controls["controls"]:
    row = next(r for r in data["rows"] if r["seed"] == 9011)
    c = data["controlConsistency"]
    ax.plot(range(1, 9), row["race"]["laps"], marker="o", color=colors[c], label=f"Konstanz {c}")
ax.set_title("Nur Konstanz variiert · D. Kluszic, identisches Redwood-V2-Fahrzeug · Seed 9011", loc="left")
ax.set_xlabel("Gültige fliegende Runde")
ax.set_ylabel("Native Rundenzeit (s)")
ax.grid(alpha=.18)
ax.legend(frameon=False, ncol=4)
ax = fig.add_subplot(grid[1, 0])
for i, data in enumerate(controls["controls"]):
    values = [r["race"]["sd"] for r in data["rows"]]
    value = sum(values) / len(values)
    ax.bar(i, value, color=colors[data["controlConsistency"]])
    ax.errorbar(i, value, yerr=[[value - min(values)], [max(values) - value]], color="#363e3c", capsize=5)
ax.set_xticks(range(4), [str(d["controlConsistency"]) for d in controls["controls"]])
ax.set_title("Rundenstreuung: Mittel und Spannweite über 3 Seeds", loc="left", fontsize=10)
ax.set_xlabel("Konstanz; alle übrigen Attribute identisch")
ax.set_ylabel("SD innerhalb von acht Runden (s)")
ax.grid(axis="y", alpha=.18)
ax.set_axisbelow(True)
ax = fig.add_subplot(grid[1, 1])
losses = summary["errorLosses"]
ax.bar(range(len(losses)), [r["difference"] for r in losses], color=new)
ax.axhline(0, color="#656b63", linewidth=.8)
ax.set_xticks(range(len(losses)), [str(r["seed"]) for r in losses])
ax.set_title("Fehlerpuls-Ablation: tatsächliche Differenz über 8 Runden", loc="left", fontsize=10)
ax.set_xlabel("Identische Seeds; Aktiv minus deaktiviert")
ax.set_ylabel("Zeit mit Puls − Zeit ohne Puls (s)")
ax.grid(axis="y", alpha=.18)
ax.set_axisbelow(True)
fig.tight_layout()
save(fig, "consistency")
