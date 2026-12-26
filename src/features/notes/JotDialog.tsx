// Jot it down from tabs that do not show the box: N opens this small dialog.
import { Dialog } from '../../ui/components/Dialog';
import { JotBox } from './JotBox';

export function JotDialog({ open, onClose }: { open: boolean; onClose(): void }) {
  return (
    <Dialog open={open} title="Jot it down" onClose={onClose}>
      <JotBox autoFocus onSaved={onClose} />
    </Dialog>
  );
}
