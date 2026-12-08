import type { ReactNode } from "react";

/**
 * A button for a write that never claims a result before the server confirms
 * it: it reads "Saving…" and is disabled while the write is pending, and a
 * failed or lost write says it was not confirmed rather than that it failed,
 * because a lost response may have saved.
 */
export function PendingButton({
  pending,
  failed,
  onClick,
  children,
  pendingLabel = "Saving…",
}: {
  pending: boolean;
  failed?: boolean;
  onClick: () => void;
  children: ReactNode;
  pendingLabel?: string;
}) {
  return (
    <span>
      <button type="button" onClick={onClick} disabled={pending} aria-busy={pending}>
        {pending ? pendingLabel : children}
      </button>
      {failed && !pending && (
        <output className="ml-2 text-sm">
          Not confirmed. Check the latest before trying again.
        </output>
      )}
    </span>
  );
}
