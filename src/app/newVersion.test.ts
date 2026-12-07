import { afterEach, describe, expect, it, vi } from "vitest";
import { isStaleChunk, newVersionReloader, RELOAD_GRACE_MS } from "./newVersion";
import { createApplication, type ApplicationErrorReport } from "./application";
import { fakeBackend, options, page } from "./testing";
import { defineFeature } from "./feature";

const stale = () => new TypeError("Failed to fetch dynamically imported module: https://example.test/assets/Details-3qCQNFiK.js");

function fakeWindow(stored: string | null = null) {
  const storage = new Map<string, string>(stored === null ? [] : [["vue-core:new-version-reload", stored]]);
  return {
    location: { assign: vi.fn(), reload: vi.fn() },
    sessionStorage: { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => void storage.set(key, value) },
  } as unknown as Pick<Window, "location" | "sessionStorage"> & { location: { assign: ReturnType<typeof vi.fn>; reload: ReturnType<typeof vi.fn> } };
}

describe("isStaleChunk", () => {
  it("knows each browser's failed dynamic import and Vite's CSS preload", () => {
    expect(isStaleChunk(stale())).toBe(true);
    expect(isStaleChunk(new TypeError("error loading dynamically imported module: x.js"))).toBe(true);
    expect(isStaleChunk(new TypeError("Importing a module script failed."))).toBe(true);
    expect(isStaleChunk(new Error("Unable to preload CSS for /assets/x.css"))).toBe(true);
    expect(isStaleChunk(new Error("Request failed with status 500"))).toBe(false);
    expect(isStaleChunk("Failed to fetch dynamically imported module")).toBe(false);
  });
});

describe("newVersionReloader", () => {
  it("reloads once for the chunks of one click, to where the navigation was going when known", () => {
    const target = fakeWindow();
    const reload = newVersionReloader(target, () => 1_000_000);
    expect(reload(stale(), "/crm/leads/7")).toBe(true);
    expect(reload(stale())).toBe(true);
    expect(target.location.assign).toHaveBeenCalledExactlyOnceWith("/crm/leads/7");
    expect(target.location.reload).not.toHaveBeenCalled();
  });

  it("reloads the page in place without a target", () => {
    const target = fakeWindow();
    expect(newVersionReloader(target, () => 1_000_000)(stale())).toBe(true);
    expect(target.location.reload).toHaveBeenCalledOnce();
  });

  it("reports when its own reload did not help, and reloads again once the grace has passed", () => {
    expect(newVersionReloader(fakeWindow("1000000"), () => 1_000_000 + RELOAD_GRACE_MS - 1)(stale())).toBe(false);
    expect(newVersionReloader(fakeWindow("1000000"), () => 1_000_000 + RELOAD_GRACE_MS)(stale())).toBe(true);
  });

  it("leaves any other error to the report", () => {
    const target = fakeWindow();
    expect(newVersionReloader(target)(new Error("boom"))).toBe(false);
    expect(target.location.reload).not.toHaveBeenCalled();
  });
});

describe("createApplication: a chunk the deploy replaced", () => {
  const made: { dispose(): void }[] = [];
  afterEach(() => {
    made.splice(0).forEach((application) => application.dispose());
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  function setup() {
    const reports: ApplicationErrorReport[] = [];
    const home = defineFeature({ id: "home", routes: [{ name: "home", path: "/", component: page("home") }, { name: "login", path: "/login", component: page("login"), meta: { public: true } }] });
    const application = createApplication(options(fakeBackend().platform, [home], "/", { onError: (report) => reports.push(report) }));
    made.push(application);
    return { application, reports };
  }

  it("reloads the page instead of reporting", () => {
    const reload = vi.spyOn(window.location, "reload").mockImplementation(() => undefined);
    const { application, reports } = setup();
    application.report(stale());
    expect(reload).toHaveBeenCalledOnce();
    expect(reports).toEqual([]);
  });

  it("reports it when a reload of ours just happened", () => {
    sessionStorage.setItem("vue-core:new-version-reload", String(Date.now()));
    const { application, reports } = setup();
    application.report(stale());
    expect(reports).toMatchObject([{ source: "handled" }]);
  });
});
