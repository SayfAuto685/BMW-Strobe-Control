
// BMW Strobe Control v0.1.0
// BMW ID7 / ID8
// Simulation core

"use strict";

var StrobeControl = (function () {

    // Available modes
    var modes = [
        "Alternating",
        "Double Flash",
        "Triple Flash",
        "Rapid Flash",
        "Wave",
        "Custom"
    ];

    // Default settings
    var modeIndex = 0;
    var interval = 200;
    var active = false;

    // Speed limits
    var minInterval = 200;
    var maxInterval = 500;
    var intervalStep = 100;

    // Switch to next mode
    function nextMode() {
        modeIndex = (modeIndex + 1) % modes.length;
        return modes[modeIndex];
    }

    // Select specific mode
    function setMode(name) {
        var index = modes.indexOf(name);

        if (index !== -1) {
            modeIndex = index;
        }

        return modes[modeIndex];
    }

    // Set flash interval
    function setIntervalMs(value) {
        value = Number(value);

        if (!isFinite(value)) {
            return interval;
        }

        interval = Math.max(
            minInterval,
            Math.min(
                maxInterval,
                Math.round(value / intervalStep) * intervalStep
            )
        );

        return interval;
    }

    // Switch to next speed
    function nextSpeed() {
        return setIntervalMs(
            interval >= maxInterval
                ? minInterval
                : interval + intervalStep
        );
    }

    // Increase speed
    function faster() {
        return setIntervalMs(interval - intervalStep);
    }

    // Decrease speed
    function slower() {
        return setIntervalMs(interval + intervalStep);
    }

    // Start simulation
    function start() {
        active = true;
        return getStatus();
    }

    // Stop simulation
    function stop() {
        active = false;
        return getStatus();
    }

    // Reset settings
    function reset() {
        active = false;
        modeIndex = 0;
        interval = minInterval;

        return getStatus();
    }

    // Current application status
    function getStatus() {
        return {
            active: active,
            mode: modes[modeIndex],
            modeIndex: modeIndex,
            intervalMs: interval,
            intervalSeconds: interval / 1000,
            simulation: true
        };
    }

    // Available functions
    return {
        nextMode: nextMode,
        setMode: setMode,
        nextSpeed: nextSpeed,
        setIntervalMs: setIntervalMs,
        faster: faster,
        slower: slower,
        start: start,
        stop: stop,
        reset: reset,
        getStatus: getStatus
    };

})();
// BMW OAP SDK integration

const OnlineApp = require('oap-sdk/src/core/OnlineApp.js');
const logging = require('oap-sdk/src/logging/logging');

const logger = logging.getSDKLogger();

class BMWStrobeApp extends OnlineApp {

    constructor() {
        super();

        this.on('initialized', () => {
            this.setupStrobe().catch((err) => {
                logger.error(String(err));
            });
        });

        this.on('shutdown', () => {
            StrobeControl.stop();
        });

        this.on('changeVisibility', (data) => {
            if (data && data.visible === false) {
                StrobeControl.stop();
            }
        });

        this.on('error', (err) => {
            logger.error(String(err));
        });
    }

    async setupStrobe() {

        const rhmi = this.rhmiApplication;

        if (!rhmi) {
            return this.initialized();
        }

        const state = rhmi.getByName(
            'ST_OnlineApps_Strobe'
        );

        if (!state) {
            throw new Error('Strobe state not found');
        }

        const actions = {
            strobeMode: StrobeControl.nextMode,
            strobeInterval: StrobeControl.nextSpeed,
            strobeSpeed: StrobeControl.nextSpeed,
            strobeStart: StrobeControl.start,
            strobeStop: StrobeControl.stop
        };

        Object.keys(actions).forEach((name) => {

            const component = rhmi.getByName(name);

            if (component) {
                component.on('action', () => {
                    actions[name]();

                    logger.info(
                        JSON.stringify(
                            StrobeControl.getStatus()
                        )
                    );
                });
            }

        });

        await state.updateResources();

        return this.initialized();
    }
}

const app = new BMWStrobeApp();

app.start().catch((err) => {
    logger.error(String(err));
});