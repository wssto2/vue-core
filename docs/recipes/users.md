# Recipe: users and "my profile"

go-core's identity module serves user administration (`/v1/iam/users…`) and every signed-in person's own profile (`/v1/iam/profile…`). `usersFeature()` is the screens for both, next to [`identityFeature()`](sign-in.md) (sign-in) in the same `@wssto2/vue-core/identity` entry.

<!-- example: docs/examples/identity/users.ts -->
```ts
// The composition root of an application that administers people: sign-in, then the users and profile screens.
import { createApplication } from "@wssto2/vue-core/app";
import { identityFeature, identityPlatform, usersFeature } from "@wssto2/vue-core/identity";
import { createPlatform, readBootstrap } from "@wssto2/vue-core/platform";
import { backofficeShell } from "@wssto2/vue-core/shell";

const platform = createPlatform({ config: readBootstrap(), ...identityPlatform() });

void createApplication({
  platform,
  shell: backofficeShell(),
  features: [
    identityFeature({ home: "/" }),
    // `destination` is the node of the server's menu that opens the list; every screen and action is behind the permission go-core checks.
    usersFeature({ destination: "users" }),
  ],
}).mount("#app");
```

Install it for everyone: the server's permission catalogue decides who sees what (`iam.user:view` reads, `iam.user:manage` writes, and the permission you gave go-core's `AllowImpersonation` shows "Sign in as"). A screen the person may not open is the no-access state; an action they may not do is not offered.

## The screens

