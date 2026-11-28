// Empaqueta la API para AWS Lambda (.zip, sin Docker):
// compila con Nest y arma .lambda/ con dist/ + dependencias de producción.
// CDK sube esa carpeta como el código de la función.
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

const OUT = '.lambda';

rmSync(OUT, { recursive: true, force: true });
execSync('npm run build', { stdio: 'inherit' });

mkdirSync(OUT);
cpSync('dist', `${OUT}/dist`, { recursive: true });
cpSync('package.json', `${OUT}/package.json`);
cpSync('package-lock.json', `${OUT}/package-lock.json`);

execSync('npm ci --omit=dev --ignore-scripts', { cwd: OUT, stdio: 'inherit' });
console.log(`\nPaquete listo en ${OUT}/`);
