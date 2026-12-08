"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { chercherPreuve, mesuresEnCSV } = require("./moteur.js");

async function campagne() {
  if (process.argv.length !== 3) {
    throw new Error("Indique un nouveau dossier, par exemple : node campagne.cjs ./ma-campagne");
  }
  if (!globalThis.crypto?.subtle) {
    throw new Error("Utilise Node.js 22 ou une version plus récente avec Web Crypto.");
  }
  const dossier = path.resolve(process.argv[2]);
  if (fs.existsSync(dossier)) throw new Error("Choisis un dossier qui n’existe pas encore.");

  const mesures = [];
  const niveaux = [1, 2, 3];
  const signal = new AbortController().signal;
  const debut = performance.now();

  // Le protocole fixe tous les défis et leur ordre avant la première recherche.
  for (let serie = 1; serie <= 10; serie++) {
    for (const zeros of niveaux) {
      for (let rang = 1; rang <= 10; rang++) {
        const defi = `reference-v1-S${serie}-D${zeros}-R${rang}`;
        const preuve = await chercherPreuve(defi, zeros, signal);
        mesures.push({ serie, zeros, rang, defi, ...preuve });
      }
    }
    console.log(`Série ${serie}/10 terminée.`);
  }

  const resultats = niveaux.map(zeros => {
    const essais = mesures.filter(mesure => mesure.zeros === zeros).map(mesure => mesure.essais);
    const somme = essais.reduce((total, valeur) => total + valeur, 0);
    return {
      zeros, recherches: essais.length, moyenne: somme / essais.length, maximum: Math.max(...essais)
    };
  });
  const reference = "const resultatsReference = " + JSON.stringify(resultats, null, 2) + ";\n";
  const fichiers = [
    ["mesures-reference.csv", mesuresEnCSV(mesures)],
    ["reference.js", reference]
  ];

  // La création exclusive protège aussi deux exécutions visant le même dossier.
  fs.mkdirSync(dossier);
  const crees = [];
  try {
    for (const [nom, contenu] of fichiers) {
      const fichier = path.join(dossier, nom);
      const fd = fs.openSync(fichier, "wx");
      crees.push(fichier);
      try {
        fs.writeFileSync(fd, contenu, "utf8");
      } finally {
        fs.closeSync(fd);
      }
    }
  } catch (erreur) {
    for (const fichier of crees) fs.unlinkSync(fichier);
    if (fs.readdirSync(dossier).length === 0) fs.rmdirSync(dossier);
    throw erreur;
  }
  console.table(resultats);
  console.log(`300 recherches en ${((performance.now() - debut) / 1000).toFixed(2)} s. Résultats dans ${dossier}.`);
}

campagne().catch(erreur => {
  console.error(erreur.message);
  process.exitCode = 1;
});
