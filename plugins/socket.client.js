import { io } from 'socket.io-client';
import { defineNuxtPlugin, useRuntimeConfig } from "nuxt/app";

// Токен входа (cookie sanctum.token.cookie). Сокет-сервер передаёт его
// бэкенду, чтобы узнать, кто подключился и ведёт ли он урок: команды учителя
// (открыть задание, материал, тест, управление доской) пересылаются только
// от него. Читаем при каждом (пере)подключении — токен мог смениться
const readToken = () => {
    const match = document.cookie.match(/(?:^|;\s*)sanctum\.token\.cookie=([^;]*)/);
    if (!match) return null;
    try {
        const value = decodeURIComponent(match[1]);
        return value.replace(/^"|"$/g, '') || null;
    } catch (e) {
        return null;
    }
};

export default defineNuxtPlugin((nuxtApp) => {
    const config = useRuntimeConfig();

    const socket = io(config.public.socketBase, {
        auth: (cb) => cb({ token: readToken() }),
    });

    nuxtApp.provide('socketPlugin', socket);
});
