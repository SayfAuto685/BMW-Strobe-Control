Advanced Lighting settings added
PS C:\Users\BMW-STO\Desktop\BMW-Strobe-Control> python -m json.tool apps/bmw_strobe_control/app.json
{
    "id": "bmw_strobe_control",
    "title": "BMW Strobe Control",
    "description": "BMW Strobe Control - Advanced Lighting Simulator",
    "version": "1.3.0",
    "vendor": "SayfAuto685",
    "loggingId": "STRB",
    "iconGlyph": "rpm",
    "mguHmi": [
        "ID7"
    ],
    "signals": {},
    "screens": [
        {
            "name": "MAIN",
            "kind": "canvas",
            "title": "BMW Strobe Control",
            "buttons": [
                [
                    "BTN_START",
                    "START / STOP"
                ],
                [
                    "BTN_LIGHTS",
                    "LIGHTS"
                ],
                [
                    "BTN_SETTINGS",
                    "SETTINGS"
                ]
            ]
        }
    ],
    "settings": [
        {
            "key": "theme",
            "label": "Color Theme",
            "type": "choice",
            "default": "m_red",
            "options": [
                [
                    "m_red",
                    "M Red"
                ],
                [
                    "ice",
                    "Ice White"
                ]
            ]
        },
        {
            "key": "mode",
            "label": "Strobe Mode",
            "type": "choice",
            "default": "alternating",
            "options": [
                [
                    "alternating",
                    "Alternating"
                ],
                [
                    "double",
                    "Double Flash"
                ],
                [
                    "triple",
                    "Triple Flash"
                ],
                [
                    "rapid",
                    "Rapid Flash"
                ],
                [
                    "wave",
                    "Wave"
                ],
                [
                    "custom",
                    "Custom"
                ]
            ]
        },
        {
            "key": "interval",
            "label": "Flash Interval",
            "type": "choice",
            "default": "100",
            "options": [
                [
                    "100",
                    "100 ms"
                ],
                [
                    "200",
                    "200 ms"
                ],
                [
                    "300",
                    "300 ms"
                ],
                [
                    "400",
                    "400 ms"
                ],
                [
                    "500",
                    "500 ms"
                ]
            ]
        },
        {
            "key": "language",
            "label": "Language",
            "type": "choice",
            "default": "en",
            "options": [
                [
                    "en",
                    "English"
                ],
                [
                    "ru",
                    "Russian"
                ]
            ]
        },
        {
            "key": "lighting",
            "label": "Light Combination",
            "type": "choice",
            "default": "high",
            "options": [
                [
                    "high",
                    "High Beam"
                ],
                [
                    "low",
                    "Low Beam"
                ],
                [
                    "fog",
                    "Fog Lights"
                ],
                [
                    "high_fog",
                    "High + Fog"
                ],
                [
                    "low_fog",
                    "Low + Fog"
                ],
                [
                    "drl",
                    "Angel Eyes"
                ],
                [
                    "m_show",
                    "M Show"
                ],
                [
                    "full",
                    "Full Show"
                ],
                [
                    "custom",
                    "Custom"
                ]
            ]
        },
        {
            "key": "high",
            "label": "Custom: High Beam",
            "type": "choice",
            "default": "off",
            "options": [
                [
                    "off",
                    "OFF"
                ],
                [
                    "on",
                    "ON"
                ]
            ]
        },
        {
            "key": "low",
            "label": "Custom: Low Beam",
            "type": "choice",
            "default": "off",
            "options": [
                [
                    "off",
                    "OFF"
                ],
                [
                    "on",
                    "ON"
                ]
            ]
        },
        {
            "key": "fog",
            "label": "Custom: Fog Lights",
            "type": "choice",
            "default": "off",
            "options": [
                [
                    "off",
                    "OFF"
                ],
                [
                    "on",
                    "ON"
                ]
            ]
        },
        {
            "key": "drl",
            "label": "Custom: Daytime Lights",
            "type": "choice",
            "default": "off",
            "options": [
                [
                    "off",
                    "OFF"
                ],
                [
                    "on",
                    "ON"
                ]
            ]
        },
        {
            "key": "turn",
            "label": "Custom: Turn Signals",
            "type": "choice",
            "default": "off",
            "options": [
                [
                    "off",
                    "OFF"
                ],
                [
                    "on",
                    "ON"
                ]
            ]
        },
        {
            "key": "position",
            "label": "Custom: Position Lights",
            "type": "choice",
            "default": "off",
                [
                    "OFF"
                ],
                [
                    "on",
                    "ON"
                ]
            ]
        }
    ]
}
PS C:\Users\BMW-STO\Desktop\BMW-Strobe-Control> python kit/tools/build.py --language en --preview-only bmw_strobe_control
bmw_strobe_control 1.3.0: offline preview in C:\Users\BMW-STO\Desktop\BMW-Strobe-Control\dist\bmw_strobe_control (NO SDK, NOT INSTALLABLE)
PS C:\Users\BMW-STO\Desktop\BMW-Strobe-Control> git diff --stat
 apps/bmw_strobe_control/app.json | 148 +++++++++++++++++++++++++++++++++++++--
 1 file changed, 144 insertions(+), 4 deletions(-)
PS C:\Users\BMW-STO\Desktop\BMW-Strobe-Control> 