/**
 * Payload-First Security Test Specification (Phase 0)
 * Validates Dirty Dozen adversarial payloads against blueprint invariants.
 */
import assert from 'node:assert/strict';

const VALID_CATEGORIES = new Set([
  'cadeira_rodas',
  'cadeira_higienica',
  'muletas',
  'andadores',
  'cama_hospitalar',
  'protese_perna',
  'fraldas_geriatricas',
  'medicacoes',
  'tipoia',
  'bota_ortopedica',
]);

const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const PROTOCOL_REGEX = /^AMC-[0-9]{4}-[0-9]{4,6}$/;

const ALLOWED_REQUEST_KEYS = new Set([
  'id',
  'protocol',
  'categoryId',
  'categoryLabel',
  'fullName',
  'address',
  'phone',
  'weightKg',
  'amputationTime',
  'diaperSize',
  'orthopedicSize',
  'observations',
  'hasDocumentPhoto',
  'status',
  'triageNotes',
  'createdAt',
  'updatedAt',
]);

export function simulateRuleCreateAidRequest(
  docId: string,
  payload: Record<string, unknown>,
  hasMatchingTracking: boolean,
  serverTimeIso: string
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!ID_REGEX.test(docId)) return 'PERMISSION_DENIED';
  const keys = Object.keys(payload);
  for (const k of keys) {
    if (!ALLOWED_REQUEST_KEYS.has(k)) return 'PERMISSION_DENIED';
  }
  if (payload.id !== docId) return 'PERMISSION_DENIED';
  if (typeof payload.protocol !== 'string' || !PROTOCOL_REGEX.test(payload.protocol)) {
    return 'PERMISSION_DENIED';
  }
  if (typeof payload.categoryId !== 'string' || !VALID_CATEGORIES.has(payload.categoryId)) {
    return 'PERMISSION_DENIED';
  }
  if (typeof payload.fullName !== 'string' || payload.fullName.length < 3 || payload.fullName.length > 120) {
    return 'PERMISSION_DENIED';
  }
  if (payload.status !== 'recebido') return 'PERMISSION_DENIED';
  if (payload.createdAt !== serverTimeIso || payload.updatedAt !== serverTimeIso) {
    return 'PERMISSION_DENIED';
  }
  if (!hasMatchingTracking) return 'PERMISSION_DENIED';
  return 'ALLOW';
}

export function runDirtyDozenChecks(): void {
  const now = '2026-11-28T12:00:00.000Z';
  const baseValid = {
    id: 'req-1001',
    protocol: 'AMC-2026-1001',
    categoryId: 'cadeira_rodas',
    categoryLabel: 'Cadeira de Rodas',
    fullName: 'Maria da Silva',
    hasDocumentPhoto: true,
    status: 'recebido',
    createdAt: now,
    updatedAt: now,
  };

  assert.equal(simulateRuleCreateAidRequest('req-1001', baseValid, true, now), 'ALLOW');
  // 3. Status shortcutting
  assert.equal(
    simulateRuleCreateAidRequest('req-1001', { ...baseValid, status: 'aprovado' }, true, now),
    'PERMISSION_DENIED'
  );
  // 4. Shadow/ghost field injection
  assert.equal(
    simulateRuleCreateAidRequest('req-1001', { ...baseValid, isAdmin: true }, true, now),
    'PERMISSION_DENIED'
  );
  // 5. Forged timestamp
  assert.equal(
    simulateRuleCreateAidRequest('req-1001', { ...baseValid, createdAt: '1999-01-01T00:00:00Z' }, true, now),
    'PERMISSION_DENIED'
  );
  // 6. Missing atomic tracking doc
  assert.equal(simulateRuleCreateAidRequest('req-1001', baseValid, false, now), 'PERMISSION_DENIED');
  // 8. Invalid category
  assert.equal(
    simulateRuleCreateAidRequest('req-1001', { ...baseValid, categoryId: 'invalido' }, true, now),
    'PERMISSION_DENIED'
  );
  // 9. Oversized fullName
  assert.equal(
    simulateRuleCreateAidRequest('req-1001', { ...baseValid, fullName: 'A'.repeat(121) }, true, now),
    'PERMISSION_DENIED'
  );
  // 11. Invalid ID poisoning
  assert.equal(simulateRuleCreateAidRequest('../admins/me', baseValid, true, now), 'PERMISSION_DENIED');
}
