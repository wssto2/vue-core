import type { RouteLocationRaw } from "vue-router";
import type { ActivityRow } from "../../modules/identity/entities";
import type { OpenChangeRow } from "./ext";

/** Where the Activity section sends a record the application knows: its name (an i18n key) and, when it has a page, the link. */
export interface ActivityRecord {
  /** The i18n key of the kind of record ("Lead"); shown instead of the server's `record_type`. */
  readonly labelKey: string;
  /** The page of the record with this id; without it the row names the record and does not link. */
  readonly to?: (id: number) => RouteLocationRaw;
}

/** A piece of a change's details: plain text, or text that links (a hand-over recipient, a binding). */
export type ChangeDetail = string | { readonly text: string; readonly to: RouteLocationRaw };

/** What the application says about one change in the Changes section; every part left out keeps the library's wording. */
export interface ChangeWords {
  /** The sentence ("Role granted"), already translated. */
  readonly sentence?: string;
  /** Details after the library's own ("Dealer: A to B"). */
  readonly details?: readonly ChangeDetail[];
}

/** `t` as `useI18n()` gives it. */
export type Translate = (key: string, named?: Record<string, unknown>) => string;

/**
 * The application's wording for a change: asked for every row (with its `ext`, as the server's change log wrote it); return
 * `undefined` for a row the library already words well. Used by `usersFeature({ changeWords })`.
 */
export type ChangeWordsFn = (row: OpenChangeRow, t: Translate) => ChangeWords | undefined;

/** What the application says about one row of the Activity section; the library words the rest (the record, the fields, the time). */
export interface ActivityWords {
  /** The sentence ("Sent an order to the supplier"), already translated; a group (`row.count > 1`) is worded with its count. */
  readonly sentence: string;
  /** Details next to the record ("Customer: Ivan Horvat"), text or a link. */
  readonly details?: readonly ChangeDetail[];
}

/**
 * The application's wording for an activity row (a single record, or a group of the same action in one minute): asked for
 * every row; return nothing for a row the library words well (created, changed, deleted, print, download, export).
 * Used by `usersFeature({ activityWords })`.
 */
export type ActivityWordsFn = (row: ActivityRow, t: Translate) => ActivityWords | null | undefined;

/**
 * The name of a field of a record type ("phone" → "Telephone"), already translated; `undefined` keeps the field as the server
 * wrote it, `null` leaves it out (bookkeeping such as an "updated at" stamp).
 */
export type ActivityFieldFn = (recordType: string, field: string) => string | null | undefined;
