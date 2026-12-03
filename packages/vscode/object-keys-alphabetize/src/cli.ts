#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';
import { alphabetizeObjectLiterals } from './alphabetize';

const args = process.argv.slice(2);
const check = args.includes('--check');
const write = args.includes('--write');
const paths = args.filter((arg) => arg !== '--check' && arg !== '--write');
const extensions = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs']);
let changedFiles = 0;

function collectFiles(input: string): string[] {
    const absolute = path.resolve(input);
    if (!fs.existsSync(absolute)) {
        throw new Error(`Path does not exist: ${input}`);
    }

    const stat = fs.statSync(absolute);
    if (stat.isFile()) {
        return extensions.has(path.extname(absolute)) ? [absolute] : [];
    }

    const files: string[] = [];
    fs.readdirSync(absolute, { withFileTypes: true }).forEach((entry) => {
        if (entry.name === 'node_modules' || entry.name === '.git') {
            return;
        }
        const child = path.join(absolute, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectFiles(child));
        } else if (extensions.has(path.extname(child))) {
            files.push(child);
        }
    });
    return files;
}

if (paths.length === 0) {
    console.error(
        'Usage: object-keys-alphabetize [--check | --write] <file-or-directory>...',
    );
    process.exit(2);
}

try {
    const files = [...new Set(paths.flatMap(collectFiles))];
    files.forEach((file) => {
        const source = fs.readFileSync(file, 'utf8');
        const result = alphabetizeObjectLiterals(source);
        if (result === source) {
            return;
        }

        changedFiles++;
        if (check) {
            console.error(
                `Object keys are not alphabetized: ${path.relative(
                    process.cwd(),
                    file,
                )}`,
            );
        } else if (write) {
            fs.writeFileSync(file, result, 'utf8');
        }
    });

    if (check && changedFiles > 0) {
        process.exit(1);
    }

    if (write && changedFiles > 0) {
        console.log(`Alphabetized object keys in ${changedFiles} file(s).`);
    }
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(2);
}
