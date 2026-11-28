import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Cloud,
  Eye,
  LogOut,
  PackageCheck,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { AidRequestRecord, RequestStatus, TrackingResult } from '../types/aid';
import {
  deleteAidRequest,
  fetchDocumentPhotoForRequest,
  listAllAidRequests,
  trackAidRequests,
  updateAidRequestStatus,
} from '../services/requestsStorage';

interface TrackingAndTriageSectionProps {
  initialProtocolSearch?: string;
  refreshTrigger: number;
}

const STATUS_META: Record<
  RequestStatus,
  { label: string; description: string; colorClass: string; Icon: typeof Clock }
> = {
  recebido: {
    label: 'Recebido',
    description: 'Solicitação registrada e aguardando conferência inicial.',
    colorClass: 'text-stone-700 dark:text-zinc-300',
    Icon: Clock,
  },
  em_triagem: {
    label: 'Em Triagem Social',
    description: 'Assistente social avaliando documentação e disponibilidade.',
    colorClass: 'text-amber-800 dark:text-amber-300',
    Icon: ClipboardList,
  },
  aprovado: {
    label: 'Aprovado para Entrega',
    description: 'Equipamento ou assistência separado para retirada ou entrega.',
    colorClass: 'text-teal-800 dark:text-teal-300',
    Icon: ShieldCheck,
  },
  entregue: {
    label: 'Entregue',
    description: 'Assistência concluída e entregue à família.',
    colorClass: 'text-emerald-800 dark:text-emerald-300',
    Icon: PackageCheck,
  },
};

