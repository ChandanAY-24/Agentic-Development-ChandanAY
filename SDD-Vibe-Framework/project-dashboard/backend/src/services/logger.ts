import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.resolve(__dirname, '../../../logs');

function sanitize(text: string): string {
  return text
    .replace(/(postgresql:\/\/[^:]+:)[^@]+(@)/gi, '$1***$2')
    .replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi, '$1***');
}

export function writeLog(file: 'server.log' | 'error.log' | 'dev.log', message: string): void {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const line = `[${new Date().toISOString()}] ${sanitize(message)}\n`;
    fs.appendFileSync(path.join(LOG_DIR, file), line, 'utf8');
  } catch {
    // Do not crash application on log write failure
  }
}
