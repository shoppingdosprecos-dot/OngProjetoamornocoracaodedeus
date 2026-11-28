export type AidCategoryId =
  | 'cadeira_rodas'
  | 'cadeira_higienica'
  | 'muletas'
  | 'andadores'
  | 'cama_hospitalar'
  | 'protese_perna'
  | 'fraldas_geriatricas'
  | 'medicacoes'
  | 'tipoia'
  | 'bota_ortopedica';

export type RequestStatus = 'recebido' | 'em_triagem' | 'aprovado' | 'entregue';

export type DiaperSize = 'P' | 'M' | 'G' | 'EG';

export type FormGroupKind = 'mobility_bed' | 'prosthetic' | 'diapers' | 'medications';

export interface AidRequestPayload {
  categoryId: AidCategoryId;
  categoryLabel: string;
  fullName: string;
  address?: string;
  phone?: string;
  weightKg?: string;
  rgFrontPhoto?: string;
  amputationTime?: string;
  diaperSize?: DiaperSize;
  prescriptionPhoto?: string;
  orthopedicSize?: string;
  observations?: string;
}

export interface AidRequestRecord extends AidRequestPayload {
  id: string;
  protocol: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  triageNotes?: string;
}

export interface TrackingResult {
  id: string;
  protocol: string;
  categoryId: AidCategoryId;
  categoryLabel: string;
  fullName: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  triageNotes: string;
  hasDocumentPhoto: boolean;
}
