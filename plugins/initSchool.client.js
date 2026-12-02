export default defineNuxtPlugin(() => {
    const schoolStore = useSchoolStore();
    schoolStore.getSchool();

    // Оформление школы — только в кабинете и на страницах входа
    useRouter().afterEach((to) => schoolStore.syncBranding(to.path));
});
