import type {
  AidCategoryId,
  AidRequestPayload,
  AidRequestRecord,
  RequestStatus,
  TrackingResult,
} from '../types/aid';

const DB_NAME = 'panc_amor_coracao';
const DB_VERSION = 1;
const STORE_NAME = 'requests';
const FALLBACK_STORAGE_KEY = 'panc_requests_fallback_v1';

const MOBILITY_AND_BED_IDS: ReadonlySet<AidCategoryId> = new Set([
  'cadeira_rodas',
  'cadeira_higienica',
  'muletas',
  'andadores',
  'cama_hospitalar',
  'tipoia',
  'bota_ortopedica',
]);

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function generateLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function generateProtocol(existing: AidRequestRecord[]): string {
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 50; attempt++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `AMC-${year}-${num}`;
    if (!existing.some((r) => r.protocol === code)) {
      return code;
    }
  }
  return `AMC-${year}-${Date.now().toString().slice(-4)}`;
}

export function validateAidPayload(body: Partial<AidRequestPayload>): string | null {
  if (!body.categoryId || !body.categoryLabel) {
    return 'Selecione o tipo de equipamento ou assistência.';
  }
  if (!body.fullName || body.fullName.trim().length < 3) {
    return 'Informe o nome completo do beneficiário.';
  }

  if (MOBILITY_AND_BED_IDS.has(body.categoryId)) {
    if (!body.address || body.address.trim().length < 8) {
      return 'Informe o endereço completo para entrega.';
    }
    if (!body.phone || body.phone.replace(/\D/g, '').length < 10) {
      return 'Informe um telefone ou WhatsApp válido com DDD.';
    }
    const weight = Number(String(body.weightKg ?? '').replace(',', '.'));
    if (!body.weightKg || Number.isNaN(weight) || weight <= 0 || weight > 350) {
      return 'Informe o peso aproximado da pessoa em kg (entre 1 e 350).';
    }
    if (!body.rgFrontPhoto || !body.rgFrontPhoto.startsWith('data:image/')) {
      return 'Anexe ou fotografe a frente do RG.';
    }
    return null;
  }

  if (body.categoryId === 'protese_perna') {
    if (!body.phone || body.phone.replace(/\D/g, '').length < 10) {
      return 'Informe um telefone ou WhatsApp válido com DDD.';
    }
    if (!body.amputationTime || body.amputationTime.trim().length < 2) {
      return 'Informe o tempo de amputação.';
    }
    return null;
  }

  if (body.categoryId === 'fraldas_geriatricas') {
    if (!body.address || body.address.trim().length < 8) {
      return 'Informe o endereço completo para entrega.';
    }
    if (!body.phone || body.phone.replace(/\D/g, '').length < 10) {
      return 'Informe um telefone ou WhatsApp válido com DDD.';
    }
    if (!body.diaperSize || !['P', 'M', 'G', 'EG'].includes(body.diaperSize)) {
      return 'Selecione o tamanho da fralda geriátrica (P, M, G ou EG).';
    }
    return null;
  }

  if (body.categoryId === 'medicacoes') {
    if (!body.address || body.address.trim().length < 8) {
      return 'Informe o endereço completo para entrega.';
    }
    if (!body.prescriptionPhoto || !body.prescriptionPhoto.startsWith('data:image/')) {
      return 'Anexe ou fotografe a receita médica atualizada.';
    }
    return null;
  }

  return 'Categoria de solicitação inválida.';
}

function readFallbackStorage(): AidRequestRecord[] {
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AidRequestRecord[]) : [];
  } catch {
    return [];
  }
}

function writeFallbackStorage(records: AidRequestRecord[]): void {
  try {
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Quota exceeded or private mode — fail silently
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error ?? new Error('Erro ao abrir IndexedDB'));
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

async function getAllLocalRecords(): Promise<AidRequestRecord[]> {
  try {
    const db = await openDatabase();
    return await new Promise<AidRequestRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? (req.result as AidRequestRecord[]) : [];
        rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readFallbackStorage().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

async function putLocalRecord(record: AidRequestRecord): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const current = readFallbackStorage().filter((r) => r.id !== record.id);
    current.unshift(record);
    writeFallbackStorage(current);
  }
}

async function deleteLocalRecord(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const current = readFallbackStorage().filter((r) => r.id !== id);
    writeFallbackStorage(current);
  }
}

