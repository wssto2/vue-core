import { fireEvent, screen, waitFor, within } from "@testing-library/vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "../../i18n/en.json";
import { settle, type Answer } from "../../testing";
import { callsTo, dataOf, listOf, refusal, startScreen, stopApplications } from "../testing";

vi.setConfig({ testTimeout: 30_000 });
afterEach(stopApplications);

const person = { id: 2, login: "ivan", name: "Ivan Horvat", email: "ivan@example.test", phone: "", locale: "en", active: true, status: "active", last_sign_in: null, locked_until: null, created_at: "2026-09-01T08:00:00Z" };
const row = (id: number, over: Record<string, unknown>) => ({ id, area: "crm", record_type: "customers", record_id: 7, action: "update", kind: "changed", fields: [], values: [], title: "", count: 1, group: "", signed_in_as: null, first_at: "2026-10-02T09:15:00Z", created_at: "2026-10-02T09:15:00Z", ...over });
const rows = [
  row(3, { signed_in_as: { id: 1, name: "Ana Anić" } }),
  row(2, { record_id: 6, action: "create", kind: "created", first_at: "2026-10-02T08:00:00Z", created_at: "2026-10-02T08:00:00Z" }),
  row(1, { area: "identity", record_type: "users", record_id: 2, action: "delete", kind: "deleted", first_at: "2026-10-01T08:00:00Z", created_at: "2026-10-01T08:00:00Z" }),
];
const views = [{ key: "all", count: 3 }, { key: "crm", count: 2 }, { key: "billing", count: 0 }, { key: "identity", count: 1 }];

async function open(permissions: string[], answers: Parameters<typeof startScreen>[0]["answers"] = {}) {
  return startScreen({
    permissions,
    location: "/users/2/activity",
    users: { activityAreas: { crm: "areas.crm" } },
    messages: { en: { areas: { crm: "Customers" } } },
    answers: {
      "GET /v1/iam/users/2": dataOf(person),
      "GET /v1/iam/users/1": dataOf({ ...person, id: 1, name: "Ana Anić" }),
      "GET /v1/iam/users/2/sessions": dataOf({ sessions: [] }),
      "GET /v1/iam/users/2/activity": listOf(rows, { meta: { views } }),
      ...answers,
    },
  });
}

const FULL = ["iam.user:view", "iam.user.activity:view"];

describe("a person's activity", () => {
  it("is a section only for whoever holds iam.user.activity:view", async () => {
    const without = await open(["iam.user:view"]);
    // A denied section moves to the first one the person may open, once the record page has loaded.
    await waitFor(() => expect(without.application.router.currentRoute.value.name).toBe("users.record.general"), { timeout: 10_000 });
    await screen.findByText(en.core.users.intro.general);
    expect(without.target.querySelector('a[href="/users/2/activity"]')).toBeNull();
    expect(without.target.querySelector("[data-person-activity]")).toBeNull();
  });

  it("lists what the person did by day, with the area and the record, newest first", async () => {
    const { target } = await open(FULL);
    const feed = target.querySelector("[data-activity-feed]")!;
    const text = [...feed.querySelectorAll("[data-activity-row]")].map((row) => row.textContent);
    expect(text[0]).toContain("Changed a record");
    expect(text[0]).toContain("Customers");
    expect(text[0]).toContain("customers #7");
    expect(text[2]).toContain("Deleted a record");
    expect(text[2]).toContain("Accounts");
  });

  it("marks what was done while somebody was signed in as the person, with their name", async () => {
    const { target } = await open(FULL);
    await waitFor(() => expect(target.querySelector("[data-activity-signed-in-as]")?.textContent).toContain("Signed in as · Ana Anić"));
    expect(target.querySelectorAll("[data-activity-signed-in-as]")).toHaveLength(1);
  });

  it("offers the areas the server counted, named by the application, leaving out the empty ones", async () => {
    await open(FULL);
    const bar = within(screen.getByRole("tablist", { name: "Areas" }));
    expect(bar.getByRole("tab", { name: /All/ })).toBeTruthy();
    expect(bar.getByRole("tab", { name: /Customers/ })).toBeTruthy();
    expect(bar.getByRole("tab", { name: /Accounts/ })).toBeTruthy();
    expect(bar.queryByRole("tab", { name: /Other|billing/i })).toBeNull();
  });

  it("asks again for the area that was chosen, from the first page", async () => {
    const { calls } = await open(FULL);
    await fireEvent.click(screen.getByRole("tab", { name: /Customers/ }));
    await waitFor(() => expect(callsTo(calls, "GET", "/v1/iam/users/2/activity").at(-1)!.url).toContain("area=crm"));
    expect(callsTo(calls, "GET", "/v1/iam/users/2/activity").at(-1)!.url).toContain("page=1");
  });

  it("narrows by a date range, as days", async () => {
    const { calls } = await open(FULL);
    const from = screen.getByLabelText(/^From/);
    from.focus();
    await fireEvent.update(from, "10/1/2026");
    await fireEvent.keyDown(from, { key: "Enter" });
    await settle();
    await waitFor(() => expect(callsTo(calls, "GET", "/v1/iam/users/2/activity").at(-1)!.url).toContain("from=2026-10-01"));
  });

  it("says so when there is nothing in the range", async () => {
    const { target } = await open(FULL, { "GET /v1/iam/users/2/activity": listOf([], { meta: { views: [{ key: "all", count: 0 }] } }) });
    expect(target.querySelector("[data-activity-empty]")).not.toBeNull();
  });

  it("says why when the server refuses the range", async () => {
    const { target } = await open(FULL, { "GET /v1/iam/users/2/activity": refusal(422, "identity.activity.range_invalid", { fields: { to: "identity.activity.range_invalid" } }) });
    await settle();
    expect(target.textContent).toContain("The end of the range is before its start.");
  });
});

