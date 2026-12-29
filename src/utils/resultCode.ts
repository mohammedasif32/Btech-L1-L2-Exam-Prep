import { ExamAttempt } from '../types/dojo';

export function encodeResultCode(attempt: ExamAttempt): string {
  const compact = JSON.stringify(attempt);
  const bytes = new TextEncoder().encode(compact);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return 'CADDJ-' + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeResultCode(raw: string): ExamAttempt | null {
  const clean = raw.trim().replace(/^CADDJ-/, '');
  if (!clean) return null;
  try {
    const padded = clean.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as ExamAttempt;
    if (!parsed || !parsed.id || !parsed.studentName || !parsed.marks) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function downloadFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
