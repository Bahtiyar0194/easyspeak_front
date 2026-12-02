import { applyBranding, forcedThemeOf, isBrandedPath } from "../utils/schoolBranding";

export const useSchoolStore = defineStore('school', {
    state: () => ({
        schoolData: null,
        isAiSchoolDomain: false,
        // Первый ответ school/get получен — до него не показываем ни логотип школы, ни EasySpeak
        schoolLoaded: false,
        // Открыта страница кабинета или входа — там действует оформление школы
        brandingOn: false
    }),

    getters: {
        // Репетитор — школа из одного человека: без администраторов и учителей
        isTutor: (state) => Number(state.schoolData?.is_tutor) === 1,
        // Школа закрепила светлую или тёмную тему — переключатель темы не нужен
        // (только в кабинете и на страницах входа)
        forcedTheme: (state) => state.brandingOn ? forcedThemeOf(state.schoolData?.theme_id) : null,
        logoUrl: (state) => {
            const file = state.schoolData?.light_theme_logo;
            return file ? `${useRuntimeConfig().public.apiBase}/school/get_logo/${file}/light_logo` : null;
        },
        darkLogoUrl: (state) => {
            const file = state.schoolData?.dark_theme_logo || state.schoolData?.light_theme_logo;
            const variable = state.schoolData?.dark_theme_logo ? "dark_logo" : "light_logo";
            return file ? `${useRuntimeConfig().public.apiBase}/school/get_logo/${file}/${variable}` : null;
        },
    },

    actions: {
        // Вызывается при каждом переходе (plugins/initSchool.client.js)
        syncBranding(path) {
            const on = isBrandedPath(path);
            if (on === this.brandingOn) return;
            this.brandingOn = on;
            if (this.schoolLoaded) {
                applyBranding(this.schoolData, { persist: false, show: on });
            }
        },

        setDefaultIcons() {
            const defaultIcons = [
                { size: 36, rel: "android-touch-icon", icon_name: "android-icon" },
                { size: 48, rel: "android-touch-icon", icon_name: "android-icon" },
                { size: 72, rel: "android-touch-icon", icon_name: "android-icon" },
                { size: 96, rel: "android-touch-icon", icon_name: "android-icon" },
                { size: 144, rel: "android-touch-icon", icon_name: "android-icon" },
                { size: 192, rel: "android-touch-icon", icon_name: "android-icon" },
                { size: 57, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 60, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 72, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 114, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 120, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 144, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 152, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 180, rel: "apple-touch-icon", icon_name: "apple-icon" },
                { size: 16, rel: "icon", icon_name: "favicon" },
                { size: 32, rel: "icon", icon_name: "favicon" },
                { size: 96, rel: "icon", icon_name: "favicon" }
            ];

            for (let icon of defaultIcons) {
                const link = document.createElement('link');
                link.rel = icon.rel;
                link.sizes = `${icon.size}x${icon.size}`;
                link.type = "image/png";
                link.href = `/${icon.icon_name}-${icon.size}x${icon.size}.png`;
                document.head.appendChild(link);
            }
        },

        async getSchool() {
            const { $axiosPlugin } = useNuxtApp();
            const config = useRuntimeConfig();

            try {
                const response = await $axiosPlugin.post('school/get', {
                    subdomain: localStorage.getItem('subdomain')
                });

                if (response.data.school_id) {
                    const school = response.data;
                    this.schoolData = school;
                    this.schoolLoaded = true;
                    // Если это AI школа
                    this.isAiSchoolDomain = school.school_domain === 'ai';

                    // Цвет, шрифты и тема школы
                    this.brandingOn = isBrandedPath(window.location.pathname);
                    applyBranding(school, { show: this.brandingOn });

                    const dynamicManifest = {
                        name: school.school_name,
                        short_name: school.school_name,
                        description: school.school_name,
                        start_url: `${window.location.protocol}//${window.location.host}`,
                        scope: `${window.location.protocol}//${window.location.host}`,
                        display: "standalone",
                        orientation: "portrait",
                        background_color: "#ffffff",
                        theme_color: "#ffffff",
                        icons: school.manifest_icons
                    };

                    const manifestLink = document.createElement('link');
                    manifestLink.rel = 'manifest';
                    const stringManifest = JSON.stringify(dynamicManifest);
                    const blob = new Blob([stringManifest], { type: 'application/json' });
                    manifestLink.href = URL.createObjectURL(blob);
                    document.head.appendChild(manifestLink);

                    if (school.favicons?.length > 0) {
                        for (let fav of school.favicons) {
                            const link = document.createElement('link');
                            link.rel = fav.rel;
                            link.sizes = `${fav.size}x${fav.size}`;
                            link.type = "image/png";
                            if (school.favicon) {
                                link.href = `${config.public.apiBase}/school/get_favicon/${school.school_id}/${fav.icon_name}-${fav.size}x${fav.size}.png`;
                            } else {
                                link.href = `/${fav.icon_name}-${fav.size}x${fav.size}.png`;
                            }
                            document.head.appendChild(link);
                        }
                    } else {
                        this.setDefaultIcons();
                    }

                } else {
                    this.schoolData = null;
                    this.schoolLoaded = true;
                    applyBranding(null);
                    this.setDefaultIcons();
                }

            } catch (err) {
                this.schoolLoaded = true;
                if (err.response) {
                    navigateTo({
                        path: '/error',
                        query: { status: err.response.status }
                    });
                } else {
                    navigateTo('/error');
                }
            }
        },

        async resetSchool() {
            localStorage.removeItem('subdomain');
            this.schoolData = null;
            await this.getSchool();
        }
    }
});
