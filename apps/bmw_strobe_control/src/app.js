
// BMW Strobe Control v1.0.3
// BMW ID7 / ID8
// Simulation only

"use strict";

const OnlineApp = require('oap-sdk/src/core/OnlineApp.js');
const logging = require('oap-sdk/src/logging/logging');

const logger = logging.getSDKLogger();

const ENTRY_UUID = 'd4a862f1-7c35-4b90-ae16-3f5298c07164';
const PRESS_DEDUPE_MS = 150;

const MODES = [
    'Alternating',
    'Double Flash',
    'Triple Flash',
    'Rapid Flash',
    'Wave',
    'Custom'
];

// Virtual simulation patterns only.

const PATTERNS = [
    ['L', 'R'],
    ['L', '-', 'L', '-', 'R', '-', 'R', '-'],
    ['L', '-', 'L', '-', 'L', '-', 'R', '-', 'R', '-', 'R', '-'],
    ['LR', '-'],
    ['L', 'LR', 'R', '-'],
    ['L', '-', 'LR', '-', 'R', '-']
];

class BMWStrobeApp extends OnlineApp {

    constructor() {
        super();

        this._hmi = 'ID7';
        this._state = null;
        this._components = {};
        this._actionById = {};
        this._lastPress = {};

        this._modeIndex = 0;
        this._interval = 200;
        this._active = false;
        this._timer = null;
        this._frame = 0;
        this._virtualOutput = '-';

        this._ready = false;
        this._closing = false;
        this._entryUuid = null;
        this._pendingEntryUuid = null;
        this._renderQueue = Promise.resolve();

        logger.info('BMW Strobe Control v1.0.3 created');

        this.on('initialized', () => {

            logger.info('Initialized event received');

            this._setup().catch((err) => {
                this._stop();

                logger.error(
                    'Init failed: ' + String(err)
                );
            });
        });

        this.on('shutdown', () => {

            logger.info('Shutdown received');

            this._closing = true;
            this._pendingEntryUuid = null;
            this._stop();
        });

        this.on('changeVisibility', (data) => {

            if (data && data.visible === false) {
                this._stop();
            }
        });

        this.on('entryPointExecute', (uuid) => {

            logger.info(
                'EntryPoint event: ' + String(uuid)
            );

            this._openEntry(uuid);
        });

        this.on('error', (err) => {

            this._stop();

            logger.error(
                'OnlineApp error: ' + String(err)
            );
        });
    }

    async _setup() {

        logger.info('Starting RHMI setup');

        const rhmi = this.rhmiApplication;

        if (!rhmi) {

            logger.warn(
                'RHMI unavailable for current start reason'
            );

            return this.initialized();
        }

        this._hmi = rhmi.getByName('strobeTitleID8')
            ? 'ID8'
            : 'ID7';

        logger.info('Detected HMI: ' + this._hmi);

        this._state = rhmi.getByName(
            'ST_OnlineApps_Strobe'
        );

        if (!this._state) {
            throw new Error('Strobe state not found');
        }

        logger.info('Strobe state found');

        const names = [
            'strobeStatus',
            'strobeMode',
            'strobeInterval',
            'strobeStart',
            'strobeStop'
        ];

        names.forEach((name) => {

            const component = rhmi.getByName(name);

            if (!component) {
                throw new Error(
                    'Missing component: ' + name
                );
            }

            this._components[name] = component;

            logger.info(
                'Component found: ' + name
            );
        });

        this._bind('strobeMode', () => {

            this._modeIndex =
                (this._modeIndex + 1) % MODES.length;

            this._restartSimulation();
            this._render();
        });

        this._bind('strobeInterval', () => {

            this._interval =
                this._interval >= 500
                    ? 200
                    : this._interval + 100;

            this._restartSimulation();
            this._render();
        });

        this._bind('strobeStart', () => {
            this._start();
        });

        this._bind('strobeStop', () => {
            this._stop();
        });

        rhmi.on('userEvent', (ev) => {

            if (!ev || ev.eventType !== 'ACTION') {
                return;
            }

            const entry =
                this._actionById[Number(ev.sourceId)];

            if (entry) {
                this._press(
                    entry.name,
                    entry.handler
                );
            }
        });

        rhmi.on('restoreHmi', () => {
            this._render();
        });

        this._state.on('visible', (event) => {

            const visible = event && (
                event.visible === true ||
                event.visible === 1 ||
                event.visible === 'true' ||
                event.visible === '1'
            );

            if (visible) {
                this._render();
            } else {
                this._stop();
            }
        });

        logger.info('Updating RHMI resources');

        await this._state.updateResources();

        logger.info('RHMI resources updated');

        await this._registerEntry();

        if (this._closing) {
            return;
        }

        const data = this.getVisibilityData &&
            this.getVisibilityData();

        const reason = (data && data.reason) ||
            this.startReason;

        logger.info(
            'Start reason: ' + String(reason)
        );

        const foregroundReasons = [
            'ENTRY_POINT',
            'LUM',
            'BOOKMARK',
            'START_WIDGET',
            'TRIGGER_HMI',
            'SPEECH_COMMAND'
        ];

        if (foregroundReasons.indexOf(reason) !== -1) {

            logger.info('Registering active application');

            this.registerActive();
        }

        await this.initialized();

        if (this._closing) {
            return;
        }

        this._ready = true;

        logger.info('Application initialized');

        await this._render();

        const lastUuid =
            this.getLastExecutedEntryPointUuid &&
            this.getLastExecutedEntryPointUuid();

        const pendingUuid =
            this._pendingEntryUuid || lastUuid;

        this._pendingEntryUuid = null;

        if (pendingUuid) {

            logger.info(
                'Processing pending entry point'
            );

            await this._openEntry(pendingUuid);
        }

        logger.info('BMW Strobe Control ready');
    }

