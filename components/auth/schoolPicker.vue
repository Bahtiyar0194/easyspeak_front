<template>
  <ul class="school-picker">
    <li v-for="school in schools" :key="school.user_id">
      <button
        type="button"
        class="school-picker-item"
        :class="{ active: activeId === school.user_id }"
        :disabled="disabled"
        @click="emit('pick', school)"
      >
        <span class="school-picker-icon" aria-hidden="true">
          <i :class="Number(school.is_tutor) === 1 ? 'pi pi-user' : 'pi pi-building-columns'"></i>
        </span>
        <span class="min-w-0 flex flex-col text-left">
          <b class="truncate">{{ decodeEntities(school.school_name) }}</b>
          <span class="text-xs text-inactive truncate">
            <template v-if="Number(school.is_tutor) === 1">{{ $t("pages.login.tutor") }} · </template>{{ school.school_domain }}
          </span>
        </span>
        <i
          v-if="loadingId === school.user_id"
          class="pi pi-spinner btn-loading-circle ml-auto"
          aria-hidden="true"
        ></i>
        <i v-else class="pi pi-chevron-right ml-auto text-inactive" aria-hidden="true"></i>
      </button>
    </li>
  </ul>
</template>

<script setup>
import { decodeEntities } from "../../utils/decodeEntities";

defineProps({
  schools: { type: Array, required: true },
  disabled: { type: Boolean, default: false },
  activeId: { type: [Number, String], default: null },
  loadingId: { type: [Number, String], default: null },
});

const emit = defineEmits(["pick"]);
</script>
