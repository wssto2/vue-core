<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Button } from "../button";
import { Tabs } from "../controls";
import { FormGroup, SegmentedField, SwitchField } from "../form";
import { Badge } from "../state";
import { usePlatform, type AccessQualifier, type Permission } from "../platform";
import { grant, grantable, groupOf, ownableQualifier, permissionTree, qualifierGrantable, revoke, setOwnableQualifier, type Grants, type PermissionEntry, type PermissionPhase, type PermissionScreen } from "./catalogue";
import { useAccessContext } from "./context";
import { useAccessLabels } from "./labels";

/**
 * The permissions of a role as the editor shows them: the catalogue's modules (a list on the left, a tab bar on phones)
 * with what the role holds of each, then each screen as a group of switches. Switching a permission on switches on what it
 * needs, off what needs it; where a screen's records have an owner the group opens with *whose* (own, location's, all), held
 * once per record type. `grants` is edited in place; `readonly` shows the role without letting it change. What the signed-in
 * user does not hold (or holds more narrowly) is disabled: the server refuses a role that gives more than its editor holds.
 */
const props = defineProps<{ grants: Grants; readonly: boolean }>();

const { t, te } = useI18n();
const { catalogue } = useAccessContext();
const labels = useAccessLabels();
const { access } = usePlatform();
const holds = (permission: string) => access.held(permission as Permission)?.qualifier ?? null;
const canGrant = (id: string) => grantable(catalogue, props.grants, id, holds);

const tree = computed(() => permissionTree(catalogue));
const active = ref<string>(tree.value[0]?.key ?? "");
const current = computed(() => tree.value.find((group) => group.key === active.value) ?? tree.value[0]);

const entriesOf = (key: string) => Object.entries(catalogue).filter(([, meta]) => groupOf(meta) === key).map(([id]) => id);
const totals = (key: string) => {
  const ids = entriesOf(key);
  return { granted: ids.filter((id) => id in props.grants).length, total: ids.length };
};
const countText = (key: string) => `${totals(key).granted} / ${totals(key).total}`;
const tabs = computed(() => tree.value.map((group) => ({ value: group.key, label: labels.groupLabel(group.key), badge: countText(group.key) })));
// All on: nothing left that this user could still switch on.
const allOn = computed(() => current.value !== undefined && entriesOf(current.value.key).every((id) => id in props.grants || !canGrant(id)));

function toggleAll() {
  if (!current.value) return;
  const turnOff = allOn.value; // once: granting a permission grants what it needs, which may complete the module halfway through
  for (const id of entriesOf(current.value.key)) {
    if (turnOff) revoke(catalogue, props.grants, id);
    else if (canGrant(id)) grant(catalogue, props.grants, id);
  }
}

// A module with two or more phases (the first segment of its screens' resources) shows them: a list under the module, a chip row on phones, a heading in the pane.
const phases = computed(() => current.value?.phases ?? []);
const phased = computed(() => phases.value.length >= 2);
const phase = ref("");
const panel = useTemplateRef<HTMLElement>("panel");
const chips = useTemplateRef<HTMLElement>("chips");

// A label written "Phase · Screen" is the screen under a phase heading: only what follows the first " · ".
const afterDot = (label: string) => (label.includes(" · ") ? label.slice(label.indexOf(" · ") + 3) : label);
// The phase's own label, else the label of its first screen; the module is above it, so "Used vehicles · Archive" reads "Archive".
const phaseLabel = (module: string, item: PermissionPhase) => afterDot(labels.screenLabel(te(`access.resources.${module}_${item.key}`) ? `${module}_${item.key}` : item.screens[0]!.key));
const phaseIds = (item: PermissionPhase) => item.screens.flatMap((screen) => screen.permissions.map((entry) => entry.id));
const phaseCount = (item: PermissionPhase) => `${phaseIds(item).filter((id) => id in props.grants).length} / ${phaseIds(item).length}`;
// Inside a phase the group drops the phase's name ("Preparation · Checklist" → "Checklist"); the phase's own screen needs no header.
function groupHeader(module: string, item: PermissionPhase, screen: PermissionScreen): string | undefined {
  if (!phased.value) return labels.screenLabel(screen.key);
  if (screen.key === `${module}_${item.key}` || (item.key === module && screen.key === module)) return undefined;
  return afterDot(labels.screenLabel(screen.key));
}
const sections = computed<readonly PermissionPhase[]>(() => (phased.value ? phases.value : [{ key: "", screens: current.value?.screens ?? [] }]));

