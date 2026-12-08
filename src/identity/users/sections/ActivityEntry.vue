<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { RouterLink } from "vue-router";
import { IconTile } from "../../../controls";
import { useFormat } from "../../../format";
import { FormRow } from "../../../form";
import type { IconName } from "../../../icon";
import type { ActivityRow } from "../../../modules/identity/entities";
import { identityRoutes } from "../../../modules/identity/routes";
import { usePlatform } from "../../../platform";
import { useRouteResourceContext } from "../../../resource";
import { Badge } from "../../../state";
import { useUsersContext } from "../context";
import { PERSON } from "../person";

defineOptions({ inheritAttrs: false });

/**
 * One row of the Activity section: the sentence (the application's `activityWords`, else by what was done), the record with
 * its name, what changed under it, who was signed in, and when. A group (`count > 1`: the same action on one kind of record
 * within a minute) is one line with a disclosure that loads its rows (`?group=`), paged, and shows each as a row of its own.
 */
const props = defineProps<{
  row: ActivityRow;
  /** The area's name, already translated. */
  areaLabel: (area: string) => string;
  /** The range and area the section filters by; a group's rows are listed under the same. */
  filters: { area?: string; from?: string; to?: string };
  nested?: boolean;
}>();

const { t, te } = useI18n();
const say = (key: string, named?: Record<string, unknown>) => t(key, named ?? {});
const { http } = usePlatform();
const format = useFormat();
const person = useRouteResourceContext(PERSON);
const { activityRecords, activityWords, activityFields } = useUsersContext();

// What was done: prints, downloads and exports by their action's prefix, everything else by its kind.
const variant = computed(() => ["print", "download", "export"].find((prefix) => props.row.action.startsWith(`${prefix}.`)) ?? props.row.kind);
const ICONS: Record<string, IconName> = { created: "addLine", changed: "edit", deleted: "deleteBin2Line", print: "fileTextLine", download: "download", export: "uploadLine" };
const icon = computed<IconName>(() => ICONS[variant.value] ?? "listCheck");

const own = computed(() => activityWords?.(props.row, say) ?? null);
const group = computed(() => props.row.count > 1);
const sentence = computed(() => {
  if (own.value) return own.value.sentence;
  const key = `core.users.activity.${group.value ? "groups" : "actions"}.${variant.value}`;
  if (!te(key)) return t("core.users.activity.actions.other");
  return group.value ? t(key, { count: props.row.count }, props.row.count) : t(key);
});

// A record type the application named reads by its name and links to its page; any other as the server wrote it.
const record = computed(() => {
  const { record_type: type, record_id: id, title } = props.row;
  const known = activityRecords[type];
  const name = known && te(known.labelKey) ? t(known.labelKey) : type;
  const to = known && te(known.labelKey) && !group.value ? known.to?.(id) : undefined;
  if (group.value) return { text: name, to: undefined };
  return { text: title ? `${name} · ${title}` : `${name} #${id}`, to };
});

// A field the application names null is bookkeeping and left out; one it does not name reads as the server wrote it.
const fieldName = (field: string) => {
  const named = activityFields?.(props.row.record_type, field);
  return named === undefined ? field : named;
};
// A value that is a date ("2026-12-08", "2026-12-08T11:06:00Z") reads as one; anything else as the server wrote it.
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/;
const valueText = (value: string) => {
  if (ISO_DATE.test(value)) return format.date(value);
  if (ISO_DATE_TIME.test(value)) return /[T ]00:00(:00(\.0+)?)?(Z|[+-]00:?00)?$/.test(value) ? format.date(value) : format.dateTime(value);
  return value || "—";
};
const LIMIT = 3;
const showAll = ref(false);
const diffs = computed(() =>
  props.row.values.flatMap((value) => {
    const field = fieldName(value.field);
    return field === null ? [] : [t("core.users.changes.diff", { field, before: valueText(value.before), after: valueText(value.after) })];
  }),
);
const names = computed(() =>
  props.row.fields
    .filter((field) => !props.row.values.some((value) => value.field === field))
    .map(fieldName)
    .filter((name): name is string => name !== null),
);
const hidden = computed(() => Math.max(0, diffs.value.length - LIMIT) + Math.max(0, names.value.length - LIMIT));
const shown = computed(() => (showAll.value ? { diffs: diffs.value, names: names.value } : { diffs: diffs.value.slice(0, LIMIT), names: names.value.slice(0, LIMIT) }));

