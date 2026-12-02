'use strict';

const { getProfile } = require('./lighting_profiles');

function extractPayload(reply, did, minLength) {
    if (!reply || reply.length < 3) {
        return null;
    }

    if (
        reply[0] !== 0x62 ||
        reply[1] !== ((did >> 8) & 0xFF) ||
        reply[2] !== (did & 0xFF)
    ) {
        return null;
    }

    const data = Array.from(reply).slice(3);

    if (data.length < minLength) {
        return null;
    }

    if (!data.every(v =>
        Number.isInteger(v) && v >= 0 && v <= 255
    )) {
        return null;
    }

    return data;
}

function decodeTemperature(reply, profile) {
    if (!profile || !profile.temperature) {
        return null;
    }

    const cfg = profile.temperature;

    const required = Math.max(
        cfg.sensorOffset + cfg.sensorCount,
        (cfg.ledOffset || 0) + (cfg.ledCount || 0)
    );

    const data = extractPayload(
        reply,
        cfg.did,
        required
    );

    if (!data) return null;

    function decode(raw) {
        return {
            raw: raw,
            candidateCelsius: raw + cfg.offset,
            verified: false
        };
    }

    const sensors = data.slice(
        cfg.sensorOffset,
        cfg.sensorOffset + cfg.sensorCount
    ).map(decode);

    const leds = cfg.ledCount
        ? data.slice(
            cfg.ledOffset,
            cfg.ledOffset + cfg.ledCount
        ).map(decode)
        : [];

    return {
        profile: profile.name,
        sensors: sensors,
        leds: leds,
        verified: false
    };
}

class Lighting {
    constructor(vehicle) {
        this.vehicle = vehicle;
        this.modules = [];
        this.status = 'idle';
    }

    detect() {
        this.modules = this.vehicle.lightingModules()
            .filter(unit => unit.address !== 0x40)
            .map(unit => {
                const profile = getProfile(unit.sgbd);

                return {
                    address: unit.address,
                    sgbd: unit.sgbd,
                    profile: profile ? profile.name : null,
                    status: profile ? 'identified' : 'unknown',
                    temperature: null
                };
            });

        this.status = this.modules.length
            ? 'detected'
            : 'unknown';

        return this.modules;
    }

    reset() {
        this.modules = [];
        this.status = 'idle';
    }
}

module.exports = Lighting;
module.exports.extractPayload = extractPayload;
module.exports.decodeTemperature = decodeTemperature;

const FLM02_VARIANTS = {
    0: 'No SA',
    2: 'Adaptive Cornering Lights',
    4: 'Adaptive LED',
    6: 'Adaptive LED Matrix',
    8: 'LED',
    10: 'LED Extended',
    12: 'Laserlight'
};

const FLM02_MANUFACTURERS = {
    32: 'Automotive Lighting',
    96: 'Hella',
    128: 'ZKW',
    160: 'Valeo'
};

const LEGACY_VARIANTS = {
    0: 'AHL',
    16: 'AHL',
    32: 'Bi-Xenon',
    48: 'Bi-Xenon',
    64: 'Halogen',
    80: 'Halogen',
    96: 'LED',
    112: 'LED',
    128: 'Laserlight',
    144: 'Laserlight',
    160: 'Adaptive LED',
    176: 'Adaptive LED'
};

const LEGACY_MANUFACTURERS = {
    1: 'Automotive Lighting',
    3: 'Hella',
    4: 'ZKW',
    5: 'Valeo'
};

function decodeVariant(reply, profile) {
    if (!profile || !profile.variant) {
        return null;
    }

    const data = extractPayload(
        reply,
        profile.variant.did,
        profile.variant.minLength
    );

    if (!data) return null;

    if (profile.name === 'FLM02') {
        if (data[11] !== 1) return null;

        return {
            profile: profile.name,
            type: FLM02_VARIANTS[data[1] & 0x0E] || 'UNKNOWN',
            manufacturer:
                FLM02_MANUFACTURERS[data[1] & 0xE0] || 'UNKNOWN',
            region: (data[1] & 1) ? 'US' : 'ECE',
            lci: Boolean(data[0] & 1),
            version: data[2],
            verified: false
        };
    }

    if (
        profile.name === 'FLM01' ||
        profile.name === 'FLE02'
    ) {
        const variant = data[1] & 0xF0;

        return {
            profile: profile.name,
            type: LEGACY_VARIANTS[variant] || 'UNKNOWN',
            manufacturer:
                LEGACY_MANUFACTURERS[data[1] & 0x0F] || 'UNKNOWN',
            region: variant <= 176
                ? ((variant & 0x10) ? 'SAE' : 'ECE')
                : 'UNKNOWN',
            lci: null,
            version: data[2] & 0x1F,
            verified: false
        };
    }

    return null;
}

module.exports.decodeVariant = decodeVariant;

Lighting.prototype.readModule = async function(address, isActive) {
    const module = this.modules.find(
        item => item.address === address
    );

    if (!module) return null;

    const profile = getProfile(module.sgbd);

    if (!profile) {
        module.status = 'unsupported';
        return module;
    }

    module.status = 'reading';
    module.temperature = null;
    module.variant = null;
    module.error = null;
    module.updatedAt = null;

    try {
        const link = this.vehicle.link;

        if (!link.ready || !link.available) {
            throw new Error('TASU unavailable');
        }

        const temperatureReply = await link.read(
            address,
            profile.temperature.did,
            2000
        );

        module.temperature = decodeTemperature(
            temperatureReply,
            profile
        );

        if (isActive && !isActive()) {
            module.status = 'cancelled';
            return module;
        }

        const variantReply = await link.read(
            address,
            profile.variant.did,
            2000
        );

        module.variant = decodeVariant(
            variantReply,
            profile
        );

        module.updatedAt = Date.now();

        if (module.temperature && module.variant) {
            module.status = 'data_received';
        } else if (module.temperature || module.variant) {
            module.status = 'partial';
        } else {
            module.status = 'no_data';
        }

    } catch (e) {
        module.status = 'error';
        module.error = String(e.message || e);
    }

    return module;
};


Lighting.prototype.readChannels = async function(address) {
    const unit = this.modules.find(
        item => item.address === address
    );

    if (!unit || unit.profile !== 'FLM02') {
        return null;
    }

    const link = this.vehicle.link;

    if (!link.ready || !link.available) {
        return null;
    }

    const { decodeChannels } = require('./flm02_channels');

    const reply = await link.read(
        address,
        0xD6DB,
        2000
    );

    return decodeChannels(reply);
};

Lighting.prototype.readBDC = async function() {
    const unit = this.vehicle.units.find(
        item => item.address === 0x40
    );

    if (!unit || unit.sgbd !== '0F2680') {
        return null;
    }

    const link = this.vehicle.link;

    if (!link.ready || !link.available) {
        return null;
    }

    const { decodeOutputs } = require('./bdc_lighting');

    const reply = await link.read(
        0x40,
        0xE3B9,
        2000
    );

    return decodeOutputs(reply);
};

Lighting.prototype.readLightMode = async function() {
    const unit = this.vehicle.units.find(
        item => item.address === 0x40
    );

    if (!unit || unit.sgbd !== '0F2680') {
        return null;
    }

    const link = this.vehicle.link;

    if (!link.ready || !link.available) {
        return null;
    }

    const { decodeLightMode } = require('./bdc_lighting');

    const reply = await link.read(
        0x40,
        0xE3BB,
        2000
    );

    return decodeLightMode(reply);
};
