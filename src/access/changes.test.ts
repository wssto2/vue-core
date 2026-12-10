import { fireEvent, screen, waitFor } from "@testing-library/vue";
import { afterEach, describe, expect, it } from "vitest";
import { jsonResponse, type Answer } from "../testing";
import type { RoleChange } from "../modules/access/entities";
import type { RoleConstraint } from "./constraints";
import { accessPermissions } from "./context";
import { catalogue, data, findTest, queryTest, role, seller, startAccess, support, type Started } from "./testing";

let running: Started | null = null;
afterEach(() => {
  running?.dispose();
  running = null;
  document.body.innerHTML = "";
});

const all = [accessPermissions.viewRoles, accessPermissions.manageRoles, accessPermissions.deleteRoles, ...Object.keys(catalogue)];
const vehicleKind: RoleConstraint = { attribute: "vehicle_kind", labelKey: "roles.vehicle_kind", options: [{ value: "new", labelKey: "roles.kind.new" }, { value: "used", labelKey: "roles.kind.used" }] };
const emir = { kind: "user", id: 126, name: "Emir Hodžić" } as const;
const NOW = new Date().toISOString();
const DAY_BEFORE = new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() - 1, 12).toISOString();

const change = (over: Partial<RoleChange>): RoleChange => ({ id: 1, action: "update", actor: emir, name: null, attrs: null, added: [], removed: [], requalified: [], holders: 7, created_at: NOW, ...over });
const list = (rows: RoleChange[], extra: object = {}) =>
  jsonResponse(200, { success: true, data: { data: rows, total: rows.length, per_page: 20, current_page: 1, last_page: 1, from: 1, to: rows.length, ...extra } });
const server = (changes: Answer, extra: Record<string, Answer> = {}) => ({
  "GET /v1/iam/roles/7": data(support),
  "GET /v1/iam/roles/7/holders": data({ holders: [] }),
  "GET /v1/iam/roles/7/changes": changes,
  ...extra,
});
const changesCalls = (started: Started) => started.calls.filter((call) => new URL(call.url, "http://test.invalid").pathname.endsWith("/roles/7/changes"));
const rowsText = () => [...document.querySelectorAll("[data-role-change]")].map((row) => row.textContent ?? "");

async function openSheet(started: Started) {
  await fireEvent.click(await screen.findByRole("button", { name: "Changes" }));
  await findTest("role-changes");
  await waitFor(() => expect(document.querySelector("[data-role-change-feed], [data-test=role-changes-empty]")).not.toBeNull());
  return started;
}

