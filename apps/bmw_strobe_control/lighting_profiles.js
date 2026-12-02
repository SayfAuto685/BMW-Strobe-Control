'use strict';

const PROFILES = {
    FLM01: {
        name: 'FLM01',
        temperature: {
            did: 0xD630,
            sensorOffset: 0,
            sensorCount: 8,
            ledOffset: 8,
            ledCount: 12,
            offset: -40
        },
        variant: {
            did: 0xD63E,
            minLength: 3
        }
    },

    FLM02: {
        name: 'FLM02',
        temperature: {
            did: 0x4048,
            sensorOffset: 0,
            sensorCount: 6,
            offset: -40
        },
        ledTemperature: {
            did: 0xD9F9,
            offset: -40
        },
        variant: {
            did: 0xDA71,
            minLength: 13
        }
    },

    FLE02: {
        name: 'FLE02',
        temperature: {
            did: 0xD630,
            sensorOffset: 0,
            sensorCount: 8,
            ledOffset: 8,
            ledCount: 10,
            offset: -40
        },
        variant: {
            did: 0xD63E,
            minLength: 3
        }
    }
};

const VERIFIED_ECU_PROFILES = Object.freeze({
    '0F26C0': 'FLM02',
    '0F26D0': 'FLM02'
});

function getProfile(sgbd) {
    const id = String(sgbd || '').toUpperCase();

    if (!Object.prototype.hasOwnProperty.call(
        VERIFIED_ECU_PROFILES, id
    )) {
        return null;
    }

    return PROFILES[VERIFIED_ECU_PROFILES[id]] || null;
}

module.exports = {
    PROFILES,
    getProfile
};

