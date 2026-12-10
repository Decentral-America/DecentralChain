import { type LucideIcon, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { Link, useLocation } from 'react-router';
import { useLanguage } from '@/components/contexts/LanguageContext';
import { Button } from '@/components/ui/button';

export interface NavigationItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

interface MobileNavDialogProps {
  items: NavigationItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the dialog closes so focus can go back to the menu button. */
  onClosed: () => void;
}

/**
 * Fullscreen navigation overlay for viewports without the desktop tab row. Radix Dialog
 * supplies the dialog role, focus trap and Esc-to-close.
 */
export default function MobileNavDialog({
  items,
  open,
  onOpenChange,
  onClosed,
}: MobileNavDialogProps): React.ReactElement {
  const location = useLocation();
  const { t } = useLanguage();

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[60] overflow-y-auto bg-background p-4 lg:hidden"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onClosed();
          }}
        >
          <div className="flex h-10 items-center justify-between">
            <Dialog.Title className="text-lg font-bold">{t('uiMobileNavigation')}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label={t('uiClose')}>
                <X className="w-5 h-5" aria-hidden="true" />
              </Button>
            </Dialog.Close>
          </div>
          <nav aria-label={t('uiMobileNavigation')} className="mt-4 flex flex-col gap-2">
            {items.map((item) => (
              <Link
                key={item.url}
                to={item.url}
                onClick={() => onOpenChange(false)}
                aria-current={location.pathname === item.url ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-lg px-4 py-3 text-base font-medium transition-colors ${
                  location.pathname === item.url
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`}
              >
                <item.icon className="w-5 h-5" aria-hidden="true" />
                <span>{item.title}</span>
              </Link>
            ))}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