describe("a role's Changes", () => {
  it("is an action of a custom role only, and does not even ask for a predefined one's changes", async () => {
    running = await startAccess({ "GET /v1/iam/roles/seller": data(seller), "GET /v1/iam/roles/seller/holders": data({ holders: [] }) }, all, "/iam/roles/seller");
    await screen.findByText("View leads");
    expect(screen.queryByRole("button", { name: "Changes" })).toBeNull();
    expect(running.calls.some((call) => call.url.includes("/changes"))).toBe(false);
  });

  it("puts the last change in the header with who made it, and asks for one row", async () => {
    running = await startAccess(server(list([change({})])), all, "/iam/roles/7");
    expect((await findTest("role-last-change")).textContent).toBe("Last changed just now, Emir Hodžić");
    expect(changesCalls(running)[0]!.url).toContain("per_page=1");
  });

  it("leaves the name out when the change has no actor", async () => {
    running = await startAccess(server(list([change({ actor: null })])), all, "/iam/roles/7");
    expect((await findTest("role-last-change")).textContent).toBe("Last changed just now");
  });

  it("shows no line while there is nothing to say or the request failed, and the page still works", async () => {
    running = await startAccess(server(list([])), all, "/iam/roles/7");
    await screen.findByDisplayValue("Support");
    expect(queryTest("role-last-change")).toBeNull();
    running.dispose();
    document.body.innerHTML = "";

    running = await startAccess(server(jsonResponse(500, { success: false, error: "boom" })), all, "/iam/roles/7");
    await screen.findByDisplayValue("Support");
    await waitFor(() => expect(changesCalls(running!).length).toBeGreaterThan(0));
    expect(queryTest("role-last-change")).toBeNull();
    expect(screen.getByRole("button", { name: "Changes" })).toBeTruthy();
  });

  it("loads the header's line again after a save", async () => {
    const saved = role({ ...support, grants: [{ permission: "crm.lead:view", qualifier: "all" }] });
    running = await startAccess(server(list([change({})]), { "PUT /v1/iam/roles/7": data(saved) }), all, "/iam/roles/7");
    await findTest("role-last-change");
    expect(changesCalls(running)).toHaveLength(1);
    await fireEvent.click(screen.getByRole("switch", { name: "View leads" }));
    await fireEvent.click(screen.getByRole("button", { name: "Save role" }));
    await waitFor(() => expect(changesCalls(running!)).toHaveLength(2));
  });

  it("lists what was turned on, off and requalified with where the permission lives, by day, newest first", async () => {
    const rows = [
      change({ id: 5, added: [{ permission: "crm.lead:view", qualifier: "all" }] }),
      change({ id: 4, removed: [{ permission: "crm.customer:update", qualifier: "own" }], created_at: NOW }),
      change({ id: 3, requalified: [{ permission: "crm.customer:view", before: "own", after: "all" }], created_at: DAY_BEFORE }),
    ];
    running = await openSheet((running = await startAccess(server(list(rows)), all, "/iam/roles/7")));
    const text = rowsText();
    expect(text).toHaveLength(3);
    expect(text[0]).toContain("Turned on 1 permission");
    expect(text[0]).toContain("+View leadsCRM · Leads");
    expect(text[0]).toContain("applies to 7 people");
    expect(text[1]).toContain("Turned off 1 permission");
    expect(text[1]).toContain("−Edit customersCRM · Customers · Own");
    expect(text[2]).toContain("Changed whose records for 1 permission");
    expect(text[2]).toContain("~View customersCRM · Customers · Own → All");
    const headers = [...document.querySelectorAll("[data-role-change-day]")].map((day) => day.textContent ?? "");
    expect(headers).toHaveLength(2);
    expect(headers[0]).toMatch(/^Today/);
    expect(headers[1]).toMatch(/^Yesterday/);
  });

  it("words create, delete and the origin entry (no actor, no holders) without naming anybody", async () => {
    const rows = [
      change({ id: 9, action: "delete", actor: { ...emir, name: "Ana Anić" }, removed: [{ permission: "crm.lead:view", qualifier: "all" }] }),
      change({ id: 8, action: "create", added: [{ permission: "crm.lead:view", qualifier: "all" }] }),
      change({ id: 0, action: "create", actor: null, holders: 0, added: [{ permission: "crm.lead:view", qualifier: "all" }] }),
    ];
    running = await openSheet((running = await startAccess(server(list(rows)), all, "/iam/roles/7")));
    const text = rowsText();
    expect(text[0]).toContain("Role deleted");
    expect(text[0]).toContain("Ana Anić·at");
    expect(text[1]).toContain("Role created");
    expect(text[1]).toContain("Emir Hodžić");
    expect(text[2]).toMatch(/^Role created/);
    expect(text[2]).not.toContain("applies to");
    expect(document.querySelectorAll("[data-role-change]")[2]!.textContent).not.toContain("Emir");
  });

  it("shows a rename and a changed restriction as before → after", async () => {
    const rows = [change({ name: { before: "Old", after: "New" }, attrs: { before: {}, after: { vehicle_kind: ["new"] } } })];
    running = await openSheet((running = await startAccess(server(list(rows)), all, "/iam/roles/7", { roleConstraints: [vehicleKind] })));
    const text = rowsText()[0]!;
    expect(text).toContain("Role renamed, restrictions changed");
    expect(text).toContain("~NameOld → New");
    expect(text).toContain("~VehiclesAll → New only");
  });

  it("takes labels from the catalogue and shows the identifier of a permission it does not know", async () => {
    const rows = [change({ added: [{ permission: "crm.lead:view", qualifier: "all" }, { permission: "gone.thing:view", qualifier: "own" }] })];
    running = await openSheet((running = await startAccess(server(list(rows)), all, "/iam/roles/7")));
    const lines = [...document.querySelectorAll("[data-role-change-line]")].map((line) => line.textContent);
    expect(lines).toEqual(["+View leadsCRM · Leads", "+gone.thing:view"]);
  });

  it("folds more than three permission lines into three and 'and N more', which opens in place", async () => {
    const added = ["a", "b", "c", "d", "e"].map((id) => ({ permission: `x.${id}:view`, qualifier: "all" }));
    running = await openSheet((running = await startAccess(server(list([change({ added })])), all, "/iam/roles/7")));
    expect(document.querySelectorAll("[data-role-change-line]")).toHaveLength(3);
    const more = document.querySelector<HTMLElement>("[data-role-change-more]")!;
    expect(more.textContent).toBe("and 2 more permissions");
    await fireEvent.click(more);
    expect(document.querySelectorAll("[data-role-change-line]")).toHaveLength(5);
    expect(document.querySelector("[data-role-change-more]")).toBeNull();
  });

  it("pages, asking for the next page when asked", async () => {
    running = await openSheet((running = await startAccess(server(list([change({})], { total: 25, last_page: 2 })), all, "/iam/roles/7")));
    expect(document.querySelector("[data-page-bar]")).not.toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => expect(changesCalls(running!).some((call) => call.url.includes("page=2") && call.url.includes("per_page=20"))).toBe(true));
  });

  it("says so when there is nothing recorded, and carries the note that a release leaves the role alone", async () => {
    running = await openSheet((running = await startAccess(server(list([])), all, "/iam/roles/7")));
    expect(queryTest("role-changes-empty")).not.toBeNull();
    expect(queryTest("role-changes-note")!.textContent).toContain("A new version of the application does not change a custom role");
  });
});
