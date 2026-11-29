"""Simulerer summen av to terninger og sammenligner relativ frekvens med sannsynlighet."""
import numpy as np
import plotly.graph_objects as go

from lmm import lagre, plotly_stil

rng = np.random.default_rng(2026)
summer = list(range(2, 13))
teori = [(6 - abs(s - 7)) / 36 for s in summer]
antall_kast = [10, 50, 100, 500, 1000, 10_000, 100_000]
kast = rng.integers(1, 7, size=(max(antall_kast), 2)).sum(axis=1)

fig = go.Figure()
for i, n in enumerate(antall_kast):
    rel = [np.mean(kast[:n] == s) for s in summer]
    fig.add_trace(go.Bar(x=summer, y=rel, name="Relativ frekvens", visible=(i == 0),
                         marker_color="#2f6fd6", text=[f"{r:.2f}" for r in rel], textposition="outside"))
fig.add_trace(go.Scatter(x=summer, y=teori, mode="markers", name="Sannsynlighet",
                         marker=dict(symbol="line-ew", size=60, line=dict(width=5, color="#c62f3f"))))

steg = []
for i, n in enumerate(antall_kast):
    synlig = [j == i for j in range(len(antall_kast))] + [True]
    steg.append(dict(method="update", label=f"{n:,}".replace(",", " "),
                     args=[{"visible": synlig}, {"title": f"Summen av to terninger – {n:,} kast".replace(",", " ")}]))

fig.update_layout(
    title="Summen av to terninger – 10 kast",
    xaxis=dict(title="Sum", dtick=1),
    yaxis=dict(title="Relativ frekvens", range=[0, 0.45], tickformat=".2f"),
    sliders=[dict(active=0, steps=steg, currentvalue=dict(prefix="Antall kast: ", font=dict(size=24)), pad=dict(t=50))],
    legend=dict(orientation="h", y=1.08, x=1, xanchor="right"),
)
lagre(plotly_stil(fig))