function formatDateBr(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function TrackingAndTriageSection({
  initialProtocolSearch = '',
  refreshTrigger,
}: TrackingAndTriageSectionProps) {
  const [activeTab, setActiveTab] = useState<'track' | 'triage'>('track');

  // Tracking tab state
  const [searchQuery, setSearchQuery] = useState(initialProtocolSearch);
  const [trackResults, setTrackResults] = useState<TrackingResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [trackLoading, setTrackLoading] = useState(false);

  // Triage tab state
  const [allRequests, setAllRequests] = useState<AidRequestRecord[]>([]);
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<{ title: string; src: string } | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [adminUser, setAdminUser] = useState<User | null>(() => auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAdminUser(user);
    });
    return () => unsubscribe();
  }, []);

  const formatFriendlyError = (err: unknown): string => {
    if (err instanceof Error) {
      try {
        const parsed = JSON.parse(err.message) as { error?: string };
        if (parsed?.error) {
          if (parsed.error.includes('Quota exceeded')) {
            return 'Cota gratuita diária do Firestore atingida. Tente novamente amanhã.';
          }
          if (parsed.error.toLowerCase().includes('permission')) {
            return 'Acesso de triagem na nuvem restrito ao e-mail coordenador autorizado.';
          }
          return parsed.error;
        }
      } catch {
        return err.message;
      }
      return err.message;
    }
    return 'Não foi possível concluir a operação no Firestore.';
  };

  const runSearch = async (queryValue: string) => {
    const trimmed = queryValue.trim();
    if (!trimmed) return;
    setTrackLoading(true);
    setHasSearched(true);
    try {
      const results = await trackAidRequests(trimmed);
      setTrackResults(results);
    } catch {
      setTrackResults([]);
    } finally {
      setTrackLoading(false);
    }
  };

  const loadAllRequests = async () => {
    setTriageLoading(true);
    setTriageError(null);
    try {
      const list = await listAllAidRequests();
      setAllRequests(list);
      const nextDrafts: Record<string, string> = {};
      list.forEach((item) => {
        nextDrafts[item.id] = item.triageNotes ?? '';
      });
      setNotesDraft(nextDrafts);
    } catch (err) {
      setTriageError(formatFriendlyError(err));
      setAllRequests([]);
    } finally {
      setTriageLoading(false);
    }
  };

  useEffect(() => {
    if (initialProtocolSearch) {
      setActiveTab('track');
      setSearchQuery(initialProtocolSearch);
      runSearch(initialProtocolSearch);
    }
  }, [initialProtocolSearch]);

  useEffect(() => {
    if (activeTab === 'triage') {
      void loadAllRequests();
    }
  }, [activeTab, refreshTrigger, adminUser?.uid]);

  const handleAdminSignIn = async () => {
    setAuthBusy(true);
    setTriageError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setTriageError(formatFriendlyError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminSignOut = async () => {
    await signOut(auth);
  };

  const handlePreviewDocument = async (req: AidRequestRecord) => {
    setTriageError(null);
    const title =
      req.categoryId === 'medicacoes'
        ? `Receita Atualizada — ${req.fullName}`
        : `RG (Frente) — ${req.fullName}`;
    try {
      const src = await fetchDocumentPhotoForRequest(req);
      if (src) {
        setPreviewPhoto({ title, src });
      } else {
        setTriageError('Documento indisponível ou acessível apenas com login coordenador na nuvem.');
      }
    } catch (err) {
      setTriageError(formatFriendlyError(err));
    }
  };

  const handleUpdateStatus = async (req: AidRequestRecord, status: RequestStatus) => {
    setTriageError(null);
    try {
      const updated = await updateAidRequestStatus(req, status, notesDraft[req.id] ?? '');
      if (updated) {
        setAllRequests((prev) =>
          prev.map((item) => (item.id === req.id ? updated : item))
        );
      }
    } catch (err) {
      setTriageError(formatFriendlyError(err));
    }
  };

  const handleDelete = async (req: AidRequestRecord) => {
    setTriageError(null);
    try {
      const ok = await deleteAidRequest(req);
      if (ok) {
        setAllRequests((prev) => prev.filter((item) => item.id !== req.id));
      }
    } catch (err) {
      setTriageError(formatFriendlyError(err));
    }
  };

  return (
    <section
      id="acompanhar"
      className="py-16 sm:py-20 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider uppercase text-red-600 dark:text-red-400">
              03. Transparência e Atendimento
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-950 dark:text-white mt-2 text-balance">
              Acompanhe o andamento ou gerencie a triagem social
            </h2>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-300/60 dark:border-zinc-800 shrink-0 self-start"
            role="tablist"
            aria-label="Modo de consulta"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'track'}
              onClick={() => setActiveTab('track')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'track'
                  ? 'bg-zinc-950 dark:bg-red-600 text-white shadow-sm'
                  : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-950'
              }`}
            >
              Acompanhar Pedido
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'triage'}
              onClick={() => setActiveTab('triage')}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'triage'
                  ? 'bg-zinc-950 dark:bg-red-600 text-white shadow-sm'
                  : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-950'
              }`}
            >
              Painel da Triagem
            </button>
          </div>
        </div>

        {activeTab === 'track' ? (
          <div className="rounded-2xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(searchQuery);
              }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <label htmlFor="track-input" className="sr-only">
                Nome completo, protocolo ou telefone
              </label>
              <input
                id="track-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar pelo nome completo, protocolo (ex.: AMC-2026-1042) ou telefone"
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-300 dark:border-zinc-700 text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-rose-700"
              />
              <button
                type="submit"
                disabled={trackLoading}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4" />
                {trackLoading ? 'Buscando...' : 'Consultar Pedido'}
              </button>
            </form>

            {hasSearched && trackResults.length === 0 && !trackLoading && (
              <div className="py-10 text-center border-t border-stone-200 dark:border-zinc-800">
                <p className="text-base font-medium text-stone-800 dark:text-zinc-200">
                  Nenhuma solicitação encontrada para “{searchQuery}”.
                </p>
                <p className="text-sm text-stone-500 dark:text-zinc-400 mt-1">
                  Pesquise pelo nome completo cadastrado, pelo código de protocolo ou pelo telefone com
                  DDD.
                </p>
              </div>
            )}

            {trackResults.length > 0 && (
              <div className="space-y-4 pt-2 border-t border-stone-200 dark:border-zinc-800">
                {trackResults.map((item) => {
                  const meta = STATUS_META[item.status] ?? STATUS_META.recebido;
                  const StatusIcon = meta.Icon;
                  return (
                    <div
                      key={item.id}
                      className="p-5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
                          <span className="font-mono-tabular font-semibold text-stone-800 dark:text-zinc-200">
                            {item.protocol}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateBr(item.createdAt)}</span>
                          {item.hasDocumentPhoto && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Documento anexado</span>
                            </>
                          )}
                        </div>
                        <h3 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
                          {item.categoryLabel} — {item.fullName}
                        </h3>
                        <p className="text-sm text-stone-600 dark:text-zinc-400">
                          {meta.description}
                        </p>
                        {item.triageNotes && (
                          <p className="text-sm text-stone-700 dark:text-zinc-300 pt-1">
                            <strong>Retorno da equipe:</strong> {item.triageNotes}
                          </p>
                        )}
                      </div>

                      <div
                        className={`inline-flex items-center gap-2 text-sm font-semibold shrink-0 ${meta.colorClass}`}
                      >
                        <StatusIcon className="w-5 h-5" />
                        <span>{meta.label}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!hasSearched && (
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 text-sm text-zinc-600 dark:text-zinc-400 flex flex-wrap items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>
                  Não precisa de conta ou login: pesquise diretamente pelo nome completo do
                  beneficiário ou pelo código do protocolo para acompanhar a entrega.
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200 dark:border-zinc-800">
              <div>
                <h3 className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100">
                  Fila de Solicitações Cadastradas
                </h3>
                <p className="text-sm text-stone-500 dark:text-zinc-400">
                  Total registrado no sistema: <span className="font-mono-tabular">{allRequests.length}</span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {adminUser ? (
                  <button
                    type="button"
                    onClick={handleAdminSignOut}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Nuvem Firestore ({adminUser.email}) · Sair
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handleAdminSignIn}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 transition-colors"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    {authBusy ? 'Conectando...' : 'Acesso Coordenação (Firestore)'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={loadAllRequests}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 text-xs font-semibold text-stone-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  Atualizar Lista
                </button>
              </div>
            </div>

            {triageError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800 text-xs sm:text-sm text-red-900 dark:text-red-200"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{triageError}</span>
              </div>
            )}

            {triageLoading ? (
              <p className="py-8 text-center text-sm text-stone-500 dark:text-zinc-400">
                Carregando solicitações...
              </p>
            ) : allRequests.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-base font-medium text-stone-800 dark:text-zinc-200">
                  Nenhuma solicitação cadastrada até o momento.
                </p>
                <p className="text-sm text-stone-500 dark:text-zinc-400">
                  Os pedidos enviados pelo formulário acima aparecerão aqui em tempo real para
                  triagem e conferência de documentos.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {allRequests.map((req) => {
                  const meta = STATUS_META[req.status] ?? STATUS_META.recebido;
                  const StatusIcon = meta.Icon;
                  const hasLocalDoc = Boolean(req.rgFrontPhoto || req.prescriptionPhoto);
                  const canViewDoc = hasLocalDoc || Boolean(adminUser);

                  return (
                    <div
                      key={req.id}
                      className="p-5 rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
                            <span className="font-mono-tabular font-semibold text-stone-900 dark:text-zinc-100">
                              {req.protocol}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{req.categoryLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateBr(req.createdAt)}</span>
                          </div>
                          <h4 className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100">
                            {req.fullName}
                          </h4>
                          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-600 dark:text-zinc-300">
                            {req.phone && (
                              <span>
                                <strong>Telefone:</strong>{' '}
                                <span className="font-mono-tabular">{req.phone}</span>
                              </span>
                            )}
                            {req.weightKg && (
                              <span>
                                <strong>Peso:</strong>{' '}
                                <span className="font-mono-tabular">{req.weightKg} kg</span>
                              </span>
                            )}
                            {req.amputationTime && (
                              <span>
                                <strong>Tempo de amputação:</strong> {req.amputationTime}
                              </span>
                            )}
                            {req.diaperSize && (
                              <span>
                                <strong>Tamanho da fralda:</strong> {req.diaperSize}
                              </span>
                            )}
                            {req.orthopedicSize && (
                              <span>
                                <strong>Medida / Lado:</strong> {req.orthopedicSize}
                              </span>
                            )}
                          </div>
                          {req.address && (
                            <p className="text-sm text-stone-600 dark:text-zinc-300">
                              <strong>Endereço:</strong> {req.address}
                            </p>
                          )}
                          {req.observations && (
                            <p className="text-sm text-stone-500 dark:text-zinc-400">
                              <strong>Obs.:</strong> {req.observations}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span
                            className={`inline-flex items-center gap-1.5 text-sm font-semibold mr-2 ${meta.colorClass}`}
                          >
                            <StatusIcon className="w-4 h-4" />
                            {meta.label}
                          </span>
                          {canViewDoc && (
                            <button
                              type="button"
                              onClick={() => void handlePreviewDocument(req)}
                              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-medium text-stone-800 dark:text-zinc-200 hover:bg-stone-100"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Ver Documento
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(req)}
                            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            aria-label={`Excluir solicitação ${req.protocol}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                        <input
                          type="text"
                          value={notesDraft[req.id] ?? ''}
                          onChange={(e) =>
                            setNotesDraft((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Observação da triagem para a família..."
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-700 text-sm text-stone-900 dark:text-zinc-100"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {(Object.keys(STATUS_META) as RequestStatus[]).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => void handleUpdateStatus(req, st)}
                              className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                                req.status === st
                                  ? 'bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-stone-900 dark:border-zinc-100'
                                  : 'bg-white dark:bg-zinc-900 text-stone-700 dark:text-zinc-300 border-stone-300 dark:border-zinc-700 hover:bg-stone-100 dark:hover:bg-zinc-800'
                              }`}
                            >
                              {STATUS_META[st].label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-zinc-800">
              <h3
                id="doc-preview-title"
                className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100"
              >
                {previewPhoto.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800"
                aria-label="Fechar visualização do documento"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-stone-100 dark:bg-zinc-950 flex items-center justify-center max-h-[75vh] overflow-auto">
              <img
                src={previewPhoto.src}
                alt={previewPhoto.title}
                className="max-w-full max-h-[68vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
