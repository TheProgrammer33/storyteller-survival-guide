// A Delete button that asks once more before it deletes, in place, with no dialog.
import { useState } from 'react';
import { Button } from './Button';

export function ConfirmDelete({ what, onDelete }: { what: string; onDelete(): void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <Button size="small" tone="quiet" onClick={() => setAsking(true)}>Delete</Button>;
  return (
    <span role="group" aria-label={`Delete ${what}?`}>
      <Button size="small" tone="danger" onClick={() => { setAsking(false); onDelete(); }}>Yes, delete {what}</Button>{' '}
      <Button size="small" tone="quiet" onClick={() => setAsking(false)}>Keep it</Button>
    </span>
  );
}
