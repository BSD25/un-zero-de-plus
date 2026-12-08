"use strict";

const niveaux = [1, 2, 3];
const mesures = [];
const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
let seriesTerminees = 0;
let controleEnCours = null;
let derniereVerification = 0;

const champNonce = document.getElementById("nonce");
const calculer = document.getElementById("calculer");
const repetitions = document.getElementById("repetitions");
const lancer = document.getElementById("lancer");
const arreter = document.getElementById("arreter");
const exporter = document.getElementById("exporter");
const statut = document.getElementById("statut");
const progression = document.getElementById("progression");

async function testerCompteur() {
  const verification = ++derniereVerification;
  const message = `labo:${champNonce.valueAsNumber}`;
  try {
    const empreinte = await empreinteSHA256(message);
    if (verification !== derniereVerification) return;
    const zeros = empreinte.match(/^0*/)[0];
    document.getElementById("titre-empreinte").textContent = `SHA-256 de ${message}`;
    document.getElementById("prefixe").textContent = zeros;
    document.getElementById("suite").textContent = empreinte.slice(zeros.length);
    document.getElementById("compte-zeros").textContent =
      `${zeros.length} zéro${zeros.length > 1 ? "s" : ""} en tête`;
  } catch {
    if (verification !== derniereVerification) return;
    document.getElementById("titre-empreinte").textContent = "Calcul interrompu";
    document.getElementById("prefixe").textContent = "";
    document.getElementById("suite").textContent = "";
    document.getElementById("compte-zeros").textContent = "Relance le calcul dans ce navigateur.";
  }
}

function ajouterLigne(tableau, { zeros, recherches, moyenne, maximum }) {
  const ligne = tableau.insertRow();
  const entete = document.createElement("th");
  entete.scope = "row";
  entete.textContent = zeros;
  ligne.append(entete);
  ligne.insertCell().textContent = recherches;
  ligne.insertCell().textContent = nombre.format(essaisTheoriques(zeros));
  ligne.insertCell().textContent = recherches ? nombre.format(moyenne) : "—";
  ligne.insertCell().textContent = recherches ? nombre.format(maximum) : "—";
}

function afficherBilan() {
  const tableau = document.getElementById("resultats");
  tableau.replaceChildren();
  for (const zeros of niveaux) {
    const groupe = mesures.filter(mesure => mesure.zeros === zeros);
    let somme = 0;
    let maximum = 0;
    for (const mesure of groupe) {
      somme += mesure.essais;
      maximum = Math.max(maximum, mesure.essais);
    }
    const recherches = groupe.length;
    const moyenne = recherches ? somme / recherches : null;
    ajouterLigne(tableau, { zeros, recherches, moyenne, maximum });
  }
  exporter.disabled = mesures.length === 0;
}

function nouvelleGraine() {
  const mots = crypto.getRandomValues(new Uint32Array(2));
  return Array.from(mots, mot => mot.toString(16).padStart(8, "0")).join("");
}

async function lancerSerie() {
  if (controleEnCours) return;
  const controle = new AbortController();
  controleEnCours = controle;
  const quantite = Number(repetitions.value);
  const serie = seriesTerminees + 1;
  const nouvellesMesures = [];
  progression.max = quantite * niveaux.length;
  progression.value = 0;
  progression.hidden = false;
  arreter.hidden = false;
  if (document.activeElement === lancer) arreter.focus({ preventScroll: true });
  repetitions.disabled = lancer.disabled = true;

  try {
    const graine = nouvelleGraine();
    for (const zeros of niveaux) {
      for (let rang = 1; rang <= quantite; rang++) {
        const defi = `labo-${graine}-${zeros}-${rang}`;
        statut.textContent = `Cible ${"0".repeat(zeros)}… · recherche ${rang} sur ${quantite}.`;
        const preuve = await chercherPreuve(defi, zeros, controle.signal);
        if (controle.signal.aborted) throw new DOMException("Série interrompue", "AbortError");
        nouvellesMesures.push({ serie, zeros, rang, defi, ...preuve });
        progression.value = nouvellesMesures.length;
      }
    }
    // Une série rejoint le bilan une fois ses trois niveaux terminés.
    mesures.push(...nouvellesMesures);
    seriesTerminees = serie;
    afficherBilan();
    statut.textContent = `Série ${serie} terminée. ${nouvellesMesures.length} recherches ajoutées au bilan.`;
  } catch (erreur) {
    statut.textContent = erreur.name === "AbortError"
      ? "Série arrêtée. Seules les séries complètes figurent au bilan."
      : "Le calcul a échoué. Tu peux relancer cette série.";
  } finally {
    controleEnCours = null;
    repetitions.disabled = lancer.disabled = false;
    if (document.activeElement === arreter) lancer.focus({ preventScroll: true });
    arreter.hidden = true;
    progression.hidden = true;
  }
}

function exporterMesures() {
  const fichier = new Blob([mesuresEnCSV(mesures)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(fichier);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = "mesures.csv";
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.getElementById("form-compteur").addEventListener("submit", evenement => {
  evenement.preventDefault();
  testerCompteur();
});
document.getElementById("form-serie").addEventListener("submit", evenement => {
  evenement.preventDefault();
  lancerSerie();
});
arreter.addEventListener("click", () => controleEnCours?.abort());
exporter.addEventListener("click", exporterMesures);

const tableauReference = document.getElementById("resultats-reference");
tableauReference.replaceChildren();
for (const resultat of resultatsReference) ajouterLigne(tableauReference, resultat);
afficherBilan();
if (window.crypto?.subtle) {
  testerCompteur();
} else {
  champNonce.disabled = calculer.disabled = repetitions.disabled = lancer.disabled = true;
  document.getElementById("compte-zeros").textContent = "Exemple précalculé · 2 zéros en tête.";
  statut.textContent = "Ouvre la démo via HTTPS ou sur localhost. La commande de démarrage figure dans le README.";
}
