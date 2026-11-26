"""manim-eksempel. Bruker Text (ikke MathTex), så det trengs ikke LaTeX."""
from manim import (BLUE, DOWN, GREEN, ORANGE, UP, WHITE, Create, FadeIn, Polygon,
                   Scene, Text, Transform, VGroup, Write, config)

config.background_color = "#11161f"


class Pytagoras(Scene):
    def construct(self):
        a, b = 1.5, 2.0
        A, B, C = [-1.5, -1.5, 0], [-1.5 + b, -1.5, 0], [-1.5, -1.5 + a, 0]
        trekant = Polygon(A, B, C, color=WHITE, stroke_width=6)
        self.play(Create(trekant))

        kv_a = Polygon(A, C, [-1.5 - a, -1.5 + a, 0], [-1.5 - a, -1.5, 0],
                       color=BLUE, fill_opacity=0.6)
        kv_b = Polygon(A, B, [-1.5 + b, -1.5 - b, 0], [-1.5, -1.5 - b, 0],
                       color=GREEN, fill_opacity=0.6)
        kv_c = Polygon(C, B, [-1.5 + b + a, -1.5 + b, 0], [-1.5 + a, -1.5 + a + b, 0],
                       color=ORANGE, fill_opacity=0.6)
        self.play(FadeIn(kv_a), FadeIn(kv_b))
        self.play(FadeIn(kv_c))

        ta = Text("a²", font_size=40).move_to(kv_a)
        tb = Text("b²", font_size=40).move_to(kv_b)
        tc = Text("c²", font_size=40).move_to(kv_c)
        self.play(Write(ta), Write(tb), Write(tc))
        self.wait(0.5)

        likning = Text("a² + b² = c²", font_size=64).to_edge(UP)
        self.play(Transform(VGroup(ta.copy(), tb.copy(), tc.copy()), likning))
        tall = Text("3² + 4² = 9 + 16 = 25 = 5²", font_size=40).next_to(likning, DOWN)
        self.play(Write(tall))
        self.wait(2)
