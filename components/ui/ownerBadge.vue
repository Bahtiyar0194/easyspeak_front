<template>
  <!-- Чей ресурс (курс, файл, слово, фраза): EasySpeak или школы.
       Суперадмину метку «EasySpeak» не показываем — у него почти всё такое,
       зато у ресурса школы показываем её название -->
  <span
    v-if="visible"
    class="owner-badge"
    :class="props.isPlatform ? 'platform' : 'school'"
    :title="title"
  >
    <i :class="props.isPlatform ? 'pi pi-globe' : 'pi pi-building-columns'" aria-hidden="true"></i>
    <span class="truncate">{{ label }}</span>
  </span>
</template>

<script setup>
const { t } = useI18n();
const authUser = useSanctumUser();

const props = defineProps({
  isPlatform: { type: Boolean, default: false },
  // Название школы-владельца (сервер отдаёт для ресурсов школ)
  schoolName: { type: String, default: null },
});

const isSuperAdmin = computed(() => Number(authUser.value?.current_role_id) === 1);

const visible = computed(() => !(props.isPlatform && isSuperAdmin.value));

const showName = computed(() => !props.isPlatform && isSuperAdmin.value && !!props.schoolName);

const label = computed(() => {
  if (props.isPlatform) return t("owner.platform");
  return showName.value ? t("owner.school_named", { name: props.schoolName }) : t("owner.school");
});

const title = computed(() => {
  if (props.isPlatform) return t("owner.platform_hint");
  return showName.value ? t("owner.school_named", { name: props.schoolName }) : t("owner.school_hint");
});
</script>
