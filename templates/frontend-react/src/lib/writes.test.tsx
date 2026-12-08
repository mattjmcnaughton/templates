import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { PendingButton } from "@/components/PendingButton";
import { apiFetch, apiWrite } from "@/lib/api";
import { useConfirmedWrite } from "@/lib/writes";
import { recordRequests } from "../../tests/requests";

type Item = { id: number; done: boolean };

afterEach(() => {
  vi.unstubAllGlobals();
});

function Items() {
  const items = useQuery({ queryKey: ["items"], queryFn: () => apiFetch<Item[]>("/api/items") });
  const finish = useConfirmedWrite<Item, number, Item[]>({
    write: (id) => apiWrite(`/api/items/${id}/done`, { method: "POST" }),
    queryKey: ["items"],
    apply: (list, reply) => list?.map((item) => (item.id === reply.id ? reply : item)),
  });
  return (
    <div>
      <p>{items.data?.[0]?.done ? "Done" : "Open"}</p>
      <PendingButton
        pending={finish.isPending}
        failed={finish.isError}
        onClick={() => finish.mutate(1)}
      >
        Finish
      </PendingButton>
    </div>
  );
}

function renderItems() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Items />
    </QueryClientProvider>,
  );
}

it("shows pending, then only the server's result, re-reading one query", async () => {
  let release: (response: Response) => void = () => {};
  let done = false;
  const requests = recordRequests((request) => {
    if (request.line === "GET /api/items") return Response.json([{ id: 1, done }]);
    return new Promise((resolve) => {
      release = resolve;
    });
  });
  renderItems();
  await screen.findByText("Open");

  fireEvent.click(screen.getByRole("button", { name: "Finish" }));
  // Pending: the button says so, and the item is not claimed done.
  expect(await screen.findByRole("button", { name: "Saving…" })).toBeDisabled();
  expect(screen.getByText("Open")).toBeInTheDocument();

  done = true;
  await act(async () => release(Response.json({ id: 1, done: true })));
  await screen.findByText("Done");
  await waitFor(() =>
    expect(requests.map((r) => r.line)).toEqual([
      "GET /api/items",
      "POST /api/items/1/done",
      "GET /api/items",
    ]),
  );
});

it("says a lost write was not confirmed and shows what the server has", async () => {
  recordRequests((request) =>
    request.line === "GET /api/items"
      ? Response.json([{ id: 1, done: false }])
      : new Response(null, { status: 502 }),
  );
  renderItems();
  await screen.findByText("Open");
  fireEvent.click(screen.getByRole("button", { name: "Finish" }));
  expect(await screen.findByText(/Not confirmed/)).toBeInTheDocument();
  expect(screen.getByText("Open")).toBeInTheDocument();
});
