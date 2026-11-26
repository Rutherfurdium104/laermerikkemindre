"""Matplotlib-eksempel: lineær vs. eksponentiell vekst."""
import matplotlib.pyplot as plt
import numpy as np

from lmm import lagre, stil

stil()
mnd = np.arange(0, 61)
lineaer = 10_000 + 1000 * mnd
eksp = 10_000 * 1.05 ** mnd
krysning = mnd[np.argmax(eksp > lineaer)]

fig, ax = plt.subplots()
ax.plot(mnd, lineaer, label="+ 1000 kr per måned")
ax.plot(mnd, eksp, label="+ 5 % per måned")
ax.axvline(krysning, color="grey", ls="--", lw=2)
ax.annotate(f"Etter {krysning} måneder\ner 5 % best", xy=(krysning, eksp[krysning]),
            xytext=(krysning - 28, eksp[krysning] + 40_000),
            arrowprops=dict(arrowstyle="->", lw=2))
ax.set_xlabel("Måneder")
ax.set_ylabel("Kroner")
ax.set_title("Hvem vinner på sikt?")
ax.yaxis.set_major_formatter(lambda v, _: f"{v:,.0f}".replace(",", " "))
ax.legend()
lagre(fig)
