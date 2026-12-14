<template>
  <loader v-if="pending" :className="'full-overlay'" :showPendingText="true" />
  <div class="custom-grid">
    <div class="col-span-12">
      <h1>{{ pageTitle }}</h1>
    </div>
    <div
      v-for="(level, levelIndex) in levels"
      :key="levelIndex"
      class="col-span-12 lg:col-span-4"
    >
      <button type="button" @click="selectLevel(levelIndex)">
        <div class="card relative overflow-hidden group">
          <div class="relative w-full aspect-[3/2]">
            <courseCover
              :slug="level.course_name_slug"
              :poster="level.course_poster_file"
            />
          </div>

          <div
            class="absolute left-0 bottom-0 w-full h-12 group-hover:h-full transition-all duration-200 bg-black bg-opacity-60 flex justify-center items-center group-hover:items-center p-4"
          >
            <div class="flex flex-col gap-y-1">
              <h3 class="mb-0 text-white text-center">
                {{ level.level_name }}
              </h3>
            </div>
          </div>
        </div>
      </button>
    </div>
  </div>

  <client-only>
    <modal
      :show="levelModalIsVisible"
      :onClose="() => (levelModalIsVisible = false)"
      :className="'modal-lg'"
      :showLoader="pendingSend"
      :closeOnClickSelf="false"
    >
      <template v-slot:header_content>
        <h4 v-if="currentLevel">{{ currentLevel.level_name }}</h4>
      </template>
      <template v-slot:body_content>
        <form @submit.prevent="sendRequest" ref="formRef">
          <div class="custom-grid">
            <div class="col-span-12">
              <div class="bg-corp text-white p-4 rounded-xl">
                <p class="mb-1">
                  <b>
                    {{ $t("pages.courses.modal.description") }}
                  </b>
                </p>
              </div>
            </div>

            <div class="col-span-12">
              <p class="mb-1 text-inactive">
                {{ $t("pages.training_types.select") }}:
              </p>
              <div class="flex flex-col gap-y-2">
                <label
                  v-for="type in trainingTypes"
                  :key="type"
                  class="custom-radio"
                >
                  <input type="radio" :value="type" v-model="trainingType" />
                  <span>{{ $t("pages.training_types.types." + type) }}</span>
                </label>
              </div>
            </div>

            <template v-if="trainingType === 'with_the_teacher'">
              <div
                v-for="(level, index) in selections"
                :key="index"
                class="col-span-12"
              >
                <div class="form-group-border select active label-active">
                  <i class="pi pi-map-marker"></i>
                  <select
                    v-model="level.selectedId"
                    @change="onSelectLocation(index)"
                    :name="
                      index === selections.length - 1 ? 'location_id' : null
                    "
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
                      'label-error':
                        errors.location_id && index === selections.length - 1,
                    }"
                  >
                    {{
                      $t(
                        index > 0
                          ? "form.select_an_internal_point"
                          : "form.select_a_point",
                      )
                    }}
                  </label>
                </div>
              </div>

              <div class="col-span-12" v-if="schools.length > 0">
                <div class="form-group-border select active label-active">
                  <i class="pi pi-building-columns"></i>
                  <select name="school_id">
                    <option disabled selected value="">
                      {{ $t("form.select_a_school") }}
                    </option>
                    <option
                      v-for="school in schools"
                      :key="school.school_id"
                      :value="school.school_id"
                      v-text="
                        decodeEntities(`${school.school_name} (${school.full_school_name})`)
                      "
                    />
                  </select>
                  <label
                    :class="{
                      'label-error': errors.school_id,
                    }"
                  >
                    {{ $t("form.select_a_school") }}
                  </label>
                </div>
              </div>

              <div
                v-if="
                  errors.school_id && schools.length === 0 && selectedLocationId
                "
                class="col-span-12"
              >
                <p class="text-danger mb-0">
                  {{ $t("form.schools_not_found") }}
                </p>
              </div>
            </template>

            <button type="submit" class="btn btn-primary">
              <i class="pi pi-arrow-right"></i>
              {{ $t("continue") }}
            </button>
          </div>
        </form>
      </template>
    </modal>
  </client-only>
</template>

<script setup>
import { useCrumbLabels } from "~/composables/useCrumbLabels";
import modal from "../../../components/ui/modal.vue";
import courseCover from "../../../components/courses/courseCover.vue";
import loader from "../../../../components/ui/loader.vue";
import { isSubdomain } from "../../../utils/isSubdomain";
import { decodeEntities } from "../../../utils/decodeEntities";
import { useRouter } from "nuxt/app";
import { useRoute } from "vue-router";

const { setCrumbLabels } = useCrumbLabels();
const authUser = useSanctumUser();
const { localeProperties } = useI18n();
const config = useRuntimeConfig();
const router = useRouter();
const route = useRoute();
const course_slug = route.params.course;

const trainingTypes = ref(["self_study", "with_the_teacher"]);
const trainingType = ref(trainingTypes.value[0]);

