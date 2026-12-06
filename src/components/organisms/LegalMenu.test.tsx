import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { LegalMenu } from "./LegalMenu";

const trigger = () => screen.getByRole("button", { name: "Información legal" });
const terms = () => screen.queryByRole("link", { name: "Términos y condiciones" });

describe("LegalMenu", () => {
  test("al hacer clic muestra los enlaces a términos y privacidad", async () => {
    const user = userEvent.setup();
    render(<LegalMenu />);
    expect(terms()).not.toBeInTheDocument();

    await user.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(terms()).toHaveAttribute("href", "/terminos");
    expect(screen.getByRole("link", { name: "Política de privacidad" })).toHaveAttribute("href", "/privacidad");
  });

  test("se cierra con Escape, con un clic afuera y al elegir un enlace", async () => {
    const user = userEvent.setup();
    render(
      <>
        <LegalMenu />
        <p>Afuera</p>
      </>,
    );

    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(terms()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();

    await user.click(trigger());
    await user.click(screen.getByText("Afuera"));
    expect(terms()).not.toBeInTheDocument();

    await user.click(trigger());
    await user.click(terms()!);
    expect(terms()).not.toBeInTheDocument();
  });
});
