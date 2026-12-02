
'use strict';

const mgu = require('./kit/mgu');
const Vehicle = require('./vehicle');
const Lighting = require('./lighting');
const LightingControl = require('./lighting_control');
const FLM02Adapter = require('./flm02_adapter');

const MODES = [
    'alternating',
    'double',
    'triple',
    'rapid',
    'wave',
    'custom'
];

const INTERVALS = ['100', '200', '300', '400', '500'];

const PATTERNS = {
    alternating: [1, 0, 2, 0],
    double:      [1, 0, 1, 0, 2, 0, 2, 0],
    triple:      [1, 0, 1, 0, 1, 0, 2, 0, 2, 0, 2, 0],
    rapid:       [3, 0],
    wave:        [1, 3, 2, 0],
    custom:      [1, 2, 3, 0, 3, 0]
};


const LIGHTS = [
    'high', 'low', 'fog',
    'drl', 'turn', 'position'
];

const PRESETS = {
    high: ['high'],
    low: ['low'],
    fog: ['fog'],
    high_fog: ['high', 'fog'],
    low_fog: ['low', 'fog'],
    drl: ['drl'],
    m_show: ['drl', 'position'],
    full: LIGHTS,
    custom: []
};

const PRESET_KEYS = Object.keys(PRESETS);

const PRESET_NAMES = [
    'High Beam',
    'Low Beam',
    'Fog Lights',
    'High + Fog',
    'Low + Fog',
    'Angel Eyes',
    'M Show',
    'Full Show',
    'Custom'
];

const NAMES = {
    en: [
        'Alternating',
        'Double Flash',
        'Triple Flash',
        'Rapid Flash',
        'Wave',
        'Custom'
    ],
    ru: [
        'Р В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎСџР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІР‚СњР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВµР В Р’В Р В Р вЂ№Р В Р’В Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВµР В Р’В Р вЂ™Р’В Р В Р Р‹Р вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВµР В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В¦Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В¦Р В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р Р†РІР‚С›РІР‚вЂњР В Р’В Р вЂ™Р’В Р В Р вЂ Р Р†Р вЂљРЎвЂєР Р†Р вЂљРІР‚Сљ',
        'Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎС™Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р вЂ Р Р†Р вЂљРЎвЂєР Р†Р вЂљРІР‚СљР В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В¦Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р вЂ Р Р†Р вЂљРЎвЂєР Р†Р вЂљРІР‚Сљ',
        'Р В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІР‚С”Р В Р’В Р В Р вЂ№Р В Р’В Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р вЂ Р Р†Р вЂљРЎвЂєР Р†Р вЂљРІР‚СљР В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В¦Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р вЂ Р Р†Р вЂљРЎвЂєР Р†Р вЂљРІР‚Сљ',
        'Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р вЂ™Р’ВР В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р Р†РІР‚С›РІР‚вЂњР В Р’В Р В Р вЂ№Р В Р’В Р РЋРІР‚СљР В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р РЋРІвЂћСћР В Р’В Р В Р вЂ№Р В Р’В Р Р†Р вЂљРЎв„ўР В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р Р†РІР‚С›РІР‚вЂњР В Р’В Р вЂ™Р’В Р В Р вЂ Р Р†Р вЂљРЎвЂєР Р†Р вЂљРІР‚Сљ',
        'Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†РІР‚С›РЎС›Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В»Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В¦Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В°',
        'Р В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎСџР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В»Р В Р’В Р В Р вЂ№Р В Р’В Р В РІР‚В°Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В·Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В°Р В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р РЋРІвЂћСћР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВµР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В»Р В Р’В Р В Р вЂ№Р В Р’В Р В РІР‚В°Р В Р’В Р В Р вЂ№Р В Р’В Р РЋРІР‚СљР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎСљР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљР’ВР В Р’В Р вЂ™Р’В Р В Р вЂ Р Р†Р вЂљРЎвЂєР Р†Р вЂљРІР‚Сљ'
    ]
};

