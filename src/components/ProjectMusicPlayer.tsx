import { useEffect, useRef, useState } from 'react';
import { BookOpen, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';

interface ProjectMusicPlayerProps {
  externalTriggerCount?: number;
}

const OFFICIAL_AUDIO_URL = '/assets/aistudio/Projeto_Amor_02360899.mp3';
const OFFICIAL_LOGO_URL = '/assets/aistudio/file_00000000dc5071f58b558f9bdbc485f5_942780d2.png';

const ANTHEM_LYRICS = [
  {
    stanza: 'Estrofe I',
    lines: [
      'Tem cadeira pra emprestar, tem cadeira pra doar,',
      'Cadeira higiênica, muleta pra ninguém parar.',
      'Andador na mão de quem precisa, prótese pra recomeçar,',
      'Cama hospitalar na correria pra vida continuar.',
      'Eu vejo a luta no rosto e eu sei como aliviar,',
      'Cada ajuda vira passo pra pessoa se levantar.',
    ],
  },
  {
    stanza: 'Pré-Refrão',
    lines: [
      'Vai, vai sem medo, segue, segue em frente,',
      'Quando a dor aperta forte tem alguém presente.',
      'Vai, vai sem medo, não deixa o chão te prender,',
      'Que o amor abre caminho pra você renascer.',
    ],
  },
  {
    stanza: 'Refrão',
    lines: [
      'Projeto Amor no Coração, Projeto Amor no Coração,',
      'Ezequiel tá na missão pra levantar quem caiu no chão.',
      'Projeto Amor no Coração, Projeto Amor no Coração,',
      'Sem cobrar, de coração, pra seguir em frente, irmão.',
    ],
  },
  {
    stanza: 'Estrofe II',
    lines: [
      'Na esquina ou no portão a notícia corre ligeiro,',
      'Quem precisa encontra apoio sem promessa, verdadeiro.',
      'Tem braço forte, mão amiga, tem respeito no olhar,',
      'Se a casa tá em dificuldade a gente vem ajudar.',
      'Não é favor, é compromisso, é cuidado de verdade,',
      'Pra que cada mãe, cada filho volte a ter dignidade.',
    ],
  },
  {
    stanza: 'Ponte',
    lines: [
      'Se a perna cansou — Eu tô aqui!',
      'Se a vida pesou — Eu tô aqui!',
      'Se o sonho travou — Eu tô aqui, pra te ver sorrir daqui.',
      'Um passo de cada vez, um abraço de cada vez,',
      'Quando a fé chama pelo nome, a esperança refaz vocês.',
    ],
  },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function ProjectMusicPlayer({ externalTriggerCount = 0 }: ProjectMusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [userManuallyPaused, setUserManuallyPaused] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);

  useEffect(() => {
    const audio = new Audio(OFFICIAL_AUDIO_URL);
    audio.loop = true;
    audio.volume = volume;
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoaded = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoaded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);

    const tryStart = async () => {
      if (userManuallyPaused) return;
      try {
        await audio.play();
      } catch {
        // Browser autoplay waits for first user gesture
      }
    };

    tryStart();

    const unlockOnGesture = () => {
      if (!audio.paused || userManuallyPaused) return;
      audio.play().catch(() => undefined);
    };

    window.addEventListener('pointerdown', unlockOnGesture, { once: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoaded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.pause();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (externalTriggerCount > 0 && audioRef.current) {
      setUserManuallyPaused(false);
      audioRef.current.play().catch(() => undefined);
    }
  }, [externalTriggerCount]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      setUserManuallyPaused(false);
      try {
        await audio.play();
      } catch {
        // Ignore playback rejection
      }
    } else {
      setUserManuallyPaused(true);
      audio.pause();
    }
  };

  const handleSeek = (nextTime: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  return (
    <>
      <div className="w-full rounded-xl bg-white/85 dark:bg-zinc-900/90 backdrop-blur-md border border-zinc-200 dark:border-zinc-800 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={OFFICIAL_LOGO_URL}
            alt="Logo Projeto Amor no Coração"
            className="w-11 h-11 rounded-full object-cover border-2 border-red-600 shrink-0 bg-white"
          />

          <button
            type="button"
            onClick={togglePlay}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-red-600"
            aria-label={isPlaying ? 'Pausar música oficial' : 'Tocar música oficial do projeto'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                Música Oficial: Projeto Amor no Coração
              </span>
              {isPlaying && (
                <span className="inline-flex items-end gap-0.5 h-3.5 ml-1" aria-hidden="true">
                  <span className="w-0.5 h-full bg-red-600 dark:bg-red-500 animate-eq-1 rounded-full" />
                  <span className="w-0.5 h-full bg-red-600 dark:bg-red-500 animate-eq-2 rounded-full" />
                  <span className="w-0.5 h-full bg-red-600 dark:bg-red-500 animate-eq-3 rounded-full" />
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              <span>Hino PANC</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {formatTime(currentTime)} / {duration > 0 ? formatTime(duration) : '--:--'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-1 max-w-md min-w-[200px]">
          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 100}
            step={0.5}
            value={duration > 0 ? currentTime : 0}
            onChange={(e) => handleSeek(Number(e.target.value))}
            aria-label="Posição da música"
            className="flex-1 h-1.5 accent-red-600 cursor-pointer"
          />

          <button
            type="button"
            onClick={() => setIsMuted((prev) => !prev)}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label={isMuted ? 'Ativar som' : 'Silenciar música'}
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              const val = Number(e.target.value);
              setVolume(val);
              if (val > 0 && isMuted) setIsMuted(false);
            }}
            aria-label="Volume da música do projeto"
            className="w-20 accent-red-600 cursor-pointer hidden sm:block"
          />

          <button
            type="button"
            onClick={() => setShowLyrics(true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Letra
          </button>
        </div>
      </div>

      {showLyrics && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="anthem-lyrics-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-zinc-950 text-white border-b border-red-600/40">
              <div className="flex items-center gap-3">
                <img
                  src={OFFICIAL_LOGO_URL}
                  alt="Logo PANC"
                  className="w-10 h-10 rounded-full object-cover border-2 border-red-600 bg-white"
                />
                <div>
                  <h3 id="anthem-lyrics-title" className="font-display text-xl font-semibold">
                    Projeto Amor no Coração (PANC)
                  </h3>
                  <p className="text-xs text-zinc-400">Letra da música oficial da ONG</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLyrics(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-zinc-300 hover:bg-zinc-800"
                aria-label="Fechar letra da música"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              {ANTHEM_LYRICS.map((block) => (
                <div key={block.stanza} className="space-y-1.5">
                  <p className="text-xs font-semibold tracking-wider uppercase text-red-600 dark:text-red-400">
                    {block.stanza}
                  </p>
                  {block.lines.map((line) => (
                    <p
                      key={line}
                      className="text-sm sm:text-base text-zinc-800 dark:text-zinc-200 leading-relaxed font-medium"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
