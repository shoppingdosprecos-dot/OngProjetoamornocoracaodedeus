import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Copy,
  FileImage,
  Loader2,
  Send,
  Trash2,
  Upload,
} from 'lucide-react';
import { AID_CATALOG, type AidCatalogItem } from '../catalogItems';
import type { AidCategoryId, AidRequestRecord, DiaperSize } from '../types/aid';
import { Equipment3DIcon } from './Equipment3DIcon';
import { StudioCameraModal } from './StudioCameraModal';
import { submitAidRequest } from '../services/requestsStorage';

interface RequestFormSectionProps {
  selectedCategoryId: AidCategoryId;
  onSelectCategory: (id: AidCategoryId) => void;
  onRequestCreated: (record: AidRequestRecord) => void;
  onTrackProtocol: (protocol: string) => void;
}

const DIAPER_SIZES: { size: DiaperSize; weightRange: string; waist: string }[] = [
  { size: 'P', weightRange: '30 a 50 kg', waist: 'Cintura 50–80 cm' },
  { size: 'M', weightRange: '40 a 70 kg', waist: 'Cintura 70–115 cm' },
  { size: 'G', weightRange: '70 a 90 kg', waist: 'Cintura 100–135 cm' },
  { size: 'EG', weightRange: 'Acima de 90 kg', waist: 'Cintura 120–160 cm' },
];

const AMPUTATION_PRESETS = [
  'Menos de 6 meses',
  '6 meses a 1 ano',
  '1 a 3 anos',
  'Mais de 3 anos',
];

function formatBrazilPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