    async _registerEntry() {

        logger.info('Registering entry point');

        const entries = this.getEntryPoints();

        const entry = entries.find((ep) => {

            const description = ep.getDescription();

            return description &&
                description.uuid === ENTRY_UUID;
        });

        if (!entry) {
            throw new Error('Entry point not found');
        }

        await entry.init();

        logger.info('Entry point initialized');

        await this.rhmiApplication.mapEntryState(
            ENTRY_UUID,
            this._state
        );

        this._entryUuid = ENTRY_UUID;

        logger.info('Entry state mapped');

        await entry.setAvailability('ENABLED');

        logger.info('Strobe entry point enabled');
    }

    async _openEntry(uuid) {

        if (this._closing || uuid !== ENTRY_UUID) {
            return;
        }

        if (!this._ready || !this.rhmiApplication) {

            this._pendingEntryUuid = uuid;

            logger.info(
                'Entry point queued until initialization'
            );

            return;
        }

        try {

            logger.info(
                'Opening entry point: ' + uuid
            );

            await this.rhmiApplication.openEntryState(
                uuid
            );

            await this._render();

            logger.info(
                'Entry point opened successfully'
            );

        } catch (err) {

            logger.error(
                'Open entry failed: ' + String(err)
            );
        }
    }

    _bind(name, handler) {

        const component = this._components[name];

        try {

            const id = Number(component.getId());

            if (isFinite(id)) {

                this._actionById[id] = {
                    name: name,
                    handler: handler
                };
            }

        } catch (err) {

            logger.warn(
                'Component ID unavailable: ' + name
            );
        }

        component.on('action', () => {
            this._press(name, handler);
        });
    }

    _press(name, handler) {

        if (!this._ready || this._closing) {
            return;
        }

        const now = Date.now();

        if (
            now - (this._lastPress[name] || 0)
            < PRESS_DEDUPE_MS
        ) {
            return;
        }

        this._lastPress[name] = now;

        try {

            handler();

        } catch (err) {

            this._stop();

            logger.error(
                'Action failed: ' + String(err)
            );
        }
    }

    _start() {

        if (
            this._active ||
            this._closing ||
            !this._ready
        ) {
            return;
        }

        this._active = true;

        this._restartSimulation();
        this._render();

        logger.info('Virtual simulation started');
    }

    _stop() {

        this._active = false;

        if (this._timer !== null) {

            clearInterval(this._timer);

            this._timer = null;
        }

        this._frame = 0;
        this._virtualOutput = '-';

        if (this._ready && !this._closing) {
            this._render();
        }
    }

    _restartSimulation() {

        if (this._timer !== null) {

            clearInterval(this._timer);

            this._timer = null;
        }

        this._frame = 0;
        this._virtualOutput = '-';

        if (!this._active || this._closing) {
            return;
        }

        this._tick();

        this._timer = setInterval(() => {

            this._tick();

        }, this._interval);
    }

    _tick() {

        if (!this._active || this._closing) {
            return;
        }

        const pattern = PATTERNS[this._modeIndex];

        this._virtualOutput =
            pattern[this._frame % pattern.length];

        this._frame++;

        // Simulation only.
        // No physical headlight output.
    }

    _set(name, cell, value) {

        const component = this._components[name];

        if (!component) {
            return Promise.resolve();
        }

        return Promise.resolve().then(() => {

            return component.setValue(
                0,
                cell,
                value,
                'Text'
            );

        }).catch((err) => {

            logger.warn(
                'Render failed: ' +
                name + ' ' + String(err)
            );
        });
    }

    _render() {

        this._renderQueue = this._renderQueue.then(() => {

            if (!this._ready || this._closing) {
                return;
            }

            const valueCell = this._hmi === 'ID8'
                ? 'FrequencyText'
                : 'Text2ndCol';

            return Promise.all([

                this._set(
                    'strobeMode',
                    valueCell,
                    MODES[this._modeIndex]
                ),

                this._set(
                    'strobeInterval',
                    valueCell,
                    (this._interval / 1000).toFixed(1) + ' s'
                ),

                this._set(
                    'strobeStatus',
                    'Text',
                    this._active
                        ? 'Status: ON (Demo)'
                        : 'Status: OFF (Demo)'
                )
            ]);
        });

        return this._renderQueue;
    }
}

const app = new BMWStrobeApp();

logger.info('Starting BMW Strobe Control');

app.start().catch((err) => {

    logger.error(
        'Start failed: ' + String(err)
    );
});
