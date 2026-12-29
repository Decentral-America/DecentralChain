/**
 * Global Keyboard Shortcuts Component
 * Implements app-wide keyboard navigation for power users
 *
 * Shortcuts:
 * - Ctrl + K: Navigate to DEX
 * - Ctrl + W: Navigate to Wallet
 * - Ctrl + ,: Navigate to Settings
 * - Escape: Close active modal/dropdown
 *
 * Browser shortcuts (find, print, save, new tab, address bar) are left to the browser.
 */

import { useNavigate } from 'react-router';
import { useAuth } from '@/contexts';
import { useHotkey, useKeyboardShortcuts } from '@/hooks';

interface GlobalKeyboardShortcutsProps {
  /**
   * Optional callback when shortcuts are triggered
   */
  onShortcutTriggered?: (shortcut: string) => void;
}

/**
 * GlobalKeyboardShortcuts Component
 *
 * Provides application-wide keyboard shortcuts for navigation and actions
 * Only active when user is authenticated and not in input fields
 *
 * @example
 * ```tsx
 * function App() {
 *   return (
 *     <>
 *       <GlobalKeyboardShortcuts />
 *       <RouterProvider router={router} />
 *     </>
 *   );
 * }
 * ```
 */
export function GlobalKeyboardShortcuts({ onShortcutTriggered }: GlobalKeyboardShortcutsProps) {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Only enable shortcuts when user is authenticated
  const isEnabled = !!user;

  // Navigation shortcuts
  useKeyboardShortcuts(
    {
      // Alternative settings shortcut (Mac standard)
      'ctrl+,': () => {
        void navigate('/desktop/settings');
        onShortcutTriggered?.('Navigate to Settings');
      },

      // Primary navigation
      'ctrl+k': () => {
        void navigate('/desktop/dex');
        onShortcutTriggered?.('Navigate to DEX');
      },

      'ctrl+w': () => {
        void navigate('/desktop/wallet');
        onShortcutTriggered?.('Navigate to Wallet');
      },
    },
    {
      allowInInputs: false,
      enabled: isEnabled,
      preventDefault: true,
    },
  );

  // Escape key to close modals/dropdowns
  useHotkey(
    'Escape',
    () => {
      // Close any open modals (trigger click on modal overlay)
      const modalOverlay = document.querySelector('[data-modal-overlay]');
      if (modalOverlay) {
        (modalOverlay as HTMLElement).click();
        onShortcutTriggered?.('Close Modal');
        return;
      }

      // Close any open dropdowns
      const openDropdown = document.querySelector('[aria-expanded="true"]');
      if (openDropdown) {
        (openDropdown as HTMLElement).click();
        onShortcutTriggered?.('Close Dropdown');
      }
    },
    {
      allowInInputs: false,
      enabled: isEnabled,
      preventDefault: false, // Allow escape to work in inputs too
    },
  );

  return null; // This is a logic-only component
}
