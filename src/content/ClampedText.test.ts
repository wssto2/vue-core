import { fireEvent, render, screen } from "@testing-library/vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextTick } from "vue";
import { createTestI18n } from "../testing/i18n";
import ClampedText from "./ClampedText.vue";

const global = { plugins: [createTestI18n()], stubs: { transition: false } };
const settle = async () => {
  await nextTick();
  await nextTick();
  await nextTick();
};

// happy-dom does no layout: the test says whether the text is cut off by the heights it reports.
let cutOff = false;
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(() => (cutOff ? 60 : 30));
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(30);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const TEXT = "Dobar dan,\nzanima nas vozilo za našu flotu.";

describe("ClampedText", () => {
  it("shows a text that fits as it is, with no link", async () => {
    cutOff = false;
    render(ClampedText, { props: { text: "Short" }, global });
    await settle();
    expect(screen.getByText("Short")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("clamps to the lines asked for (two by default)", () => {
    cutOff = false;
    const { rerender } = render(ClampedText, { props: { text: "x" }, global });
    const preview = () => document.querySelector<HTMLElement>("[data-test='clamped-text-preview']")!;
    expect(preview().getAttribute("style")).toContain("--lines: 2");
    return rerender({ text: "x", lines: 3 }).then(() => expect(preview().getAttribute("style")).toContain("--lines: 3"));
  });

  it("offers the whole text in a named popover, with the heading, only when it is cut off", async () => {
    cutOff = true;
    render(ClampedText, { props: { text: TEXT, preview: `„${TEXT}”` }, slots: { heading: "Centar Sarajevo" }, global });
    await settle();
    expect(document.querySelector("[data-test='clamped-text-preview']")!.textContent).toBe(`„${TEXT}”`);
    await fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    await settle();
    const dialog = screen.getByRole("dialog", { name: "Full text" });
    expect(dialog.textContent).toContain("Centar Sarajevo");
    expect(dialog.querySelector("[data-test='clamped-text-full']")!.textContent).toBe(TEXT);
  });

  it("measures again when the text changes", async () => {
    cutOff = false;
    const view = render(ClampedText, { props: { text: "Short" }, global });
    await settle();
    expect(screen.queryByRole("button")).toBeNull();
    cutOff = true;
    await view.rerender({ text: "A much longer text" });
    await settle();
    expect(screen.getByRole("button", { name: "Show all" })).toBeTruthy();
  });

  it("closes on Escape and gives the focus back to the link", async () => {
    cutOff = true;
    render(ClampedText, { props: { text: TEXT }, global });
    await settle();
    const link = screen.getByRole("button", { name: "Show all" });
    link.focus();
    await fireEvent.click(link);
    await settle();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await vi.waitFor(() => expect(document.activeElement).toBe(link));
  });

  it("linkOnly shows just the link, named by the caller", async () => {
    render(ClampedText, { props: { text: TEXT, linkOnly: true, more: "Message", label: "Message from Centar" }, global });
    await settle();
    expect(document.querySelector("[data-test='clamped-text-preview']")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Message" }));
    await settle();
    expect(screen.getByRole("dialog", { name: "Message from Centar" }).textContent).toContain("zanima nas vozilo");
  });
});
