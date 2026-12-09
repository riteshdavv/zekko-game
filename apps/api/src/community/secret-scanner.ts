import type { CommunityFileItem, SecretScanFinding } from '@zekko/shared';

const SECRET_PATTERNS: Array<{ rule: string; regex: RegExp; severity: 'HIGH' | 'MEDIUM' }> = [
  {
    rule: 'Private Key Material',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
    severity: 'HIGH',
  },
  {
    rule: 'AWS Access Key ID',
    regex: /\bAKIA[0-9A-Z]{16}\b/,
    severity: 'HIGH',
  },
  {
    rule: 'GitHub Personal Access Token',
    regex: /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/,
    severity: 'HIGH',
  },
  {
    rule: 'API Secret / Bearer Token',
    regex: /\bsk-[A-Za-z0-9]{20,}\b/,
    severity: 'HIGH',
  },
  {
    rule: 'Connection String / Password Assignment',
    regex: /(?:DATABASE_URL|POSTGRES_PASSWORD|JWT_SECRET|API_KEY)\s*=\s*["']?[^\s"']{6,}/i,
    severity: 'MEDIUM',
  },
];

export function scanCommunityFiles(files: CommunityFileItem[]): SecretScanFinding[] {
  const findings: SecretScanFinding[] = [];

  for (const file of files) {
    const lowerPath = file.path.toLowerCase();
    if (
      lowerPath === '.env' ||
      lowerPath.endsWith('/.env') ||
      lowerPath.includes('.env.') ||
      lowerPath.endsWith('.pem') ||
      lowerPath.endsWith('.key')
    ) {
      findings.push({
        path: file.path,
        rule: 'Sensitive Environment / Key File',
        severity: 'HIGH',
        snippet: `File "${file.path}" should not be uploaded.`,
      });
    }

    if (file.path.includes('..') || file.path.startsWith('/')) {
      findings.push({
        path: file.path,
        rule: 'Unsafe Archive Path',
        severity: 'HIGH',
        snippet: `Path "${file.path}" must be relative without "..".`,
      });
    }

    for (const pat of SECRET_PATTERNS) {
      const match = file.content.match(pat.regex);
      if (match) {
        findings.push({
          path: file.path,
          rule: pat.rule,
          severity: pat.severity,
          snippet: match[0].slice(0, 24) + '...',
        });
      }
    }
  }

  return findings;
}
