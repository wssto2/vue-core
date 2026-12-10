import { fireEvent, screen, waitFor } from "@testing-library/vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PermissionCatalogue, PermissionMeta } from "./catalogue";
import { accessPermissions } from "./context";
import { data, findTest, queryTest, role, startAccess, type Started } from "./testing";

let running: Started | null = null;
afterEach(() => {
  running?.dispose();
  running = null;
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

const meta = (id: string): [string, PermissionMeta] => {
  const [namespace = "", verb = ""] = id.split(":");
  const [module = "", ...rest] = namespace.split(".");
  return [id, { module, resource: rest.join("."), verb, labelKey: "", descriptionKey: "", sensitive: false, system: false, organizationOnly: false, ownable: null, unownedIsOwn: false, feature: null, attributes: [], requires: [], ...{} }];
};
// usedvehicle has three phases (evaluation with a base screen and an offer screen, takeover, prices), billing one.
const phased: PermissionCatalogue = Object.fromEntries(
  ["usedvehicle.evaluation:view", "usedvehicle.evaluation:update", "usedvehicle.evaluation.offer:view", "usedvehicle.takeover:view", "usedvehicle.prices:view", "billing:view"].map(meta),
);
const resources = { usedvehicle_evaluation: "Used · Evaluation", usedvehicle_evaluation_offer: "Evaluation / appraisal · Offer", usedvehicle_takeover: "Takeover" };
const mine = role({ ref: "7", id: 7, name: "Mine", grants: [{ permission: "usedvehicle.evaluation:view", qualifier: "all" }] });
const all = [accessPermissions.viewRoles, accessPermissions.manageRoles, ...Object.keys(phased)];

let scrolled: ReturnType<typeof vi.fn>;
let observers: { callback: IntersectionObserverCallback; targets: Element[] }[];
beforeEach(() => {
  scrolled = vi.fn();
  observers = [];
  Element.prototype.scrollIntoView = scrolled as never;
  vi.stubGlobal("IntersectionObserver", class {
    targets: Element[] = [];
    constructor(public callback: IntersectionObserverCallback) { observers.push(this); }
    observe(target: Element) { this.targets.push(target); }
    disconnect() { this.targets = []; }
  });
});

async function open() {
  running = await startAccess({ "GET /v1/iam/roles/7": data(mine), "GET /v1/iam/roles/7/holders": data({ holders: [] }), "GET /v1/iam/roles/7/changes": data({ data: [], total: 0, last_page: 1 }) }, all, "/iam/roles/7", { catalogue: phased }, [], resources);
  await screen.findByDisplayValue("Mine");
  await fireEvent.click(await findTest("tree-module-usedvehicle")); // billing sorts first
  await findTest("tree-panel-usedvehicle");
}
const items = (phase: string) => [...document.querySelectorAll(`[data-test="tree-phase-usedvehicle-${phase}"]`)] as HTMLElement[];
const sidebarItem = (phase: string) => items(phase).find((item) => item.closest("[data-test=tree-phases]"))!;
const chip = (phase: string) => items(phase).find((item) => item.hasAttribute("data-chip"))!;
const intersect = (phase: string) => {
  const target = observers.at(-1)!.targets.find((element) => (element as HTMLElement).dataset.phase === phase)!;
  observers.at(-1)!.callback([{ target, isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
};

describe("the permission tree's phases", () => {
  it("lists the phases of the open module under it with what the role holds of each, and marks the first as the one in view", async () => {
    await open();
    expect(["evaluation", "takeover", "prices"].map((phase) => sidebarItem(phase)?.textContent)).toEqual(["Evaluation1 / 3", "Takeover0 / 1", "usedvehicle_prices0 / 1"]);
    expect(sidebarItem("evaluation").getAttribute("aria-current")).toBe("true");
    expect(sidebarItem("takeover").hasAttribute("aria-current")).toBe(false);
    expect(queryTest("tree-phase-heading-usedvehicle-takeover")?.textContent).toContain("Takeover");
    expect(queryTest("tree-module-usedvehicle")).not.toBeNull();
  });

  it("shows none for a module with fewer than two phases", async () => {
    await open();
    await fireEvent.click(await findTest("tree-module-billing"));
    await findTest("tree-panel-billing");
    expect(queryTest("tree-phases")).toBeNull();
    expect(queryTest("tree-phase-chips")).toBeNull();
    expect(document.querySelector("[data-phase-heading]")).toBeNull();
  });

  it("drops the phase's name from the group headers inside it, and gives its own screen no header", async () => {
    await open();
    const panel = (await findTest("tree-panel-usedvehicle")).textContent ?? "";
    expect(panel).toContain("Offer");
    expect(panel).not.toContain("·");
    expect(panel.match(/Evaluation/g)).toHaveLength(1); // the phase heading only
  });

  it("writes a phase heading one step below the module's, with the phase label cut after its first ' · '", async () => {
    await open();
    const module = (await findTest("tree-panel-usedvehicle")).querySelector("h2")!;
    const heading = (await findTest("tree-phase-heading-usedvehicle-evaluation")).querySelector("h3")!;
    expect(heading.textContent).toBe("Evaluation");
    expect(module.className).toContain("text-headline");
    expect(heading.className).toContain("text-body");
    expect(heading.className).not.toContain("text-title");
  });

  it("lets a long phase name in the sidebar wrap instead of truncating", async () => {
    await open();
    const label = sidebarItem("evaluation").querySelector("span")!;
    expect(label.className).not.toContain("truncate");
    expect(sidebarItem("evaluation").className).toContain("items-start");
  });

  it("keeps the module bar and the phase chips together in a sticky block on phones, the current chip marked", async () => {
    await open();
    const sticky = await findTest("tree-sticky");
    expect(sticky.className).toContain("sticky");
    expect(sticky.className).toContain("backdrop-blur");
    expect(sticky.querySelector("[data-test=tree-phase-chips]")).not.toBeNull();
    expect(chip("evaluation").getAttribute("aria-current")).toBe("true");
    expect(chip("takeover").hasAttribute("aria-current")).toBe(false);
  });

  it("scrolls to the phase's heading when its item is clicked, and marks it", async () => {
    await open();
    await fireEvent.click(sidebarItem("takeover"));
    expect(scrolled.mock.contexts.map((element) => (element as HTMLElement).dataset.phaseHeading)).toContain("takeover");
    await waitFor(() => expect(sidebarItem("takeover").getAttribute("aria-current")).toBe("true"));
    expect(sidebarItem("evaluation").hasAttribute("aria-current")).toBe(false);
  });

  it("follows the section the observer says is in view", async () => {
    await open();
    intersect("prices");
    await waitFor(() => expect(sidebarItem("prices").getAttribute("aria-current")).toBe("true"));
    expect(chip("prices").getAttribute("aria-current")).toBe("true");
    expect(sidebarItem("evaluation").hasAttribute("aria-current")).toBe(false);
  });

  it("offers the phases as a chip row on phones, whose current chip is scrolled into view as it changes", async () => {
    await open();
    expect((await findTest("tree-phase-chips")).querySelectorAll("[data-chip]")).toHaveLength(3);
    expect(chip("takeover").textContent).toBe("Takeover0 / 1");
    intersect("takeover");
    await waitFor(() => expect(scrolled.mock.calls.some(([options], at) => options.inline === "center" && (scrolled.mock.contexts[at] as HTMLElement).dataset.chip === "takeover")).toBe(true));
    await fireEvent.click(chip("prices"));
    expect(chip("prices").getAttribute("aria-current")).toBe("true");
  });
});
