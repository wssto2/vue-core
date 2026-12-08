<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { Icon, type IconName } from "../icon";
import { Popover } from "../overlay";

/**
 * A text cut to `lines` (two by default) with an ellipsis. It measures itself (and again when its box or its text
 * changes) and, only when something is cut off, shows a link that opens the whole text in a popover (line breaks kept),
 * so a long note never makes its row taller or pushes the row's decisions away.
 *
 *   <ClampedText :text="request.message" :preview="`„${request.message}”`">
 *     <template #heading>{{ request.location }}</template>
 *   </ClampedText>
 *
 * `linkOnly` renders just the link (no preview, always shown) for a narrow layout without room for the text; pair it
 * with `linkIcon` and a `more` that names what it opens ("Message").
 * `heading` is the popover's header (a title and a quiet line); `label` names the popover for screen readers.
 */
const props = withDefaults(defineProps<{
  text: string;
  lines?: number;
  /** What the preview shows when it is not the text itself (the text between quotes). */
  preview?: string;
  /** The link's text; defaults to "Show all". */
  more?: string;
  /** The popover's accessible name; defaults to "Full text". */
  label?: string;
  linkIcon?: IconName;
  linkOnly?: boolean;
}>(), { lines: 2, preview: undefined, more: undefined, label: undefined, linkIcon: undefined, linkOnly: false });

defineSlots<{ heading?: () => unknown }>();

const { t } = useI18n();
const el = ref<HTMLElement | null>(null);
const cut = ref(false);
let observer: ResizeObserver | undefined;

function measure() {
  const node = el.value;
  cut.value = !!node && node.scrollHeight > node.clientHeight + 1;
}

onMounted(() => {
  if (props.linkOnly || !el.value) return;
  measure();
  observer = new ResizeObserver(measure);
  observer.observe(el.value);
});
onBeforeUnmount(() => observer?.disconnect());
watch(() => [props.text, props.preview, props.lines], () => nextTick(measure));
</script>

<template>
  <div class="flex min-w-0 flex-col items-start gap-0.5" data-test="clamped-text">
    <p v-if="!props.linkOnly" ref="el" data-test="clamped-text-preview" :style="{ '--lines': props.lines }"
      class="min-w-0 overflow-hidden whitespace-normal break-words text-xs text-content-muted [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:var(--lines)]">{{ props.preview ?? props.text }}</p>
    <Popover v-if="props.linkOnly || cut" :label="props.label ?? t('core.clamped_text.label')" width="md" placement="bottom-start">
      <template #trigger="{ toggle, attrs }">
        <button type="button" v-bind="attrs" data-test="clamped-text-more" @click.stop="toggle"
          class="inline-flex cursor-pointer items-center gap-1 rounded-sm text-xs font-medium text-content-link hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">
          <Icon v-if="props.linkIcon" :name="props.linkIcon" :size="14" />
          {{ props.more ?? t("core.clamped_text.more") }}
        </button>
      </template>
      <div class="flex flex-col gap-1.5">
        <div v-if="$slots.heading" class="flex flex-col gap-0.5 text-sm font-semibold text-content-strong"><slot name="heading" /></div>
        <p class="whitespace-pre-line text-sm text-content" data-test="clamped-text-full">{{ props.text }}</p>
      </div>
    </Popover>
  </div>
</template>
