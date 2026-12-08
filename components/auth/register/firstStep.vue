<template>
  <div class="custom-grid">
    <p class="col-span-12 form-section-title">{{ $t("pages.register.sections.school") }}</p>
    <div class="col-span-12 lg:col-span-6">
      <div class="form-group-border active">
        <i class="pi pi-graduation-cap"></i>
        <input type="text" name="school_name" autocomplete="organization" placeholder=" " />
        <label :class="{ 'label-error': errors.school_name }">
          {{
            errors.school_name ? errors.school_name[0] : $t("form.school_name")
          }}
        </label>
      </div>
    </div>
    <div class="col-span-12 lg:col-span-6">
      <div class="form-group-border active">
        <i class="pi pi-graduation-cap"></i>
        <input type="text" name="full_school_name" placeholder=" " />
        <label :class="{ 'label-error': errors.full_school_name }">
          {{
            errors.full_school_name
              ? errors.full_school_name[0]
              : $t("form.full_school_name")
          }}
        </label>
      </div>
    </div>
    <div class="col-span-12 lg:col-span-6">
      <div class="form-group-border active">
        <i class="pi pi-id-card"></i>
        <input name="bin" v-mask="'############'" inputmode="numeric" autocomplete="off" placeholder=" " />
        <label :class="{ 'label-error': errors.bin }">
          {{ errors.bin ? errors.bin[0] : $t("form.bin") }}
        </label>
      </div>
    </div>

    <div class="col-span-12 lg:col-span-6">
      <div class="form-group-border active">
        <i class="pi pi-at"></i>
        <input
          autocomplete="email"
          name="school_email"
          type="email"
          inputmode="email"
          autocapitalize="none"
          spellcheck="false"
          placeholder=" "
        />
        <label :class="{ 'label-error': errors.school_email }">
          {{
            errors.school_email
              ? errors.school_email[0]
              : $t("form.school_email")
          }}
        </label>
      </div>
    </div>

    <p class="col-span-12 form-section-title mt-2">{{ $t("pages.register.sections.address") }}</p>
    <locationSelect :locations="locations" :errors="errors" />

    <div class="col-span-12">
      <div class="custom-grid">
        <div class="col-span-12 lg:col-span-8">
          <div class="form-group-border active">
            <i class="pi pi-map-marker"></i>
            <input type="text" name="street" autocomplete="address-line1" placeholder=" " />
            <label :class="{ 'label-error': errors.street }">
              {{ errors.street ? errors.street[0] : $t("form.street") }}
            </label>
          </div>
        </div>
        <div class="col-span-12 lg:col-span-4">
          <div class="form-group-border active">
            <i class="pi pi-building"></i>
            <input type="text" name="house" placeholder=" " />
            <label :class="{ 'label-error': errors.house }">
              {{ errors.house ? errors.house[0] : $t("form.house") }}
            </label>
          </div>
        </div>
      </div>
    </div>

    <p class="col-span-12 form-section-title mt-2">{{ $t("pages.register.sections.domain") }}</p>
    <div class="col-span-12">
      <div class="flex items-center">
        <div
          class="form-group-border !rounded-r-none !border-r-0 active !w-full"
        >
          <i class="pi pi-globe"></i>
          <input
            type="text"
            v-model="domainName"
            name="school_domain"
            autocomplete="off"
            autocapitalize="none"
            autocorrect="off"
            spellcheck="false"
            placeholder=" "
          />
          <label :class="{ 'label-error': errors.school_domain }">
            {{
              errors.school_domain
                ? errors.school_domain[0]
                : $t("form.school_domain")
            }}
          </label>
        </div>
        <div class="form-group-border active !rounded-l-none">
          <input
            class="!pl-2"
            type="text"
            readonly
            tabindex="-1"
            aria-hidden="true"
            :value="'.' + origin"
            placeholder=""
          />
        </div>
      </div>
    </div>

    <!-- Как будет выглядеть адрес кабинета: видно сразу, до ввода -->
    <div class="col-span-12">
      <p class="mb-0 flex gap-1.5 text-xs text-inactive">
        <i class="pi pi-info-circle mt-0.5 shrink-0" aria-hidden="true"></i>
        <span>
          {{ $t("pages.register.domain_hint") }}
          <b class="text-corp break-all">{{ domainName || "myschool" }}.{{ origin }}</b>
        </span>
      </p>
    </div>
  </div>
</template>

<script setup>
import locationSelect from "./locationSelect.vue";

const props = defineProps({
  locations: {
    type: Object,
    required: true,
  },
  errors: {
    type: Object,
    required: true,
  },
});

const origin = ref("");
const domainName = ref("");
const { errors, locations } = toRefs(props);

onMounted(() => {
  const host = window.location.host; // без http/https и порта
  // убираем www.
  const cleanHost = host.replace(/^www\./, "");
  const parts = cleanHost.split(".");

  if (parts.length > 2) {
    // если есть поддомен → берём последние 2 части (например easyspeak.kz)
    origin.value = parts.slice(-2).join(".");
  } else {
    // если без поддомена → берём как есть
    origin.value = cleanHost;
  }
});

</script>
