import argon2 from "argon2";
import { createInterface } from "node:readline";

function askHidden(question) {
  return new Promise((resolve, reject) => {
    const input = process.stdin;
    let value = "";

    if (!input.isTTY || !input.setRawMode) {
      reject(new Error("Lance le script dans le terminal de ton Mac."));
      return;
    }

    process.stdout.write(question);
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();

    function cleanup() {
      input.setRawMode(false);
      input.pause();
      input.removeListener("data", onData);
      process.stdout.write("\n");
    }

    function onData(key) {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Opération annulée."));
      } else if (key === "\r" || key === "\n") {
        cleanup();
        resolve(value);
      } else if (key === "\u007f" || key === "\b") {
        value = value.slice(0, -1);
      } else if (key >= " ") {
        value += key;
      }
    }

    input.on("data", onData);
  });
}

try {
  const password = await askHidden("Choisis ton mot de passe admin : ");

  if (password.length < 12) {
    throw new Error("Utilise au moins 12 caractères.");
  }

  const hash = await argon2.hash(password, {
    type: argon2.argon2id,
  });

  console.log("\nVoici le hash à enregistrer dans phpMyAdmin :\n");
  console.log(hash);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}