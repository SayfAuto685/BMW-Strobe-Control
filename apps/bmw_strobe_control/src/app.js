
'use strict';

const OnlineApp = require('oap-sdk/src/core/OnlineApp.js');
const logging = require('oap-sdk/src/logging/logging');

const logger = logging.getSDKLogger();
const app = new OnlineApp();

let rhmi = null;
let state = null;
let status = null;
let ready = false;
let closing = false;
let opening = false;
let pendingUuid = null;
let entryUuid = null;
let pressCount = 0;

function log(message) {
    logger.info('BMW Strobe: ' + message);
}

function error(message) {
    logger.error('BMW Strobe: ' + message);
}

function step(name, fn, timeout) {
    let timer;

    return Promise.race([
        Promise.resolve().then(fn),
        new Promise(resolve => {
            timer = setTimeout(() => {
                log(name + ' timeout');
                resolve();
            }, timeout);
        })
    ])
    .catch(err => error(name + ': ' + String(err)))
    .then(() => clearTimeout(timer));
}

function registerActive() {
    return Promise.resolve()
        .then(() => app.registerActive())
        .catch(err => error(String(err)));
}

app.on('appStatusProxyReady', registerActive);

app.on('entryPointExecute', uuid => {
    if (!ready) {
        pendingUuid = uuid;
        return;
    }

    openEntry(uuid, 6);
});

app.on('shutdown', () => {
    closing = true;
    ready = false;

    setTimeout(() => process.exit(0), 200);
});

app.on('error', err => error(String(err)));

async function openEntry(uuid, tries) {
    if (!ready || closing || opening || !uuid) {
        return;
    }

    opening = true;
    let retry = false;

    try {
        await rhmi.mapEntryState(uuid, state);

        await step(
            'Resources',
            () => state.updateResources(),
            4000
        );

        await rhmi.openEntryState(uuid);

        await step(
            'Status',
            () => status.setValue(
                0,
                'Text',
                'Application started successfully',
                'Text'
            ),
            4000
        );

        log('Screen opened');

    } catch (err) {
        error('Open entry: ' + String(err));
        retry = tries > 1 && !closing;
    } finally {
        opening = false;
    }

    if (retry) {
        setTimeout(() => openEntry(uuid, tries - 1), 800);
    }
}

async function start() {
    log('Starting v1.0.6');

    await app.start();

    await step('ACTIVE', registerActive, 4000);

    rhmi = app.rhmiApplication;

    if (!rhmi) {
        error('RHMI application missing');
        await app.initialized();
        return;
    }

    state = rhmi.getByName('ST_OnlineApps_Strobe');
    status = rhmi.getByName('strobeStatus');

    const button = rhmi.getByName('strobeTest');

    if (!state || !status || !button) {
        error('RHMI components missing');
        await app.initialized();
        return;
    }

    button.on('action', () => {
        pressCount++;

        step(
            'Button',
            () => status.setValue(
                0,
                'Text',
                'Button OK: ' + pressCount,
                'Text'
            ),
            4000
        );
    });

    rhmi.on('applicationStackChanged', stack => {
        const shown = !!(
            stack &&
            Object.prototype.hasOwnProperty.call(
                stack, 'ROOT_APP'
            )
        );

        Promise.resolve()
            .then(() => shown
                ? app.registerHmiVisible()
                : app.unregisterHmiVisible()
            )
            .catch(err => error(String(err)));
    });

    entryUuid = 'd4a862f1-7c35-4b90-ae16-3f5298c07164';

    await step(
        'Map entry',
        () => rhmi.mapEntryState(entryUuid, state),
        4000
    );

    await step(
        'Initial resources',
        () => state.updateResources(),
        4000
    );

    await app.initialized();

    ready = true;

    log('Initialized');

    const lastUuid =
        app.getLastExecutedEntryPointUuid &&
        app.getLastExecutedEntryPointUuid();

    const uuid = pendingUuid || lastUuid;

    if (uuid) {
        await openEntry(uuid, 6);
    } else if (
        ['ENTRY_POINT', 'BOOKMARK', 'LUM']
            .indexOf(String(app.startReason)) !== -1
    ) {
        await openEntry(entryUuid, 6);
    }
}

process.on('unhandledRejection', err => {
    error(String(err));
});

start().catch(err => {
    error('Startup failed: ' + String(err));
});
