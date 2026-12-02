'use strict';

class LightingControl {
    constructor(ctx) {
        this.ctx = ctx;
        this.running = false;
        this.status = 'idle';
        this.speed = null;
        this.speedUpdatedAt = 0;
        this.error = null;
        this.hardwareEnabled = false;
    }

    async init() {
        try {
            this.subscription = await this.ctx.signals.watch(
                'de.bmw.infotainment.vehicle.Vehicle2',
                '1',
                {
                    statusCarSpeed2: (value) => {
                        this.updateSpeed(value);
                    }
                },
                this.ctx.log,
                { pollMs: 500 }
            );

            if (this.subscription.error) {
                this.error = this.subscription.error;
                this.stop();
                return false;
            }

            return true;
        } catch (e) {
            this.error = String(e);
            this.stop();
            return false;
        }
    }

    startWatchdog() {
        if (this.watchdog) return;

        this.watchdog = setInterval(() => {
            this.checkSafety();
        }, 100);
    }

    stopWatchdog() {
        if (this.watchdog) {
            clearInterval(this.watchdog);
            this.watchdog = null;
        }
    }

    checkSafety() {
        if (!this.isStationary()) {
            this.stop();
            return false;
        }

        return true;
    }

    updateSpeed(value) {
        const raw = value && value.speedVehicleCentreOfGravity;

        if (!Number.isInteger(raw) || raw < 0 || raw >= 65535) {
            this.speed = null;
            this.speedUpdatedAt = 0;
            this.stop();
            return;
        }

        this.speed = raw * 0.015625;
        this.speedUpdatedAt = Date.now();

        if (this.speed > 300) {
            this.stop();
        }
    }

    isStationary() {
        return this.speed === 0 &&
            Date.now() - this.speedUpdatedAt < 1000;
    }

    bindAdapter(adapter) {
        this.adapter = adapter;
    }

    stop() {
        this.running = false;
        this.status = 'stopped';

        if (this.adapter) {
            this.adapter.restore();
        }
    }

    getStatus() {
        return {
            running: this.running,
            status: this.status,
            speed: this.speed,
            stationary: this.isStationary(),
            hardwareEnabled: this.hardwareEnabled,
            error: this.error
        };
    }
}

module.exports = LightingControl;




