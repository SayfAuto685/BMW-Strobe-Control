'use strict';

function decodeChannels(response) {
    if (!response || response.length < 78) return null;

    if (
        response[0] !== 0x62 ||
        response[1] !== 0xD6 ||
        response[2] !== 0xDB
    ) {
        return null;
    }

    const channels = [];

    for (let i = 0; i < 15; i++) {
        const offset = 3 + i * 5;

        channels.push({
            channel: i + 1,
            pwm: response[offset],
            currentMa:
                (response[offset + 1] << 8) |
                response[offset + 2],
            rawVoltage: response[offset + 3],
            rawPhase: response[offset + 4]
        });
    }

    return channels;
}

module.exports = { decodeChannels };
