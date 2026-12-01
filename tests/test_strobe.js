
"use strict";

const assert = require('assert');
const EventEmitter = require('events');
const Module = require('module');

const HMI = process.argv[2] || 'ID7';
const originalLoad = Module._load;

let appInstance = null;

class MockComponent extends EventEmitter {

    constructor(id) {
        super();
        this.id = id;
        this.values = {};
    }

    getId() {
        return this.id;
    }

    setValue(row, cell, value, type) {
        this.values[cell] = value;
        return Promise.resolve();
    }

    updateResources() {
        return Promise.resolve();
    }
}

class MockRhmi extends EventEmitter {

    constructor() {
        super();

        this.components = {
            ST_OnlineApps_Strobe: new MockComponent(1),
            strobeStatus: new MockComponent(20),
            strobeMode: new MockComponent(21),
            strobeInterval: new MockComponent(22),
            strobeStart: new MockComponent(23),
            strobeStop: new MockComponent(24)
        };

        if (HMI === 'ID8') {
            this.components.strobeTitleID8 =
                new MockComponent(10);
        }
    }

    getByName(name) {
        return this.components[name];
    }

    mapEntryState() {
        return Promise.resolve();
    }

    openEntryState() {
        return Promise.resolve();
    }
}

class MockOnlineApp extends EventEmitter {

    constructor() {
        super();

        this.rhmiApplication = new MockRhmi();
        this.startReason = 'ENTRY_POINT';

        appInstance = this;
    }

    getEntryPoints() {
        return [{
            getDescription: function () {
                return {
                    uuid: 'd4a862f1-7c35-4b90-ae16-3f5298c07164'
                };
            },

            init: function () {
                return Promise.resolve();
            },

            setAvailability: function () {
                return Promise.resolve();
            }
        }];
    }

    registerActive() {}

    initialized() {
        return Promise.resolve();
    }

    start() {
        this.emit('initialized');
        return Promise.resolve();
    }
}

Module._load = function (request, parent, isMain) {

    if (request === 'oap-sdk/src/core/OnlineApp.js') {
        return MockOnlineApp;
    }

    if (request === 'oap-sdk/src/logging/logging') {
        return {
            getSDKLogger: function () {
                return {
                    info: console.log,
                    warn: console.warn,
                    error: console.error
                };
            }
        };
    }

    return originalLoad.apply(this, arguments);
};

function wait(ms) {
    return new Promise(function (resolve) {
        setTimeout(resolve, ms);
    });
}

async function runTests() {

    try {
        require('../apps/bmw_strobe_control/src/app.js');
    } finally {
        Module._load = originalLoad;
    }

    await wait(100);

    const app = appInstance;

    assert(app);
    assert.strictEqual(app._ready, true);
    assert.strictEqual(app._hmi, HMI);

    console.log('PASS: Initialization ' + HMI);

    const rhmi = app.rhmiApplication;

    const mode = rhmi.getByName('strobeMode');
    const interval = rhmi.getByName('strobeInterval');
    const start = rhmi.getByName('strobeStart');
    const stop = rhmi.getByName('strobeStop');
    const status = rhmi.getByName('strobeStatus');

    const cell = HMI === 'ID8'
        ? 'FrequencyText'
        : 'Text2ndCol';

    const modes = [
        'Alternating',
        'Double Flash',
        'Triple Flash',
        'Rapid Flash',
        'Wave',
        'Custom'
    ];

    assert.strictEqual(mode.values[cell], modes[0]);

    for (let i = 1; i <= modes.length; i++) {

        mode.emit('action');

        await wait(170);

        assert.strictEqual(
            mode.values[cell],
            modes[i % modes.length]
        );
    }

    console.log('PASS: All six mode selections');

    const speeds = [
        '0.3 s',
        '0.4 s',
        '0.5 s',
        '0.2 s'
    ];

    for (let i = 0; i < speeds.length; i++) {

        interval.emit('action');

        await wait(170);

        assert.strictEqual(
            interval.values[cell],
            speeds[i]
        );
    }

    console.log('PASS: All interval settings');

    mode.emit('action');

    rhmi.emit('userEvent', {
        eventType: 'ACTION',
        sourceId: 21
    });

    await wait(170);

    assert.strictEqual(
        mode.values[cell],
        'Double Flash'
    );

    console.log('PASS: Duplicate press protection');

    start.emit('action');

    await wait(450);

    assert.strictEqual(app._active, true);
    assert(app._timer !== null);
    assert(app._frame > 1);

    assert.strictEqual(
        status.values.Text,
        'Status: ON (Demo)'
    );

    console.log('PASS: START and virtual timer');

    stop.emit('action');

    await wait(170);

    assert.strictEqual(app._active, false);
    assert.strictEqual(app._timer, null);

    assert.strictEqual(
        status.values.Text,
        'Status: OFF (Demo)'
    );

    console.log('PASS: STOP');

    start.emit('action');

    await wait(170);

    app.emit('changeVisibility', {
        visible: false
    });

    await wait(170);

    assert.strictEqual(app._active, false);
    assert.strictEqual(app._timer, null);

    console.log('PASS: Automatic stop on exit');

    start.emit('action');

    await wait(170);

    app.emit('shutdown');

    assert.strictEqual(app._active, false);
    assert.strictEqual(app._timer, null);

    console.log('PASS: Shutdown cleanup');

    console.log('');
    console.log('ALL TESTS PASSED: ' + HMI);
}

runTests().catch(function (err) {

    if (appInstance) {
        appInstance.emit('shutdown');
    }

    console.error('TEST FAILED:', err);
    process.exitCode = 1;
});
