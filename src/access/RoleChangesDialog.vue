<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import PageBar from "../identity/shared/PageBar.vue";
import { Modal } from "../modal";
import type { Role } from "../modules/access/entities";
import { AsyncSection, useLoad } from "../state";
import { useAccessApi } from "./api";
import { useAccessLabels } from "./labels";
import RoleChangeFeed from "./RoleChangeFeed.vue";

/** *Changes* of a custom role: who changed it, what, when and for how many people, newest first; loads when opened and pages like a person's Changes. */
const props = defineProps<{ role: Role }>();

const { t } = useI18n();
const labels = useAccessLabels();
const api = useAccessApi();
const modal = useTemplateRef<{ present: () => void }>("modal");
const page = ref(1);

const history = useLoad(({ signal }) => api.changes(props.role.ref, page.value, 20, { signal }), { immediate: false });

function present() {
  page.value = 1;
  void history.reload();
  modal.value?.present();
}
// The feed and the pager stay on screen while the next page is on its way.
function go(next: number) {
  page.value = next;
  void history.reload();
}
defineExpose({ present });
</script>

<template>
  <Modal ref="modal" :title="t('core.access.changes.title')" :subtitle="t('core.access.changes.subtitle', { role: labels.roleName(props.role) })" size="lg" grouped>
    <template #timestamp><span class="text-footnote text-content-muted" data-test="role-changes-note">{{ t("core.access.changes.footer") }}</span></template>
    <div class="flex flex-col gap-group-gap" data-test="role-changes">
      <AsyncSection :state="history.state.value" :skeleton-rows="4" :is-empty="() => false" @retry="history.reload()">
        <template #default="{ value }">
          <p v-if="value.data.length === 0" class="px-row-inset py-4 text-body text-content-muted" data-test="role-changes-empty">{{ t("core.access.changes.empty") }}</p>
          <RoleChangeFeed v-else :rows="value.data" />
          <PageBar :page="page" :last-page="value.last_page" :total="value.total" @update:page="go" />
        </template>
      </AsyncSection>
    </div>
  </Modal>
</template>
