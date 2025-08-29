/**
 * Component to display keyboard shortcuts help
 */

import React from 'react';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
  description: string;
}

interface KeyboardShortcutsHelpProps {
  shortcuts: KeyboardShortcut[];
}

export function KeyboardShortcutsHelp({ shortcuts }: KeyboardShortcutsHelpProps) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-sm">Keyboard Shortcuts</h3>
      <div className="space-y-1">
        {shortcuts.map((shortcut, index) => (
          <div key={index} className="flex justify-between items-center text-xs">
            <span className="text-muted-foreground">{shortcut.description}</span>
            <div className="flex gap-1">
              {shortcut.ctrlKey && <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Ctrl</kbd>}
              {shortcut.altKey && <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Alt</kbd>}
              {shortcut.shiftKey && <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Shift</kbd>}
              {shortcut.metaKey && <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Cmd</kbd>}
              <kbd className="px-1 py-0.5 bg-muted rounded text-xs">{shortcut.key}</kbd>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}