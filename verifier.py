"""Recalcule la campagne de référence avec la bibliothèque standard de Python."""

import argparse
import csv
import hashlib
import math
from pathlib import Path


COLONNES = "serie zeros repetition defi nonce essais duree_ms empreinte_sha256".split()
NIVEAUX = (1, 2, 3)


def premiere_preuve(defi, zeros):
    """Cherche le premier nonce gagnant en commençant par zéro."""
    cible = "0" * zeros
    nonce = 0
    while True:
        message = f"{defi}:{nonce}".encode("utf-8")
        empreinte = hashlib.sha256(message).hexdigest()
        if empreinte.startswith(cible):
            return nonce, empreinte
        nonce += 1


def verifier_ligne(ligne, attendues, vues):
    if None in ligne or None in ligne.values():
        raise ValueError("Nombre de colonnes incorrect.")
    serie = int(ligne["serie"])
    zeros = int(ligne["zeros"])
    rang = int(ligne["repetition"])
    cle = (serie, zeros, rang)
    if cle not in attendues:
        raise ValueError(f"Recherche hors campagne {cle}.")
    if cle in vues:
        raise ValueError(f"Recherche répétée {cle}.")

    defi = f"reference-v1-S{serie}-D{zeros}-R{rang}"
    if ligne["defi"] != defi:
        raise ValueError(f"Le défi attendu est {defi}.")
    duree = float(ligne["duree_ms"].replace(",", "."))
    if not math.isfinite(duree) or duree < 0:
        raise ValueError("La durée doit être un nombre positif ou nul.")

    nonce, empreinte = premiere_preuve(defi, zeros)
    if int(ligne["nonce"]) != nonce:
        raise ValueError(f"Le premier nonce gagnant est {nonce}.")
    if ligne["empreinte_sha256"] != empreinte:
        raise ValueError("L’empreinte diffère du SHA-256 recalculé.")
    essais = nonce + 1
    if int(ligne["essais"]) != essais:
        raise ValueError(f"Le compteur part de zéro. Il faut donc {essais} essais.")
    return cle, essais


def verifier(chemin):
    attendues = {(s, d, r) for s in range(1, 11) for d in NIVEAUX for r in range(1, 11)}
    vues = set()
    groupes = {d: [] for d in NIVEAUX}
    with chemin.open(encoding="utf-8-sig", newline="") as fichier:
        lecteur = csv.DictReader(fichier, delimiter=";", strict=True)
        if lecteur.fieldnames != COLONNES:
            raise ValueError("L’en-tête du CSV ne correspond pas à la campagne.")
        for ligne in lecteur:
            try:
                cle, essais = verifier_ligne(ligne, attendues, vues)
            except ValueError as erreur:
                raise ValueError(f"Ligne {lecteur.line_num} — {erreur}") from erreur
            vues.add(cle)
            groupes[cle[1]].append(essais)

    manquantes = attendues - vues
    if manquantes:
        raise ValueError(f"{len(manquantes)} recherche(s) manquante(s), dont {min(manquantes)}.")
    return groupes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path, nargs="?", default=Path(__file__).with_name("mesures-reference.csv"),
                        help="fichier de la campagne à vérifier (par défaut, mesures-reference.csv)")
    args = parser.parse_args()
    try:
        groupes = verifier(args.csv)
    except (OSError, ValueError, csv.Error) as erreur:
        parser.exit(1, f"Vérification interrompue. {erreur}\n")

    print("300 recherches vérifiées, réparties sur 10 séries.")
    for zeros, essais in groupes.items():
        moyenne = f"{sum(essais) / len(essais):.2f}".replace(".", ",")
        cible = "zéro" if zeros == 1 else "zéros"
        print(f"{zeros} {cible} · {len(essais)} recherches · moyenne {moyenne} essais · maximum {max(essais)}")


if __name__ == "__main__":
    main()