const { $axiosPlugin } = useNuxtApp();
const api = useServerApi();
const currentLevel = ref(null);
const levelModalIsVisible = ref(false);
const pendingSend = ref(false);
const errors = ref([]);
const formRef = ref(null);

const locations = ref([]);
const selectedLocationId = ref(null);
const selections = ref([]);
const schools = ref([]);

// Курс и уровни грузятся на сервере — поисковик видит их в HTML
const { data, pending, error } = await useAsyncData("public-course-" + course_slug, () =>
  api("courses/get_levels_index/" + encodeURIComponent(course_slug)),
);
const course = computed(() => data.value?.course || null);
const levels = computed(() => data.value?.levels || []);
const pageTitle = computed(() => course.value?.course_name || "");

// Нет курса — страница 404 (error.vue) с настоящим кодом ответа для поисковика.
// Прочие ошибки API — код ответа, а в браузере — страница /error, как раньше
if (error.value?.statusCode === 404) {
  throw createError({ statusCode: 404, fatal: true });
}
if (error.value && import.meta.server) {
  setResponseStatus(useRequestEvent(), error.value.statusCode || 500);
}

// Названия для «хлебных крошек» (components/ui/breadcrumb.vue)
watch(
  pageTitle,
  (name) => {
    if (name) setCrumbLabels({ course: name });
  },
  { immediate: true },
);

const requestUrl = useRequestURL();
const { t } = useI18n();
usePageSeo({
  title: pageTitle,
  description: () => decodeEntities(course.value?.course_description || "") || t("pages.courses.seo_description"),
  // schema.org Course: название, описание, кто проводит
  jsonLd: () =>
    course.value && {
      "@context": "https://schema.org",
      "@type": "Course",
      name: course.value.course_name,
      description:
        decodeEntities(course.value.course_description || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() ||
        course.value.course_name,
      provider: {
        "@type": "Organization",
        name: course.value.school_name || "EasySpeak",
        sameAs: requestUrl.origin,
      },
    },
});

const getCities = async () => {
  await $axiosPlugin
    .get("/locations/get")
    .then((res) => {
      locations.value = res.data;
    })
    .catch((err) => {
      if (err.response) {
        router.push({
          path: "/error",
          query: {
            status: err.response.status,
            message: err.response.data.message,
            url: err.request.responseURL,
          },
        });
      } else {
        router.push("/error");
      }
    });
};

const getSchools = async (location_id) => {
  pendingSend.value = true;
  schools.value = [];
  await $axiosPlugin
    .get("/school/get_schools_from_city/" + location_id)
    .then((res) => {
      pendingSend.value = false;
      schools.value = res.data;
    })
    .catch((err) => {
      if (err.response) {
        router.push({
          path: "/error",
          query: {
            status: err.response.status,
            message: err.response.data.message,
            url: err.request.responseURL,
          },
        });
      } else {
        router.push("/error");
      }
    });
};

const selectLevel = (levelIndex) => {
  currentLevel.value = levels.value[levelIndex];
  if (!isSubdomain()) {
    levelModalIsVisible.value = true;
  } else {
    if (authUser.value) {
      router.push(
        "/dashboard/courses/" +
          currentLevel.value.course_name_slug +
          "/" +
          currentLevel.value.level_slug,
      );
    } else {
      router.push(
        "/auth/register?course=" + currentLevel.value.course_name_slug,
      );
    }
  }
};

const onSelectLocation = (levelIndex) => {
  selectedLocationId.value = null;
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
  } else {
    getSchools(selectedOption.location_id);
    selectedLocationId.value = selectedOption.location_id;
  }
};

const sendRequest = async () => {
  pendingSend.value = true;
  const formData = new FormData(formRef.value);
  formData.append("lang", localeProperties.value.code);

  if (trainingType.value === "with_the_teacher") {
    await $axiosPlugin
      .post("/courses/send_request", formData)
      .then((res) => {
        const url =
          window.location.protocol +
          "//" +
          res.data +
          "." +
          window.location.host +
          "/auth/register?course=" +
          currentLevel.value.course_name_slug;
        window.location.href = url;
      })
      .catch((err) => {
        if (err.response) {
          if (err.response.status == 422) {
            errors.value = err.response.data;
            pendingSend.value = false;
          } else {
            router.push({
              path: "/error",
              query: {
                status: err.response.status,
                message: err.response.data.message,
                url: err.request.responseURL,
              },
            });
          }
        } else {
          router.push("/error");
        }
      });
  } else {
    const url =
      window.location.protocol +
      "//ai." +
      window.location.host +
      "/auth/register?course=" +
      currentLevel.value.course_name_slug;
    window.location.href = url;
  }
};

onMounted(() => {
  getCities();
  if (error.value) {
    router.push({
      path: "/error",
      query: { status: error.value.statusCode, message: error.value.data?.message },
    });
  }
});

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
