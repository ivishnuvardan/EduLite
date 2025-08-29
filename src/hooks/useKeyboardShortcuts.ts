/**
 * Keyboard shortcuts hook for improved UX
 * Provides common shortcuts for navigation and actions
 */

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
  action: () => void;
  description: string;
}

interface UseKeyboardShortcutsOptions {
  shortcuts: KeyboardShortcut[];
  enabled?: boolean;
}

export function useKeyboardShortcuts({ shortcuts, enabled = true }: UseKeyboardShortcutsOptions) {
  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!enabled) return;

    // Don't trigger shortcuts when user is typing in inputs
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.contentEditable === 'true') {
      return;
    }

    const matchingShortcut = shortcuts.find(shortcut => {
      return (
        event.key.toLowerCase() === shortcut.key.toLowerCase() &&
        !!event.ctrlKey === !!shortcut.ctrlKey &&
        !!event.altKey === !!shortcut.altKey &&
        !!event.shiftKey === !!shortcut.shiftKey &&
        !!event.metaKey === !!shortcut.metaKey
      );
    });

    if (matchingShortcut) {
      event.preventDefault();
      matchingShortcut.action();
    }
  }, [shortcuts, enabled]);

  useEffect(() => {
    if (enabled) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [handleKeyDown, enabled]);

  return shortcuts;
}

/**
 * Common keyboard shortcuts for the application
 */
export function useCommonShortcuts() {
  const router = useRouter();

  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'k',
      ctrlKey: true,
      action: () => {
        // Focus search input if available
        const searchInput = document.querySelector('input[placeholder*="Search"], input[placeholder*="search"]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      },
      description: 'Focus search'
    },
    {
      key: 'd',
      ctrlKey: true,
      action: () => router.push('/dashboard'),
      description: 'Go to dashboard'
    },
    {
      key: 'a',
      ctrlKey: true,
      action: () => router.push('/applications'),
      description: 'Go to applications'
    },
    {
      key: 's',
      ctrlKey: true,
      action: () => router.push('/students'),
      description: 'Go to students'
    },
    {
      key: 'c',
      ctrlKey: true,
      action: () => router.push('/courses'),
      description: 'Go to courses'
    },
    {
      key: 'Escape',
      action: () => {
        // Close any open dialogs or modals
        const closeButtons = document.querySelectorAll('[data-dialog-close], [aria-label="Close"]');
        const lastCloseButton = closeButtons[closeButtons.length - 1] as HTMLButtonElement;
        if (lastCloseButton) {
          lastCloseButton.click();
        }
      },
      description: 'Close dialog/modal'
    }
  ];

  return useKeyboardShortcuts({ shortcuts });
}

/**
 * Hook for table-specific shortcuts
 */
export function useTableShortcuts(options: {
  onRefresh?: () => void;
  onSelectAll?: () => void;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'r',
      ctrlKey: true,
      action: () => options.onRefresh?.(),
      description: 'Refresh table'
    },
    {
      key: 'a',
      ctrlKey: true,
      action: () => options.onSelectAll?.(),
      description: 'Select all'
    },
    {
      key: 'Delete',
      action: () => options.onDelete?.(),
      description: 'Delete selected'
    },
    {
      key: 'Enter',
      action: () => options.onEdit?.(),
      description: 'Edit selected'
    }
  ];

  return useKeyboardShortcuts({ 
    shortcuts: shortcuts.filter(s => s.action !== undefined) 
  });
}

/**
 * Get formatted shortcut display for help text
 */
export function getShortcutDisplay(shortcut: KeyboardShortcut): string {
  const keys: string[] = [];
  if (shortcut.ctrlKey) keys.push('Ctrl');
  if (shortcut.altKey) keys.push('Alt');
  if (shortcut.shiftKey) keys.push('Shift');
  if (shortcut.metaKey) keys.push('Cmd');
  keys.push(shortcut.key);
  return keys.join(' + ');
}