'use strict';

const STATES = require('./control_states');

class FLM02Adapter {
    constructor(ctx) {
        this.ctx = ctx;
        this.connected = false;
        this.simulation = true;
        this.status = STATES.IDLE;
        this.modules = [];
        this.active = false;
        this.status = STATES.IDLE;
        this.activationTimer = null;
    }

    init(units) {
        this.stop();

        this.modules = (units || []).filter(unit =>
            (unit.address === 0x43 && unit.sgbd === '0F26C0') ||
            (unit.address === 0x44 && unit.sgbd === '0F26D0')
        );

        this.connected =
            this.modules.length === 2 &&
            this.modules.some(u => u.address === 0x43) &&
            this.modules.some(u => u.address === 0x44);

        return this.connected;
    }

    async activate() {
        if (!this.connected || !this.simulation) {
            return false;
        }

        if (this.active) return false;

        this.active = true;
        this.status = STATES.SIMULATION;
        this.ctx.log.info('FLM02: simulated activation');

        this.activationTimer = setTimeout(() => {
            this.restore();
        }, 1000);

        return true;
    }

    restore() {
        if (this.activationTimer !== null) {
            clearTimeout(this.activationTimer);
            this.activationTimer = null;
        }

        this.active = false;
        this.status = STATES.IDLE;
    }

    stop() {
        this.restore();
        this.connected = false;
        this.modules = [];
    }

    getStatus() {
        return {
            connected: this.connected,
            status: this.status,
            simulation: this.simulation,
            active: this.active,
            modules: this.modules
        };
    }
}

module.exports = FLM02Adapter;
