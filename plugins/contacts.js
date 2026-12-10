// Реквизиты есть на ru и kk; для остальных языков (en, uz, ky) — русские
const withRuFallback = (obj) => {
    for (const [k, v] of Object.entries(obj)) {
        if (v && typeof v === 'object') obj[k] = withRuFallback(v);
    }
    if (!('ru' in obj)) return obj;
    return new Proxy(obj, {
        get: (target, prop) => (prop in target || typeof prop !== 'string' || !/^[a-z]{2}$/.test(prop) ? target[prop] : target.ru),
    });
};

export default defineNuxtPlugin(() => {
    const contacts = withRuFallback({
        url: 'easyspeak.kz',
        name: 'EasySpeak', // Не удалять
        site_name: 'EasySpeak.kz',
        email: 'info@easyspeak.kz',
        phone: '+77009835256',
        phone_format: '+7 (700) 983 5256',
        bin: '250640004519',
        postal_code: '090000',
        vat_percent: 12.00,

        founder: 'Кажмухамбетов Айбек Сатыполдиевич',
        founder_short: 'Кажмухамбетов А.С.',
                
        legal_name: {
            ru: 'ТОО "EasySpeak"',
            kk: '"EasySpeak" ЖШС'
        },

        legal_name_full: {
            ru: 'Товарищество с ограниченной ответственностью "EasySpeak"',
            kk: '"EasySpeak" жауапкершілігі шектеулі серіктестігі'
        },

        legal_address: {
            ru: 'Республика Казахстан, Западно-Казахстанская область, г. Уральск, ул. М. Ихсанова 38, н.п.2, каб 210',
            kk: 'Қазақстан Республикасы, Батыс Қазақстан облысы, Орал қ, М. Ықсанов көш 38, н.п.2, каб 210',
            map_link: 'https://yandex.kz/maps/-/CLAbqGk-'
        },
        fact_address: {
            ru: 'Республика Казахстан, Западно-Казахстанская область, г. Уральск, ул. М. Ихсанова 38, н.п.2, каб 210',
            kk: 'Қазақстан Республикасы, Батыс Қазақстан облысы, Орал қ, М. Ықсанов көш 38, н.п.2, каб 210'
        },

        bank: {
            name: {
                ru: 'АО "ForteBank"',
                kk: '"ForteBank" АҚ'
            },
            bik: 'IRTYKZKA',
            iik: 'KZ8096512F0008376088',
            currency: {
                iso: 'KZT',
                symbol: '₸',
                name: {
                    ru: 'Тенге',
                    kk: 'Теңге'
                }
            }
        },
    })

    return {
        provide: {
            contacts
        }
    }
})