**Users** (`/users`, route `users.index`). A list with the views Active, Locked, Inactive and All, a **Last sign-in** filter (never signed in, or not for a long time: the server's `WithIdleAfter`), search by name, username or e-mail, sorting by name, username, e-mail or creation, paging, and the state in the URL. **New user** (for `iam.user:manage`) asks for the username, name, e-mail, language and a password typed twice; the person's record opens after saving. Go-core's datatable does not count the views, so the tabs carry no numbers.

**A person** (`/users/:id`, `users.record`, sections as child routes). Opened from the list it steps through the same list (previous / next) and goes back to it.

| Section | What it does |
|---|---|
| Basic details | username, name, language, e-mail, phone, edited in place and saved from the toolbar with the whole record; the rows that deactivate or activate the person; when the account was made and last used |
| Sign-in | the lock (and **Unlock**), **Set a new password** (typed twice; it signs the person out everywhere and lifts the lock), **Sign in as** |
| Sessions | the devices, each with **Sign out**, and **Sign out everywhere**; a session somebody opened by signing in as the person is marked. On one's own record they are only listed: one's own devices are signed out in "my profile" |
| Sign-in history | every sign-in, successful or refused, with the device, the address and who did it when somebody else did; tabs **All / Failed** with the server's counts |
| Changes | what was changed on the account and who did it, with what changed from what to what (never a password); tabs **All / Access / Details** with the server's counts |
| Activity | what the person did: the records they made, changed or deleted, by day, with the area tabs (counts from the server), a date range and the "signed in as" mark; only for `iam.user.activity:view` |

**Deactivate** says what it does (signed out on every device, cannot sign in, roles and history stay) and asks once. When the application's deactivation hook refuses (`WithDeactivationHook` returns an error with a reason), the dialog stays open and says that reason: your text for it (`errors.<reason>` in the application's messages, with the error's params) or, without one, the sentence the server sent. Nobody can deactivate themselves (go-core refuses it, and the action is not offered).

**My profile** (`/profile`, route `profile`, no permission) and its entry in the account menu: name and phone, read on the page and changed in a sheet (the username is shown with its note, never edited; the page has no Save); the e-mail address, changed in two steps (the new address and the current password, then the six-digit code mailed to the new address; **Resend** waits for the cooldown the server names, a change that waits for its code can be resumed or cancelled from the page, and an address taken in the meantime sends the person back to the address with the reason on the field); the password (a row that opens a dialog: current, new, repeated; every other session ends); the devices (this one marked, the others can be signed out); and the sign-in history (**All / Failed**; each device named like a session, "Chrome · Linux", with the raw User-Agent as its tooltip). Rows carry who did it as `{ id, name }` (go-core `PersonRef`), so no screen looks people up; a person who is gone has an empty name and reads as "somebody else".

**Your own groups on "my profile"** (`profileSections`): an application adds groups (its own phone number with its own endpoint, dealer and location, preferences) among the built-in ones. Each has an `id` (one lowercase word), a `component` that renders its own `FormGroup`s (rows, a header, a footer; `ActionRow`, exported from the same entry, is the row that opens something) so it reads like the built-in groups, gets the loaded `profile` as a prop and may emit `updated` with a changed profile, an optional `visible(profile)`, and a place: `after` or `before` one of `details`, `email`, `password`, `sessions`, `signins`. Without a place it goes to the end; sections with the same place keep the order given (see the example below).

While somebody is signed in as another person, the account menu has a **Return to my account** row (the same way out as the banner's button; a shell without an account menu shows only the banner).

Names of the people who did things (who signed in as the person, who changed their account) are not in go-core's rows, only ids: the screens ask for them one by one, and only for someone who may see people. Without a name a row says "Somebody else".

## Opting out, linking, adding

<!-- example: docs/examples/identity/usersOptions.ts -->
```ts
// What an application can leave out, link to, or add.
import type { OpenChangeRow, PersonSection, UserRow } from "@wssto2/vue-core/identity";
import { PERSON, USER_VIEWS, identityRoutes, usePersonActions, usersFeature, usersRoutes, profileRoutes } from "@wssto2/vue-core/identity";
import type { HttpClient } from "@wssto2/vue-core/client";
import { defineCollection, readListPage } from "@wssto2/vue-core/collection";
import { useRouteResourceContext } from "@wssto2/vue-core/resource";
import { FormGroup, FormRow } from "@wssto2/vue-core/form";
import { defineComponent, h } from "vue";

// Only "my profile": no users list, no record.
export const profileOnly = usersFeature({ people: false });

// No "Sign in as" (the application did not turn impersonation on), and the profile reached from its own menu.
export const withoutSignInAs = usersFeature({ signInAs: false, profile: false });

// Links are typed targets: `to` of a RouterLink or `router.push`.
export const toTheList = usersRoutes.index;
export const toAPerson = (id: number) => usersRoutes.record({ id });
export const toMyProfile = profileRoutes.index;

// A section of the application's own on a person's record (their roles, say): right after Sign-in and in its group ("Access"),
// or, without `after`, at the end.
const Roles = { props: ["name"], render() { return h("p", `Roles of ${(this as unknown as { name: string }).name}`); } };
const roles: PersonSection = {
  path: "roles",
  after: "signin",
  component: Roles,
  props: (person) => ({ name: person.name }),
  meta: { section: { labelKey: "people.roles", icon: "user3Line" } },
};
export const withRoles = usersFeature({ sections: [roles] });

// The Activity section names the application's areas (the keys the audit records) by its own texts.
export const withActivityAreas = usersFeature({ activityAreas: { crm: "areas.crm", billing: "areas.billing" } });

// The list of people with a filter the library does not know (a dealer): the one definition the list page and the record's previous / next
// both ask the server with. The page that lists with it is the application's (`replace.list`).
declare const http: HttpClient; // the application's client
const peopleList = defineCollection({
  id: "identity.users",
  stateVersion: 1,
  load: async (query, { signal }) =>
    readListPage<UserRow>(await http.request(identityRoutes.usersList, { view: query.view ?? undefined, page: query.page, per_page: query.pageSize, dealer_id: query.filters.dealer_id }, { signal }), query),
  key: (user: UserRow) => user.id,
  query: { sorts: ["name"], filters: ["dealer_id"], views: USER_VIEWS },
  defaults: { sort: "name", view: "active" },
});
const PeopleList = { render: () => h("p", "The list, with useCollection(peopleList, …)") };
export const withDealerFilter = usersFeature({ collection: peopleList, replace: { list: PeopleList } });

// A group of the application's own on "my profile", after the personal details: it renders its own FormGroup and gets the loaded profile.
const Phone = {
  props: ["profile"],
  render(this: { profile: { name: string } }) {
    return h(FormGroup, { header: "Mobile phone" }, () => h(FormRow, { layout: "setting", label: "Mobile phone", sub: this.profile.name }));
  },
};
export const withPhoneGroup = usersFeature({ profileSections: [{ id: "phone", component: Phone, after: "details", visible: (profile) => profile.id !== 0 }] });

// The list under another path (a record is `<path>/:id`); the route names stay, so links by name follow.
export const underIam = usersFeature({ path: "/iam/users" });

// The application's own words for the records the Activity section names: a kind (an i18n key) and the page of the record.
export const withActivityRecords = usersFeature({
  activityRecords: { customers: { labelKey: "records.customer", to: (id) => ({ name: "customer", params: { id } }) } },
});

// The application's wording for a change the library has no sentence for (the server's change log wrote an `ext`).
// Return nothing for a row the library words well; details may link.
export const withChangeWords = usersFeature({
  changeWords: (row: OpenChangeRow, t) => {
    const ext = row.ext as { role: string; binding: number } | undefined;
    if (row.action !== "role_granted" || !ext) return undefined;
    return { sentence: t("changes.role_granted", { role: ext.role }), details: [{ text: t("changes.binding"), to: { name: "binding", params: { id: ext.binding } } }] };
  },
});

// The application's sentence for an Activity row, and the names of the fields it lists ("Phone: 1 → 2").
// Return nothing for what the library words well (created, changed, deleted, print.*, download.*, export.*); a group
// (`row.count > 1`) is the same action on one kind of record within a minute and is worded with its count.
export const withActivityWords = usersFeature({
  activityWords: (row, t) => (row.action === "advance_phase" ? { sentence: row.count > 1 ? t("activity.advanced_many", { count: row.count }) : t("activity.advanced") } : null),
  activityFields: (recordType, field) => (recordType === "leads" && field === "phone" ? "Telephone" : undefined),
});

// A whole screen swapped for the application's own. This details section reads the person (with the `ext` the server's
// user extension wrote) and the actions the record page offers; the list, the New user dialog and the Deactivate dialog
// are swapped the same way (the contract of each is on `UsersReplace`).
const Details = defineComponent({
  setup() {
    const person = useRouteResourceContext(PERSON);
    const actions = usePersonActions();
    return () => h("p", `${(person.data.value?.ext as { dealer?: string } | undefined)?.dealer ?? "-"} ${actions.can.manage ? "(editable)" : ""}`);
  },
});

export const withReplacements = usersFeature({ replace: { general: Details } });
```

- The route names are fixed (`users.index`, `users.record`, `profile`); link by `usersRoutes` and `profileRoutes`. The paths are `/users` and `/profile`; `path` moves the users list (a record is `<path>/:id`), and links by name follow it.
- `destination` binds the list to the node of the backend's menu that opens it; the record keeps it highlighted.
- `sections` adds a child route `users.record.<path>`, at the end or, with `after` (one of `general`, `signin`, `sessions`, `signins`, `changes`, `activity`), right behind that built-in section and in its group; any other name is a start-up error listing the valid ones. The component gets what `props` makes of the loaded person, so a feature of another module (the roles screens) is passed in by the application and identity never imports it. The section's label and icon texts are the application's keys.
- `activityAreas` names the application's areas of the Activity section: the area key the server's audit records (`crm`) and the i18n key of its name; `all`, `identity` and `other` are the library's, and an area without a name reads as "Other".
- `activityRecords` names the kinds of record the Activity section lists (`record_type` from the server): an i18n key and, when the record has a page, a link. Any other type reads as the server wrote it (`invoices #9`).
- `changeWords(row, t)` words a change for the Changes section: asked for every row with its `ext`, it returns a `sentence` and `details` (text, or `{ text, to }` for a link), or nothing for a row the library words well. An action without a sentence of its own reads as "Account changed" until you give it one.
- `activityWords(row, t)` words a row of the Activity section: asked for every row (a single record, or a group with `count > 1`), it returns a `sentence` and `details`, or `null` for a row the library words well: created / changed / deleted by `kind`, and `print.*`, `download.*`, `export.*` actions ("Printed a document"). The record reads as its type and `title` ("Customer · Ivan Horvat"), linked when `activityRecords` gives a page; the changed fields follow under it (`Phone: 1 → 2` for the values the application allowed, a list of names for the rest, folded after three).
- `activityFields(recordType, field)` names a field in that list; `undefined` keeps it as the server wrote it, `null` leaves it out (bookkeeping such as an "updated at" stamp). A value that is a date or a date and time reads in the person's format.
- A group (the same action on one kind of record within a minute) is one line with its count and a disclosure that lists its rows, paged.
- `collection` is the one definition of the people list that the list page and the record's previous / next both use (default: the library's `userList`). An application whose list filters by more than the library knows passes its own, the one its `replace.list` page uses with `useCollection`, so the record's pager keeps those filters.
- `replace` swaps a whole screen (see below). `signInAs: false` leaves out "Sign in as"; otherwise `identityFeature()` must be installed too (it is checked at start-up).

## Replacing a screen, and the server's `ext`

When the server adds to go-core's users (a dealer, roles, a hand-over on deactivation: go-core's `UserExtension`), rows, details and changes carry an `ext`, the create and update bodies accept one, and the deactivation takes `details`. go-core's generated types carry it as `ext?: unknown` (on `UserRow`, `UserDetail`, `ChangeRow`, `CreateUserInput`, `UpdateUserInput`, `DeactivateResult`) and `details?: unknown` (`DeactivateUserInput`), and the application narrows it to the shape its server writes. A replacement calls the ordinary `identityRoutes.usersCreate`, `usersUpdate` and `usersDeactivate` with them. `OpenChangeRow` is `ChangeRow` with an open `action`, since the server's change log can write actions go-core does not know.

