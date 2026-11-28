import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Camera,
  Check,
  RefreshCw,
  RotateCw,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';

interface StudioCameraModalProps {
  isOpen: boolean;
  documentLabel: string;
  onClose: () => void;
  onConfirmPhoto: (dataUrl: string) => void;
}

export function StudioCameraModal({
  isOpen,
  documentLabel,
  onClose,
  onConfirmPhoto,
}: StudioCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<'camera' | 'edit'>('camera');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [studioLightRing, setStudioLightRing] = useState(true);

  const [rawImageSrc, setRawImageSrc] = useState<string | null>(null);
  const [studioEnhance, setStudioEnhance] = useState(true);
  const [brightness, setBrightness] = useState(106);
  const [contrast, setContrast] = useState(118);
  const [rotationDeg, setRotationDeg] = useState(0);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopStream();
      setMode('camera');
      setRawImageSrc(null);
      setCameraError(null);
      setRotationDeg(0);
      setBrightness(106);
      setContrast(118);
      setStudioEnhance(true);
      return;
    }

    if (mode !== 'camera') {
      stopStream();
      return;
    }

    let cancelled = false;

    async function initCamera() {
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Câmera não disponível neste navegador. Use a opção de enviar imagem abaixo.');
        return;
      }

      try {
        stopStream();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Não foi possível acessar a câmera. Permita o uso da câmera ou envie uma foto da sua galeria.'
          );
        }
      }
    }

    initCamera();

    return () => {
      cancelled = true;
      stopStream();
    };
  }, [isOpen, mode, facingMode]);

  useEffect(() => {
    if (mode !== 'edit' || !rawImageSrc || !previewCanvasRef.current) return;
    const canvas = previewCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      const maxDim = 1200;
      let targetW = img.width;
      let targetH = img.height;
      if (targetW > maxDim || targetH > maxDim) {
        const scale = maxDim / Math.max(targetW, targetH);
        targetW = Math.round(targetW * scale);
        targetH = Math.round(targetH * scale);
      }

      const rotated = rotationDeg % 180 !== 0;
      canvas.width = rotated ? targetH : targetW;
      canvas.height = rotated ? targetW : targetH;

      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const effBrightness = studioEnhance ? brightness : 100;
      const effContrast = studioEnhance ? contrast : 100;
      const effSaturate = studioEnhance ? 92 : 100;
      ctx.filter = `brightness(${effBrightness}%) contrast(${effContrast}%) saturate(${effSaturate}%)`;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotationDeg * Math.PI) / 180);
      ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();
    };
    img.src = rawImageSrc;
  }, [mode, rawImageSrc, brightness, contrast, rotationDeg, studioEnhance]);

  if (!isOpen) return null;

  const handleCaptureFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);
    const captured = tempCanvas.toDataURL('image/jpeg', 0.94);
    setRawImageSrc(captured);
    setRotationDeg(0);
    setMode('edit');
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawImageSrc(reader.result);
        setRotationDeg(0);
        setMode('edit');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleConfirm = () => {
    if (!previewCanvasRef.current) return;
    let quality = 0.84;
    let finalDataUrl = previewCanvasRef.current.toDataURL('image/jpeg', quality);
    while (finalDataUrl.length > 520000 && quality > 0.45) {
      quality = Number((quality - 0.1).toFixed(2));
      finalDataUrl = previewCanvasRef.current.toDataURL('image/jpeg', quality);
    }
    onConfirmPhoto(finalDataUrl);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-camera-title"
    >
      <div
        className={`relative w-full max-w-3xl rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-2xl overflow-hidden transition-all ${
          studioLightRing && mode === 'camera' ? 'ring-8 ring-white/90' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-stone-200 dark:border-zinc-800">
          <div>
            <h3
              id="studio-camera-title"
              className="font-display text-xl font-semibold text-stone-900 dark:text-zinc-100"
            >
              Estúdio Fotográfico Digital
            </h3>
            <p className="text-sm text-stone-600 dark:text-zinc-400">
              Documento: {documentLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-stone-600 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-rose-700"
            aria-label="Fechar estúdio de foto"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {mode === 'camera' ? (
            <>
              <div className="relative aspect-[4/3] sm:aspect-video w-full rounded-xl overflow-hidden bg-stone-950 border border-stone-800 flex items-center justify-center">
                {cameraError ? (
                  <div className="max-w-md text-center px-6 py-8 space-y-4">
                    <Camera className="w-10 h-10 mx-auto text-stone-400" />
                    <p className="text-sm text-stone-200 leading-relaxed">{cameraError}</p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      Escolher Foto da Galeria
                    </button>
                  </div>
                ) : (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    {/* Document Framing Overlay */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6 sm:p-10">
                      <div className="w-full h-full max-w-lg max-h-72 border-2 border-dashed border-white/80 rounded-xl relative shadow-[0_0_0_9999px_rgba(12,10,9,0.35)]">
                        <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap bg-stone-950/80 text-white text-xs px-3 py-1 rounded-md">
                          Enquadre o documento dentro da moldura
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 text-sm font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Alternar Câmera
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudioLightRing((prev) => !prev)}
                    className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      studioLightRing
                        ? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                        : 'border-stone-300 dark:border-zinc-700 text-stone-700 dark:text-zinc-200'
                    }`}
                  >
                    <Sun className="w-4 h-4" />
                    Luz de Estúdio
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 dark:border-zinc-700 text-sm font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-4 h-4" />
                    Enviar Arquivo
                  </button>
                </div>

                {!cameraError && (
                  <button
                    type="button"
                    onClick={handleCaptureFrame}
                    className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors shadow-sm whitespace-nowrap shrink-0"
                  >
                    <Camera className="w-4 h-4" />
                    Capturar Foto
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="bg-stone-100 dark:bg-zinc-950 rounded-xl border border-stone-200 dark:border-zinc-800 p-3 flex items-center justify-center max-h-[380px] overflow-hidden">
                <canvas
                  ref={previewCanvasRef}
                  className="max-w-full max-h-[350px] object-contain rounded-lg shadow-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-stone-50 dark:bg-zinc-800/60 p-4 rounded-xl border border-stone-200 dark:border-zinc-700">
                <div>
                  <label
                    htmlFor="studio-brightness"
                    className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-300 mb-1.5"
                  >
                    <span>Iluminação de Estúdio</span>
                    <span className="font-mono-tabular">{brightness}%</span>
                  </label>
                  <input
                    id="studio-brightness"
                    type="range"
                    min={80}
                    max={140}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full accent-rose-700"
                  />
                </div>
                <div>
                  <label
                    htmlFor="studio-contrast"
                    className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-300 mb-1.5"
                  >
                    <span>Nitidez e Contraste do Texto</span>
                    <span className="font-mono-tabular">{contrast}%</span>
                  </label>
                  <input
                    id="studio-contrast"
                    type="range"
                    min={90}
                    max={160}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full accent-rose-700"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStudioEnhance((prev) => !prev)}
                    className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      studioEnhance
                        ? 'border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                        : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    {studioEnhance ? 'Realce Estúdio Ativo' : 'Ativar Realce Estúdio'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotationDeg((prev) => (prev + 90) % 360)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="w-4 h-4" />
                    Girar 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRawImageSrc(null);
                      setMode('camera');
                    }}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    Tirar Outra
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleConfirm}
                  className="min-h-[48px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors shadow-sm whitespace-nowrap shrink-0"
                >
                  <Check className="w-4 h-4" />
                  Usar Esta Foto
                </button>
              </div>
            </>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>
    </div>
  );
}
