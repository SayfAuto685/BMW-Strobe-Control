
'use strict';

const mgu = require('./kit/mgu');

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

        function stop() {
            running = false;
            startedAt = 0;
        }

        ctx.ui.onClick('BTN_START', () => {
            running = !running;
            startedAt = running ? Date.now() : 0;
        });

        ctx.ui.onClick('BTN_STOP', stop);

        ctx.ui.onClick('BTN_MODE', () => {
            const index = MODES.indexOf(mode());

            ctx.settings.set(
                'mode',
                MODES[(index + 1) % MODES.length]
            );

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
            }
        });

        ctx.app.on('shutdown', stop);

        ctx.loop('MAIN', 10, () => {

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

            // BMW M colors
            cv.fillRect(45, 28, 18, 42, '#79C9FF');
            cv.fillRect(68, 28, 18, 42, '#2457B5');
            cv.fillRect(91, 28, 18, 42, '#E52942');

            cv.text(
                'STROBE CONTROL',
                130, 60, 42, t.text,
                { font: 'bold' }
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

            // Small simulation indicators
            cv.circle(
                490, 305, 12,
                left ? '#68A9D8' : '#414751'
            );

            cv.circle(
                1110, 305, 12,
                right ? '#68A9D8' : '#414751'
            );

            cv.text(
                ru ? 'ЛЕВАЯ' : 'LEFT',
                490, 385, 24, t.dim,
                { align: 'center', font: 'label' }
            );

            cv.text(
                ru ? 'ПРАВАЯ' : 'RIGHT',
                1110, 385, 24, t.dim,
                { align: 'center', font: 'label' }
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
