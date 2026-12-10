import { Languages } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { type Language } from '@/types';

interface LanguageSwitcherProps {
  language: Language;
  onChange: (language: Language) => void;
}

const OPTIONS: { code: Language; label: string }[] = [
  { code: 'en', label: '🇺🇸 English' },
  { code: 'es', label: '🇪🇸 Español' },
];

/**
 * Two-option language menu. A plain disclosure keeps the popup and focus-management
 * libraries out of the initial bundle (PERF-04).
 */
export default function LanguageSwitcher({
  language,
  onChange,
}: LanguageSwitcherProps): React.ReactElement {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      rootRef.current?.querySelector('button')?.focus();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <Button variant="ghost" size="icon" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Languages className="w-5 h-5" aria-hidden="true" />
        <span className="sr-only">Change language</span>
      </Button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 min-w-32 rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          {OPTIONS.map((option) => (
            <button
              key={option.code}
              type="button"
              aria-pressed={language === option.code}
              className={`block w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:bg-accent ${
                language === option.code ? 'bg-accent' : ''
              }`}
              onClick={() => {
                onChange(option.code);
                setOpen(false);
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
