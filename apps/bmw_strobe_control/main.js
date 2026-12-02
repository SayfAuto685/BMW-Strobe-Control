
'use strict';

const mgu = require('./kit/mgu');

mgu.run({
    async start(ctx) {

        ctx.loop('MAIN', 2, () => {

            const t = ctx.theme();

            const cv = ctx.canvas(1600, 520)
                .clear(t.bg);

            cv.text(
                'BMW STROBE CONTROL',
                800, 140, 48, t.text,
                { align: 'center', font: 'bold' }
            );

            cv.text(
                'APPLICATION ONLINE',
                800, 260, 36, '#00FF88',
                { align: 'center', font: 'bold' }
            );

            cv.text(
                'ID7 - DIAGNOSTIC MODE',
                800, 350, 26, t.dim,
                { align: 'center', font: 'label' }
            );

            cv.text(
                'VERSION 1.1.0',
                800, 430, 20, t.accent,
                { align: 'center', font: 'label' }
            );

            return ctx.ui.image('MAIN_GFX', cv);
        });
    }
});
