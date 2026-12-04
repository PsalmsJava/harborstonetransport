import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { motion } from 'framer-motion';

interface BrandCodeChipProps {
  code: string;
  label?: string;
  dark?: boolean;
}

export function BrandCodeChip({ code, label, dark = false }: BrandCodeChipProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={handleCopy}
      title="Copy HarborStone ID"
      className={`group inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold tracking-wide transition ${
        dark
          ? 'border-slate-700/80 bg-slate-900/90 text-sky-300 hover:border-sky-500/60 hover:bg-slate-800'
          : 'border-slate-200 bg-white text-harbor-900 shadow-sm hover:border-sky-400 hover:bg-sky-50/40'
      }`}
    >
      {label && (
        <span className={dark ? 'text-slate-400 font-sans font-medium' : 'text-slate-500 font-sans font-medium'}>
          {label}
        </span>
      )}
      <span>{code}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5 opacity-50 transition group-hover:opacity-100" />
      )}
    </motion.button>
  );
}
