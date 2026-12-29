const world = {
  "testScene": true,
  "title": "综合测试场",
  "music": "assets/SampleTrack.mp3",
  "guide": true,
  "turns": [
    1,
    2.4,
    5.8,
    6.9
  ],
  "duration": 8,
  "speed": 10,
  "ground": "road",
  "width": 6,
  "pyramid": true,
  "fallDepth": false,
  "bounds": {
    "min": [
      -12,
      -7,
      -20
    ],
    "max": [
      220,
      40,
      60
    ]
  },
  "gaps": [
    [
      3.4,
      5.6
    ]
  ],
  "objects": [
    {
      "type": "gem",
      "t": 0.8
    },
    {
      "type": "crown",
      "t": 2
    },
    {
      "type": "gem",
      "t": 2.8
    },
    {
      "type": "gem",
      "t": 6.2
    }
  ],
  "events": [
    {
      "type": "speed",
      "t": 1.5,
      "value": 16
    },
    {
      "type": "speed",
      "t": 3,
      "value": 14
    },
    {
      "type": "finish",
      "t": 7.5
    }
  ],
  "nodes": [
    {
      "id": "bridge",
      "collider": "ground",
      "pos": [
        40.6,
        -1,
        19.4
      ],
      "size": [
        31,
        1,
        6
      ],
      "color": "#a5bdc6"
    },
    {
      "id": "wall",
      "collider": "obstacle",
      "pos": [
        24.6,
        1,
        19.4
      ],
      "size": [
        1,
        3,
        6
      ],
      "color": "#df5347",
      "active": false
    },
    {
      "id": "water",
      "collider": "water",
      "pos": [
        40.6,
        -3.5,
        19.4
      ],
      "size": [
        31,
        1,
        16
      ],
      "color": "#299fdd",
      "alpha": 0.8,
      "active": false
    }
  ]
};

