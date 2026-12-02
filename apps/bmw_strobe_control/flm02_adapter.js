'use strict';

class FLM02Adapter {
    constructor(ctx) {
        this.ctx = ctx;
        this.connected = false;
        this.simulation = true;
        this.modules = [];
    }

    init(units) {
        this.modules = (units || []).filter((unit) => {
            return (
                (unit.address === 0x43 && unit.sgbd === '0F26C0') ||
                (unit.address === 0x44 && unit.sgbd === '0F26D0')
            );
        });

        this.connected =
            this.modules.length === 2 &&
            this.modules.some(u => u.address === 0x43) &&
            this.modules.some(u => u.address === 0x44);
        return this.connected;
    }

    getStatus() {
        return {
            connected: this.connected,
            simulation: this.simulation,
            modules: this.modules
        };
    }

    stop() {
        this.connected = false;
        this.modules = [];
    }
}

module.exports = FLM02Adapter;



FLM02Adapter.prototype.activate = async function() {
    if (!this.connected || !this.simulation) {
        return false;
    }

    if (this.active) return false;

    this.active = true;
    this.ctx.log.info('FLM02: simulated activation');

    this.activationTimer = setTimeout(() => {
        this.restore();
    }, 1000);

    return true;
};

FLM02Adapter.prototype.restore = function() {
    if (this.activationTimer) {
        clearTimeout(this.activationTimer);
        this.activationTimer = null;
    }

    this.active = false;
};

FLM02Adapter.prototype.stop = function() {
    this.restore();
    this.connected = false;
    this.modules = [];
};
