
'use strict';

const OnlineApp = require('oap-sdk/src/core/OnlineApp.js');
const logging = require('oap-sdk/src/logging/logging');

const logger = logging.getSDKLogger();

class BMWStrobeApp extends OnlineApp {

    constructor() {
        super();

        this._state = null;
        this._status = null;
        this._entryUuid = null;
        this._pendingUuid = null;
        this._ready = false;
        this._closing = false;
        this._pressCount = 0;

        this.on('initialized', () => {
            this._appInitialized().catch(err => {
                logger.error('Initialization failed: ' + String(err));
            });
        });

        this.on('entryPointExecute', uuid => {
            this._openEntry(uuid).catch(err => {
                logger.error('Entry failed: ' + String(err));
            });
        });

        this.on('shutdown', () => {
            this._closing = true;
            this._ready = false;
            process.exit(0);
        });

        this.on('error', err => {
            logger.error(String(err));
        });
    }

    async _appInitialized() {

        const rhmi = this.rhmiApplication;

        if (!rhmi) {
            return this.initialized();
        }

        this._state = rhmi.getByName(
            'ST_OnlineApps_Strobe'
        );

        this._status = rhmi.getByName(
            'strobeStatus'
        );

        const button = rhmi.getByName(
            'strobeTest'
        );

        if (!this._state || !this._status || !button) {
            throw new Error('RHMI components missing');
        }

        button.on('action', () => {
            if (!this._ready || this._closing) {
                return;
            }

            this._pressCount++;

            Promise.resolve()
                .then(() => this._status.setValue(
                    0,
                    'Text',
                    'Button OK: ' + this._pressCount,
                    'Text'
                ))
                .catch(err => logger.error(String(err)));
        });

        await this._state.updateResources();

        const descriptions =
            (this.appDescription &&
             this.appDescription.application.entryPoints) || [];

        const entry = this.getEntryPoints().find(ep =>
            descriptions.some(d =>
                d.uuid === ep.getDescription().uuid
            )
        );

        if (!entry) {
            throw new Error('Entry point missing');
        }

        const description = entry.getDescription();

        await entry.init();

        await rhmi.mapEntryState(
            description.uuid,
            this._state
        );

        this._entryUuid = description.uuid;

        await entry.setAvailability('ENABLED');

        const visibility = this.getVisibilityData &&
            this.getVisibilityData();

        const reason = (visibility && visibility.reason)
            || this.startReason;

        const foreground = [
            'ENTRY_POINT',
            'LUM',
            'BOOKMARK',
            'START_WIDGET',
            'TRIGGER_HMI',
            'SPEECH_COMMAND'
        ].indexOf(reason) !== -1;

        if (foreground) {
            this.registerActive();
        }

        await this.initialized();

        this._ready = true;

        const lastUuid =
            this.getLastExecutedEntryPointUuid &&
            this.getLastExecutedEntryPointUuid();

        const uuid = this._pendingUuid ||
            lastUuid ||
            (foreground ? this._entryUuid : null);

        this._pendingUuid = null;

        if (uuid) {
            await this._openEntry(uuid);
        }
    }

    async _openEntry(uuid) {

        if (this._closing || !uuid) {
            return;
        }

        if (!this._ready) {
            this._pendingUuid = uuid;
            return;
        }

        if (uuid !== this._entryUuid) {
            return;
        }

        await this.rhmiApplication.openEntryState(uuid);

        await this._status.setValue(
            0,
            'Text',
            'Application started successfully',
            'Text'
        );
    }
}

const app = new BMWStrobeApp();

app.start().catch(err => {
    logger.error('Start failed: ' + String(err));
});
