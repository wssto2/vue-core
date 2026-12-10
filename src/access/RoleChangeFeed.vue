<script setup lang="ts">
import { computed, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { Avatar } from "../content";
import { IconTile } from "../controls";
import { useFormat } from "../format";
import { FormGroup, FormRow } from "../form";
import type { RoleChange } from "../modules/access/entities";
import { groupOf, screenKeyOf } from "./catalogue";
import { useAccessContext } from "./context";
import { useAccessLabels } from "./labels";

/**
 * A custom role's changes, newest first and by day: what was done as a sentence ("Turned on 1 permission"; no gender in it), then who, when and for how many people on the last line, as in a person's Changes, the permissions that were turned on (+), off (−)
 * or given another *whose* (~) with the place they live in (module · screen · whose), a rename and a changed restriction as `before → after`, and when, for how many people. The sentence names no
 * gender (a participle of the thing changed, never of the person). More than three permission lines show three and "and N more", which opens in place. A permission the
 * catalogue does not know is shown by its identifier.
 */
const props = defineProps<{ rows: readonly RoleChange[] }>();

const SHOWN = 3;
const { t } = useI18n();
const labels = useAccessLabels();
const { catalogue, constraints } = useAccessContext();
const format = useFormat();
const opened = reactive(new Set<RoleChange>());

interface Line {
  readonly mark: "+" | "−" | "~";
  readonly label: string;
  readonly where?: string;
}

const attrLabel = (attribute: string) => {
  const own = constraints.find((constraint) => constraint.attribute === attribute);
  return own ? t(own.labelKey) : attribute;
};
const attrValue = (values: readonly string[] | undefined, attribute: string) =>
  values?.length ? labels.constraintLabel({ attribute, values }) : t(constraints.find((constraint) => constraint.attribute === attribute)?.anyLabelKey ?? "core.access.constraints.any");

// Module · screen, and the whose when the permission has an owner and it is not "all"; nothing but the identifier for a permission the catalogue lacks.
function placeOf(permission: string, qualifier?: string): string {
  const meta = catalogue[permission];
  if (!meta) return "";
  const path = [labels.groupLabel(groupOf(meta)), ...(meta.resource ? [labels.screenLabel(screenKeyOf(meta))] : [])];
  if (qualifier && meta.ownable && qualifier !== "all") path.push(labels.qualifierLabel(qualifier));
  return path.join(" · ");
}

function sentence(change: RoleChange): string {
  const what: string[] = [];
  if (change.action === "create") what.push(t("core.access.changes.what.created"));
  else if (change.action === "delete") what.push(t("core.access.changes.what.deleted"));
  else {
    if (change.name) what.push(t("core.access.changes.what.renamed"));
    if (change.attrs) what.push(t("core.access.changes.what.attrs"));
    if (change.added.length) what.push(t("core.access.changes.what.added", { count: change.added.length }));
    if (change.removed.length) what.push(t("core.access.changes.what.removed", { count: change.removed.length }));
    if (change.requalified.length) what.push(t("core.access.changes.what.requalified", { count: change.requalified.length }));
    if (what.length === 0) what.push(t("core.access.changes.what.saved"));
  }
  const text = what.join(", ");
  return text.charAt(0).toLocaleUpperCase(format.intlLocale) + text.slice(1);
}

// A rename and a changed restriction come first and always show; the permission lines are the ones that fold.
function linesOf(change: RoleChange): { head: Line[]; permissions: Line[] } {
  const head: Line[] = [];
  if (change.name) head.push({ mark: "~", label: t("core.access.changes.fields.name"), where: `${change.name.before} → ${change.name.after}` });
  if (change.attrs) {
    const { before, after } = change.attrs;
    for (const attribute of new Set([...Object.keys(before), ...Object.keys(after)])) {
      head.push({ mark: "~", label: attrLabel(attribute), where: `${attrValue(before[attribute], attribute)} → ${attrValue(after[attribute], attribute)}` });
    }
  }
  const permission = (mark: Line["mark"], id: string, qualifier?: string, where?: string): Line => ({ mark, label: labels.permissionLabel(id), where: where ?? placeOf(id, qualifier) });
  return {
    head,
    permissions: [
      ...change.added.map((grant) => permission("+", grant.permission, grant.qualifier)),
      ...change.removed.map((grant) => permission("−", grant.permission, grant.qualifier)),
      ...change.requalified.map((row) => permission("~", row.permission, undefined, [placeOf(row.permission), `${labels.qualifierLabel(row.before)} → ${labels.qualifierLabel(row.after)}`].filter(Boolean).join(" · "))),
    ],
  };
}

const days = computed(() => {
  const out: { key: string; header: string; entries: { change: RoleChange; sentence: string; head: Line[]; permissions: Line[] }[] }[] = [];
  for (const change of props.rows) {
    const key = change.created_at.slice(0, 10);
    const entry = { change, sentence: sentence(change), ...linesOf(change) };
    const last = out[out.length - 1];
    if (last && last.key === key) last.entries.push(entry);
    else out.push({ key, header: format.day(change.created_at), entries: [entry] });
  }
  return out;
});

const markClass = (mark: Line["mark"]) => (mark === "+" ? "text-status-success-content" : mark === "−" ? "text-content-destructive" : "text-content-muted");
</script>

<template>
  <div class="flex flex-col gap-group-gap" data-role-change-feed>
    <FormGroup v-for="day in days" :key="day.key" :header="day.header" data-role-change-day>
      <FormRow v-for="(entry, index) in day.entries" :key="`${entry.change.id}-${index}`" layout="setting" :label="entry.sentence" data-role-change>
        <template #leading>
          <span class="flex items-center pl-0.5">
            <Avatar v-if="entry.change.actor?.name" :name="entry.change.actor.name" size="sm" />
            <IconTile v-else tone="neutral" icon="shieldStarFill" />
          </span>
        </template>
        <template #sub>
          <span class="flex flex-col gap-0.5">
            <span v-for="(line, at) in [...entry.head, ...(opened.has(entry.change) ? entry.permissions : entry.permissions.slice(0, SHOWN))]" :key="at" class="flex items-baseline gap-1.5" data-role-change-line>
              <span class="w-3 shrink-0 font-bold" :class="markClass(line.mark)" aria-hidden="true">{{ line.mark }}</span>
              <span class="flex flex-wrap gap-x-1.5">
                <span class="text-content" data-line-label>{{ line.label }}</span>
                <span v-if="line.where" class="text-content-muted" data-line-where>{{ line.where }}</span>
              </span>
            </span>
            <button v-if="!opened.has(entry.change) && entry.permissions.length > SHOWN" type="button" class="cursor-pointer pl-[1.125rem] text-left text-content-link" data-role-change-more
              @click="opened.add(entry.change)">{{ t("core.access.changes.more", { count: entry.permissions.length - SHOWN }) }}</button>
            <span class="flex flex-wrap items-center gap-x-1.5 pt-0.5">
              <template v-if="entry.change.actor">
                <span class="font-medium text-content" data-change-actor>{{ entry.change.actor.name || t("core.account.somebody_else") }}</span>
                <span aria-hidden="true">·</span>
              </template>
              <span>{{ t("core.access.changes.at", { time: format.time(entry.change.created_at) }) }}</span>
              <template v-if="entry.change.holders > 0">
                <span aria-hidden="true">·</span>
                <span data-role-change-holders>{{ t("core.access.changes.holders", { count: entry.change.holders }) }}</span>
              </template>
            </span>
          </span>
        </template>
      </FormRow>
    </FormGroup>
  </div>
</template>
