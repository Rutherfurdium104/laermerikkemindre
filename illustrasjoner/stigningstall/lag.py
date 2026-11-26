"""Interaktiv plotly-graf: y = ax + 1 med glidebryter for a."""
import numpy as np
import plotly.graph_objects as go

from lmm import lagre, plotly_stil

x = np.linspace(-5, 5, 2)
verdier = np.round(np.arange(-3, 3.01, 0.5), 1)

fig = go.Figure()
for a in verdier:
    fig.add_trace(go.Scatter(x=x, y=a * x + 1, mode="lines", line=dict(width=5),
                             name=f"a = {a}", visible=bool(a == 1)))
    # trappetrinn: én bort, a opp
    fig.add_trace(go.Scatter(x=[0, 1, 1], y=[1, 1, 1 + a], mode="lines+markers",
                             line=dict(width=3, dash="dot", color="#c2571a"),
                             showlegend=False, visible=bool(a == 1)))

steg = []
for i, a in enumerate(verdier):
    synlig = [False] * len(fig.data)
    synlig[2 * i] = synlig[2 * i + 1] = True
    steg.append(dict(method="update", label=str(a),
                     args=[{"visible": synlig}, {"title": f"y = {a}x + 1"}]))

fig.update_layout(
    title="y = 1.0x + 1",
    sliders=[dict(active=int(np.where(verdier == 1)[0][0]), steps=steg,
                  currentvalue=dict(prefix="a = ", font=dict(size=24)), pad=dict(t=40))],
    xaxis=dict(range=[-5, 5], zeroline=True, zerolinewidth=3, dtick=1),
    yaxis=dict(range=[-6, 8], zeroline=True, zerolinewidth=3, dtick=1),
    showlegend=False,
)
lagre(plotly_stil(fig))
