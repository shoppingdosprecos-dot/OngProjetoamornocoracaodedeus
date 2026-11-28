import { randomUUID } from 'node:crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import type { AidCategoryId, AidRequestPayload, AidRequestRecord, RequestStatus } from '../src/types/aid.ts';

const DATA_DIR = process.env.VERCEL
  ? '/tmp/panc-data'
  : path.resolve(process.cwd(), 'data');
const REQUESTS_FILE = path.join(DATA_DIR, 'requests.json');

let memoryStore: AidRequestRecord[] = [];

const MOBILITY_AND_BED_IDS: ReadonlySet<AidCategoryId> = new Set([
  'cadeira_rodas',
  'cadeira_higienica',
  'muletas',
  'andadores',
  'cama_hospitalar',
  'tipoia',
  'bota_ortopedica',
]);

const VALID_STATUSES: ReadonlySet<RequestStatus> = new Set([
  'recebido',
  'em_triagem',
  'aprovado',
  'entregue',
]);

function ensureStorage(): boolean {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(REQUESTS_FILE)) {
      fs.writeFileSync(REQUESTS_FILE, '[]', 'utf-8');
    }
    return true;
  } catch {
    return false;
  }
}

function readRequests(): AidRequestRecord[] {
  if (!ensureStorage()) {
    return memoryStore;
  }
  try {
    const raw = fs.readFileSync(REQUESTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryStore = parsed as AidRequestRecord[];
      return memoryStore;
    }
    return memoryStore;
  } catch {
    return memoryStore;
  }
}

function writeRequests(records: AidRequestRecord[]): void {
  memoryStore = records;
  if (!ensureStorage()) return;
  try {
    fs.writeFileSync(REQUESTS_FILE, JSON.stringify(records, null, 2), 'utf-8');
  } catch {
    // Fallback gracefully to in-memory store on read-only environments
  }
}

function generateProtocol(existing: AidRequestRecord[]): string {
  const year = new Date().getFullYear();
  let attempt = 0;
  while (attempt < 50) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `AMC-${year}-${num}`;
    if (!existing.some((r) => r.protocol === code)) {
      return code;
    }
    attempt++;
  }
  return `AMC-${year}-${Date.now().toString().slice(-4)}`;
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function validatePayload(body: Partial<AidRequestPayload>): string | null {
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

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/requests/track', (req, res) => {
    const query = String(req.query.q ?? '').trim();
    if (!query || query.length < 2) {
      res.status(400).json({ error: 'Informe o nome completo, número de protocolo ou telefone.' });
      return;
    }

    const normalizedUpper = query.toUpperCase();
    const normalizedName = normalizeSearchText(query);
    const queryDigits = query.replace(/\D/g, '');
    const records = readRequests();

    const matches = records.filter((item) => {
      if (item.protocol.toUpperCase() === normalizedUpper) return true;
      if (normalizedName.length >= 2 && normalizeSearchText(item.fullName).includes(normalizedName)) {
        return true;
      }
      if (queryDigits.length >= 8 && item.phone) {
        return item.phone.replace(/\D/g, '').includes(queryDigits);
      }
      return false;
    });

    const sanitized = matches.map((m) => ({
      id: m.id,
      protocol: m.protocol,
      categoryId: m.categoryId,
      categoryLabel: m.categoryLabel,
      fullName: m.fullName,
      status: m.status,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      triageNotes: m.triageNotes ?? '',
      hasDocumentPhoto: Boolean(m.rgFrontPhoto || m.prescriptionPhoto),
    }));

    res.json({ requests: sanitized });
  });

  app.get('/api/requests', (_req, res) => {
    const records = readRequests();
    res.json({ requests: records });
  });

  app.post('/api/requests', (req, res) => {
    const body = req.body as Partial<AidRequestPayload>;
    const validationError = validatePayload(body);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const records = readRequests();
    const now = new Date().toISOString();
    const newRecord: AidRequestRecord = {
      id: randomUUID(),
      protocol: generateProtocol(records),
      categoryId: body.categoryId!,
      categoryLabel: body.categoryLabel!.trim(),
      fullName: body.fullName!.trim(),
      address: body.address?.trim() || undefined,
      phone: body.phone?.trim() || undefined,
      weightKg: body.weightKg?.trim() || undefined,
      rgFrontPhoto: body.rgFrontPhoto || undefined,
      amputationTime: body.amputationTime?.trim() || undefined,
      diaperSize: body.diaperSize || undefined,
      prescriptionPhoto: body.prescriptionPhoto || undefined,
      orthopedicSize: body.orthopedicSize?.trim() || undefined,
      observations: body.observations?.trim() || undefined,
      status: 'recebido',
      createdAt: now,
      updatedAt: now,
    };

    records.unshift(newRecord);
    writeRequests(records);

    res.status(201).json({ request: newRecord });
  });

  app.patch('/api/requests/:id/status', (req, res) => {
    const { id } = req.params;
    const { status, triageNotes } = req.body as { status?: RequestStatus; triageNotes?: string };
    if (!status || !VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'Status inválido.' });
      return;
    }

    const records = readRequests();
    const index = records.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Solicitação não encontrada.' });
      return;
    }

    records[index] = {
      ...records[index],
      status,
      triageNotes: triageNotes !== undefined ? triageNotes.trim() : records[index].triageNotes,
      updatedAt: new Date().toISOString(),
    };
    writeRequests(records);

    res.json({ request: records[index] });
  });

  app.delete('/api/requests/:id', (req, res) => {
    const { id } = req.params;
    const records = readRequests();
    const filtered = records.filter((r) => r.id !== id);
    if (filtered.length === records.length) {
      res.status(404).json({ error: 'Solicitação não encontrada.' });
      return;
    }
    writeRequests(filtered);
    res.json({ ok: true });
  });

  return app;
}
