import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { useT } from '@/components/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { copyToClipboard } from '@/components/utils/formatters';

interface CopyButtonProps {
  text: string;
  label?: string;
}

export default function CopyButton({ text, label }: CopyButtonProps): React.ReactElement {
  const t = useT();
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopy = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.stopPropagation();
    copyToClipboard(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-7 w-7"
      onClick={handleCopy}
      aria-label={copied ? t('uiCopied') : (label ?? t('uiCopy'))}
      // Native hover text: a tooltip library here would load on every page (PERF-04).
      title={copied ? t('uiCopied2') : (label ?? t('uiCopy'))}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
      )}
    </Button>
  );
}
