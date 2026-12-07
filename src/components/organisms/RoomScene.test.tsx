import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { use } from "react";
import { ShelfView } from "./Bookshelf";
import { ovalBesideBoard, RoomScene } from "./RoomScene";

// El mercado se prueba aparte: aquí solo importa que se abra con el cuadro elegido.
vi.mock("@/components/organisms/PaintingMarket", () => ({
  PaintingMarket: ({ frame }: { frame: string | null }) => (frame ? <p>mercado abierto en {frame}</p> : null),
}));
vi.mock("@/components/organisms/BookCreator", () => ({
  BookCreator: ({ book }: { book: object | null }) => (book ? <p>creando un libro</p> : null),
}));

function setup() {
  render(
    <RoomScene>
      <p>estantería</p>
    </RoomScene>,
  );
  const scene = screen.getByRole("region", { name: /Tu habitación/ });
  const strip = scene.firstElementChild as HTMLElement;
  const slide = () => strip.style.getPropertyValue("--slide");
  return { scene, strip, slide };
}

describe("RoomScene", () => {
  test("muestra primero la estantería, en el panel del medio", () => {
    const { strip, slide } = setup();
    expect(strip.children).toHaveLength(3);
    expect(strip.children[1]).toHaveTextContent("estantería");
    expect(slide()).toBe("1");
  });

  test("un gesto pasa un panel completo de golpe; uno corto no hace nada", () => {
    const { strip, slide } = setup();
    fireEvent.pointerDown(strip, { clientX: 200 });
    fireEvent.pointerUp(strip, { clientX: 190 });
    expect(slide()).toBe("1");

    // Deslizar hacia la derecha muestra la bolsa (a la izquierda).
    fireEvent.pointerDown(strip, { clientX: 100 });
    fireEvent.pointerUp(strip, { clientX: 220 });
    expect(slide()).toBe("0");

    // Deslizar dos veces hacia la izquierda pasa por la estantería y llega a la mesa, sin pasarse.
    for (let i = 0; i < 3; i++) {
      fireEvent.pointerDown(strip, { clientX: 220 });
      fireEvent.pointerUp(strip, { clientX: 100 });
    }
    expect(slide()).toBe("2");
  });

  test("con mouse hay flechas que llevan a la bolsa, a la mesa y de vuelta", async () => {
    const user = userEvent.setup();
    const { slide } = setup();
    await user.click(screen.getByRole("button", { name: "Ver la bolsa" }));
    expect(slide()).toBe("0");
    expect(screen.queryByRole("button", { name: "Ver la bolsa" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ver la estantería" }));
    await user.click(screen.getByRole("button", { name: "Ver la mesa" }));
    expect(slide()).toBe("2");
  });

  test("con teclado se pasa de panel con las flechas", () => {
    const { scene, slide } = setup();
    fireEvent.keyDown(scene, { key: "ArrowRight" });
    expect(slide()).toBe("2");
    fireEvent.keyDown(scene, { key: "ArrowLeft" });
    fireEvent.keyDown(scene, { key: "ArrowLeft" });
    expect(slide()).toBe("0");
  });
});

describe("RoomScene: cuadros", () => {
  test("hacer clic en un cuadro abre el mercado en ese cuadro", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Elegir la imagen del cuadro redondo" }));
    expect(screen.getByText("mercado abierto en round")).toBeInTheDocument();
  });

  test("un deslizamiento que empieza en un cuadro cambia de panel pero no abre el mercado", () => {
    const { slide } = setup();
    const frame = screen.getByRole("button", { name: "Elegir la imagen del cuadro ovalado" });
    fireEvent.pointerDown(frame, { clientX: 100 });
    fireEvent.pointerUp(frame, { clientX: 220 });
    fireEvent.click(frame);
    expect(slide()).toBe("0");
    expect(screen.queryByText(/mercado abierto/)).not.toBeInTheDocument();
  });
});

describe("RoomScene: bolsa", () => {
  test("hacer clic en la bolsa saca un libro y abre su creación", async () => {
    setup();
    expect(screen.queryByText("creando un libro")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Agregar un libro" }));
    expect(await screen.findByText("creando un libro")).toBeInTheDocument();
  });

  test("la pizarra, detrás de la bolsa, pasa al frente con un clic y cambia el orden y el género que ve la estantería", async () => {
    function View() {
      const { sort, genre } = use(ShelfView);
      return <p>vista: {`${sort} ${genre ?? "todos"}`}</p>;
    }
    render(
      <RoomScene genres={["Novela", "Poesía"]}>
        <View />
      </RoomScene>,
    );
    expect(screen.getByText("vista: custom todos")).toBeInTheDocument();
    const user = userEvent.setup();
    // Atrás no se usa; la bolsa sí.
    const board = screen.getByRole("group", { name: "Ordenado por", hidden: true }).parentElement!.parentElement!;
    expect(board).toHaveAttribute("inert");
    const bag = () => screen.getByRole("button", { name: "Agregar un libro", hidden: true }).parentElement!;
    expect(bag()).not.toHaveAttribute("inert");

    await user.click(screen.getByRole("button", { name: "Mostrar la pizarra para ordenar y filtrar la estantería" }));
    expect(board).not.toHaveAttribute("inert");
    expect(bag()).toHaveAttribute("inert");
    await user.click(screen.getByText("Recién actualizados"));
    await user.selectOptions(screen.getByRole("combobox", { name: "Filtrar por género" }), "Poesía");
    expect(screen.getByText("vista: updated Poesía")).toBeInTheDocument();

    // Un clic en la bolsa (atrás) la pasa al frente, sin crear un libro.
    await user.click(screen.getByRole("button", { name: "Mostrar la bolsa para agregar un libro" }));
    expect(screen.queryByText("creando un libro")).not.toBeInTheDocument();
    expect(board).toHaveAttribute("inert");
    expect(screen.getByRole("button", { name: "Mostrar la pizarra para ordenar y filtrar la estantería" })).toBeInTheDocument();
  });
});

// Medidas reales de 1920 px de ancho: columna de 270 px, caja del ovalado de 229 px, pizarra de 267 px de alto y 56 px de
// márgenes entre los cuadros.
describe("ovalBesideBoard (la pizarra cuelga solo si el ovalado no queda más chico que ella)", () => {
  const at1920 = { columnWidth: 270, ovalWidth: 229, boardHeight: 267, chrome: 56 };

  test("con alto de sobra cuelga, y el ovalado mide al menos lo mismo que la pizarra en ancho y alto", () => {
    const ovalHeight = ovalBesideBoard({ ...at1920, columnHeight: 1400 })!;
    // La pizarra colgada mide lo mismo que la caja del ovalado: 229 px de ancho.
    expect(ovalHeight / 1.25).toBeGreaterThanOrEqual(229);
    expect(ovalHeight).toBeGreaterThanOrEqual(267);
  });

  test("sin alto para el ovalado, el vertical, la pizarra y la bolsa, va detrás de la bolsa", () => {
    // 267 + 2 × 286.25 + 56 + 243 = 1138.5 px
    expect(ovalBesideBoard({ ...at1920, columnHeight: 1138 })).toBeNull();
    expect(ovalBesideBoard({ ...at1920, columnHeight: 1139 })).toBeCloseTo(286.25);
  });

  test("si la pizarra es más alta de lo que puede medir el ovalado en su caja, nunca cuelga", () => {
    // Caja de 188 px: el ovalado mide como mucho 235 px de alto; la pizarra, angosta, mide 290.
    expect(ovalBesideBoard({ columnWidth: 198, ovalWidth: 188, boardHeight: 290, chrome: 56, columnHeight: 5000 })).toBeNull();
  });

  test("con los cuadros ocultos (panel muy bajo) no cuelga", () => {
    expect(ovalBesideBoard({ ...at1920, ovalWidth: 0, columnHeight: 5000 })).toBeNull();
  });
});
