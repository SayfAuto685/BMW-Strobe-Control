
'use strict';

const mgu = require('./kit/mgu');
const Vehicle = require('./vehicle');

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
        'Попеременный',
        'Двойной',
        'Тройной',
        'Быстрый',
        'Волна',
        'Пользовательский'
    ]
};

mgu.run({
    async start(ctx) {

        let running = false;
        let startedAt = 0;
        let vehiclePage = false;
        let vehicle = null;
        let scanBusy = false;
        let scanGeneration = 0;
        let scanStatus = 'idle';
        let scanUnits = [];
        let scanError = '';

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
        }

        ctx.ui.onClick('BTN_START', () => {
            if (!running && selectedLights().length === 0) {
                return;
            }

            if (favoritesPage || vehiclePage) return;
            running = !running;
            startedAt = running ? Date.now() : 0;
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
                ru ? 'ИЗБРАННОЕ' : 'FAVORITES',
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
                  : (ru ? 'Нет пресетов' : 'No presets'),
                800, 160, 40, t.text,
                {align: 'center', font: 'bold'}
            );

            cv.text(
                f ? f.lights.join(' + ').toUpperCase()
                    + ' | ' + f.mode
                    + ' | ' + f.interval + ' ms'
                  : (ru ? 'Сохраните комбинацию'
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
                'prev', ru ? 'НАЗАД' : 'PREVIOUS',
                40, 280, '#303B49',
                () => moveFavorite(-1),
                favorites.length > 1
            );

            button(
                'save', ru ? 'СОХРАНИТЬ' : 'SAVE',
                555, 280, '#234735',
                saveFavorite,
                favorites.length < MAX_FAVORITES
                    && selectedLights().length > 0
            );

            button(
                'next', ru ? 'ДАЛЕЕ' : 'NEXT',
                1070, 280, '#303B49',
                () => moveFavorite(1),
                favorites.length > 1
            );

            button(
                'load', ru ? 'ЗАГРУЗИТЬ' : 'LOAD',
                40, 390, '#2457B5',
                loadFavorite, !!f
            );

            button(
                'delete',
                pendingDelete
                    ? (ru ? 'ПОДТВЕРДИТЬ' : 'CONFIRM')
                    : (ru ? 'УДАЛИТЬ' : 'DELETE'),
                555, 390, '#842D38',
                deleteFavorite, !!f
            );

            button(
                'back', ru ? 'ВЫХОД' : 'BACK',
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
            vehiclePage = false;
            scanGeneration++;

            if (vehicle && scanBusy) {
                vehicle.cancel();
                scanStatus = 'cancelled';
                scanUnits = [];
            }
        }

        async function scanVehicle() {
            if (!vehiclePage || scanBusy) return;

            stop();
            scanBusy = true;
            scanStatus = 'scanning';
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

            cv.roundRect(
                40, 415, 740, 80, 12,
                scanBusy ? '#242830' : '#2457B5'
            );

            cv.text(
                scanBusy ? 'PLEASE WAIT' : 'SCAN VEHICLE',
                410, 465, 32, '#FFFFFF',
                {align: 'center', font: 'bold'}
            );

            if (!scanBusy) {
                cv.target(
                    40, 415, 740, 80,
                    scanVehicle, 'vehicle_scan', 12
                );
            }

            cv.roundRect(
                800, 415, 760, 80, 12, '#303B49'
            );

            cv.text(
                tr('BACK', '\u041d\u0410\u0417\u0410\u0414'),
                1180, 465, 32, '#FFFFFF',
                {align: 'center', font: 'bold'}
            );

            cv.target(
                800, 415, 760, 80,
                closeVehicle, 'vehicle_back', 12
            );

            return ctx.ui.image('MAIN_GFX', cv);
        }

        ctx.app.on('shutdown', () => {
            stop();
            closeVehicle();
        });


        ctx.loop('MAIN', 10, () => {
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
                ru ? 'РЕЖИМ' : 'MODE',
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
                ru ? 'ИНТЕРВАЛ' : 'INTERVAL',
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
