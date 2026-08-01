import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

export async function extractDocumentText(filePath: string, originalName: string): Promise<string> {
    const ext = extname(originalName).toLowerCase();
    if (ext !== '.pdf') throw new Error(`Format non supporté : ${ext || 'inconnu'}. Seul le PDF est accepté.`);

    const buffer = await readFile(filePath);
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    return result.text;
}