`usersFeature({ replace })` swaps whole screens; a replacement is mounted where the built-in was, with these contracts:

| `replace.` | Props | Events / exposed | Finds |
|---|---|---|---|
| `list` | none (the page of `users.index`) | | the collection (`usersFeature({ collection })`, default `userList`; also used by the record's pager), `useUserDialogs().newUser`, `usersRoutes.record` |
| `general` | none (the section `users.record.general`) | | `useRouteResourceContext(PERSON)` (the loaded person, with `ext`), `usePersonActions()` (`can`, `deactivate()`, `activate()`, `setPassword()`, `refresh()`), `useSaveChrome` |
| `newUser` | none | emits `created` (the new person); exposes `create()` (`NewUserDialogHandle`) | the list calls `create()` through a template ref and opens the record on `created` |
| `deactivate` | `DeactivateDialogProps`: `id`, `name`, `sessionCount` | emits `done`; exposes `open()` (`DeactivateDialogHandle`) | the record page and the details' rows call `open()`, and reload on `done` |

<!-- example: docs/examples/identity/usersDeactivate.ts -->
```ts
// A Deactivate dialog that sends the application's hand-over plan as `details` (the server's deactivation hook reads it).
// It keeps the contract of `replace.deactivate`: the props of `DeactivateDialogProps`, an `open()` the record page calls,
// and a `done` event after it deactivated.
import { identityRoutes, usersFeature, type DeactivateDialogEmits, type DeactivateDialogProps } from "@wssto2/vue-core/identity";
import { usePlatform } from "@wssto2/vue-core/platform";
import { defineComponent, h, ref } from "vue";

const Deactivate = defineComponent(
  (props: DeactivateDialogProps, { emit, expose }: { emit: <E extends keyof DeactivateDialogEmits>(event: E) => void; expose: (exposed: { open(): void }) => void }) => {
    const { http } = usePlatform();
    const shown = ref(false);
    expose({ open: () => (shown.value = true) });
    const run = async () => {
      await http.request(identityRoutes.usersDeactivate, { id: props.id, details: { handOver: { leads: 5 } } });
      emit("done");
    };
    return () => (shown.value ? h("button", { onClick: run }, `Hand over ${props.name}`) : null);
  },
  { props: { id: { type: Number, required: true }, name: { type: String, required: true }, sessionCount: { type: Number, default: null } }, emits: ["done"] },
);

export const withDeactivate = usersFeature({ replace: { deactivate: Deactivate } });
```

`useUserDialogs()` gives a screen the dialogs in use (yours, or the library's `NewUserDialog` and `DeactivateDialog`, which are also exported). The shared pieces of the built-in screens are exported for a replacement to reuse: `PageBar`, `SectionIntro`, `SessionList`, `SignInList`, `SignInTable`, `ChangeFeed`, `ActionRow`, `statusTone` and `USER_VIEWS`. Sections of the application's own (`sections`) get the person with its `ext` too.

## Refusals

The texts are `core.errors.identity.*` in en, hr, bs, sl and sr-Latn (an application overrides any with `errors.identity.…`): a field's reason (`identity.email.taken`, `identity.login.taken`, `identity.password.weak`…) lands under its field; a refusal of the whole action (a wrong code with its attempts left, a lock with the time of day, the deactivation hook's veto) is said above the form or under the code. Go-core's password rules are the server's: the screens say "does not meet the password rules" and do not mirror a checklist, since the application can set its own policy.

## Testing

The screens run in a real application in the library's own tests (a fake server answering by route, as in [testing](testing.md)); do the same for yours: install `identityFeature()` and `usersFeature()` and answer `GET /v1/auth/me` with the permissions you want to try.

## Developing against go-core

The dev server's two accounts show both sides: `admin` sees **Users** (and the record of `user`, whom it may also sign in as) and **My profile**; `user` sees only **My profile**. An e-mail change prints its code in the dev server's log. See `playground/identity.html`.