const smooth = (): ScrollBehavior => (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");
function goTo(key: string) {
  phase.value = key;
  panel.value?.querySelector(`[data-phase-heading="${key}"]`)?.scrollIntoView?.({ behavior: smooth(), block: "start" });
}

// The phase in view: the section crossing a band just under the sticky bar.
let observer: IntersectionObserver | null = null;
function observe() {
  observer?.disconnect();
  observer = null;
  phase.value = phases.value[0]?.key ?? "";
  if (!phased.value || !panel.value || typeof IntersectionObserver === "undefined") return;
  const seen = new Set<string>();
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const key = (entry.target as HTMLElement).dataset.phase ?? "";
        if (entry.isIntersecting) seen.add(key);
        else seen.delete(key);
      }
      const inView = phases.value.find((item) => seen.has(item.key));
      if (inView) phase.value = inView.key;
    },
    { rootMargin: `-${window.matchMedia?.("(min-width: 1024px)").matches ? 96 : 160}px 0px -70% 0px` },
  );
  for (const section of panel.value.querySelectorAll("[data-phase]")) observer.observe(section);
}
watch(() => current.value?.key, () => void nextTick(observe));
onMounted(observe);
onBeforeUnmount(() => observer?.disconnect());
// On a phone the chip of the phase in view stays in view.
watch(phase, () => void nextTick(() => chips.value?.querySelector(`[data-chip="${phase.value}"]`)?.scrollIntoView?.({ behavior: smooth(), inline: "center", block: "nearest" })));

const ownablesOf = (screen: PermissionScreen) => [...new Set(screen.permissions.map((entry) => entry.ownable).filter((ownable): ownable is string => ownable !== null))];
const whoseOptions = (ownable: string) =>
  (["own", "own_location", "all"] as const).map((value) => ({ value, label: labels.qualifierLabel(value), disabled: !qualifierGrantable(catalogue, props.grants, ownable, value, holds) }));

function whoseHint(screen: PermissionScreen, ownable: string): string {
  const qualifier = ownableQualifier(catalogue, props.grants, ownable) ?? "own";
  const unowned = screen.permissions.some((entry) => entry.ownable === ownable && entry.unownedIsOwn);
  return [labels.qualifierHint(qualifier), qualifier === "own" && unowned ? t("core.access.unowned") : ""].filter(Boolean).join(" · ");
}

function hintOf(entry: PermissionEntry): string {
  const needs = entry.requires.map((id) => labels.permissionLabel(id)).join(", ");
  const notHeld = !props.readonly && !(entry.id in props.grants) && !canGrant(entry.id);
  return [labels.permissionDescription(entry.id), needs ? t("core.access.requires", { names: needs }) : "", notHeld ? t("core.access.not_held") : ""].filter(Boolean).join(" ");
}

const setWhose = (ownable: string, value: AccessQualifier) => setOwnableQualifier(catalogue, props.grants, ownable, value);
const setGranted = (id: string, on: boolean) => (on ? grant(catalogue, props.grants, id) : revoke(catalogue, props.grants, id));
</script>

