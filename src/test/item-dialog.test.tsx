import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ItemDialog } from "@/components/ItemDialog";
import { StoreProvider, useStore } from "@/hooks/use-store";

function ItemNames() {
  const { data } = useStore();
  return (
    <ul>
      {data.items.map((item) => (
        <li key={item.id}>
          {item.name}:{item.id}
        </li>
      ))}
    </ul>
  );
}

describe("ajout d’habitude", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("crée une habitude lorsque crypto.randomUUID n’est pas disponible", async () => {
    vi.stubGlobal("crypto", {
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(1);
        return bytes;
      },
    } as Crypto);

    render(
      <StoreProvider>
        <ItemDialog open onOpenChange={() => {}} item={null} initialName="" />
        <ItemNames />
      </StoreProvider>,
    );

    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Lire" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    expect(await screen.findByText(/^Lire:/)).toHaveTextContent(
      /^Lire:[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i,
    );
  });
});

describe("barre d’écriture", () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it("prévient la page après un ajout, pour vider le texte tapé", () => {
    const onAdded = vi.fn();
    render(
      <StoreProvider>
        <ItemDialog open onOpenChange={() => {}} item={null} initialName="Lire" onAdded={onAdded} />
      </StoreProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    expect(onAdded).toHaveBeenCalledTimes(1);
  });
});
