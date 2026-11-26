"""Bygger alle illustrasjoner i illustrasjoner/ og lager en oversikt nettsiden leser.

Hver illustrasjon er en mappe med info.yaml og ett av disse:
  lag.py      Python-skript (matplotlib/plotly/annet) som lagrer med lmm.lagre()
  scene.py    manim-animasjon -> video
  index.html  ferdig HTML/JavaScript (p5.js, SVG, canvas ...)

Resultatene mellomlagres i .illustrasjon-cache/, så bare endrede illustrasjoner
kjøres på nytt.

  python3 verktoy/bygg_illustrasjoner.py          bygg alt
  python3 verktoy/bygg_illustrasjoner.py --plan   si bare om manim trengs
  python3 verktoy/bygg_illustrasjoner.py --kun navn   bygg én illustrasjon
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import yaml

ROT = Path(__file__).resolve().parent.parent
ILL = ROT / "illustrasjoner"
CACHE = ROT / ".illustrasjon-cache"
PUBLIC = ROT / "public" / "grafikk"  # egen mappe, så den ikke kolliderer med sidene
MANIFEST = ROT / "src" / "generert" / "illustrasjoner.json"
VERKTOY = ROT / "verktoy"

TRINN = {"5", "6", "7", "8", "9", "10", "vg1", "vg2", "vg3"}
IGNORER = {"ut", "media", "__pycache__", ".ipynb_checkpoints"}
TIDSGRENSE = 15 * 60  # sekunder per illustrasjon

BILDE = (".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp")
VIDEO = (".mp4", ".webm")


def les_yaml(sti: Path):
    with open(sti, encoding="utf-8") as f:
        return yaml.safe_load(f) or {}


def type_for(mappe: Path) -> str | None:
    if (mappe / "scene.py").exists():
        return "manim"
    if (mappe / "lag.py").exists():
        return "python"
    if (mappe / "index.html").exists():
        return "html"
    return None


def kildefiler(mappe: Path):
    for sti in sorted(mappe.rglob("*")):
        rel = sti.relative_to(mappe)
        if any(del_ in IGNORER for del_ in rel.parts) or not sti.is_file():
            continue
        yield rel, sti


def fingeravtrykk(mappe: Path) -> str:
    h = hashlib.sha256()
    for fil in (VERKTOY / "lmm.py", Path(__file__)):
        h.update(fil.read_bytes())
    for rel, sti in kildefiler(mappe):
        h.update(str(rel).encode())
        h.update(sti.read_bytes())
    return h.hexdigest()[:16]


def kjor(cmd, cwd: Path, env_ekstra: dict) -> str:
    env = os.environ.copy()
    env.update(env_ekstra)
    env["PYTHONPATH"] = str(VERKTOY) + os.pathsep + env.get("PYTHONPATH", "")
    env["MPLBACKEND"] = "Agg"
    r = subprocess.run(
        cmd, cwd=cwd, env=env, capture_output=True, text=True, timeout=TIDSGRENSE
    )
    logg = (r.stdout or "") + (r.stderr or "")
    if r.returncode != 0:
        raise RuntimeError(logg[-4000:] or f"Avsluttet med kode {r.returncode}")
    return logg


def bygg_en(mappe: Path, type_: str, info: dict, ut: Path) -> None:
    ut.mkdir(parents=True, exist_ok=True)
    if type_ == "html":
        for rel, sti in kildefiler(mappe):
            if rel.name == "info.yaml":
                continue
            mål = ut / rel
            mål.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(sti, mål)
    elif type_ == "python":
        kjor([sys.executable, "lag.py"], mappe, {"LMM_UT": str(ut)})
    elif type_ == "manim":
        with tempfile.TemporaryDirectory() as media:
            kvalitet = {"lav": "-ql", "middels": "-qm", "hoy": "-qh"}.get(
                str(info.get("kvalitet", "middels")), "-qm"
            )
            cmd = [sys.executable, "-m", "manim", "render", kvalitet,
                   "--media_dir", media, "scene.py"]
            if info.get("scene"):
                cmd.append(str(info["scene"]))
            kjor(cmd, mappe, {})
            videoer = [
                v for v in Path(media).rglob("*.mp4")
                if "partial_movie_files" not in v.parts
            ]
            if not videoer:
                raise RuntimeError("manim laget ingen video.")
            for v in videoer:
                shutil.copy2(v, ut / v.name)
    if not any(ut.iterdir()):
        raise RuntimeError(
            "Skriptet lagde ingen filer. Husk å kalle lagre(fig) fra lmm."
        )


def hovedfiler(ut: Path):
    filer = sorted(p.relative_to(ut).as_posix() for p in ut.rglob("*") if p.is_file())
    if "index.html" in filer:
        return "html", ["index.html"]
    html = [f for f in filer if f.endswith(".html") and "/" not in f]
    if html:
        return "html", html
    video = [f for f in filer if f.lower().endswith(VIDEO)]
    if video:
        return "video", video
    bilder = [f for f in filer if f.lower().endswith(BILDE)]
    if bilder:
        return "bilde", bilder
    return "ukjent", filer


def valider(slug: str, info: dict, fag: set, tagger: set) -> list[str]:
    adv = []
    if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", slug):
        adv.append(f"Mappenavnet «{slug}» bør bare ha små bokstaver a–z, tall og bindestrek.")
    if not info.get("tittel"):
        adv.append("Mangler «tittel» i info.yaml.")
    for f in info.get("fag") or []:
        if f not in fag:
            adv.append(f"Ukjent fag «{f}» (se innhold/fag.yaml).")
    for t in info.get("tagger") or []:
        if t not in tagger:
            adv.append(f"Ukjent tagg «{t}» (legg den til i innhold/tagger.yaml).")
    for t in info.get("trinn") or []:
        if str(t) not in TRINN:
            adv.append(f"Ukjent trinn «{t}». Bruk f.eks. 9, 10, vg1.")
    return adv


def som_liste(v):
    if v is None:
        return []
    return [str(x) for x in (v if isinstance(v, list) else [v])]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", action="store_true")
    ap.add_argument("--kun")
    args = ap.parse_args()

    fag = set(les_yaml(ROT / "innhold" / "fag.yaml").keys())
    tagger = set(les_yaml(ROT / "innhold" / "tagger.yaml").keys())

    mapper = sorted(p for p in ILL.iterdir() if p.is_dir() and (p / "info.yaml").exists()) if ILL.exists() else []

    if args.plan:
        trenger = any(
            type_for(m) == "manim"
            and not (CACHE / m.name / fingeravtrykk(m) / ".ok").exists()
            for m in mapper
        )
        print(f"manim={'true' if trenger else 'false'}")
        if os.environ.get("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"], "a") as f:
                f.write(f"manim={'true' if trenger else 'false'}\n")
        return 0

    if not args.kun:
        shutil.rmtree(PUBLIC, ignore_errors=True)
    PUBLIC.mkdir(parents=True, exist_ok=True)
    felles = PUBLIC / "_felles" / "plotly.min.js"
    if not felles.exists():
        try:
            from plotly.offline import get_plotlyjs

            felles.parent.mkdir(parents=True, exist_ok=True)
            felles.write_text(get_plotlyjs(), encoding="utf-8")
        except ImportError:
            pass

    oversikt, antall_feil = [], 0
    for mappe in mapper:
        slug = mappe.name
        if args.kun and slug != args.kun:
            continue
        info = les_yaml(mappe / "info.yaml")
        type_ = type_for(mappe)
        oppf = {
            "slug": slug,
            "tittel": info.get("tittel") or slug,
            "beskrivelse": info.get("beskrivelse") or "",
            "fag": som_liste(info.get("fag")),
            "trinn": som_liste(info.get("trinn")),
            "tagger": som_liste(info.get("tagger")),
            "kilde": type_,
            "advarsler": valider(slug, info, fag, tagger),
        }
        if info.get("vis_kode"):
            for navn in ("lag.py", "scene.py", "index.html"):
                if (mappe / navn).exists():
                    oppf["kode"] = (mappe / navn).read_text(encoding="utf-8")
                    oppf["kodefil"] = navn
                    break

        hash_ = fingeravtrykk(mappe)
        lager = CACHE / slug / hash_
        try:
            if type_ is None:
                raise RuntimeError("Fant verken lag.py, scene.py eller index.html i mappen.")
            if (lager / ".ok").exists():
                print(f"  [cache] {slug}")
            else:
                print(f"  [bygger] {slug} ({type_}) ...", flush=True)
                shutil.rmtree(CACHE / slug, ignore_errors=True)
                with tempfile.TemporaryDirectory() as tmp:
                    bygg_en(mappe, type_, info, Path(tmp))
                    shutil.copytree(tmp, lager)
                (lager / ".ok").touch()
            mål = PUBLIC / slug
            shutil.rmtree(mål, ignore_errors=True)
            shutil.copytree(lager, mål, ignore=shutil.ignore_patterns(".ok"))
            visning, filer = hovedfiler(mål)
            oppf.update(visning=visning, filer=filer, versjon=hash_)
        except Exception as e:  # vis feilen på nettsiden i stedet for å stoppe alt
            antall_feil += 1
            oppf.update(visning="feil", filer=[], feil=str(e))
            print(f"  [FEIL] {slug}:\n{e}", file=sys.stderr)
        for a in oppf["advarsler"]:
            print(f"  [advarsel] {slug}: {a}")
        oversikt.append(oppf)

    if args.kun and MANIFEST.exists():
        gammel = [o for o in json.loads(MANIFEST.read_text()) if o["slug"] != args.kun]
        oversikt = sorted(gammel + oversikt, key=lambda o: o["slug"])

    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(json.dumps(oversikt, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(oversikt)} illustrasjoner, {antall_feil} med feil.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