<template>
  <div class="flex min-w-0 flex-col gap-4 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start lg:gap-8" data-test="permission-tree">
    <!-- Modules: a list on wide screens, the scope bar on phones -->
    <nav class="hidden flex-col gap-0.5 lg:sticky lg:top-4 lg:flex" :aria-label="t('core.access.modules')" data-test="tree-modules">
      <template v-for="group in tree" :key="group.key">
      <button type="button" :data-test="`tree-module-${group.key}`"
        :aria-current="active === group.key ? 'true' : undefined"
        class="flex h-9 items-center justify-between gap-3 rounded-control px-3 text-left text-body transition-colors duration-motion-fast hover:bg-fill focus-visible:outline-2 focus-visible:outline-border-focus"
        :class="active === group.key ? 'bg-tint-soft font-semibold text-content-strong' : 'text-content'" @click="active = group.key">
        <span class="min-w-0 flex-1 truncate">{{ labels.groupLabel(group.key) }}</span>
        <span class="text-footnote tabular-nums text-content-muted" :data-test="`tree-count-${group.key}`">{{ countText(group.key) }}</span>
      </button>
      <ul v-if="active === group.key && phased" class="my-0.5 ml-3 flex flex-col border-l border-border-separator" :aria-label="t('core.access.phases')" data-test="tree-phases">
        <li v-for="item in phases" :key="item.key">
          <button type="button" :data-test="`tree-phase-${group.key}-${item.key}`" :aria-current="phase === item.key ? 'true' : undefined"
            class="-ml-px flex min-h-8 w-full items-start justify-between gap-3 border-l-2 py-1.5 pr-3 pl-3 text-left text-subheadline transition-colors duration-motion-fast hover:bg-fill focus-visible:outline-2 focus-visible:outline-border-focus"
            :class="phase === item.key ? 'border-tint text-content-link' : 'border-transparent text-content-muted'" @click="goTo(item.key)">
            <span class="min-w-0 flex-1">{{ phaseLabel(group.key, item) }}</span>
            <span class="text-footnote tabular-nums">{{ phaseCount(item) }}</span>
          </button>
        </li>
      </ul>
      </template>
    </nav>
    <!-- Phones: the module bar and under it the phases of the open module, quieter, both stuck under the navigation bar while the tree scrolls -->
    <div class="sticky top-[calc(var(--shell-banner-h,0px)+var(--app-bar-height))] z-10 -mx-screen-padding flex flex-col gap-2 bg-surface-page/85 px-screen-padding py-2 backdrop-blur-xl lg:hidden" data-test="tree-sticky">
    <Tabs v-model="active" :tabs="tabs" presentation="scope" />
    <div v-if="current && phased" ref="chips" class="-mx-screen-padding flex gap-2 overflow-x-auto px-screen-padding pb-1" role="group" :aria-label="t('core.access.phases')" data-test="tree-phase-chips">
      <button v-for="item in phases" :key="item.key" type="button" :data-chip="item.key" :data-test="`tree-phase-${current.key}-${item.key}`" :aria-current="phase === item.key ? 'true' : undefined"
        class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-footnote transition-colors duration-motion-fast focus-visible:outline-2 focus-visible:outline-border-focus"
        :class="phase === item.key ? 'bg-tint-soft font-semibold text-content-link' : 'bg-surface-cell text-content-muted'" @click="goTo(item.key)">
        <span>{{ phaseLabel(current.key, item) }}</span>
        <span class="tabular-nums">{{ phaseCount(item) }}</span>
      </button>
    </div>
    </div>

    <div v-if="current" ref="panel" class="flex min-w-0 flex-col gap-6" :data-test="`tree-panel-${current.key}`">
      <div class="flex min-w-0 items-center justify-between gap-3 px-row-inset">
        <h2 class="min-w-0 flex-1 text-headline font-semibold text-content-strong">{{ labels.groupLabel(current.key) }}</h2>
        <span class="text-footnote tabular-nums text-content-muted">{{ countText(current.key) }}</span>
        <span v-if="!props.readonly" class="contents" data-test="tree-toggle-all">
          <Button prominence="secondary" size="sm" @click="toggleAll">{{ allOn ? t("core.access.turn_off_all") : t("core.access.turn_on_all") }}</Button>
        </span>
      </div>

      <section v-for="(section, index) in sections" :key="section.key" class="flex min-w-0 flex-col gap-6" :class="phased && index > 0 ? 'border-t border-border-separator pt-6' : ''" :data-phase="section.key">
        <div v-if="phased" class="flex min-w-0 scroll-mt-40 items-baseline gap-2 px-row-inset lg:scroll-mt-24" :data-phase-heading="section.key" :data-test="`tree-phase-heading-${current.key}-${section.key}`">
          <h3 class="min-w-0 text-body font-semibold text-content-strong">{{ phaseLabel(current.key, section) }}</h3>
          <span class="text-footnote tabular-nums text-content-muted">{{ phaseCount(section) }}</span>
        </div>
        <FormGroup v-for="screen in section.screens" :key="screen.key" :header="groupHeader(current.key, section, screen)">
          <!-- Whose records: only where the catalogue says the permission has an owner -->
          <SegmentedField v-for="ownable in ownablesOf(screen)" :key="ownable" :label="labels.ownableLabel(ownable)" :hint="whoseHint(screen, ownable)"
            :model-value="ownableQualifier(catalogue, props.grants, ownable) ?? 'own'" :options="whoseOptions(ownable)"
            :disabled="props.readonly || ownableQualifier(catalogue, props.grants, ownable) === null" @update:model-value="setWhose(ownable, $event)" />

          <SwitchField v-for="entry in screen.permissions" :key="entry.id" :label="labels.permissionLabel(entry.id)" :hint="hintOf(entry)"
            :model-value="entry.id in props.grants" :disabled="props.readonly || (!(entry.id in props.grants) && !canGrant(entry.id))" @update:model-value="setGranted(entry.id, Boolean($event))">
            <template v-if="entry.sensitive || entry.system || entry.organizationOnly" #before>
              <Badge v-if="entry.sensitive" tone="warning">{{ t("core.access.sensitive") }}</Badge>
              <Badge v-if="entry.system" tone="neutral">{{ t("core.access.system") }}</Badge>
              <Badge v-else-if="entry.organizationOnly" tone="info">{{ t("core.access.organization_only") }}</Badge>
            </template>
          </SwitchField>
        </FormGroup>
      </section>
    </div>
  </div>
</template>
