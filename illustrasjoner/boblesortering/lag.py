"""Plotly-animasjon av boblesortering. Koden vises også på nettsiden (vis_kode: true)."""
import random

import plotly.graph_objects as go

from lmm import lagre, plotly_stil

random.seed(4)
tall = random.sample(range(1, 21), 12)


def boblesortering(liste):
    """Gir (liste, i, j) for hver sammenligning."""
    a = liste.copy()
    for slutt in range(len(a) - 1, 0, -1):
        for i in range(slutt):
            yield a.copy(), i, i + 1
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
    yield a.copy(), None, None


def farger(n, i, j):
    return ["#c2571a" if k in (i, j) else "#2f6fd6" for k in range(n)]


steg = list(boblesortering(tall))
x = list(range(len(tall)))
bilder = [
    go.Frame(data=[go.Bar(x=x, y=a, marker_color=farger(len(a), i, j), text=a,
                          textposition="outside")], name=str(n))
    for n, (a, i, j) in enumerate(steg)
]

fig = go.Figure(data=bilder[0].data, frames=bilder)
fig.update_layout(
    title=f"Boblesortering – {len(steg) - 1} sammenligninger",
    xaxis=dict(visible=False), yaxis=dict(visible=False, range=[0, 23]),
    updatemenus=[dict(type="buttons", x=0.1, y=0, xanchor="right", yanchor="top", pad=dict(t=60, r=10),
                      direction="left", buttons=[
        dict(label="▶ Spill av", method="animate",
             args=[None, dict(frame=dict(duration=350, redraw=True), fromcurrent=True)]),
        dict(label="⏸ Pause", method="animate",
             args=[[None], dict(mode="immediate", frame=dict(duration=0))]),
    ])],
    sliders=[dict(steps=[dict(method="animate", label=f.name,
                              args=[[f.name], dict(mode="immediate", frame=dict(duration=0))])
                         for f in bilder], currentvalue=dict(prefix="Steg "),
                 x=0.1, len=0.9, pad=dict(t=50))],
)
lagre(plotly_stil(fig))
