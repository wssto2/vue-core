<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { IconTile } from "../controls";
import { FormGroup, FormRow } from "../form";
import type { Role, RoleSummary } from "../modules/access/entities";
import { AlertDialog, toast } from "../overlay";
import { useFormat } from "../format";
import { RecordHeader } from "../page";
import type { PageAction } from "../page";
import { usePlatform } from "../platform";
import { ResourcePage, useResource, useRouteResource } from "../resource";
import { AsyncSection, Badge } from "../state";
import { useAccessApi } from "./api";
import { accessPermissions, useAccessContext } from "./context";
import { useAccessLabels } from "./labels";
import { useDescribeRefusal } from "./refusals";
import ReplaceRoleDialog from "./ReplaceRoleDialog.vue";
import RoleChangesDialog from "./RoleChangesDialog.vue";
import RoleCompareDialog from "./RoleCompareDialog.vue";
import RoleEditor from "./RoleEditor.vue";
import { accessPages } from "./routes";

/**
 * A role's page: the editor of a custom role, or the read-only page of a predefined or computed one with *Copy*. A custom role
 * also has *Changes* (who changed it, what and when; the last one in the header), *Compare with a predefined role*, *Replace* (its holders move to a predefined role) and *Delete* (refused while anyone
 * holds it). Under the editor: who holds the role, and where.
 */
const { t } = useI18n();
const router = useRouter();
const { access } = usePlatform();
const labels = useAccessLabels();
const describeError = useDescribeRefusal();
const { subjectRoute } = useAccessContext();
const api = useAccessApi();
const format = useFormat();

const isCustom = (value: Role) => !value.predefined && !value.computed;

const role = useRouteResource<Role, string>({ param: "ref", parse: (raw) => (raw === "" ? null : raw), identify: (value) => value.ref, load: (ref, { signal }) => api.role(ref, { signal }) });
const holders = useResource({ for: role, load: (ref, { signal }) => api.holders(ref, { signal }) });

// The last change, for the header's line: only for a custom role and whoever may view roles; it never blocks the page, a failure just leaves the line out.
const lastChange = useResource({
  for: () => (role.data.value && isCustom(role.data.value) && access.can(accessPermissions.viewRoles) ? role.data.value.ref : null),
  load: async (ref, { signal }) => (await api.changes(ref, 1, 1, { signal })).data[0] ?? null,
});
const lastChangeText = computed(() => {
  const change = lastChange.data.value;
  if (!change) return "";
  const when = format.when(change.created_at);
  return change.actor?.name ? t("core.access.changes.last_by", { when, name: change.actor.name }) : t("core.access.changes.last", { when });
});

const roles = ref<readonly RoleSummary[]>([]);
// Compare takes any other role the actor may view, the standard ones included; Replace only a predefined one.
const comparable = computed(() => roles.value.filter((candidate) => candidate.ref !== role.data.value?.ref));
const replaceable = computed(() => roles.value.filter((candidate) => candidate.predefined));
const compareDialog = useTemplateRef<{ present: () => void }>("compareDialog");
const changesDialog = useTemplateRef<{ present: () => void }>("changesDialog");
const replaceDialog = useTemplateRef<{ present: () => void }>("replaceDialog");
const deleteDialog = useTemplateRef<{ present: (subject: Role) => void }>("deleteDialog");


async function withOthers(open: () => void) {
  if (roles.value.length === 0) {
    try {
      roles.value = await api.roles();
    } catch (error) {
      toast.error(describeError(error));
      return;
    }
  }
  open();
}

const actions = computed<PageAction[]>(() => {
  const value = role.data.value;
  if (!value) return [];
  const list: PageAction[] = [];
  if (isCustom(value) && access.can(accessPermissions.viewRoles)) list.push({ id: "changes", label: t("core.access.changes.action"), icon: "history", placement: "secondary", onClick: () => changesDialog.value?.present() });
  if (access.can(accessPermissions.manageRoles)) list.push({ id: "copy", label: t("core.access.copy"), icon: "copy", placement: "secondary", onClick: () => void router.push({ ...accessPages.newRole, query: { copy: value.ref } }) });
  list.push({ id: "compare", label: t("core.access.compare.action"), icon: "swapBoxLine", placement: "overflow", onClick: () => void withOthers(() => compareDialog.value?.present()) });
  if (isCustom(value) && access.can(accessPermissions.manageRoles)) {
    list.push({ id: "replace", label: t("core.access.replace.action"), icon: "refreshLine", placement: "overflow", onClick: () => void withOthers(() => replaceDialog.value?.present()) });
  }
  if (isCustom(value) && access.can(accessPermissions.deleteRoles)) list.push({ id: "delete", label: t("core.access.delete.action"), icon: "deleteBin2Line", placement: "overflow", tone: "critical", onClick: () => deleteDialog.value?.present(value) });
  return list;
});

async function remove(value: Role) {
  await api.remove(value.ref);
  toast.success(t("core.access.deleted"));
  await router.replace(accessPages.roles);
}
const deleteFailed = (error: unknown) => toast.error(describeError(error, { fallback: t("core.access.delete.failed") }));
</script>

<template>
  <ResourcePage :resource="role" :title="role.data.value ? labels.roleName(role.data.value) : ''" :back="{ label: t('core.access.title'), to: accessPages.roles }" :actions="actions">
    <template #header="{ record }">
      <RecordHeader :title="labels.roleName(record)" :subtitle="record.description">
        <template #leading><IconTile :tone="record.predefined ? 'anchor' : 'brand'" icon="shieldStarFill" size="lg" /></template>
        <template #meta>
          <Badge :tone="record.predefined ? 'neutral' : 'info'">{{ labels.roleKind(record) }}</Badge>
          <span data-test="role-holders">{{ t("core.access.holders_count", { count: record.holders }) }}</span>
          <template v-if="lastChangeText"><span aria-hidden="true">·</span><span data-test="role-last-change">{{ lastChangeText }}</span></template>
        </template>
      </RecordHeader>
    </template>

    <template #default="{ record }">
      <div class="flex min-w-0 flex-col gap-group-gap">
        <RoleEditor :role="record" @saved="role.update($event); void holders.reload(); void lastChange.reload()" />

        <AsyncSection :state="holders.state.value" :skeleton-rows="3" :is-empty="() => false" @retry="holders.reload()">
          <template #default="{ value }">
            <FormGroup :header="t('core.access.holders.title')" :footer="value.length ? undefined : t('core.access.holders.empty')">
              <FormRow v-for="holder in value" :key="`${holder.subject.kind}-${holder.subject.id}`" layout="setting" :label="holder.name" :sub="labels.scopeLabel(holder.scope)"
                :to="subjectRoute(holder.subject) ?? undefined">
                <Badge v-if="holder.subject.kind === 'service'" tone="neutral">{{ t("core.access.holders.service") }}</Badge>
              </FormRow>
            </FormGroup>
          </template>
        </AsyncSection>

        <RoleChangesDialog v-if="isCustom(record)" ref="changesDialog" :role="record" />
        <RoleCompareDialog ref="compareDialog" :role="record" :others="comparable" />
        <template v-if="isCustom(record)">
          <ReplaceRoleDialog ref="replaceDialog" :role="record" :others="replaceable" @replaced="role.reload(); holders.reload()" />
          <AlertDialog ref="deleteDialog" tone="critical" :title="t('core.access.delete.title')" :message="t('core.access.delete.body', { name: labels.roleName(record) })"
            :confirm-label="t('core.access.delete.action')" :action="remove" @failed="deleteFailed" />
        </template>
      </div>
    </template>
  </ResourcePage>
</template>
