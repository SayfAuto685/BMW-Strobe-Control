'use strict';

const { ReadOnlyDiag } = require('./kit/readonly-diag');
const { ECU } = require('./kit/ecus');

class Vehicle {
    constructor(ctx) {
        this.link = new ReadOnlyDiag(ctx.signals, ctx.log);
        this.units = [];
        this.status = 'idle';
        this.error = null;
        this.scanning = false;
        this.lastScan = null;
    }

    async init() {
        await this.link.init();

        this.status = this.link.ready
            ? 'ready'
            : 'unavailable';

        return this.link.ready;
    }

    async scan() {
        if (this.scanning) return;

        this.scanning = true;
        this.status = 'scanning';
        this.error = null;
        this.units = [];
        this.lastScan = null;

        try {
            if (!this.link.ready || !this.link.available) {
                throw new Error('Diagnostic transport unavailable');
            }

            const result = await this.link.discover();

            if (!(result instanceof Map)) {
                throw new Error('Scan cancelled');
            }

            this.units = Array.from(result.entries()).map(
                ([address, sgbd]) => ({
                    address: address,
                    name: ECU[address] || 'Unknown ECU',
                    sgbd: sgbd || null
                })
            );

            this.lastScan = Date.now();

            this.status = this.units.length
                ? 'connected'
                : 'no_response';

        } catch (e) {
            this.status = 'error';
            this.error = String(e.message || e);
        } finally {
            this.scanning = false;
        }

        return this.units;
    }

    lightingModules() {
        return this.units.filter(unit =>
            [0x40, 0x43, 0x44].indexOf(unit.address) >= 0
        );
    }

    cancel() {
        this.link.cancel();
    }
}

module.exports = Vehicle;
