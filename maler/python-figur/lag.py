"""Mal: matplotlib-figur. For interaktiv graf: bruk plotly og lagre(fig) på samme måte."""
import matplotlib.pyplot as plt
import numpy as np

from lmm import lagre, stil

stil()
x = np.linspace(-5, 5, 200)
fig, ax = plt.subplots()
ax.plot(x, x**2, label="y = x²")
ax.legend()
lagre(fig)
