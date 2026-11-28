import { useState } from 'react';
import type { AidCatalogItem } from '../data/catalog';

const OFFICIAL_LOGO_URL = '/assets/aistudio/file_00000000dc5071f58b558f9bdbc485f5_942780d2.png';

interface Equipment3DIconProps {
  item: AidCatalogItem;
  className?: string;
  rotate3d?: boolean;
  staggerIndex?: number;
}

function Crutches3DSvg() {
  return (
    <svg
      viewBox="0 0 320 320"
      className="w-full h-full drop-shadow-[0_18px_22px_rgba(0,0,0,0.2)]"
      role="img"
      aria-label="Ilustração 3D de par de muletas ortopédicas"
    >
      <defs>
        <radialGradient id="pedestalCrutch" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#D4D4D8" />
        </radialGradient>
        <linearGradient id="aluTube" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#71717A" />
          <stop offset="35%" stopColor="#F4F4F5" />
          <stop offset="70%" stopColor="#D4D4D8" />
          <stop offset="100%" stopColor="#3F3F46" />
        </linearGradient>
        <linearGradient id="redGrip" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#7F1D1D" />
        </linearGradient>
        <linearGradient id="rubberTip" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#27272A" />
          <stop offset="50%" stopColor="#18181B" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
      </defs>

      <ellipse cx="160" cy="268" rx="108" ry="22" fill="url(#pedestalCrutch)" />
      <ellipse cx="132" cy="266" rx="26" ry="6" fill="rgba(0,0,0,0.2)" />
      <ellipse cx="192" cy="266" rx="26" ry="6" fill="rgba(0,0,0,0.2)" />

      <g transform="translate(36, 4) rotate(6 160 160)">
        <path d="M142 52 C142 40, 174 40, 174 52 L170 84 L146 84 Z" fill="url(#redGrip)" />
        <rect x="148" y="80" width="8" height="174" rx="4" fill="url(#aluTube)" />
        <rect x="160" y="80" width="8" height="174" rx="4" fill="url(#aluTube)" />
        <rect x="145" y="138" width="26" height="11" rx="5.5" fill="url(#redGrip)" />
        <path d="M149 250 L167 250 L170 264 L146 264 Z" fill="url(#rubberTip)" />
      </g>

      <g transform="translate(-28, -2) rotate(-5 150 160)">
        <path
          d="M126 56 C126 38, 168 38, 168 56 L168 74 C168 82, 160 85, 154 85 L154 66 C154 58, 140 58, 140 66 L140 85 C134 85, 126 82, 126 74 Z"
          fill="url(#redGrip)"
        />
        <rect x="141" y="76" width="12" height="62" rx="5" fill="url(#aluTube)" />
        <rect x="112" y="132" width="44" height="14" rx="7" fill="url(#redGrip)" />
        <rect x="116" y="135" width="32" height="3.5" rx="1.75" fill="rgba(255,255,255,0.3)" />
        <rect x="142" y="144" width="10" height="114" rx="4" fill="url(#aluTube)" />
        <circle cx="147" cy="170" r="1.8" fill="#18181B" />
        <circle cx="147" cy="184" r="1.8" fill="#18181B" />
        <circle cx="147" cy="198" r="1.8" fill="#18181B" />
        <circle cx="147" cy="212" r="1.8" fill="#18181B" />
        <rect x="140" y="194" width="14" height="8" rx="2" fill="#DC2626" />
        <path d="M139 254 L155 254 L160 270 L134 270 Z" fill="url(#rubberTip)" />
        <ellipse cx="147" cy="270" rx="13" ry="3.5" fill="#09090B" />
      </g>
    </svg>
  );
}

