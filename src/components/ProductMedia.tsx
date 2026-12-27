import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductMediaProps {
  imageUrl?: string;
  illustrationKey?: string;
  alt: string;
  className?: string;
}

function MinimalStudioIllustration({ kind }: { kind: string }) {
  if (kind === 'lamp') {
    return (
      <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id="lampGlow" cx="58%" cy="46%" r="34%">
            <stop offset="0%" stopColor="#FF6B00" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FF6B00" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="240" fill="#ECEAE5" />
        <ellipse cx="186" cy="128" rx="95" ry="74" fill="url(#lampGlow)" />
        <rect x="86" y="188" width="96" height="10" rx="5" fill="#1E293B" />
        <line x1="120" y1="188" x2="104" y2="112" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
        <line x1="104" y1="112" x2="176" y2="72" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
        <circle cx="104" cy="112" r="7" fill="#FF6B00" />
        <circle cx="176" cy="72" r="6" fill="#475569" />
        <path d="M162 72 L212 72 L228 104 L156 104 Z" fill="#111827" />
        <line x1="164" y1="106" x2="220" y2="106" stroke="#FED7AA" strokeWidth="3" strokeLinecap="round" />
        <rect x="0" y="198" width="320" height="42" fill="#E2DFD9" />
      </svg>
    );
  }
  if (kind === 'wallet') {
    return (
      <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="240" fill="#ECEAE5" />
        <rect x="0" y="186" width="320" height="54" fill="#E2DFD9" />
        <ellipse cx="164" cy="186" rx="88" ry="10" fill="#CBD5E1" opacity="0.7" />
        <rect x="88" y="64" width="144" height="114" rx="14" fill="#2B1C14" />
        <rect x="96" y="72" width="128" height="98" rx="10" fill="none" stroke="#6D4C3D" strokeWidth="1.5" strokeDasharray="5 4" />
        <rect x="116" y="54" width="88" height="28" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="128" y="62" width="38" height="5" rx="2.5" fill="#FF6B00" />
        <path d="M88 112 L232 112 L232 146 L88 146 Z" fill="#3C271C" opacity="0.88" />
        <circle cx="206" cy="129" r="5" fill="#D4A373" />
      </svg>
    );
  }
  if (kind === 'speaker') {
    return (
      <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="240" fill="#ECEAE5" />
        <rect x="0" y="186" width="320" height="54" fill="#E2DFD9" />
        <ellipse cx="160" cy="186" rx="76" ry="9" fill="#94A3B8" opacity="0.45" />
        <rect x="108" y="58" width="104" height="126" rx="22" fill="#27272A" />
        <rect x="116" y="66" width="88" height="110" rx="16" fill="#3F3F46" />
        <circle cx="160" cy="110" r="24" fill="#18181B" />
        <circle cx="160" cy="110" r="10" fill="#27272A" stroke="#52525B" strokeWidth="1.5" />
        <circle cx="160" cy="154" r="10" fill="#18181B" />
        <circle cx="160" cy="78" r="3.5" fill="#FF6B00" />
        <rect x="136" y="52" width="48" height="6" rx="3" fill="#52525B" />
      </svg>
    );
  }
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#ECEAE5] text-slate-400">
      <Package className="w-10 h-10 stroke-[1.5]" />
    </div>
  );
}

export function ProductMedia({ imageUrl, illustrationKey, alt, className = '' }: ProductMediaProps) {
  const [failed, setFailed] = useState(false);

  if (imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div className={`w-full h-full bg-[#ECEAE5] overflow-hidden ${className}`}>
      <MinimalStudioIllustration kind={illustrationKey || 'box'} />
    </div>
  );
}
