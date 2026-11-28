import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Contrast,
  HeartHandshake,
  Menu,
  Music,
  Type as TypeIcon,
  Volume2,
  X,
} from 'lucide-react';
import { Equipment3DIcon } from './components/Equipment3DIcon';
import { ProjectMusicPlayer } from './components/ProjectMusicPlayer';
import { RequestFormSection } from './components/RequestFormSection';
import { TrackingAndTriageSection } from './components/TrackingAndTriageSection';
import { AID_CATALOG, HERO_IMAGE_URL } from './data/catalog';
import type { AidCategoryId, AidRequestRecord } from './types/aid';

const OFFICIAL_LOGO_URL = '/assets/aistudio/file_00000000dc5071f58b558f9bdbc485f5_942780d2.png';

type CatalogFilter = 'all' | 'mobilidade' | 'protese' | 'cuidados';

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<AidCategoryId>('cadeira_rodas');
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all');
  const [heroImgError, setHeroImgError] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [largeFont, setLargeFont] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [musicTriggerCount, setMusicTriggerCount] = useState(0);
  const [trackingProtocol, setTrackingProtocol] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (largeFont) {
      root.classList.add('font-large');
    } else {
      root.classList.remove('font-large');
    }
  }, [largeFont]);

  useEffect(() => {
    const root = document.documentElement;
    if (highContrast) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [highContrast]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const filteredCatalog =
    catalogFilter === 'all'
      ? AID_CATALOG
      : AID_CATALOG.filter((item) => item.filterGroup === catalogFilter);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectEquipmentAndRequest = (id: AidCategoryId) => {
    setSelectedCategory(id);
    scrollToSection('solicitar');
  };

  const handleRequestCreated = (_record: AidRequestRecord) => {
    setRefreshTrigger((c) => c + 1);
  };

  const handleTrackProtocol = (protocol: string) => {
    setTrackingProtocol(protocol);
    scrollToSection('acompanhar');
  };

  const toggleReadAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (isSpeaking) {
      synth.cancel();
      setIsSpeaking(false);
      return;
    }

    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(
      'Bem-vindo ao Projeto Amor no Coração. Aqui você pode solicitar gratuitamente cadeira de rodas, cadeira higiênica, muletas, andadores, cama hospitalar, prótese de perna sob medida, fraldas geriátricas, medicações, tipóia e bota ortopédica. Não precisa entrar com nenhuma conta. Escolha o item desejado, preencha os seus dados e acompanhe o protocolo pesquisando pelo seu nome completo.'
    );
    utterance.lang = 'pt-BR';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    synth.speak(utterance);
  };

  return (
    <div className="relative min-h-screen bg-white dark:bg-zinc-950 text-zinc-950 dark:text-white transition-colors">
      {/* Transparent Backdrop Layer featuring the Official PANC Logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <img
          src={OFFICIAL_LOGO_URL}
          alt=""
          className="w-[75vw] max-w-[660px] h-auto object-contain opacity-[0.08] dark:opacity-[0.06] mix-blend-multiply dark:mix-blend-screen select-none"
        />
      </div>

      {/* Top Bar Contract: Deep Black header, 3 exact zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-zinc-950/95 text-white backdrop-blur-md border-b border-red-600/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#inicio"
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-500"
          >
            Projeto Amor no Coração
          </a>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-300"
            aria-label="Navegação principal"
          >
            <a
              href="#equipamentos"
              className="hover:text-white hover:underline decoration-red-500 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Equipamentos
            </a>
            <a
              href="#solicitar"
              className="hover:text-white hover:underline decoration-red-500 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Solicitar Ajuda
            </a>
            <a
              href="#acompanhar"
              className="hover:text-white hover:underline decoration-red-500 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Acompanhar
            </a>
            <a
              href="#missao"
              className="hover:text-white hover:underline decoration-red-500 underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Nossa Missão
            </a>
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu button) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('solicitar')}
              className="hidden sm:inline-flex min-h-[40px] items-center justify-center px-4 py-2 rounded-lg bg-red-600 text-white text-xs sm:text-sm font-semibold hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white"
            >
              Pedir Ajuda
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-zinc-200 hover:bg-zinc-800"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu de navegação'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-zinc-800 bg-zinc-950 px-4 py-4 space-y-2"
            aria-label="Menu mobile"
          >
            <a
              href="#equipamentos"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-base font-medium text-zinc-200 hover:bg-zinc-900"
            >
              Equipamentos
            </a>
            <a
              href="#solicitar"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-base font-medium text-zinc-200 hover:bg-zinc-900"
            >
              Solicitar Ajuda
            </a>
            <a
              href="#acompanhar"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-base font-medium text-zinc-200 hover:bg-zinc-900"
            >
              Acompanhar
            </a>
            <a
              href="#missao"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-base font-medium text-zinc-200 hover:bg-zinc-900"
            >
              Nossa Missão
            </a>
            <button
              type="button"
              onClick={() => scrollToSection('solicitar')}
              className="w-full min-h-[44px] mt-2 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
            >
              Pedir Ajuda Agora
            </button>
          </nav>
        )}
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section id="inicio" className="pt-8 sm:pt-12 pb-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center space-y-6 rounded-2xl bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md border border-zinc-200/80 dark:border-zinc-800 p-6 sm:p-8">
                <div className="flex items-center gap-4">
                  <img
                    src={OFFICIAL_LOGO_URL}
                    alt="Emblema oficial Projeto Amor no Coração - PANC"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-red-600 bg-white shadow-sm shrink-0"
                  />
                  <div>
                    <p className="text-xs font-semibold tracking-wider uppercase text-red-600 dark:text-red-400">
                      ONG Assistencial · PANC
                    </p>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 mt-0.5">
                      Transformando vidas · Acesso direto por protocolo
                    </p>
                  </div>
                </div>

                <h1 className="font-display text-[clamp(2.2rem,3.9vw,3.35rem)] leading-[1.1] font-semibold tracking-tight text-zinc-950 dark:text-white text-balance">
                  Cuidado, mobilidade e dignidade com amor no coração.
                </h1>

                <p className="text-base sm:text-lg text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-xl">
                  Conectamos famílias em situação de vulnerabilidade a cadeiras de rodas, cadeiras
                  higiênicas, muletas, andadores, camas hospitalares, próteses de perna sob medida,
                  fraldas geriátricas, medicações, tipóias e botas ortopédicas — direto por
                  protocolo, sem criar conta.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => scrollToSection('solicitar')}
                    className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-red-600 text-white text-sm sm:text-base font-semibold hover:bg-red-700 transition-colors shadow-sm whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-600"
                  >
                    Solicitar Equipamento ou Ajuda
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicTriggerCount((c) => c + 1)}
                    className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-zinc-900 dark:border-zinc-700 bg-zinc-950 dark:bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Music className="w-4 h-4 text-red-500" />
                    Ouvir Música do Projeto
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative w-full h-full min-h-[260px] sm:min-h-[340px] lg:min-h-[440px] rounded-2xl overflow-hidden border-2 border-zinc-950/15 dark:border-zinc-800 bg-zinc-950 shadow-sm">
                  {!heroImgError ? (
                    <img
                      src={HERO_IMAGE_URL}
                      alt="Voluntária do Projeto Amor no Coração acolhendo paciente com cadeira de rodas e equipamentos hospitalares"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgError(true)}
                      className="w-full h-full lg:h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-zinc-950 text-white">
                      <HeartHandshake className="w-12 h-12 text-red-500 mb-3" />
                      <p className="font-display text-2xl font-semibold">
                        Projeto Amor no Coração
                      </p>
                      <p className="text-sm text-zinc-300 mt-1">
                        Acolhimento humano em mobilidade e saúde
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 4-column Impact Strip below hero split */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="rounded-xl bg-zinc-950 text-white border border-zinc-800 px-5 py-4">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-white">
                  1.480+
                </span>
                <p className="text-xs sm:text-sm text-zinc-300 mt-1">
                  Equipamentos entregues às famílias
                </p>
              </div>
              <div className="rounded-xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 px-5 py-4">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-red-600 dark:text-red-400">
                  10
                </span>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 mt-1">
                  Frentes de assistência gratuita
                </p>
              </div>
              <div className="rounded-xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 px-5 py-4">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-zinc-950 dark:text-white">
                  100%
                </span>
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 mt-1">
                  Atendimento solidário sem custos
                </p>
              </div>
              <div className="rounded-xl bg-red-600 text-white border border-red-700 px-5 py-4">
                <span className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-white">
                  24h
                </span>
                <p className="text-xs sm:text-sm text-red-100 mt-1">
                  Prazo médio da triagem social
                </p>
              </div>
            </div>

            {/* Project Music Player + Accessibility Toolbar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-8">
                <ProjectMusicPlayer externalTriggerCount={musicTriggerCount} />
              </div>

              <div
                className="lg:col-span-4 rounded-xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                aria-label="Ferramentas de acessibilidade"
              >
                <button
                  type="button"
                  onClick={() => setLargeFont((prev) => !prev)}
                  aria-pressed={largeFont}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    largeFont
                      ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <TypeIcon className="w-3.5 h-3.5" />
                  Fonte A+
                </button>

                <button
                  type="button"
                  onClick={() => setHighContrast((prev) => !prev)}
                  aria-pressed={highContrast}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    highContrast
                      ? 'bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 border-zinc-950 dark:border-white'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Contrast className="w-3.5 h-3.5" />
                  Modo Escuro
                </button>

                <button
                  type="button"
                  onClick={toggleReadAloud}
                  aria-pressed={isSpeaking}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                    isSpeaking
                      ? 'bg-red-600 text-white border-red-600'
                      : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  {isSpeaking ? 'Parar Áudio' : 'Ouvir Guia'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 01. Catalog with 3D Rotating Studio Icons */}
        <section
          id="equipamentos"
          className="py-16 sm:py-20 border-t border-zinc-200 dark:border-zinc-800"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wider uppercase text-red-600 dark:text-red-400">
                  01. Catálogo com Ícones 3D Giratórios
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-950 dark:text-white mt-2 text-balance">
                  Equipamentos e cuidados disponíveis para solicitação
                </h2>
                <p className="text-base text-zinc-700 dark:text-zinc-300 mt-3 leading-relaxed">
                  Passe o cursor para pausar a rotação 3D ou clique no item necessário para abrir a
                  ficha com os documentos exigidos.
                </p>
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-zinc-200/80 dark:bg-zinc-900 border border-zinc-300/60 dark:border-zinc-800 self-start"
                role="group"
                aria-label="Filtrar catálogo de equipamentos"
              >
                {[
                  { id: 'all', label: 'Todos (10)' },
                  { id: 'mobilidade', label: 'Mobilidade e Ortopedia' },
                  { id: 'protese', label: 'Prótese Sob Medida' },
                  { id: 'cuidados', label: 'Fraldas e Medicações' },
                ].map((tab) => {
                  const active = catalogFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCatalogFilter(tab.id as CatalogFilter)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-zinc-950 dark:bg-red-600 text-white shadow-sm'
                          : 'text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredCatalog.map((item, idx) => {
                const isSelected = selectedCategory === item.id;
                return (
                  <article
                    key={item.id}
                    className={`group rounded-2xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border transition-all flex flex-col overflow-hidden ${
                      isSelected
                        ? 'border-red-600 ring-1 ring-red-600 shadow-md'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div className="aspect-square w-full border-b border-zinc-200/80 dark:border-zinc-800">
                      <Equipment3DIcon
                        item={item}
                        rotate3d
                        staggerIndex={idx}
                        className="w-full h-full"
                      />
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <h3 className="font-display text-xl font-semibold text-zinc-950 dark:text-white">
                          {item.title}
                        </h3>
                        <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="space-y-4 pt-3 border-t border-zinc-200/70 dark:border-zinc-800">
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-200">
                            Exigido:{' '}
                          </span>
                          {item.requiredSummary.join(' · ')}
                        </p>

                        <button
                          type="button"
                          onClick={() => handleSelectEquipmentAndRequest(item.id)}
                          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 text-sm font-semibold hover:bg-red-600 dark:hover:bg-red-600 dark:hover:text-white transition-colors whitespace-nowrap"
                        >
                          Solicitar Este Item
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 02. Dynamic Aid Request Form + Studio Camera */}
        <RequestFormSection
          selectedCategoryId={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onRequestCreated={handleRequestCreated}
          onTrackProtocol={handleTrackProtocol}
        />

        {/* 03. Protocol Tracking & NGO Triage Panel */}
        <TrackingAndTriageSection
          initialProtocolSearch={trackingProtocol}
          refreshTrigger={refreshTrigger}
        />

        {/* 04. Our Mission */}
        <section
          id="missao"
          className="py-16 sm:py-20 border-t border-zinc-200 dark:border-zinc-800"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-4 rounded-2xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8">
                <p className="text-xs font-semibold tracking-wider uppercase text-red-600 dark:text-red-400">
                  04. Nossa Missão Humanitária
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-zinc-950 dark:text-white text-balance">
                  Devolver autonomia e cuidado para cada família
                </h2>
                <p className="text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  A ONG Projeto Amor no Coração nasceu para garantir que nenhuma pessoa perca sua
                  dignidade ou recuperação por falta de uma cadeira de rodas, leito hospitalar,
                  prótese ortopédica, tipóia, bota ortopédica, fraldas ou medicação contínua.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="p-6 rounded-2xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 space-y-2">
                  <span className="font-mono-tabular text-xs font-semibold text-red-600 dark:text-red-400">
                    01. Cadastro Simples
                  </span>
                  <h3 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
                    Dados Essenciais
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    Solicitamos apenas as informações necessárias para dimensionar o equipamento
                    correto e validar a entrega com segurança.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 space-y-2">
                  <span className="font-mono-tabular text-xs font-semibold text-red-600 dark:text-red-400">
                    02. Triagem Social
                  </span>
                  <h3 className="font-display text-lg font-semibold text-zinc-950 dark:text-white">
                    Avaliação Ágil
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    Nossa equipe confere a foto do RG ou da receita atualizada e entra em contato
                    pelo telefone informado.
                  </p>
                </div>

                <div className="p-6 rounded-2xl bg-zinc-950 text-white border border-zinc-800 space-y-2">
                  <span className="font-mono-tabular text-xs font-semibold text-red-500">
                    03. Entrega Solidária
                  </span>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Apoio Contínuo
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Entregamos equipamentos higienizados, ajustados ao peso e à medida de cada
                    beneficiário atendido pelo projeto.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-red-600/40 py-10 bg-zinc-950 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="Logo Projeto Amor no Coração - PANC"
              className="w-12 h-12 rounded-full object-cover border-2 border-red-600 bg-white shrink-0"
            />
            <div>
              <p className="font-display text-lg font-semibold text-white">
                ONG Projeto Amor no Coração (PANC)
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Transformando vidas com amor e solidariedade — atendimento direto por protocolo.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-zinc-300">
            <a href="#equipamentos" className="hover:text-white">
              Equipamentos
            </a>
            <a href="#solicitar" className="hover:text-white">
              Solicitar Ajuda
            </a>
            <a href="#acompanhar" className="hover:text-white">
              Acompanhar Pedido
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