describe("how a row reads", () => {
  const answer = (list: object[], extra: Record<string, Answer> = {}) => ({ "GET /v1/iam/users/2/activity": listOf(list, { meta: { views: [{ key: "all", count: list.length }] } }), ...extra });
  const rowTexts = (target: HTMLElement) => [...target.querySelectorAll("[data-activity-row]")].map((r) => r.textContent ?? "");

  it("takes the sentence and the details from the application's words, and falls back by kind and by print, download and export", async () => {
    const list = [
      row(4, { action: "advance_phase", record_id: 5 }),
      row(3, { action: "print.contract", record_id: 6 }),
      row(2, { action: "download.report", record_id: 7 }),
      row(1, { action: "export.list", record_id: 8 }),
      row(5, { action: "create", kind: "created", record_id: 9 }),
    ];
    const asked: string[] = [];
    const { target } = await startScreen({
      permissions: FULL,
      location: "/users/2/activity",
      answers: { "GET /v1/iam/users/2": dataOf(person), "GET /v1/iam/users/2/sessions": dataOf({ sessions: [] }), ...answer(list) },
      users: {
        activityWords: (r, t) => {
          asked.push(r.action);
          return r.action === "advance_phase" ? { sentence: t("words.advanced"), details: ["Phase 3"] } : null;
        },
      },
      messages: { en: { words: { advanced: "Moved the lead forward" } } },
    });
    await waitFor(() => expect(rowTexts(target)).toHaveLength(5));
    const text = rowTexts(target);
    expect(text[0]).toContain("Moved the lead forward");
    expect(text[0]).toContain("Phase 3");
    expect(text[1]).toContain("Printed a document");
    expect(text[2]).toContain("Downloaded a document");
    expect(text[3]).toContain("Exported data");
    expect(text[4]).toContain("Made a record");
    expect(asked).toContain("print.contract");
  });

  it("names the record by its title, links it, and says what changed", async () => {
    const list = [
      row(1, {
        title: "Ivan Horvat",
        fields: ["phone", "city", "street", "zip", "note"],
        values: [{ field: "phone", before: "1", after: "2" }, { field: "city", before: "", after: "Zagreb" }],
      }),
    ];
    const { target } = await startScreen({
      permissions: FULL,
      location: "/users/2/activity",
      answers: { "GET /v1/iam/users/2": dataOf(person), "GET /v1/iam/users/2/sessions": dataOf({ sessions: [] }), ...answer(list) },
      users: { activityRecords: { customers: { labelKey: "records.customer", to: (id) => ({ path: `/customers/${id}` }) } }, activityFields: (_type, field) => (field === "phone" ? "Telephone" : undefined) },
      messages: { en: { records: { customer: "Customer" } } },
    });
    const link = await waitFor(() => target.querySelector("[data-activity-link]") as HTMLAnchorElement);
    expect(link.textContent).toBe("Customer · Ivan Horvat");
    expect(link.getAttribute("href")).toBe("/customers/7");
    const fields = target.querySelector("[data-activity-fields]")!;
    expect(fields.textContent).toContain("Telephone: 1 → 2");
    expect(fields.textContent).toContain("city: — → Zagreb");
    expect(fields.textContent).toContain("Changed: street, zip, note");
    expect(fields.textContent).not.toContain("+");
  });

  it("leaves out the fields the application names null and reads date values as dates", async () => {
    const list = [
      row(1, {
        fields: ["due", "UpdatedAt", "note", "Audit"],
        values: [
          { field: "due", before: "2026-12-01", after: "2026-12-08T09:30:00Z" },
          { field: "UpdatedAt", before: "2026-12-01T08:00:00Z", after: "2026-12-08T09:30:00Z" },
        ],
      }),
    ];
    const { target } = await startScreen({
      permissions: FULL,
      location: "/users/2/activity",
      answers: { "GET /v1/iam/users/2": dataOf(person), "GET /v1/iam/users/2/sessions": dataOf({ sessions: [] }), ...answer(list) },
      users: { activityFields: (_type, field) => (["UpdatedAt", "Audit"].includes(field) ? null : undefined) },
    });
    const fields = await waitFor(() => target.querySelector("[data-activity-fields]")!);
    const text = fields.textContent ?? "";
    expect(text).not.toContain("UpdatedAt");
    expect(text).not.toContain("Audit");
    expect(text).not.toContain(",  ");
    expect(text).toContain("Changed: note");
    expect(text).not.toContain("2026-12-01");
    expect(text).not.toContain("T09:30");
  });

  it("folds a long list of fields after three and opens it on request", async () => {
    const list = [row(1, { fields: ["a", "b", "c", "d", "e"] })];
    const { target } = await open(FULL, answer(list));
    await waitFor(() => expect(target.querySelector("[data-activity-fields]")).not.toBeNull());
    expect(target.querySelector("[data-activity-fields]")!.textContent).toContain("Changed: a, b, c");
    await fireEvent.click(target.querySelector("[data-activity-more-fields]")!);
    expect(target.querySelector("[data-activity-fields]")!.textContent).toContain("Changed: a, b, c, d, e");
  });

  it("shows a group as one line with its count and minute, and loads its rows when opened", async () => {
    const group = row(9, { action: "create", kind: "created", record_id: 0, count: 120, group: "customers|create|202610020906", first_at: "2026-10-02T09:06:10Z", created_at: "2026-10-02T09:06:50Z" });
    const members = [row(21, { action: "create", kind: "created", record_id: 31, title: "First" }), row(20, { action: "create", kind: "created", record_id: 30, title: "Second" })];
    const { target, calls } = await open(FULL, {
      "GET /v1/iam/users/2/activity": (call) => (call.url.includes("group=") ? listOf(members, { last_page: 2, current_page: 1 }) : listOf([group], { meta: { views: [{ key: "all", count: 120 }] } })),
    });
    const line = await waitFor(() => target.querySelector("[data-activity-group]") as HTMLElement);
    expect(line.textContent).toContain("Made 120 records");
    expect(line.textContent).toContain("customers");
    const toggle = line.querySelector("[data-activity-toggle]") as HTMLButtonElement;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    await fireEvent.click(toggle);
    await waitFor(() => expect(rowTexts(target)).toHaveLength(3));
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(callsTo(calls, "GET", "/v1/iam/users/2/activity").at(-1)!.url).toContain("group=customers");
    expect(rowTexts(target)[1]).toContain("customers · First");
    expect(target.querySelector("[data-activity-group-more]")).not.toBeNull();
  });
});