function Diapers3DSvg() {
  return (
    <svg
      viewBox="0 0 320 320"
      className="w-full h-full drop-shadow-[0_18px_22px_rgba(0,0,0,0.18)]"
      role="img"
      aria-label="Ilustração 3D de pacote de fraldas geriátricas"
    >
      <defs>
        <radialGradient id="pedestalDiaper" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#D4D4D8" />
        </radialGradient>
        <linearGradient id="packFront" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F4F4F5" />
          <stop offset="100%" stopColor="#E4E4E7" />
        </linearGradient>
        <linearGradient id="packSide" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D4D4D8" />
          <stop offset="100%" stopColor="#A1A1AA" />
        </linearGradient>
        <linearGradient id="blackBand" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#09090B" />
          <stop offset="100%" stopColor="#27272A" />
        </linearGradient>
      </defs>

      <ellipse cx="160" cy="268" rx="112" ry="22" fill="url(#pedestalDiaper)" />
      <ellipse cx="158" cy="256" rx="84" ry="12" fill="rgba(0,0,0,0.18)" />

      <g transform="translate(0, 4)">
        <polygon points="82,92 178,66 244,94 148,122" fill="#FAFAFA" stroke="#E4E4E7" strokeWidth="1" />
        <path d="M138 86 Q162 78 184 88" fill="none" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" />
        <polygon points="148,122 244,94 244,230 148,258" fill="url(#packSide)" />
        <line x1="164" y1="138" x2="164" y2="236" stroke="#52525B" strokeOpacity="0.35" strokeWidth="2" />
        <line x1="184" y1="132" x2="184" y2="230" stroke="#52525B" strokeOpacity="0.35" strokeWidth="2" />
        <line x1="204" y1="126" x2="204" y2="224" stroke="#52525B" strokeOpacity="0.35" strokeWidth="2" />
        <line x1="224" y1="120" x2="224" y2="218" stroke="#52525B" strokeOpacity="0.35" strokeWidth="2" />
        <polygon points="82,92 148,122 148,258 82,226" fill="url(#packFront)" />
        <polygon points="82,92 148,122 148,154 82,124" fill="url(#blackBand)" />
        <path
          d="M115 170 C115 164, 106 162, 106 169 C106 175, 115 182, 115 182 C115 182, 124 175, 124 169 C124 162, 115 164, 115 170 Z"
          fill="#DC2626"
        />
        <rect x="96" y="196" width="38" height="16" rx="4" transform="skewY(23)" fill="#FFFFFF" stroke="#09090B" strokeWidth="1.2" />
      </g>

      <g transform="translate(154, 178)">
        <path
          d="M10 18 C10 8, 72 8, 72 18 L76 58 C76 68, 56 78, 41 78 C26 78, 6 68, 6 58 Z"
          fill="#FFFFFF"
          stroke="#D4D4D8"
          strokeWidth="1.5"
        />
        <path d="M14 26 Q41 34 68 26" fill="none" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />
        <rect x="6" y="20" width="14" height="8" rx="3" fill="#09090B" />
        <rect x="62" y="20" width="14" height="8" rx="3" fill="#09090B" />
      </g>
    </svg>
  );
}

function Medications3DSvg() {
  return (
    <svg
      viewBox="0 0 320 320"
      className="w-full h-full drop-shadow-[0_18px_22px_rgba(0,0,0,0.18)]"
      role="img"
      aria-label="Ilustração 3D de frascos e caixas de medicações"
    >
      <defs>
        <radialGradient id="pedestalMed" cx="50%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#D4D4D8" />
        </radialGradient>
        <linearGradient id="amberBottle" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#18181B" />
          <stop offset="35%" stopColor="#3F3F46" />
          <stop offset="70%" stopColor="#27272A" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id="whiteCap" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#E4E4E7" />
          <stop offset="40%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D4D4D8" />
        </linearGradient>
        <linearGradient id="medBoxFront" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F4F4F5" />
        </linearGradient>
        <linearGradient id="medBoxSide" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#E4E4E7" />
          <stop offset="100%" stopColor="#D4D4D8" />
        </linearGradient>
        <linearGradient id="capsuleRed" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
      </defs>

      <ellipse cx="160" cy="268" rx="112" ry="22" fill="url(#pedestalMed)" />
      <ellipse cx="154" cy="256" rx="80" ry="12" fill="rgba(0,0,0,0.18)" />

      <g>
        <polygon points="74,116 146,94 196,114 124,138" fill="#FFFFFF" stroke="#E4E4E7" strokeWidth="1" />
        <polygon points="74,116 124,138 124,244 74,220" fill="url(#medBoxFront)" />
        <polygon points="124,138 196,114 196,220 124,244" fill="url(#medBoxSide)" />
        <path
          d="M95 162 H103 V154 H111 V162 H119 V170 H111 V178 H103 V170 H95 Z"
          fill="#DC2626"
          transform="skewY(21) translate(0, -34)"
        />
        <polygon points="74,200 124,224 124,244 74,220" fill="#09090B" />
      </g>

      <g transform="translate(26, 12)">
        <rect x="132" y="102" width="76" height="134" rx="14" fill="url(#amberBottle)" />
        <rect x="142" y="112" width="10" height="114" rx="5" fill="rgba(255,255,255,0.18)" />
        <rect x="136" y="136" width="68" height="72" rx="4" fill="#FFFFFF" />
        <rect x="136" y="136" width="68" height="14" fill="#DC2626" />
        <rect x="146" y="160" width="48" height="5" rx="2.5" fill="#D4D4D8" />
        <rect x="146" y="172" width="36" height="5" rx="2.5" fill="#D4D4D8" />
        <rect x="146" y="188" width="28" height="6" rx="3" fill="#09090B" />
        <rect x="146" y="88" width="48" height="18" rx="4" fill="#3F3F46" />
        <rect x="138" y="64" width="64" height="28" rx="6" fill="url(#whiteCap)" />
        <line x1="146" y1="68" x2="146" y2="88" stroke="#D4D4D8" strokeWidth="2" />
        <line x1="158" y1="68" x2="158" y2="88" stroke="#D4D4D8" strokeWidth="2" />
        <line x1="170" y1="68" x2="170" y2="88" stroke="#D4D4D8" strokeWidth="2" />
        <line x1="182" y1="68" x2="182" y2="88" stroke="#D4D4D8" strokeWidth="2" />
        <line x1="194" y1="68" x2="194" y2="88" stroke="#D4D4D8" strokeWidth="2" />
      </g>

      <g transform="translate(88, 224) rotate(-18)">
        <rect x="0" y="0" width="44" height="20" rx="10" fill="#FFFFFF" stroke="#E4E4E7" />
        <path d="M22 0 H34 A10 10 0 0 1 34 20 H22 Z" fill="url(#capsuleRed)" />
        <ellipse cx="14" cy="6" rx="7" ry="2.5" fill="rgba(255,255,255,0.7)" />
      </g>
      <g transform="translate(132, 236) rotate(14)">
        <rect x="0" y="0" width="42" height="19" rx="9.5" fill="#FFFFFF" stroke="#E4E4E7" />
        <path d="M21 0 H32.5 A9.5 9.5 0 0 1 32.5 19 H21 Z" fill="#09090B" />
        <ellipse cx="13" cy="5.5" rx="6" ry="2" fill="rgba(255,255,255,0.6)" />
      </g>
    </svg>
  );
}

