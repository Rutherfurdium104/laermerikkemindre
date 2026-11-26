"""Hjelpefunksjoner for illustrasjoner på nettsiden.

Bruk i en lag.py:

    from lmm import lagre, stil
    stil()                 # store skrifter, egnet for projektor (matplotlib)
    ...
    lagre(fig)             # matplotlib -> SVG, plotly -> interaktiv HTML

Kjører du lag.py på din egen maskin, havner resultatet i mappen ut/ ved siden av
skriptet. På nettsiden tar byggesystemet seg av resten.
"""

from __future__ import annotations

import os
from pathlib import Path

FARGER = ["#2f6fd6", "#c2571a", "#1f9d6b", "#8a4fd0", "#d1345b", "#0f8b9c"]


def utmappe() -> Path:
    mappe = Path(os.environ.get("LMM_UT", "ut"))
    mappe.mkdir(parents=True, exist_ok=True)
    return mappe


def stil() -> None:
    """Projektorvennlig matplotlib-stil: store skrifter, tykke linjer, rutenett."""
    import matplotlib.pyplot as plt
    from cycler import cycler

    plt.rcParams.update(
        {
            "figure.figsize": (12, 6.75),
            "font.size": 18,
            "axes.titlesize": 24,
            "axes.labelsize": 20,
            "legend.fontsize": 18,
            "xtick.labelsize": 16,
            "ytick.labelsize": 16,
            "lines.linewidth": 3.5,
            "axes.grid": True,
            "grid.alpha": 0.3,
            "axes.spines.top": False,
            "axes.spines.right": False,
            "axes.prop_cycle": cycler(color=FARGER),
            "svg.fonttype": "none",
        }
    )


def plotly_stil(fig):
    """Projektorvennlig utseende for en plotly-figur. Returnerer figuren."""
    fig.update_layout(
        template="plotly_white",
        font=dict(size=20),
        colorway=FARGER,
        margin=dict(l=60, r=30, t=70, b=60),
    )
    return fig


def lagre(fig=None, navn: str = "figur") -> Path:
    """Lagre en figur slik at nettsiden kan vise den.

    - plotly-figur  -> navn.html (interaktiv, med glidebrytere/zoom/animasjon)
    - matplotlib    -> navn.svg (skarp i alle størrelser)

    Lagrer du flere figurer (med ulike navn), vises de etter hverandre.
    """
    mappe = utmappe()
    if fig is None:
        import matplotlib.pyplot as plt

        fig = plt.gcf()

    if hasattr(fig, "write_html"):  # plotly
        sti = mappe / f"{navn}.html"
        fig.write_html(
            sti,
            # På nettsiden: felles lokal kopi av plotly (virker uten internett-CDN).
            include_plotlyjs="../_felles/plotly.min.js" if os.environ.get("LMM_UT") else "cdn",
            full_html=True,
            default_width="100%",
            default_height="100%",
            config={"responsive": True, "displaylogo": False},
        )
    else:  # matplotlib
        sti = mappe / f"{navn}.svg"
        fig.savefig(sti, bbox_inches="tight", facecolor="white")
    print(f"Lagret {sti}")
    return sti
