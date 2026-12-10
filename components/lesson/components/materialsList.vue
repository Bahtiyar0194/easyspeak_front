<template>
  <div
    v-for="(material, materialIndex) in props.materials"
    :key="materialIndex"
    class="col-span-12"
  >
    <div v-if="props.showTitle === true" class="material-intro" role="note">
      <div class="material-intro-icon" aria-hidden="true">
        <i class="bi bi-exclamation-lg"></i>
      </div>
      <p class="material-intro-text">
        <span v-if="props.materials.length > 1" class="font-semibold">{{
          materialIndex + 1 + "."
        }}</span>
        {{
          $t(
            "materials.learn." +
              (material.file_material_type_slug ||
                material.block_material_type_slug)
          )
        }}
      </p>
    </div>
    <materialViewer :material="material" />
  </div>
</template>
<script setup>
import materialViewer from "./materialViewer.vue";
const props = defineProps({
  materials: {
    type: Object,
    required: true,
  },
  showTitle: {
    type: Boolean,
    required: false,
    default: true,
  },
});
</script>
