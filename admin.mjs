// Crée ou modifie le compte de l’espace institut.
// Usage : node admin.mjs
import readline from 'node:readline';
import { openDb, setAdmin, DB_PATH } from './server/db.mjs';

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
let muted = false;
// Pendant la saisie du mot de passe, rien n’est affiché à l’écran.
rl._writeToOutput = s => { if (!muted) rl.output.write(s); else if (/[\r\n]/.test(s)) rl.output.write('\n'); };
const ask = (q, hidden = false) => new Promise(r => { rl.output.write(q); muted = hidden; rl.question('', a => { muted = false; r(a); }); });

console.log('\nEspace institut Diana : création / changement de mot de passe');
console.log(`Base : ${DB_PATH}\n`);
const username = (await ask('Identifiant : ')).trim();
const password = await ask('Mot de passe (10 caractères min.) : ', true);
const confirm = await ask('Confirmez le mot de passe : ', true);
rl.close();
if (password !== confirm) { console.error('\nLes mots de passe ne correspondent pas.'); process.exit(1); }
try {
  setAdmin(openDb(), username, password);
  console.log(`\n✓ Compte « ${username} » enregistré. Connectez-vous sur /admin/.`);
} catch (e) { console.error('\n' + e.message); process.exit(1); }