function FrontVisual({ item }: { item: AidCatalogItem }) {
  const [imgError, setImgError] = useState(false);

  if (item.imageUrl && !imgError) {
    return (
      <img
        src={item.imageUrl}
        alt={`Ícone 3D em estúdio: ${item.title}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center p-3">
      {item.svgKind === 'muletas' && <Crutches3DSvg />}
      {item.svgKind === 'fraldas' && <Diapers3DSvg />}
      {item.svgKind === 'medicacoes' && <Medications3DSvg />}
      {!item.svgKind && (
        <div className="flex flex-col items-center justify-center text-center p-4">
          <span className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {item.title}
          </span>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Assistência Projeto Amor no Coração
          </span>
        </div>
      )}
    </div>
  );
}

export function Equipment3DIcon({
  item,
  className = '',
  rotate3d = true,
  staggerIndex = 0,
}: Equipment3DIconProps) {
  if (!rotate3d) {
    return (
      <div
        className={`studio-pedestal relative overflow-hidden flex items-center justify-center ${className}`}
      >
        <FrontVisual item={item} />
      </div>
    );
  }

  const animationDelay = `${(staggerIndex % 5) * -1.8}s`;

  return (
    <div className={`scene-3d studio-pedestal relative overflow-hidden p-3 ${className}`}>
      <div
        className="card-3d-spin relative w-full h-full rounded-2xl shadow-[0_14px_30px_rgba(0,0,0,0.14)]"
        style={{ animationDelay }}
      >
        {/* Front 3D Studio Face */}
        <div className="face-3d absolute inset-0 rounded-2xl overflow-hidden bg-white dark:bg-zinc-900 border-2 border-zinc-900/10 dark:border-zinc-700 flex items-center justify-center">
          <FrontVisual item={item} />
        </div>

        {/* Back 3D Institutional Medallion Face */}
        <div className="face-3d-back absolute inset-0 rounded-2xl overflow-hidden bg-zinc-950 text-white border-2 border-red-600 flex flex-col items-center justify-center p-4 text-center">
          <img
            src={OFFICIAL_LOGO_URL}
            alt="Logo PANC"
            className="w-20 h-20 rounded-full object-cover border-2 border-red-600 bg-white mb-3 shadow-md"
          />
          <span className="text-[11px] font-semibold uppercase tracking-widest text-red-500">
            Projeto Amor no Coração
          </span>
          <span className="font-display text-base font-semibold text-white mt-1 leading-tight">
            {item.title}
          </span>
          <span className="text-[11px] text-zinc-400 mt-1.5">Assistência Gratuita</span>
        </div>
      </div>
    </div>
  );
}