// One minute reads as one time.
const time = computed(() => {
  const end = format.time(props.row.created_at);
  const start = group.value ? format.time(props.row.first_at) : end;
  return start === end ? end : `${start}–${end}`;
});

const open = ref(false);
const items = ref<ActivityRow[]>([]);
const next = ref(1);
const last = ref(1);
const busy = ref(false);
const failed = ref(false);

async function load() {
  const id = person.id.value;
  if (id === null || busy.value) return;
  busy.value = true;
  failed.value = false;
  try {
    const result = (await http.request(identityRoutes.usersActivity, { id, group: props.row.group, page: next.value, per_page: 20, ...props.filters })).data;
    items.value.push(...result.data);
    last.value = result.last_page;
    next.value += 1;
  } catch {
    failed.value = true;
  } finally {
    busy.value = false;
  }
}
function toggle() {
  open.value = !open.value;
  if (open.value && items.value.length === 0) void load();
}
// Another range or area lists other rows under the same key.
watch(
  () => props.filters,
  () => {
    open.value = false;
    items.value = [];
    next.value = 1;
  },
);
</script>

<template>
  <FormRow layout="setting" :label="sentence" :indent="nested ? 1 : 0" data-activity-row :data-activity-group="group ? '' : undefined">
    <template #leading>
      <IconTile tone="anchor" :icon="icon" />
    </template>
    <template #sub>
      <span class="flex flex-wrap items-center gap-x-1.5">
        <span>{{ areaLabel(row.area) }}</span>
        <span aria-hidden="true">·</span>
        <RouterLink v-if="record.to" :to="record.to" class="text-content-link" data-activity-link>{{ record.text }}</RouterLink>
        <span v-else>{{ record.text }}</span>
        <template v-for="(detail, index) in own?.details ?? []" :key="index">
          <span aria-hidden="true">·</span>
          <RouterLink v-if="typeof detail !== 'string'" :to="detail.to" class="text-content-link" data-activity-link>{{ detail.text }}</RouterLink>
          <span v-else>{{ detail }}</span>
        </template>
      </span>
      <span v-if="diffs.length > 0 || names.length > 0" class="mt-0.5 flex flex-col" data-activity-fields>
        <span v-for="line in shown.diffs" :key="line">{{ line }}</span>
        <span v-if="shown.names.length > 0">{{ t("core.users.activity.changed_fields", { fields: shown.names.join(", ") }) }}</span>
        <button v-if="hidden > 0" type="button" class="self-start text-content-link focus-visible:outline-2 focus-visible:outline-border-focus" :aria-expanded="showAll" data-activity-more-fields @click="showAll = !showAll">
          {{ showAll ? t("core.users.activity.fewer") : `+${hidden}` }}
        </button>
      </span>
      <button v-if="group" type="button" class="mt-0.5 block text-content-link focus-visible:outline-2 focus-visible:outline-border-focus" :aria-expanded="open" data-activity-toggle @click="toggle">
        {{ open ? t("core.users.activity.group_hide") : t("core.users.activity.group_show") }}
      </button>
    </template>
    <Badge v-if="row.signed_in_as" tone="warning" data-activity-signed-in-as>
      {{ row.signed_in_as.name ? t("core.users.activity.signed_in_as", { name: row.signed_in_as.name }) : t("core.users.activity.signed_in_as_other") }}
    </Badge>
    <span class="text-body tabular-nums text-content-muted">{{ time }}</span>
  </FormRow>
  <template v-if="group && open">
    <ActivityEntry v-for="item in items" :key="item.id" :row="item" :area-label="areaLabel" :filters="filters" nested />
    <FormRow v-if="failed" layout="setting" :label="t('core.resource.unavailable')" :indent="1" data-activity-group-error>
      <button type="button" class="text-content-link" @click="load">{{ t("core.users.activity.group_more") }}</button>
    </FormRow>
    <FormRow v-else-if="next <= last" layout="setting" :indent="1" data-activity-group-more>
      <button type="button" :disabled="busy" class="text-content-link focus-visible:outline-2 focus-visible:outline-border-focus disabled:text-content-disabled" @click="load">{{ t("core.users.activity.group_more") }}</button>
    </FormRow>
  </template>
</template>
