import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  AidCategoryId,
  AidRequestPayload,
  AidRequestRecord,
  DiaperSize,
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

function clampString(val: string | undefined, maxLen: number): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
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

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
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
    if (body.rgFrontPhoto.length > 650000) {
      return 'A foto do RG ficou muito pesada. Tire novamente pelo Estúdio de Foto.';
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
    if (body.prescriptionPhoto.length > 650000) {
      return 'A foto da receita ficou muito pesada. Tire novamente pelo Estúdio de Foto.';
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
    // Quota exceeded or private mode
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
      const dbRef = request.result;
      if (!dbRef.objectStoreNames.contains(STORE_NAME)) {
        dbRef.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}

async function getAllLocalRecords(): Promise<AidRequestRecord[]> {
  try {
    const dbRef = await openDatabase();
    return await new Promise<AidRequestRecord[]>((resolve, reject) => {
      const tx = dbRef.transaction(STORE_NAME, 'readonly');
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
    const dbRef = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = dbRef.transaction(STORE_NAME, 'readwrite');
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
    const dbRef = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = dbRef.transaction(STORE_NAME, 'readwrite');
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

  const localExisting = await getAllLocalRecords();
  const requestId = generateLocalId();
  const protocol = generateProtocol(localExisting);

  const safeFullName = clampString(payload.fullName, 120)!;
  const safeCategoryLabel = clampString(payload.categoryLabel, 80)!;
  const safeAddress = clampString(payload.address, 300);
  const safePhone = clampString(payload.phone, 30);
  const safeWeightKg = clampString(payload.weightKg, 10);
  const safeAmputationTime = clampString(payload.amputationTime, 80);
  const safeOrthopedicSize = clampString(payload.orthopedicSize, 80);
  const safeObservations = clampString(payload.observations, 500);

  const photoDataUrl = payload.rgFrontPhoto || payload.prescriptionPhoto;
  const photoType: 'rg' | 'prescription' | null = payload.rgFrontPhoto
    ? 'rg'
    : payload.prescriptionPhoto
      ? 'prescription'
      : null;
  const hasDocumentPhoto = Boolean(photoDataUrl && photoType);

  // Build strict Firestore document adhering to firebase-blueprint.json (no undefined keys)
  const firestoreRequestDoc: Record<string, unknown> = {
    id: requestId,
    protocol,
    categoryId: payload.categoryId,
    categoryLabel: safeCategoryLabel,
    fullName: safeFullName,
    hasDocumentPhoto,
    status: 'recebido',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (safeAddress) firestoreRequestDoc.address = safeAddress;
  if (safePhone) firestoreRequestDoc.phone = safePhone;
  if (safeWeightKg) firestoreRequestDoc.weightKg = safeWeightKg;
  if (safeAmputationTime) firestoreRequestDoc.amputationTime = safeAmputationTime;
  if (payload.diaperSize) firestoreRequestDoc.diaperSize = payload.diaperSize;
  if (safeOrthopedicSize) firestoreRequestDoc.orthopedicSize = safeOrthopedicSize;
  if (safeObservations) firestoreRequestDoc.observations = safeObservations;

  const firestoreTrackingDoc = {
    requestId,
    protocol,
    categoryId: payload.categoryId,
    categoryLabel: safeCategoryLabel,
    fullName: safeFullName,
    fullNameNormalized: normalizeSearchText(safeFullName),
    status: 'recebido',
    triageNotes: '',
    hasDocumentPhoto,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'aid_requests', requestId), firestoreRequestDoc);
  batch.set(doc(db, 'aid_tracking', protocol), firestoreTrackingDoc);

  if (hasDocumentPhoto && photoDataUrl && photoType) {
    batch.set(doc(db, 'aid_request_documents', requestId), {
      requestId,
      documentType: photoType,
      imageDataUrl: photoDataUrl,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `aid_requests/${requestId}`);
  }

  const nowIso = new Date().toISOString();
  const savedRecord: AidRequestRecord = {
    id: requestId,
    protocol,
    categoryId: payload.categoryId,
    categoryLabel: safeCategoryLabel,
    fullName: safeFullName,
    address: safeAddress,
    phone: safePhone,
    weightKg: safeWeightKg,
    rgFrontPhoto: payload.rgFrontPhoto,
    amputationTime: safeAmputationTime,
    diaperSize: payload.diaperSize,
    prescriptionPhoto: payload.prescriptionPhoto,
    orthopedicSize: safeOrthopedicSize,
    observations: safeObservations,
    status: 'recebido',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await putLocalRecord(savedRecord);

  // Sync non-blocking to local Express /api/requests when available
  void fetch('/api/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => undefined);

  return savedRecord;
}

export async function trackAidRequests(queryText: string): Promise<TrackingResult[]> {
  const trimmed = queryText.trim();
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

  const firestoreMatches: TrackingResult[] = [];
  const isProtocolPattern = /^AMC-[0-9]{4}-[0-9]{4,6}$/i.test(normalizedUpper);

  if (isProtocolPattern) {
    const trackingPath = `aid_tracking/${normalizedUpper}`;
    try {
      const snap = await getDoc(doc(db, 'aid_tracking', normalizedUpper));
      if (snap.exists()) {
        const d = snap.data();
        firestoreMatches.push({
          id: String(d.requestId ?? snap.id),
          protocol: String(d.protocol ?? snap.id),
          categoryId: d.categoryId as AidCategoryId,
          categoryLabel: String(d.categoryLabel ?? ''),
          fullName: String(d.fullName ?? ''),
          status: (d.status as RequestStatus) ?? 'recebido',
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
          triageNotes: String(d.triageNotes ?? ''),
          hasDocumentPhoto: Boolean(d.hasDocumentPhoto),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, trackingPath);
    }
  } else {
    const trackingPath = 'aid_tracking';
    try {
      const qRef = query(
        collection(db, trackingPath),
        orderBy('createdAt', 'desc'),
        limit(120)
      );
      const snap = await getDocs(qRef);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const itemFullNorm = String(d.fullNameNormalized ?? normalizeSearchText(String(d.fullName ?? '')));
        const itemProtocol = String(d.protocol ?? docSnap.id);
        if (
          itemProtocol.toUpperCase() === normalizedUpper ||
          (normalizedName.length >= 2 && itemFullNorm.includes(normalizedName))
        ) {
          firestoreMatches.push({
            id: String(d.requestId ?? docSnap.id),
            protocol: itemProtocol,
            categoryId: d.categoryId as AidCategoryId,
            categoryLabel: String(d.categoryLabel ?? ''),
            fullName: String(d.fullName ?? ''),
            status: (d.status as RequestStatus) ?? 'recebido',
            createdAt: timestampToIso(d.createdAt),
            updatedAt: timestampToIso(d.updatedAt),
            triageNotes: String(d.triageNotes ?? ''),
            hasDocumentPhoto: Boolean(d.hasDocumentPhoto),
          });
        }
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, trackingPath);
    }
  }

  const merged = new Map<string, TrackingResult>();
  for (const item of localMatches) {
    merged.set(item.protocol || item.id, item);
  }
  for (const item of firestoreMatches) {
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
  const localById = new Map<string, AidRequestRecord>(localRecords.map((r) => [r.id, r]));
  const merged = new Map<string, AidRequestRecord>(localRecords.map((r) => [r.id, r]));

  if (auth.currentUser) {
    const requestsPath = 'aid_requests';
    try {
      const qRef = query(
        collection(db, requestsPath),
        orderBy('createdAt', 'desc'),
        limit(200)
      );
      const snap = await getDocs(qRef);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        const existingLocal = localById.get(docSnap.id);
        const record: AidRequestRecord = {
          id: String(d.id ?? docSnap.id),
          protocol: String(d.protocol ?? ''),
          categoryId: d.categoryId as AidCategoryId,
          categoryLabel: String(d.categoryLabel ?? ''),
          fullName: String(d.fullName ?? ''),
          address: typeof d.address === 'string' ? d.address : undefined,
          phone: typeof d.phone === 'string' ? d.phone : undefined,
          weightKg: typeof d.weightKg === 'string' ? d.weightKg : undefined,
          amputationTime: typeof d.amputationTime === 'string' ? d.amputationTime : undefined,
          diaperSize: typeof d.diaperSize === 'string' ? (d.diaperSize as DiaperSize) : undefined,
          orthopedicSize: typeof d.orthopedicSize === 'string' ? d.orthopedicSize : undefined,
          observations: typeof d.observations === 'string' ? d.observations : undefined,
          status: (d.status as RequestStatus) ?? 'recebido',
          triageNotes: typeof d.triageNotes === 'string' ? d.triageNotes : undefined,
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
          rgFrontPhoto: existingLocal?.rgFrontPhoto,
          prescriptionPhoto: existingLocal?.prescriptionPhoto,
        };
        merged.set(record.id, record);
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, requestsPath);
    }
  }

  return Array.from(merged.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchDocumentPhotoForRequest(req: AidRequestRecord): Promise<string | null> {
  if (req.rgFrontPhoto) return req.rgFrontPhoto;
  if (req.prescriptionPhoto) return req.prescriptionPhoto;
  if (!auth.currentUser) return null;

  const docPath = `aid_request_documents/${req.id}`;
  try {
    const snap = await getDoc(doc(db, 'aid_request_documents', req.id));
    if (!snap.exists()) return null;
    const d = snap.data();
    return typeof d.imageDataUrl === 'string' ? d.imageDataUrl : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function updateAidRequestStatus(
  record: AidRequestRecord,
  status: RequestStatus,
  triageNotes?: string
): Promise<AidRequestRecord | null> {
  const safeNotes = clampString(triageNotes, 500) ?? '';
  const nowIso = new Date().toISOString();

  if (auth.currentUser) {
    const batch = writeBatch(db);
    batch.update(doc(db, 'aid_requests', record.id), {
      status,
      triageNotes: safeNotes,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'aid_tracking', record.protocol), {
      status,
      triageNotes: safeNotes,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `aid_requests/${record.id}`);
    }
  }

  const updated: AidRequestRecord = {
    ...record,
    status,
    triageNotes: safeNotes,
    updatedAt: nowIso,
  };
  await putLocalRecord(updated);
  return updated;
}

export async function deleteAidRequest(record: AidRequestRecord): Promise<boolean> {
  if (auth.currentUser) {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'aid_requests', record.id));
    batch.delete(doc(db, 'aid_tracking', record.protocol));
    batch.delete(doc(db, 'aid_request_documents', record.id));
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `aid_requests/${record.id}`);
    }
  }

  await deleteLocalRecord(record.id);
  void fetch(`/api/requests/${encodeURIComponent(record.id)}`, { method: 'DELETE' }).catch(
    () => undefined
  );
  return true;
}
