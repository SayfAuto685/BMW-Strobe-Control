'use strict';

function decodeOutputs(reply) {
    if (!reply || reply.length < 18) return null;

    if (
        reply[0] !== 0x62 ||
        reply[1] !== 0xE3 ||
        reply[2] !== 0xB9
    ) return null;

    const data = Array.from(reply).slice(3);

    function state(offset) {
        const value = data[offset];

        if (value === 0) return false;
        if (value === 1) return true;

        return null;
    }

    return {
        low: {
            left: state(1),
            right: state(2)
        },
        drl: {
            left: state(3),
            right: state(4)
        },
        high: {
            left: state(7),
            right: state(8)
        },
        position: {
            left: state(9),
            right: state(10)
        },
        fog: {
            left: state(11),
            right: state(12)
        },
        turn: {
            left: state(13),
            right: state(14)
        },
        verified: false
    };
}

module.exports = { decodeOutputs };
