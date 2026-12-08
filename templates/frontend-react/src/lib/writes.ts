import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * A write that shows only what the server confirmed.
 *
 * While it is pending, the cached data stays as it was: show a pending state
 * ("Saving…", a disabled control) instead of the result. On success it applies
 * the server's reply to the one query it changed and re-reads only that query,
 * never every query on the screen. On failure, including a lost response that
 * may have saved, it re-reads that query so the screen shows what is true.
 */
export function useConfirmedWrite<TReply, TVariables, TData>({
  write,
  queryKey,
  apply,
}: {
  write: (variables: TVariables) => Promise<TReply>;
  /** The one query this write changes. */
  queryKey: QueryKey;
  /** Fold the server's reply into that query's cached data. */
  apply: (current: TData | undefined, reply: TReply) => TData | undefined;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: write,
    onSuccess: (reply) => {
      queryClient.setQueryData<TData>(queryKey, (current) => apply(current, reply));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey, exact: true }),
  });
}