function toTrackingResult(record: AidRequestRecord): TrackingResult {
  return {
    id: record.id,
    protocol: record.protocol,
    categoryId: record.categoryId,
    categoryLabel: record.categoryLabel,
    fullName: record.fullName,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    triageNotes: record.triageNotes ?? '',
    hasDocumentPhoto: Boolean(record.rgFrontPhoto || record.prescriptionPhoto),
  };
}

export async function submitAidRequest(payload: AidRequestPayload): Promise<AidRequestRecord> {
  const clientError = validateAidPayload(payload);
  if (clientError) {
    throw new Error(clientError);
  }

  try {
    const response = await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (response.status === 400) {
        throw new Error(data.error || 'Verifique os campos obrigatórios antes de enviar.');
      }
      if (response.ok && data.request) {
        const created = data.request as AidRequestRecord;
        await putLocalRecord(created);
        return created;
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message && !err.message.includes('fetch')) {
      // Re-throw genuine 400 validation errors from server
      if (!err.message.includes('Failed to fetch') && !err.message.includes('NetworkError')) {
        throw err;
      }
    }
  }

  // Fallback persistence in IndexedDB if serverless backend is unavailable or cold-starting
  const existing = await getAllLocalRecords();
  const now = new Date().toISOString();
  const localRecord: AidRequestRecord = {
    ...payload,
    id: generateLocalId(),
    protocol: generateProtocol(existing),
    status: 'recebido',
    createdAt: now,
    updatedAt: now,
  };
  await putLocalRecord(localRecord);
  return localRecord;
}

export async function trackAidRequests(query: string): Promise<TrackingResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const normalizedUpper = trimmed.toUpperCase();
  const normalizedName = normalizeSearchText(trimmed);
  const queryDigits = trimmed.replace(/\D/g, '');

  const localAll = await getAllLocalRecords();
  const localMatches = localAll
    .filter((item) => {
      if (item.protocol.toUpperCase() === normalizedUpper) return true;
      if (normalizedName.length >= 2 && normalizeSearchText(item.fullName).includes(normalizedName)) {
        return true;
      }
      if (queryDigits.length >= 8 && item.phone) {
        return item.phone.replace(/\D/g, '').includes(queryDigits);
      }
      return false;
    })
    .map(toTrackingResult);

  let serverMatches: TrackingResult[] = [];
  try {
    const res = await fetch(`/api/requests/track?q=${encodeURIComponent(trimmed)}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.requests)) {
        serverMatches = data.requests as TrackingResult[];
      }
    }
  } catch {
    // Use local IndexedDB matches seamlessly
  }

  const merged = new Map<string, TrackingResult>();
  for (const item of localMatches) {
    merged.set(item.protocol || item.id, item);
  }
  for (const item of serverMatches) {
    const key = item.protocol || item.id;
    const prev = merged.get(key);
    if (!prev || item.updatedAt >= prev.updatedAt) {
      merged.set(key, item);
    }
  }

  return Array.from(merged.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function listAllAidRequests(): Promise<AidRequestRecord[]> {
  const localRecords = await getAllLocalRecords();
  let serverRecords: AidRequestRecord[] = [];

  try {
    const res = await fetch('/api/requests');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.requests)) {
        serverRecords = data.requests as AidRequestRecord[];
      }
    }
  } catch {
    // Fallback to local records
  }

  const merged = new Map<string, AidRequestRecord>();
  for (const rec of localRecords) {
    merged.set(rec.id, rec);
  }
  for (const rec of serverRecords) {
    const existing = merged.get(rec.id);
    if (!existing || rec.updatedAt >= existing.updatedAt) {
      merged.set(rec.id, rec);
      await putLocalRecord(rec);
    }
  }

  return Array.from(merged.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateAidRequestStatus(
  id: string,
  status: RequestStatus,
  triageNotes?: string
): Promise<AidRequestRecord | null> {
  try {
    const res = await fetch(`/api/requests/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, triageNotes }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.request) {
        const updated = data.request as AidRequestRecord;
        await putLocalRecord(updated);
        return updated;
      }
    }
  } catch {
    // Continue to local IndexedDB update
  }

  const all = await getAllLocalRecords();
  const target = all.find((r) => r.id === id);
  if (!target) return null;

  const updated: AidRequestRecord = {
    ...target,
    status,
    triageNotes: triageNotes !== undefined ? triageNotes.trim() : target.triageNotes,
    updatedAt: new Date().toISOString(),
  };
  await putLocalRecord(updated);
  return updated;
}

export async function deleteAidRequest(id: string): Promise<boolean> {
  await deleteLocalRecord(id);
  try {
    await fetch(`/api/requests/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch {
    // Local deletion already completed
  }
  return true;
}
