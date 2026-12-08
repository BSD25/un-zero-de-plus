"use strict";

const encodeur = new TextEncoder();

function essaisTheoriques(zeros) {
  return 16 ** zeros;
}

async function empreinteSHA256(message) {
  const octets = encodeur.encode(message);
  const resultat = await crypto.subtle.digest("SHA-256", octets);
  return Array.from(new Uint8Array(resultat), octet =>
    octet.toString(16).padStart(2, "0")
  ).join("");
}

async function chercherPreuve(defi, zeros, signal) {
  const cible = "0".repeat(zeros);
  const debut = performance.now();

  for (let nonce = 0; ; nonce++) {
    // Laisse régulièrement le navigateur dessiner la page et traiter le bouton Arrêter.
    if (nonce > 0 && nonce % 256 === 0) {
      await new Promise(reprendre => setTimeout(reprendre, 0));
    }
    if (signal.aborted) throw new DOMException("Série interrompue", "AbortError");

    const empreinte = await empreinteSHA256(`${defi}:${nonce}`);
    if (empreinte.startsWith(cible)) {
      // Le compteur commence à 0, donc le premier succès compte pour un essai.
      return { nonce, essais: nonce + 1, empreinte, dureeMs: performance.now() - debut };
    }
  }
}

function mesuresEnCSV(mesures) {
  const lignes = ["serie;zeros;repetition;defi;nonce;essais;duree_ms;empreinte_sha256"];
  for (const mesure of mesures) {
    const duree = mesure.dureeMs.toFixed(2).replace(".", ",");
    const colonnes = [
      mesure.serie, mesure.zeros, mesure.rang, mesure.defi,
      mesure.nonce, mesure.essais, duree, mesure.empreinte
    ];
    lignes.push(colonnes.join(";"));
  }
  return "\uFEFF" + lignes.join("\r\n") + "\r\n";
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { chercherPreuve, mesuresEnCSV };
}
