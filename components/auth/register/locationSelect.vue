<template>
  <!-- Населённый пункт: цепочка списков (область → город …).
       В форму уходит последний выбранный — name="location_id" -->
  <div
    v-for="(level, index) in selections"
    :key="index"
    :class="props.colClass"
  >
    <div class="form-group-border select active label-active">
      <i class="pi pi-map-marker"></i>
      <select
        v-model="level.selectedId"
        @change="onSelectLocation(index)"
        :name="index === selections.length - 1 ? 'location_id' : null"
      >
        <option disabled value="">
          {{ $t("form.select_a_point") }}
        </option>
        <option
          v-for="option in level.options"
          :key="option.location_id"
          :value="option.location_id"
        >
          {{ option.location_name }}
        </option>
      </select>
      <label
        :class="{
          'label-error': errors.location_id && index === selections.length - 1,
        }"
      >
        {{
          $t(index > 0 ? "form.select_an_internal_point" : "form.select_a_point")
        }}
      </label>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  locations: { type: Object, required: true },
  errors: { type: Object, required: true },
  colClass: { type: String, default: "col-span-12 lg:col-span-6" },
});

const { errors, locations } = toRefs(props);
const selections = ref([]);

const onSelectLocation = (levelIndex) => {
  const selectedLevel = selections.value[levelIndex];
  const selectedOption = selectedLevel.options.find(
    (opt) => opt.location_id === selectedLevel.selectedId,
  );

  // Удалить все уровни ниже текущего
  selections.value.splice(levelIndex + 1);

  // Если есть дети — добавить новый select
  if (selectedOption?.childs?.length) {
    selections.value.push({
      options: selectedOption.childs,
      selectedId: "",
    });
  }
};

watch(
  () => locations.value,
  (newTree) => {
    if (Array.isArray(newTree) && newTree.length > 0) {
      selections.value = [
        {
          options: newTree[0].childs,
          selectedId: "",
        },
      ];
    }
  },
  { immediate: true }, // сразу при монтировании если данные уже есть
);
</script>