mgu.run({
    async start(ctx) {

        const lightingControl = new LightingControl(ctx);
        const flm02Adapter = new FLM02Adapter(ctx);
        lightingControl.bindAdapter(flm02Adapter);
        lightingControl.startWatchdog();

        lightingControl.init().catch((e) => {
            ctx.log.warn('Lighting control: ' + String(e));
        });

        let running = false;
        let startedAt = 0;
        let vehiclePage = false;
        let vehicle = null;
        let scanBusy = false;
        let scanGeneration = 0;
        let scanStatus = 'idle';
        let scanUnits = [];
        let scanError = '';
        let lighting = null;
        let lightingPage = false;
        let lightingBusy = false;
        let lightingGeneration = 0;

        function mode() {
            const value = ctx.settings.get('mode');
            return MODES.indexOf(value) >= 0
                ? value : MODES[0];
        }

        function interval() {
            const value = String(ctx.settings.get('interval'));
            return INTERVALS.indexOf(value) >= 0
                ? Number(value) : 200;
        }


        function preset() {
            const value = ctx.settings.get('lighting');
            return PRESET_KEYS.indexOf(value) >= 0
                ? value : 'high';
        }

        function selectedLights() {
            if (preset() === 'custom') {
                return LIGHTS.filter(
                    key => ctx.settings.get(key) === 'on'
                );
            }

            return PRESETS[preset()];
        }

        function stop() {
            running = false;
            startedAt = 0;

            lightingControl.stop();
            flm02Adapter.restore();
        }

        ctx.ui.onClick('BTN_START', () => {
            if (!running && selectedLights().length === 0) {
                return;
            }

            if (favoritesPage || vehiclePage) return;
            if (running) {
                stop();
                return;
            }

            running = true;
            startedAt = Date.now();
        });

        ctx.ui.onClick('BTN_STOP', stop);

        ctx.ui.onClick('BTN_LIGHTS', () => {
            if (favoritesPage || vehiclePage) return;
            const index = PRESET_KEYS.indexOf(preset());

            ctx.settings.set(
                'lighting',
                PRESET_KEYS[(index + 1) % PRESET_KEYS.length]
            );

            if (selectedLights().length === 0) {
                stop();
            }

            startedAt = Date.now();
        });

        ctx.ui.onClick('BTN_SPEED', () => {
            const index = INTERVALS.indexOf(
                String(interval())
            );

            ctx.settings.set(
                'interval',
                INTERVALS[(index + 1) % INTERVALS.length]
            );

            startedAt = Date.now();
        });

        ctx.ui.onVisible((name, visible) => {
            if (name === 'MAIN' && !visible) {
                stop();
                closeVehicle();
            }
        });



        // Favorites Canvas

        const MAX_FAVORITES = 20;

        let favorites = ctx.settings.get('_favorites');

        if (!Array.isArray(favorites)) {
            favorites = [];
        }

        favorites = favorites.filter(
            f => f && typeof f.name === 'string'
                && Array.isArray(f.lights)
                && MODES.indexOf(f.mode) >= 0
                && INTERVALS.indexOf(String(f.interval)) >= 0
        ).slice(0, MAX_FAVORITES);

        let favoriteIndex = 0;
        let favoritesPage = false;
        let pendingDelete = false;

        function persistFavorites() {
            ctx.settings.set('_favorites', favorites);
        }

        function currentFavorite() {
            return favorites[favoriteIndex] || null;
        }

        function toggleFavorites() {
            if (vehiclePage) return;
            stop();
            pendingDelete = false;
            favoritesPage = !favoritesPage;
        }

        function saveFavorite() {
            pendingDelete = false;

            if (favorites.length >= MAX_FAVORITES) return;

            const lights = selectedLights().slice();

            if (!lights.length) return;

            let number = 1;

            while (favorites.some(
                f => f.name === 'Preset ' + number
            )) {
                number++;
            }

            favorites.push({
                name: 'Preset ' + number,
                lights: lights,
                mode: mode(),
                interval: interval()
            });

            favoriteIndex = favorites.length - 1;
            persistFavorites();
        }

        function moveFavorite(direction) {
            pendingDelete = false;

            if (!favorites.length) return;

            favoriteIndex = (
                favoriteIndex + direction + favorites.length
            ) % favorites.length;
        }

        function loadFavorite() {
            const f = currentFavorite();

            if (!f) return;

            stop();

            LIGHTS.forEach(key => {
                ctx.settings.set(
                    key,
                    f.lights.indexOf(key) >= 0
                        ? 'on' : 'off'
                );
            });

            ctx.settings.set('lighting', 'custom');
            ctx.settings.set('mode', f.mode);
            ctx.settings.set('interval', String(f.interval));

            favoritesPage = false;
            pendingDelete = false;
        }

        function deleteFavorite() {
            if (!currentFavorite()) return;

            if (!pendingDelete) {
                pendingDelete = true;
                return;
            }

            favorites.splice(favoriteIndex, 1);

            favoriteIndex = Math.max(
                0,
                Math.min(favoriteIndex, favorites.length - 1)
            );

            pendingDelete = false;
            persistFavorites();
        }

        ctx.ui.onClick('BTN_FAVORITES', toggleFavorites);

        function drawFavorites() {
            const t = ctx.theme();
            const ru = ctx.settings.get('language') === 'ru';
            const cv = ctx.canvas(1600, 520).clear(t.bg);
            const f = currentFavorite();

            cv.fillRect(45, 28, 18, 42, '#79C9FF');
            cv.fillRect(68, 28, 18, 42, '#2457B5');
            cv.fillRect(91, 28, 18, 42, '#E52942');

            cv.text(
                ru ? 'Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†Р вЂљРЎСљР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎв„ўР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎв„ўР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎвЂќР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎвЂє' : 'FAVORITES',
                130, 60, 42, t.text,
                {font: 'bold'}
            );

            cv.text(
                favorites.length + ' / 20',
                1500, 60, 32, t.dim,
                {align: 'right'}
            );

            cv.roundRect(
                40, 100, 1520, 155, 15, '#242830'
            );

            cv.text(
                f ? (favoriteIndex + 1) + '. ' + f.name
                  : (ru ? 'Р В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎв„ўР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВµР В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р РЋРІвЂћСћ Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІР‚СњР В Р’В Р В Р вЂ№Р В Р’В Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВµР В Р’В Р В Р вЂ№Р В Р’В Р РЋРІР‚СљР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВµР В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р РЋРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В ' : 'No presets'),
                800, 160, 40, t.text,
                {align: 'center', font: 'bold'}
            );

            cv.text(
                f ? f.lights.join(' + ').toUpperCase()
                    + ' | ' + f.mode
                    + ' | ' + f.interval + ' ms'
                  : (ru ? 'Р В Р’В Р вЂ™Р’В Р В Р’В Р В РІР‚в„–Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р вЂ™Р’В¦Р В Р’В Р В Р вЂ№Р В Р’В Р Р†Р вЂљРЎв„ўР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В°Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В¦Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљР’ВР В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р РЋРІвЂћСћР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’Вµ Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎСљР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎС›Р В Р’В Р вЂ™Р’В Р В Р Р‹Р вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В±Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљР’ВР В Р’В Р вЂ™Р’В Р В Р’В Р Р†Р вЂљР’В¦Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В°Р В Р’В Р В Р вЂ№Р В Р вЂ Р В РІР‚С™Р вЂ™Р’В Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљР’ВР В Р’В Р В Р вЂ№Р В Р’В Р Р†Р вЂљРІвЂћвЂ“'
                        : 'Save your current preset'),
                800, 215, 28, t.dim,
                {align: 'center'}
            );

            function button(key, label, x, y, color, fn, enabled) {
                cv.roundRect(
                    x, y, 490, 85, 12,
                    enabled ? color : '#20242A'
                );

                cv.text(
                    label, x + 245, y + 53, 30,
                    enabled ? '#FFFFFF' : '#666B73',
                    {align: 'center', font: 'label'}
                );

                if (enabled) {
                    cv.target(x, y, 490, 85, fn, key, 12);
                }
            }

            button(
                'prev', ru ? 'Р В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎв„ўР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†Р вЂљРЎСљР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎС™' : 'PREVIOUS',
                40, 280, '#303B49',
                () => moveFavorite(-1),
                favorites.length > 1
            );

            button(
                'save', ru ? 'Р В Р’В Р вЂ™Р’В Р В Р’В Р В РІР‚в„–Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎвЂќР В Р’В Р вЂ™Р’В Р В РЎС›Р РЋРІР‚в„ўР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎв„ўР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІР‚С”Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В¬' : 'SAVE',
                555, 280, '#234735',
                saveFavorite,
                favorites.length < MAX_FAVORITES
                    && selectedLights().length > 0
            );

            button(
                'next', ru ? 'Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎС™Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРІР‚СњР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎвЂєР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎвЂє' : 'NEXT',
                1070, 280, '#303B49',
                () => moveFavorite(1),
                favorites.length > 1
            );

            button(
                'load', ru ? 'Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†Р вЂљРЎСљР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎв„ўР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†РІР‚С™Р’В¬Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†Р вЂљРЎСљР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІР‚С”Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В¬' : 'LOAD',
                40, 390, '#2457B5',
                loadFavorite, !!f
            );

            button(
                'delete',
                pendingDelete
                    ? (ru ? 'Р В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎСџР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎвЂќР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎС™Р В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІР‚С”Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†РІР‚С›РЎС›Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎвЂєР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎС™Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІР‚С”Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В¬' : 'CONFIRM')
                    : (ru ? 'Р В Р’В Р вЂ™Р’В Р В Р’В Р Р†РІР‚С™Р’В¬Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎС™Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРІР‚СњР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІР‚С”Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В¬' : 'DELETE'),
                555, 390, '#842D38',
                deleteFavorite, !!f
            );

            button(
                'back', ru ? 'Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†РІР‚С›РЎС›Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В«Р В Р’В Р вЂ™Р’В Р В РЎС›Р РЋРІР‚в„ўР В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРЎвЂќР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎС™' : 'BACK',
                1070, 390, '#303B49',
                toggleFavorites, true
            );

            return ctx.ui.image('MAIN_GFX', cv);
        }


        // Read-only vehicle diagnostics

        function openVehicle() {
            stop();
            favoritesPage = false;
            vehiclePage = true;
        }

        function closeVehicle() {
            closeLighting();
            vehiclePage = false;
            scanGeneration++;

            if (vehicle && scanBusy) {
                vehicle.cancel();
                scanStatus = 'cancelled';
                scanUnits = [];
            }
        }

        async function scanVehicle() {
            if (!vehiclePage || scanBusy || lightingBusy) return;

            stop();
            scanBusy = true;
            scanStatus = 'scanning';
            flm02Adapter.stop();
            scanUnits = [];
            scanError = '';

            const generation = ++scanGeneration;

            try {
                if (!vehicle) {
                    vehicle = new Vehicle(ctx);
                    await vehicle.init();
                }

                if (generation !== scanGeneration) return;

                if (!vehicle.link.ready ||
                    !vehicle.link.available) {
                    scanStatus = 'unavailable';
                    return;
                }

                const units = await vehicle.scan();

                if (generation !== scanGeneration) return;

                scanUnits = Array.isArray(units) ? units : [];

                const detected = flm02Adapter.init(scanUnits);

                ctx.log.info(
                    'FLM02 detected: ' + detected
                );
                scanStatus = vehicle.status;
                scanError = vehicle.error || '';

            } catch (e) {
                if (generation === scanGeneration) {
                    scanStatus = 'error';
                    scanError = String(e.message || e);
                    vehicle = null;
                }
            } finally {
                scanBusy = false;
            }
        }

        function openLighting() {
            if (!vehiclePage || scanBusy || lightingBusy) return;
            if (!vehicle || scanStatus !== 'connected') return;

            stop();

            lighting = new Lighting(vehicle);
            lighting.detect();
            lightingPage = true;
        }

        function closeLighting() {
            lightingPage = false;
            lightingGeneration++;

            if (vehicle && lightingBusy) {
                vehicle.cancel();
            }

            lighting = null;
        }

        async function refreshLighting() {
            if (!vehiclePage || !lightingPage ||
                !lighting || lightingBusy || scanBusy) {
                return;
            }

            lightingBusy = true;

            const generation = ++lightingGeneration;
            const current = lighting;

            try {
                for (const module of current.modules) {
                    if (generation !== lightingGeneration) break;
                    if (!vehiclePage || !lightingPage) break;
                    if (!module.profile) continue;

                    await current.readModule(
                        module.address,
                        () => vehiclePage && lightingPage &&
                            generation === lightingGeneration
                    );

                    if (generation !== lightingGeneration) break;
                    if (!vehiclePage || !lightingPage) break;

                    if (module.profile === 'FLM02') {
                        const channels = await current.readChannels(
                            module.address
                        );

                        if (generation !== lightingGeneration) break;
                        if (!vehiclePage || !lightingPage) break;

                        module.channels = channels;
                        ctx.log.info(
                            'FLM02 channels: ' +
                            (channels ? channels.length : 'no data')
                        );
                    }
                }
            } catch (e) {
                ctx.log.error('Lighting diagnostics', e);
            } finally {
                lightingBusy = false;
            }
        }

        let showFLM02Channels = false;

        function drawFLM02Channels() {
            const t = ctx.theme();
            const cv = ctx.canvas(1600, 520).clear(t.bg);

            cv.text(
                'FLM02 CHANNELS',
                45, 50, 36, t.text,
                {font: 'bold'}
            );

            cv.text(
                'READ ONLY',
                1540, 50, 24, '#79C9FF',
                {align: 'right'}
            );

            [0x43, 0x44].forEach((address, index) => {
                const x = index === 0 ? 40 : 810;

                const module = lighting
                    ? lighting.modules.find(
                        m => m.address === address
                    )
                    : null;

                const channels = module && module.channels
                    ? module.channels : [];

                cv.roundRect(
                    x, 70, 750, 340, 12, '#242830'
                );

                cv.text(
                    index === 0
                        ? 'LEFT FLM02'
                        : 'RIGHT FLM02',
                    x + 20, 100, 26, '#79C9FF',
                    {font: 'bold'}
                );

                for (let i = 0; i < 15; i++) {
                    const col = i < 8 ? 0 : 1;
                    const row = i < 8 ? i : i - 8;
                    const sx = x + 15 + col * 365;
                    const sy = 115 + row * 35;

                    const ch = lightingBusy
                        ? null
                        : channels.find(
                            c => c.channel === i + 1
                        );

                    cv.roundRect(
                        sx, sy, 355, 30, 5, '#191D24'
                    );

                    cv.text(
                        'CH ' + (i + 1),
                        sx + 10, sy + 22, 20, t.text
                    );

                    cv.text(
                        'PWM: ' + (ch ? ch.pwm : '--'),
                        sx + 105, sy + 22, 20, t.text
                    );

                    cv.text(
                        (ch ? ch.currentMa : '--') + ' mA',
                        sx + 340, sy + 22, 20, t.text,
                        {align: 'right'}
                    );
                }
            });

            cv.text(
                lightingBusy
                    ? 'READING ECU DATA...'
                    : 'RAW DIAGNOSTIC VALUES - UNVERIFIED',
                800, 432, 20, '#E5B45A',
                {align: 'center'}
            );

            cv.roundRect(
                40, 445, 740, 55, 10, '#2457B5'
            );

            cv.text(
                lightingBusy ? 'PLEASE WAIT' : 'REFRESH',
                410, 481, 26, '#FFFFFF',
                {align: 'center'}
            );

            if (!lightingBusy) {
                cv.target(
                    40, 445, 740, 55,
                    refreshLighting, 'channels_refresh', 10
                );
            }

            cv.roundRect(
                800, 445, 760, 55, 10, '#303B49'
            );

            cv.text(
                'BACK TO TEMPERATURE',
                1180, 481, 26, '#FFFFFF',
                {align: 'center'}
            );

            cv.target(
                800, 445, 760, 55,
                () => { showFLM02Channels = false; },
                'channels_back', 10
            );

            return ctx.ui.image('MAIN_GFX', cv);
        }

        function drawLighting() {
            if (showFLM02Channels) {
                return drawFLM02Channels();
            }
            const t = ctx.theme();
            const cv = ctx.canvas(1600, 520).clear(t.bg);

            cv.fillRect(45, 28, 18, 42, '#79C9FF');
            cv.fillRect(68, 28, 18, 42, '#2457B5');
            cv.fillRect(91, 28, 18, 42, '#E52942');

            cv.text(
                'LIGHTING DIAGNOSTICS',
                130, 60, 40, t.text,
                {font: 'bold'}
            );

            cv.text(
                'READ ONLY',
                1540, 60, 26, '#79C9FF',
                {align: 'right'}
            );

            cv.roundRect(
                1050, 20, 260, 55, 10, '#2457B5'
            );

            cv.text(
                'CHANNELS',
                1180, 56, 24, '#FFFFFF',
                {align: 'center'}
            );

            cv.target(
                1050, 20, 260, 55,
                () => { showFLM02Channels = true; },
                'open_channels', 10
            );

            [0x43, 0x44].forEach((address, index) => {
                const x = index === 0 ? 40 : 810;

                const module = lighting
                    ? lighting.modules.find(
                        m => m.address === address
                    )
                    : null;

                const variant = module
                    ? module.variant : null;

                const temperature = module
                    ? module.temperature : null;

                cv.roundRect(
                    x, 90, 750, 300, 15, '#242830'
                );

                cv.text(
                    'FLM ' + (index + 1),
                    x + 25, 130, 34, t.text,
                    {font: 'bold'}
                );

                cv.text(
                    '0x' + address.toString(16).toUpperCase(),
                    x + 725, 130, 25, t.dim,
                    {align: 'right'}
                );

                cv.text(
                    module && module.profile
                        ? module.profile : 'UNKNOWN PROFILE',
                    x + 25, 165, 26,
                    module && module.profile
                        ? '#79C9FF' : '#A0A6AF'
                );

                cv.text(
                    'Type: ' + (variant ? variant.type : '--'),
                    x + 25, 200, 26, t.text
                );

                cv.text(
                    'Manufacturer: ' +
                    (variant ? variant.manufacturer : '--'),
                    x + 25, 233, 25, t.text
                );

                cv.text(
                    'Region: ' + (variant ? variant.region : '--'),
                    x + 25, 265, 25, t.dim
                );

                for (let i = 0; i < 6; i++) {
                    const sx = x + 20 + (i % 3) * 240;
                    const sy = 280 + Math.floor(i / 3) * 48;

                    const sensor = temperature
                        ? temperature.sensors[i] : null;

                    cv.roundRect(
                        sx, sy, 230, 42, 7, '#191D24'
                    );

                    cv.text(
                        'T' + (i + 1) + ': ' +
                        (sensor
                            ? sensor.candidateCelsius + ' C*'
                            : '-- C'),
                        sx + 115, sy + 28, 25, t.text,
                        {align: 'center'}
                    );
                }
            });

            cv.text(
                lightingBusy
                    ? 'READING DIAGNOSTIC DATA...'
                    : '* UNVERIFIED TEMPERATURE VALUES',
                800, 416, 22, '#E5B45A',
                {align: 'center'}
            );

            cv.roundRect(
                40, 435, 740, 65, 12,
                lightingBusy ? '#242830' : '#2457B5'
            );

            cv.text(
                lightingBusy ? 'PLEASE WAIT' : 'REFRESH DATA',
                410, 477, 28, '#FFFFFF',
                {align: 'center', font: 'bold'}
            );

            if (!lightingBusy) {
                cv.target(
                    40, 435, 740, 65,
                    refreshLighting, 'lighting_refresh', 12
                );
            }

            cv.roundRect(
                800, 435, 760, 65, 12, '#303B49'
            );

            cv.text(
                'BACK', 1180, 477, 28, '#FFFFFF',
                {align: 'center', font: 'bold'}
            );

            cv.target(
                800, 435, 760, 65,
                closeLighting, 'lighting_back', 12
            );

            return ctx.ui.image('MAIN_GFX', cv);
        }

        function drawVehicle() {
            const t = ctx.theme();
            const ru = ctx.settings.get('language') === 'ru';
            const cv = ctx.canvas(1600, 520).clear(t.bg);

            const tr = (en, rus) => ru ? rus : en;

            const statuses = {
                idle: tr('NOT CHECKED', '\u041d\u0415 \u041f\u0420\u041e\u0412\u0415\u0420\u0415\u041d\u041e'),
                scanning: tr('SCANNING...', '\u0421\u041a\u0410\u041d\u0418\u0420\u041e\u0412\u0410\u041d\u0418\u0415...'),
                connected: tr('ECU RESPONSE', '\u0415\u0421\u0422\u042c \u041e\u0422\u0412\u0415\u0422'),
                unavailable: tr('UNAVAILABLE', '\u041d\u0415\u0414\u041e\u0421\u0422\u0423\u041f\u041d\u041e'),
                no_response: tr('NO RESPONSE', '\u041d\u0415\u0422 \u041e\u0422\u0412\u0415\u0422\u0410'),
                cancelled: tr('CANCELLED', '\u041e\u0422\u041c\u0415\u041d\u0415\u041d\u041e'),
                error: tr('ERROR', '\u041e\u0428\u0418\u0411\u041a\u0410')
            };

            cv.fillRect(45, 28, 18, 42, '#79C9FF');
            cv.fillRect(68, 28, 18, 42, '#2457B5');
            cv.fillRect(91, 28, 18, 42, '#E52942');

            cv.text(
                tr('VEHICLE DIAGNOSTICS',
                   '\u0414\u0418\u0410\u0413\u041d\u041e\u0421\u0422\u0418\u041a\u0410'),
                130, 60, 42, t.text,
                {font: 'bold'}
            );

            cv.text(
                'TASU: ' + (statuses[scanStatus] || scanStatus),
                1540, 60, 28,
                scanStatus === 'connected' ? '#42C987' : t.dim,
                {align: 'right'}
            );

            const modules = [
                [0x10, 'BDC Gateway'],
                [0x40, 'BDC Body'],
                [0x43, 'FLM 1'],
                [0x44, 'FLM 2']
            ];

            modules.forEach((entry, index) => {
                const address = entry[0];
                const unit = scanUnits.find(
                    u => Number(u.address) === address
                );

                const y = 100 + index * 65;

                cv.roundRect(
                    40, y, 1520, 55, 10, '#242830'
                );

                cv.text(
                    entry[1], 65, y + 36, 30, t.text,
                    {font: 'bold'}
                );

                cv.text(
                    '0x' + address.toString(16).toUpperCase(),
                    650, y + 36, 26, t.dim
                );

                let label = 'NOT SCANNED';
                let color = '#A0A6AF';

                if (scanStatus === 'scanning') {
                    label = 'WAITING';
                } else if (unit && unit.sgbd) {
                    label = 'ID: ' + unit.sgbd;
                    color = '#42C987';
                } else if (unit) {
                    label = 'REPLIED / NO ID';
                    color = '#E5B45A';
                } else if (
                    scanStatus === 'connected' ||
                    scanStatus === 'no_response'
                ) {
                    label = 'NO RESPONSE';
                } else if (scanStatus !== 'idle') {
                    label = 'UNKNOWN';
                }

                cv.text(
                    label, 1525, y + 36, 26, color,
                    {align: 'right'}
                );
            });

            cv.text(
                'READ ONLY | ECU RESPONSES: ' + scanUnits.length,
                45, 390, 24, t.dim
            );

            if (scanError) {
                cv.text(
                    scanError.slice(0, 70),
                    1540, 390, 22, '#E52942',
                    {align: 'right'}
                );
            }

            const canScan = !scanBusy && !lightingBusy;

            const canLighting = canScan &&
                scanStatus === 'connected' &&
                !!vehicle;

            function vehicleButton(key, label, x, color, fn, enabled) {
                cv.roundRect(
                    x, 415, 490, 80, 12,
                    enabled ? color : '#242830'
                );

                cv.text(
                    label, x + 245, 465, 28,
                    enabled ? '#FFFFFF' : '#666B73',
                    {align: 'center', font: 'bold'}
                );

                if (enabled) {
                    cv.target(
                        x, 415, 490, 80,
                        fn, key, 12
                    );
                }
            }

            vehicleButton(
                'vehicle_scan',
                scanBusy ? 'PLEASE WAIT' : 'SCAN VEHICLE',
                40, '#2457B5',
                scanVehicle, canScan
            );

            vehicleButton(
                'vehicle_lighting',
                'LIGHTING',
                555, '#234735',
                openLighting, canLighting
            );

            vehicleButton(
                'vehicle_back',
                'BACK',
                1070, '#303B49',
                closeVehicle, true
            );

            return ctx.ui.image('MAIN_GFX', cv);
        }

        ctx.app.on('shutdown', () => {
            lightingControl.stopWatchdog();
            flm02Adapter.stop();
            lightingControl.stop();
            stop();
            closeVehicle();
        });


        ctx.loop('MAIN', 10, () => {
            if (vehiclePage && lightingPage) return drawLighting();
            if (vehiclePage) return drawVehicle();
            if (favoritesPage) return drawFavorites();

            const t = ctx.theme();
            const ru = ctx.settings.get('language') === 'ru';

            const selectedMode = mode();
            const selectedInterval = interval();
            const pattern = PATTERNS[selectedMode];

            const frame = running
                ? Math.floor(
                    (Date.now() - startedAt) / selectedInterval
                ) % pattern.length
                : 0;

            const state = running ? pattern[frame] : 0;

            const left = (state & 1) !== 0;
            const right = (state & 2) !== 0;

            const cv = ctx.canvas(1600, 520).clear(t.bg);

            const selected = selectedLights();

            function lamp(key, side, color) {
                if (selected.indexOf(key) < 0) {
                    return '#252A31';
                }

                if (!running) {
                    return '#526778';
                }

                return side ? color : '#252A31';
            }

            // BMW M colors
            cv.fillRect(45, 28, 18, 42, '#79C9FF');
            cv.fillRect(68, 28, 18, 42, '#2457B5');
            cv.fillRect(91, 28, 18, 42, '#E52942');

            cv.text(
                'ADVANCED LIGHTING',
                130, 60, 42, t.text,
                { font: 'bold' }
            );

            // Vehicle diagnostics button
            cv.roundRect(
                790, 20, 380, 65, 12, '#303B49'
            );

            cv.text(
                ru ? '\u0410\u0412\u0422\u041e\u041c\u041e\u0411\u0418\u041b\u042c' : 'VEHICLE',
                980, 61, 28, '#79C9FF',
                {align: 'center', font: 'bold'}
            );

            cv.target(
                790, 20, 380, 65,
                openVehicle, 'vehicle_open', 12
            );

            // Status
            cv.roundRect(
                1210, 20, 340, 65, 12, '#242830'
            );

            cv.text(
                running ? 'DEMO ON' : 'DEMO OFF',
                1380, 61, 30,
                running ? '#42C987' : '#A0A6AF',
                { align: 'center', font: 'bold' }
            );

            // Vehicle body
            cv.roundRect(350, 160, 900, 160, 35, '#343A44');

            // Windshield
            cv.roundRect(500, 110, 600, 70, 25, '#151A21');

            // Front bumper
            cv.roundRect(
                350, 255, 900, 100, 22, '#242932'
            );

            // Headlight housings
            cv.roundRect(380, 205, 250, 55, 12, '#56616E');

            cv.roundRect(970, 205, 250, 55, 12, '#56616E');

            // Kidney grilles
            cv.roundRect(
                660, 220, 125, 100, 18, '#080A0D'
            );

            cv.roundRect(
                815, 220, 125, 100, 18, '#080A0D'
            );

            for (let i = 0; i < 7; i++) {
                cv.fillRect(
                    674 + i * 15, 232, 5, 76, '#454B55'
                );

                cv.fillRect(
                    829 + i * 15, 232, 5, 76, '#454B55'
                );
            }


            // Individual light simulation

            for (let i = 0; i < 2; i++) {
                const side = i === 0 ? left : right;
                const x = i === 0 ? 380 : 970;

                cv.roundRect(
                    x, 205, 250, 55, 12, '#10151C'
                );

                cv.circle(
                    x + 65, 233, 17,
                    lamp('high', side, '#EAF8FF')
                );

                cv.circle(
                    x + 180, 233, 17,
                    lamp('low', side, '#D7ECFF')
                );

                cv.fillRect(
                    x + 15, 209, 220, 5,
                    lamp('drl', side, '#FFFFFF')
                );

                cv.fillRect(
                    x + 15, 251, 80, 6,
                    lamp('turn', side, '#FFAD32')
                );

                cv.roundRect(
                    x + 25, 290, 110, 25, 8,
                    lamp('fog', side, '#FFF5D6')
                );

                cv.fillRect(
                    x + 155, 300, 75, 8,
                    lamp('position', side, '#FFFFFF')
                );
            }

            const labels = [
                'HIGH', 'LOW', 'FOG',
                'DRL', 'TURN', 'POSITION'
            ];

            LIGHTS.forEach((key, index) => {
                const x = 40 + index * 255;
                const enabled = selected.indexOf(key) >= 0;

                cv.roundRect(
                    x, 360, 245, 40, 8,
                    enabled ? '#234735' : '#242830'
                );

                cv.text(
                    labels[index],
                    x + 122, 386, 22,
                    enabled ? '#73E2A0' : t.dim,
                    { align: 'center', font: 'label' }
                );
            });

            cv.text(
                PRESET_NAMES[PRESET_KEYS.indexOf(preset())],
                800, 135, 30, t.text,
                { align: 'center', font: 'bold' }
            );

            // Mode information
            cv.roundRect(
                40, 410, 740, 85, 12, '#242830'
            );

            cv.text(
                ru ? 'Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎвЂєР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†Р вЂљРЎС™Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІвЂћСћ' : 'MODE',
                65, 439, 20, t.dim,
                { font: 'label' }
            );

            cv.text(
                NAMES[ru ? 'ru' : 'en'][
                    MODES.indexOf(selectedMode)
                ],
                65, 478, 32, t.text,
                { font: 'bold' }
            );

            // Interval information
            cv.roundRect(
                800, 410, 760, 85, 12, '#242830'
            );

            cv.text(
                ru ? 'Р В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’ВР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРЎв„ўР В Р’В Р вЂ™Р’В Р В Р Р‹Р РЋРІР‚С”Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРЎвЂєР В Р’В Р вЂ™Р’В Р В РІР‚в„ўР вЂ™Р’В Р В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р Р†РІР‚С›РЎС›Р В Р’В Р вЂ™Р’В Р В Р Р‹Р Р†Р вЂљРІвЂћСћР В Р’В Р вЂ™Р’В Р В Р вЂ Р В РІР‚С™Р РЋРІР‚Сњ' : 'INTERVAL',
                825, 439, 20, t.dim,
                { font: 'label' }
            );

            cv.text(
                selectedInterval + ' ms',
                825, 478, 32, t.text,
                { font: 'bold' }
            );

            return ctx.ui.image('MAIN_GFX', cv);
        });
    }
});
