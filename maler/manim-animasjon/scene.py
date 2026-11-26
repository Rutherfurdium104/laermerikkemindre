"""Mal: manim-animasjon. Bruk Text i stedet for MathTex (LaTeX er ikke installert)."""
from manim import BLUE, Circle, Create, Scene, Text, UP, Write


class MinScene(Scene):
    def construct(self):
        self.play(Write(Text("Hei!").to_edge(UP)))
        self.play(Create(Circle(color=BLUE)))
        self.wait()