async function compressImageDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Formato de imagem inválido.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível processar a imagem.'));
      img.onload = () => {
        const maxDim = 1200;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = maxDim / Math.max(w, h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        let quality = 0.84;
        let out = canvas.toDataURL('image/jpeg', quality);
        while (out.length > 520000 && quality > 0.45) {
          quality = Number((quality - 0.1).toFixed(2));
          out = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function RequestFormSection({
  selectedCategoryId,
  onSelectCategory,
  onRequestCreated,
  onTrackProtocol,
}: RequestFormSectionProps) {
  const selectedItem: AidCatalogItem =
    AID_CATALOG.find((item) => item.id === selectedCategoryId) ?? AID_CATALOG[0];

  const [fullName, setFullName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [rgFrontPhoto, setRgFrontPhoto] = useState('');
  const [amputationTime, setAmputationTime] = useState('');
  const [diaperSize, setDiaperSize] = useState<DiaperSize | ''>('');
  const [prescriptionPhoto, setPrescriptionPhoto] = useState('');
  const [orthopedicSize, setOrthopedicSize] = useState('');
  const [observations, setObservations] = useState('');

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<'rg' | 'prescription'>('rg');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<AidRequestRecord | null>(null);
  const [copiedProtocol, setCopiedProtocol] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<'rg' | 'prescription'>('rg');

  const openStudioFor = (target: 'rg' | 'prescription') => {
    setCameraTarget(target);
    setIsCameraOpen(true);
  };

  const triggerFileUploadFor = (target: 'rg' | 'prescription') => {
    uploadTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      setErrorMsg(null);
      const compressed = await compressImageDataUrl(file);
      if (uploadTargetRef.current === 'rg') {
        setRgFrontPhoto(compressed);
      } else {
        setPrescriptionPhoto(compressed);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar a foto.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const payload = {
      categoryId: selectedItem.id,
      categoryLabel: selectedItem.title,
      fullName: fullName.trim(),
      address: address.trim() || undefined,
      phone: phone.trim() || undefined,
      weightKg: weightKg.trim() || undefined,
      rgFrontPhoto: rgFrontPhoto || undefined,
      amputationTime: amputationTime.trim() || undefined,
      diaperSize: diaperSize || undefined,
      prescriptionPhoto: prescriptionPhoto || undefined,
      orthopedicSize: orthopedicSize.trim() || undefined,
      observations: observations.trim() || undefined,
    };

    try {
      setIsSubmitting(true);
      const created = await submitAidRequest(payload);
      setSubmittedRecord(created);
      onRequestCreated(created);

      // Reset form fields while keeping confirmation visible
      setFullName('');
      setAddress('');
      setPhone('');
      setWeightKg('');
      setRgFrontPhoto('');
      setAmputationTime('');
      setDiaperSize('');
      setPrescriptionPhoto('');
      setOrthopedicSize('');
      setObservations('');
    } catch (err) {
      let friendly = 'Não foi possível registrar sua solicitação. Tente novamente em instantes.';
      if (err instanceof Error && err.message) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          if (parsed?.error) {
            friendly = parsed.error.includes('Quota exceeded')
              ? 'Limite diário gratuito do banco de dados atingido. Tente novamente amanhã.'
              : `Erro ao gravar no banco de dados: ${parsed.error}`;
          } else {
            friendly = err.message;
          }
        } catch {
          friendly = err.message;
        }
      }
      setErrorMsg(friendly);
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyProtocol = async (protocol: string) => {
    try {
      await navigator.clipboard.writeText(protocol);
      setCopiedProtocol(true);
      setTimeout(() => setCopiedProtocol(false), 2500);
    } catch {
      // Clipboard unsupported
    }
  };

  const activePhoto =
    selectedItem.formGroup === 'mobility_bed' ? rgFrontPhoto : prescriptionPhoto;
  const activePhotoTarget: 'rg' | 'prescription' =
    selectedItem.formGroup === 'mobility_bed' ? 'rg' : 'prescription';
  const activePhotoTitle =
    selectedItem.formGroup === 'mobility_bed'
      ? 'Foto do RG (Frente) *'
      : 'Foto da Receita Médica Atualizada *';
  const activePhotoHelp =
    selectedItem.formGroup === 'mobility_bed'
      ? 'Enquadre apenas a frente do RG com nome e foto legíveis. Você pode usar nosso Estúdio Fotográfico para melhorar luz e nitidez.'
      : 'Fotografe a receita médica completa, com data recente, nome do medicamento e carimbo/CRM do médico bem visíveis.';

  return (
    <section
      id="solicitar"
      className="py-16 sm:py-20 border-t border-stone-200 dark:border-zinc-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold tracking-wider uppercase text-red-600 dark:text-red-400">
            02. Cadastro Assistencial
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-950 dark:text-white mt-2 text-balance">
            Solicite sua ajuda de forma simples e sem burocracia
          </h2>
          <p className="text-base text-zinc-700 dark:text-zinc-300 mt-3 leading-relaxed">
            Escolha abaixo o equipamento ou item necessário. Os campos obrigatórios se ajustam
            automaticamente para garantir atendimento rápido e seguro.
          </p>
        </div>

        {/* Category Quick Switcher */}
        <div
          className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-8"
          role="radiogroup"
          aria-label="Selecionar tipo de solicitação"
        >
          {AID_CATALOG.map((item) => {
            const isActive = item.id === selectedItem.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => {
                  onSelectCategory(item.id);
                  setSubmittedRecord(null);
                  setErrorMsg(null);
                }}
                className={`group flex flex-col items-center text-center p-2.5 rounded-xl border transition-all min-h-[104px] focus-visible:outline-2 focus-visible:outline-red-600 ${
                  isActive
                    ? 'bg-red-50/90 dark:bg-red-950/50 border-red-600 ring-1 ring-red-600 shadow-sm'
                    : 'bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700'
                }`}
              >
                <Equipment3DIcon
                  item={item}
                  rotate3d={false}
                  className="w-12 h-12 rounded-lg mb-2 shrink-0"
                />
                <span
                  className={`text-xs font-semibold leading-tight line-clamp-2 ${
                    isActive
                      ? 'text-red-700 dark:text-red-300'
                      : 'text-zinc-900 dark:text-zinc-200'
                  }`}
                >
                  {item.shortTitle}
                </span>
              </button>
            );
          })}
        </div>

        {submittedRecord ? (
          <div className="rounded-2xl bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-2 border-zinc-950 dark:border-zinc-700 p-6 sm:p-10 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-red-600 dark:text-red-400 text-sm font-semibold">
                  <CheckCircle2 className="w-5 h-5" />
                  Solicitação registrada com sucesso
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white">
                  Pedido de {submittedRecord.categoryLabel} recebido
                </h3>
                <p className="text-zinc-700 dark:text-zinc-300 text-base leading-relaxed">
                  Nossa equipe de assistência social já recebeu os dados de{' '}
                  <strong className="text-zinc-950 dark:text-white">
                    {submittedRecord.fullName}
                  </strong>
                  . Guarde seu código de protocolo abaixo para acompanhar pelo seu nome completo ou
                  código.
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <div className="px-4 py-3 rounded-xl bg-zinc-950 text-white border border-zinc-800">
                    <span className="block text-xs text-zinc-400">
                      Protocolo de Atendimento
                    </span>
                    <span className="font-mono-tabular text-xl font-semibold text-white">
                      {submittedRecord.protocol}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyProtocol(submittedRecord.protocol)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-900 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                  >
                    <Copy className="w-4 h-4" />
                    {copiedProtocol ? 'Copiado' : 'Copiar Protocolo'}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onTrackProtocol(submittedRecord.protocol)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors whitespace-nowrap"
                >
                  Acompanhar Este Pedido
                </button>
                <button
                  type="button"
                  onClick={() => setSubmittedRecord(null)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-200 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                >
                  Fazer Nova Solicitação
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Selected Item Summary Sidebar */}
            <div className="lg:col-span-4 rounded-2xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 p-6 space-y-5">
              <div className="aspect-square w-full max-w-[240px] mx-auto rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                <Equipment3DIcon item={selectedItem} rotate3d className="w-full h-full" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-zinc-950 dark:text-white">
                  {selectedItem.title}
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-2 leading-relaxed">
                  {selectedItem.description}
                </p>
              </div>
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Documentos e Dados Necessários
                </p>
                <ul className="space-y-1.5 text-sm text-zinc-800 dark:text-zinc-300">
                  {selectedItem.requiredSummary.map((reqItem) => (
                    <li key={reqItem} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                      <span>{reqItem}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                {selectedItem.deliveryNote}
              </p>
            </div>

            {/* Dynamic Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-8 rounded-2xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 space-y-6"
              noValidate
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <h3 className="font-display text-xl font-semibold text-zinc-950 dark:text-white">
                  Ficha para {selectedItem.title}
                </h3>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  Campos com * são obrigatórios
                </span>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-400 dark:border-red-800 text-red-900 dark:text-red-200 text-sm"
                >
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Nome Completo (Required in ALL 4 groups) */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="field-fullname"
                    className="block text-sm font-semibold text-stone-800 dark:text-zinc-200 mb-1.5"
                  >
                    Nome completo *
                  </label>
                  <input
                    id="field-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex.: Maria Aparecida da Silva"
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-700"
                  />
                </div>

                {/* Endereço Completo (mobility_bed, diapers, medications) */}
                {(selectedItem.formGroup === 'mobility_bed' ||
                  selectedItem.formGroup === 'diapers' ||
                  selectedItem.formGroup === 'medications') && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="field-address"
                      className="block text-sm font-semibold text-stone-800 dark:text-zinc-200 mb-1.5"
                    >
                      Endereço completo *
                    </label>
                    <input
                      id="field-address"
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Rua, número, complemento, bairro, cidade - UF e CEP"
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-700"
                    />
                  </div>
                )}

                {/* Telefone (Required for mobility_bed, prosthetic, diapers; Optional for medications) */}
                <div
                  className={
                    selectedItem.formGroup === 'diapers' ||
                    selectedItem.formGroup === 'medications'
                      ? 'sm:col-span-2'
                      : ''
                  }
                >
                  <label
                    htmlFor="field-phone"
                    className="block text-sm font-semibold text-stone-800 dark:text-zinc-200 mb-1.5"
                  >
                    {selectedItem.formGroup === 'medications'
                      ? 'Telefone / WhatsApp (opcional para aviso de entrega)'
                      : 'Telefone / WhatsApp *'}
                  </label>
                  <input
                    id="field-phone"
                    type="tel"
                    required={selectedItem.formGroup !== 'medications'}
                    value={phone}
                    onChange={(e) => setPhone(formatBrazilPhone(e.target.value))}
                    placeholder="(11) 99999-9999"
                    className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-rose-700"
                  />
                </div>

                {/* Peso da Pessoa (mobility_bed only) */}
                {selectedItem.formGroup === 'mobility_bed' && (
                  <div>
                    <label
                      htmlFor="field-weight"
                      className="block text-sm font-semibold text-stone-800 dark:text-zinc-200 mb-1.5"
                    >
                      Peso da pessoa (kg) *
                    </label>
                    <input
                      id="field-weight"
                      type="number"
                      min={1}
                      max={350}
                      step="0.5"
                      required
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      placeholder="Ex.: 72"
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-rose-700"
                    />
                  </div>
                )}

                {/* Tamanho / Lado (opcional para Tipóia e Bota Ortopédica) */}
                {(selectedItem.id === 'tipoia' || selectedItem.id === 'bota_ortopedica') && (
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="field-orthopedic-size"
                      className="block text-sm font-semibold text-stone-800 dark:text-zinc-200 mb-1.5"
                    >
                      {selectedItem.id === 'bota_ortopedica'
                        ? 'Numeração do calçado / Tamanho e lado (opcional)'
                        : 'Tamanho (P, M, G) e braço (esquerdo ou direito) (opcional)'}
                    </label>
                    <input
                      id="field-orthopedic-size"
                      type="text"
                      value={orthopedicSize}
                      onChange={(e) => setOrthopedicSize(e.target.value)}
                      placeholder={
                        selectedItem.id === 'bota_ortopedica'
                          ? 'Ex.: Calçado 40 (Tamanho M) · Pé direito'
                          : 'Ex.: Tamanho M · Braço esquerdo'
                      }
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-700"
                    />
                  </div>
                )}

                {/* Tempo de Amputação (prosthetic only) */}
                {selectedItem.formGroup === 'prosthetic' && (
                  <div className="sm:col-span-1">
                    <label
                      htmlFor="field-amputation"
                      className="block text-sm font-semibold text-stone-800 dark:text-zinc-200 mb-1.5"
                    >
                      Tempo de amputação *
                    </label>
                    <input
                      id="field-amputation"
                      type="text"
                      required
                      value={amputationTime}
                      onChange={(e) => setAmputationTime(e.target.value)}
                      placeholder="Ex.: 8 meses, 2 anos..."
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-700"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {AMPUTATION_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAmputationTime(preset)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                            amputationTime === preset
                              ? 'bg-red-600 text-white border-red-600'
                              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tamanho da Fralda (diapers only) */}
                {selectedItem.formGroup === 'diapers' && (
                  <div className="sm:col-span-2">
                    <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-200 mb-2">
                      Tamanho da fralda geriátrica *
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {DIAPER_SIZES.map((d) => {
                        const selected = diaperSize === d.size;
                        return (
                          <button
                            key={d.size}
                            type="button"
                            onClick={() => setDiaperSize(d.size)}
                            className={`p-3.5 rounded-xl border text-left transition-all min-h-[76px] focus-visible:outline-2 focus-visible:outline-red-600 ${
                              selected
                                ? 'bg-red-50 dark:bg-red-950/50 border-red-600 ring-1 ring-red-600'
                                : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-300 dark:border-zinc-700 hover:border-zinc-500'
                            }`}
                          >
                            <span className="block font-display text-xl font-bold text-zinc-950 dark:text-white">
                              Tamanho {d.size}
                            </span>
                            <span className="block text-xs text-zinc-600 dark:text-zinc-400 mt-0.5">
                              {d.weightRange}
                            </span>
                            <span className="block text-[11px] text-zinc-500 dark:text-zinc-500">
                              {d.waist}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Studio Photo Capture / Upload */}
                {(selectedItem.formGroup === 'mobility_bed' ||
                  selectedItem.formGroup === 'medications') && (
                  <div className="sm:col-span-2">
                    <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-200 mb-1">
                      {activePhotoTitle}
                    </span>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
                      {activePhotoHelp}
                    </p>

                    {activePhoto ? (
                      <div className="rounded-xl border border-zinc-900/30 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 p-4 flex flex-col sm:flex-row items-center gap-4">
                        <img
                          src={activePhoto}
                          alt={activePhotoTitle}
                          className="w-40 h-28 object-cover rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white"
                        />
                        <div className="flex-1 space-y-2 text-center sm:text-left">
                          <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-950 dark:text-white">
                            <CheckCircle2 className="w-4 h-4 text-red-600" />
                            Documento capturado com qualidade de estúdio
                          </div>
                          <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                            <button
                              type="button"
                              onClick={() => openStudioFor(activePhotoTarget)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-zinc-900 dark:text-zinc-200 hover:bg-zinc-100"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              Tirar Nova Foto
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                activePhotoTarget === 'rg'
                                  ? setRgFrontPhoto('')
                                  : setPrescriptionPhoto('')
                              }
                              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-red-300 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remover
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/80 dark:bg-zinc-950 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3 text-center sm:text-left">
                          <div className="w-11 h-11 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                            <FileImage className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-200">
                              Nenhuma foto anexada ainda
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400">
                              Use a câmera com luz de estúdio ou envie do celular/computador.
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openStudioFor(activePhotoTarget)}
                            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap"
                          >
                            <Camera className="w-4 h-4" />
                            Abrir Estúdio de Foto
                          </button>
                          <button
                            type="button"
                            onClick={() => triggerFileUploadFor(activePhotoTarget)}
                            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-200 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
                          >
                            <Upload className="w-4 h-4" />
                            Enviar Arquivo
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Observações opcionais */}
                <div className="sm:col-span-2">
                  <label
                    htmlFor="field-observations"
                    className="block text-sm font-semibold text-zinc-900 dark:text-zinc-200 mb-1.5"
                  >
                    Observações adicionais (opcional)
                  </label>
                  <textarea
                    id="field-observations"
                    rows={2}
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    placeholder="Informe ponto de referência, melhor horário para contato ou detalhes clínicos importantes."
                    className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 text-zinc-950 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-red-600"
                  />
                </div>
              </div>

              <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 dark:border-zinc-800">
                <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md">
                  Seus dados e documentos são utilizados exclusivamente para a triagem solidária da
                  ONG Projeto Amor no Coração.
                </p>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors shadow-sm whitespace-nowrap shrink-0"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Enviando Solicitação...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Enviar Pedido de Ajuda
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <StudioCameraModal
        isOpen={isCameraOpen}
        documentLabel={
          cameraTarget === 'rg' ? 'RG (Frente)' : 'Receita Médica Atualizada'
        }
        onClose={() => setIsCameraOpen(false)}
        onConfirmPhoto={(dataUrl) => {
          if (cameraTarget === 'rg') {
            setRgFrontPhoto(dataUrl);
          } else {
            setPrescriptionPhoto(dataUrl);
          }
        }}
      />
    </section>
  );
}
