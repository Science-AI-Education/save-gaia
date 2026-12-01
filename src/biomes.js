/**
 * Terra Guard: Island Rescue - 10-Biome Procedural Art Engine
 *
 * Lightweight Canvas 2D renderer producing multi-layered shading, highlights,
 * shadows, water reflections, and custom per-biome top landmarks with zero
 * external asset downloads (optimized for YouTube Playables).
 */

const makeTilePalettes = (specs) =>
  specs.map(([topLit, topMid, topShade, dappleLit, dappleDark, leftTop, leftBot, rightTop, rightBot, cliffLeft, cliffRight, tuft, blossom]) => ({
    topLit, topMid, topShade, dappleLit, dappleDark,
    leftTop, leftBot, rightTop, rightBot, cliffLeft, cliffRight, tuft, blossom
  }));

export const BIOMES = {
  crystal_lagoon: {
    id: 'crystal_lagoon',
    name: 'Crystal Lagoon',
    accentHex: '#26c6da',
    skyStops: [[0, '#0d6bb8'], [0.12, '#249ad8'], [0.23, '#68dff0'], [0.295, '#ffe2a8'], [0.33, '#ffbe98'], [0.36, '#46c8e0'], [0.60, '#1e8eb8'], [0.84, '#146e96'], [1, '#0f547a']],
    celestial: { type: 'sun', x: 114, y: 158, r: 33, core: 'rgba(255,254,232,0.96)', mid: 'rgba(255,226,156,0.60)', outer: 'rgba(255,182,148,0.22)' },
    horizonFar: ['rgba(128,176,206,0.46)', 'rgba(84,158,188,0.14)'],
    horizonMid: ['rgba(52,146,156,0.64)', 'rgba(38,128,148,0.22)'],
    reflectionColors: ['rgba(255,232,178,0.36)', 'rgba(255,196,172,0.24)', 'rgba(130,244,240,0.24)'],
    shoalColors: ['rgba(130,244,240,0.26)', 'rgba(255,192,162,0.20)', 'rgba(232,176,244,0.16)', 'rgba(16,108,148,0.24)'],
    waterTop: 'rgba(110,248,250,0.56)',
    waterMid: 'rgba(30,197,223,0.48)',
    waterDeep: 'rgba(17,157,192,0.44)',
    sandLight: '#e5cfa5',
    sandDark: '#bfa275',
    coralColors: ['#ff7c94', '#ffdc5e', '#ff9c75', '#8cf0d2'],
    floatingType: 'glints',
    tilePalettes: makeTilePalettes([
      ['#98ee72', '#6cd156', '#46b040', 'rgba(230,255,190,0.26)', 'rgba(22,95,38,0.22)', '#56ad49', '#398534', '#3e8c3a', '#266127', '#6b5344', '#4b382d', '#2e7d32', '#ffffff'],
      ['#d2f778', '#a5df50', '#80bf38', 'rgba(255,255,205,0.28)', 'rgba(54,104,22,0.20)', '#88bf42', '#60962b', '#6b9e32', '#46731f', '#725946', '#513c2e', '#558b2f', '#fff59d'],
      ['#78e8bc', '#43c694', '#289e73', 'rgba(210,255,244,0.26)', 'rgba(10,84,68,0.22)', '#35a67c', '#1f7859', '#248765', '#145c45', '#5f5348', '#423830', '#00695c', '#e0f7fa'],
      ['#a2f078', '#76d656', '#4fb33d', 'rgba(235,255,195,0.25)', 'rgba(26,98,34,0.20)', '#5cb346', '#3c8733', '#429139', '#296627', '#6c5444', '#4d392d', '#2e7d32', '#fff9c4'],
      ['#8ee892', '#61c96b', '#3fa34c', 'rgba(220,255,215,0.24)', 'rgba(20,88,42,0.22)', '#4da356', '#337d3d', '#388542', '#22592c', '#634f43', '#47362c', '#1b5e20', '#d7ccc8'],
      ['#b2f27e', '#82d858', '#5bb33c', 'rgba(244,255,200,0.26)', 'rgba(34,102,28,0.20)', '#67b345', '#468730', '#4c9136', '#306623', '#6e5645', '#4f3b2e', '#2e7d32', '#ff8a80']
    ])
  },

  sakura_onsen: {
    id: 'sakura_onsen',
    name: 'Sakura Hot Spring',
    accentHex: '#f48fb1',
    skyStops: [[0, '#c25b88'], [0.14, '#e58ab0'], [0.26, '#ffd2dc'], [0.31, '#fff0dc'], [0.34, '#79d8db'], [0.58, '#46b5c4'], [0.84, '#24829c'], [1, '#165a72']],
    celestial: { type: 'sun', x: 122, y: 156, r: 34, core: 'rgba(255,248,236,0.96)', mid: 'rgba(255,196,214,0.58)', outer: 'rgba(255,210,180,0.24)' },
    horizonFar: ['rgba(176,136,174,0.48)', 'rgba(130,118,162,0.16)'],
    horizonMid: ['rgba(94,142,148,0.62)', 'rgba(56,112,126,0.24)'],
    reflectionColors: ['rgba(255,206,222,0.38)', 'rgba(255,238,214,0.30)', 'rgba(154,244,238,0.26)'],
    shoalColors: ['rgba(255,194,218,0.22)', 'rgba(150,242,236,0.26)', 'rgba(255,228,186,0.18)', 'rgba(28,118,142,0.24)'],
    waterTop: 'rgba(152,248,244,0.60)',
    waterMid: 'rgba(72,204,214,0.50)',
    waterDeep: 'rgba(34,154,174,0.44)',
    sandLight: '#dfd0c2',
    sandDark: '#b29e8e',
    coralColors: ['#ff9ebb', '#ffd1e3', '#a5f0da', '#ffe6a7'],
    floatingType: 'sakura',
    tilePalettes: makeTilePalettes([
      ['#9ae39e', '#6dc278', '#489b56', 'rgba(255,232,242,0.28)', 'rgba(22,74,48,0.24)', '#5ca868', '#3c7a48', '#448c50', '#2b5936', '#61585c', '#453e42', '#2e7d32', '#ffb6d2'],
      ['#b5ebaa', '#84cf82', '#5ca65f', 'rgba(255,242,246,0.28)', 'rgba(34,82,46,0.22)', '#6eb56c', '#49854a', '#559654', '#346338', '#6a5e60', '#4d4346', '#388e3c', '#ffc8de'],
      ['#85d9b8', '#56b595', '#368c72', 'rgba(235,255,250,0.26)', 'rgba(14,72,62,0.24)', '#459e80', '#2b705b', '#338068', '#1d5243', '#5a565e', '#403c44', '#00695c', '#ff9ec4'],
      ['#a8e89e', '#7cc774', '#559e50', 'rgba(255,234,240,0.26)', 'rgba(28,80,40,0.22)', '#64ab5f', '#427c40', '#4c8e48', '#2f5c2f', '#655a5c', '#483f42', '#2e7d32', '#ffe0eb'],
      ['#c2eca6', '#94d47c', '#6bab58', 'rgba(255,248,232,0.28)', 'rgba(42,88,36,0.20)', '#7bb864', '#548742', '#60994c', '#3c6330', '#6d605b', '#4f4441', '#558b2f', '#ffb2ce'],
      ['#90dfc8', '#62bc9f', '#3f947a', 'rgba(245,255,252,0.25)', 'rgba(18,76,62,0.22)', '#4fa389', '#327561', '#3b8770', '#225748', '#5c5860', '#423e45', '#00796b', '#ff80ab']
    ])
  },

  sunset_atoll: {
    id: 'sunset_atoll',
    name: 'Sunset Coral Atoll',
    accentHex: '#ff8a65',
    skyStops: [[0, '#4c3b8e'], [0.12, '#9e4d8c'], [0.23, '#ea7370'], [0.30, '#ffbe76'], [0.34, '#ffe59c'], [0.37, '#3498c8'], [0.60, '#226ea8'], [0.85, '#194b82'], [1, '#12335e']],
    celestial: { type: 'sun', x: 565, y: 175, r: 38, core: 'rgba(255,248,214,0.96)', mid: 'rgba(255,164,106,0.62)', outer: 'rgba(238,104,132,0.28)' },
    horizonFar: ['rgba(148,86,126,0.52)', 'rgba(98,64,114,0.18)'],
    horizonMid: ['rgba(94,64,92,0.68)', 'rgba(54,48,86,0.26)'],
    reflectionColors: ['rgba(255,210,128,0.44)', 'rgba(255,134,118,0.30)', 'rgba(146,118,216,0.22)'],
    shoalColors: ['rgba(255,152,130,0.22)', 'rgba(255,212,130,0.20)', 'rgba(96,216,228,0.22)', 'rgba(26,64,124,0.28)'],
    waterTop: 'rgba(84,218,236,0.54)',
    waterMid: 'rgba(38,142,198,0.48)',
    waterDeep: 'rgba(28,84,154,0.48)',
    sandLight: '#f0cfa0',
    sandDark: '#c49664',
    coralColors: ['#ff6e9c', '#ffb74d', '#ff8a65', '#64ffda'],
    floatingType: 'coral',
    tilePalettes: makeTilePalettes([
      ['#b9e566', '#8ec246', '#66992e', 'rgba(255,242,186,0.28)', 'rgba(58,82,16,0.24)', '#75a638', '#4f7822', '#5b8729', '#385716', '#8a6448', '#61432e', '#558b2f', '#ffd54f'],
      ['#d6eb6e', '#a8cc49', '#7ea330', 'rgba(255,248,200,0.30)', 'rgba(72,88,18,0.22)', '#8fb03b', '#638024', '#708f2c', '#475e18', '#916a4c', '#694932', '#689f38', '#ffab91'],
      ['#96df90', '#68b86a', '#468f4b', 'rgba(255,236,196,0.26)', 'rgba(28,74,36,0.24)', '#549e58', '#37703b', '#418045', '#255229', '#826048', '#5b402f', '#2e7d32', '#ff80ab'],
      ['#c8e86a', '#9bc748', '#739c2e', 'rgba(255,240,180,0.28)', 'rgba(62,80,18,0.22)', '#82ab39', '#587a22', '#648a29', '#3d5916', '#8c664a', '#634530', '#558b2f', '#ffe082'],
      ['#e0d878', '#b8b84e', '#8f9232', 'rgba(255,246,196,0.28)', 'rgba(82,76,20,0.22)', '#9ea140', '#707328', '#7e8230', '#50541b', '#966e4e', '#6d4c33', '#827717', '#ff8a65'],
      ['#a8e27c', '#7cbf54', '#569638', 'rgba(255,244,192,0.26)', 'rgba(38,76,22,0.24)', '#66a344', '#44752b', '#4f8533', '#30541e', '#856248', '#5e422e', '#33691e', '#ffb74d']
    ])
  },

  starlight_reef: {
    id: 'starlight_reef',
    name: 'Starlight Reef',
    accentHex: '#40e0ff',
    skyStops: [[0, '#0a1438'], [0.14, '#142a62'], [0.25, '#1d4c86'], [0.31, '#2d7ea8'], [0.34, '#36b5c9'], [0.37, '#12648f'], [0.60, '#0e4976'], [0.85, '#0b325c'], [1, '#082042']],
    celestial: { type: 'moon', x: 560, y: 146, r: 30, core: 'rgba(234,250,255,0.96)', mid: 'rgba(98,234,255,0.52)', outer: 'rgba(134,112,255,0.24)' },
    horizonFar: ['rgba(44,74,134,0.56)', 'rgba(24,48,96,0.20)'],
    horizonMid: ['rgba(20,92,122,0.68)', 'rgba(14,62,92,0.28)'],
    reflectionColors: ['rgba(112,248,255,0.40)', 'rgba(176,142,255,0.26)', 'rgba(72,226,216,0.24)'],
    shoalColors: ['rgba(64,232,255,0.26)', 'rgba(162,120,255,0.22)', 'rgba(84,255,212,0.20)', 'rgba(10,38,88,0.34)'],
    waterTop: 'rgba(72,244,255,0.52)',
    waterMid: 'rgba(34,158,218,0.48)',
    waterDeep: 'rgba(28,76,162,0.50)',
    sandLight: '#8eb6ca',
    sandDark: '#5b7f99',
    coralColors: ['#54f4ff', '#d094ff', '#6effd4', '#ffd875'],
    floatingType: 'biolum',
    tilePalettes: makeTilePalettes([
      ['#46c9a2', '#26947a', '#166658', 'rgba(128,255,244,0.26)', 'rgba(6,34,42,0.32)', '#1e7a65', '#104f44', '#165e50', '#0a3832', '#354860', '#212e42', '#00e5ff', '#80ffff'],
      ['#56d9b8', '#2da68d', '#1b7568', 'rgba(156,255,248,0.28)', 'rgba(8,38,44,0.30)', '#248c78', '#145c50', '#1b6e5f', '#0d4038', '#3c4f68', '#263448', '#18ffff', '#b388ff'],
      ['#5ec7d6', '#3196ab', '#1d697d', 'rgba(164,244,255,0.26)', 'rgba(8,32,52,0.30)', '#277d91', '#175263', '#1d6375', '#0f3a47', '#384b66', '#233146', '#40c4ff', '#84ffff'],
      ['#4cd48d', '#29a166', '#187048', 'rgba(148,255,218,0.26)', 'rgba(6,36,28,0.30)', '#218754', '#135738', '#186942', '#0d3d28', '#34495e', '#213040', '#69f0ae', '#e0f7fa'],
      ['#68ceaa', '#399e7e', '#226e59', 'rgba(168,255,232,0.25)', 'rgba(8,38,34,0.28)', '#2e8569', '#1c5947', '#236b55', '#123d32', '#3a4c62', '#253345', '#64ffda', '#ffd54f'],
      ['#59c0c8', '#2f8e9c', '#1c616e', 'rgba(152,248,255,0.26)', 'rgba(8,30,48,0.32)', '#267582', '#164c57', '#1c5d69', '#0f3640', '#364860', '#222f42', '#00b8d4', '#ea80fc']
    ])
  },

  autumn_maple: {
    id: 'autumn_maple',
    name: 'Autumn Maple Terrace',
    accentHex: '#ff7043',
    skyStops: [[0, '#3a78a8'], [0.13, '#68a6c4'], [0.24, '#ffd79a'], [0.31, '#ffaf78'], [0.34, '#4498c6'], [0.58, '#2872a8'], [0.84, '#1b5082'], [1, '#12365c']],
    celestial: { type: 'sun', x: 118, y: 158, r: 34, core: 'rgba(255,250,218,0.96)', mid: 'rgba(255,198,122,0.60)', outer: 'rgba(255,142,92,0.24)' },
    horizonFar: ['rgba(166,116,118,0.48)', 'rgba(116,86,104,0.16)'],
    horizonMid: ['rgba(148,74,52,0.66)', 'rgba(98,52,44,0.26)'],
    reflectionColors: ['rgba(255,204,132,0.40)', 'rgba(255,134,94,0.28)', 'rgba(130,206,248,0.24)'],
    shoalColors: ['rgba(255,168,112,0.22)', 'rgba(116,204,242,0.24)', 'rgba(255,214,126,0.20)', 'rgba(20,76,126,0.28)'],
    waterTop: 'rgba(104,206,246,0.56)',
    waterMid: 'rgba(42,144,206,0.48)',
    waterDeep: 'rgba(24,96,158,0.46)',
    sandLight: '#dfc49a',
    sandDark: '#b28e64',
    coralColors: ['#ff7043', '#ffca28', '#ef5350', '#80deea'],
    floatingType: 'maple',
    tilePalettes: makeTilePalettes([
      ['#f2b24e', '#d6822d', '#a8591c', 'rgba(255,240,178,0.30)', 'rgba(92,36,12,0.24)', '#bd6c22', '#874814', '#9e5619', '#66340c', '#6e5242', '#4d372b', '#bf360c', '#ff5722'],
      ['#f7ca59', '#db9a32', '#ad721e', 'rgba(255,248,192,0.30)', 'rgba(96,54,10,0.22)', '#c28325', '#8c5a14', '#a36b1b', '#6b420c', '#745645', '#523b2d', '#e65100', '#ffca28'],
      ['#a8c456', '#7e9b36', '#5a7322', 'rgba(242,250,180,0.26)', 'rgba(48,62,14,0.24)', '#6b852b', '#495e1a', '#576e20', '#344510', '#665040', '#48372b', '#558b2f', '#ff7043'],
      ['#eb8a52', '#c95c32', '#993d1d', 'rgba(255,218,178,0.26)', 'rgba(84,26,12,0.24)', '#ad4c26', '#7a3116', '#913c1c', '#5c220c', '#694d3f', '#4a352a', '#b71c1c', '#ffd54f'],
      ['#d6be58', '#ad9234', '#826b20', 'rgba(255,244,186,0.28)', 'rgba(72,56,14,0.22)', '#947b29', '#665318', '#7a641e', '#4a3b0e', '#705544', '#4e3a2d', '#827717', '#ff8a65'],
      ['#94b85e', '#6c913d', '#4b6b26', 'rgba(232,248,184,0.25)', 'rgba(38,58,14,0.24)', '#5b7c30', '#3d571e', '#496625', '#2b4013', '#634f40', '#45362a', '#33691e', '#ffab40']
    ])
  },

  lavender_isle: {
    id: 'lavender_isle',
    name: 'Lavender Windmill Isle',
    accentHex: '#ab47bc',
    skyStops: [[0, '#4472c8'], [0.14, '#709ce2'], [0.26, '#c4d8ff'], [0.31, '#f4e8ff'], [0.34, '#3ab5d8'], [0.58, '#1e8ec2'], [0.84, '#14629c'], [1, '#0e4474']],
    celestial: { type: 'sun', x: 120, y: 152, r: 32, core: 'rgba(255,254,244,0.96)', mid: 'rgba(220,214,255,0.58)', outer: 'rgba(172,210,255,0.24)' },
    horizonFar: ['rgba(128,136,196,0.48)', 'rgba(92,108,168,0.16)'],
    horizonMid: ['rgba(86,132,148,0.62)', 'rgba(54,104,126,0.24)'],
    reflectionColors: ['rgba(244,234,255,0.40)', 'rgba(196,178,255,0.26)', 'rgba(122,232,246,0.26)'],
    shoalColors: ['rgba(186,162,248,0.22)', 'rgba(116,232,244,0.24)', 'rgba(255,232,210,0.16)', 'rgba(18,84,142,0.28)'],
    waterTop: 'rgba(92,232,248,0.56)',
    waterMid: 'rgba(32,168,218,0.48)',
    waterDeep: 'rgba(22,110,174,0.46)',
    sandLight: '#ebe2d4',
    sandDark: '#c4b6a2',
    coralColors: ['#ce93d8', '#80deea', '#ffab91', '#fff59d'],
    floatingType: 'lavender',
    tilePalettes: makeTilePalettes([
      ['#98e2a6', '#67bd7c', '#45945b', 'rgba(232,255,238,0.28)', 'rgba(22,74,44,0.22)', '#54a368', '#377547', '#428753', '#275734', '#9c9284', '#756c60', '#2e7d32', '#ce93d8'],
      ['#cc9cf2', '#a06cd4', '#7848ad', 'rgba(248,232,255,0.30)', 'rgba(58,24,96,0.24)', '#8c58bd', '#60388a', '#70449c', '#48276b', '#968b86', '#6e6460', '#6a1b9a', '#f3e5f5'],
      ['#8adcb8', '#5bb892', '#3b8f6e', 'rgba(224,255,244,0.26)', 'rgba(16,74,56,0.22)', '#489e7c', '#2e7056', '#388265', '#20523f', '#999084', '#70685e', '#00695c', '#e1bee7'],
      ['#d6aaf4', '#ad7cd9', '#8456b2', 'rgba(252,238,255,0.28)', 'rgba(64,28,98,0.22)', '#9666c2', '#68428f', '#7a50a3', '#4e2e6e', '#9c9088', '#736862', '#7b1fa2', '#fff59d'],
      ['#ace69e', '#7dc270', '#58994d', 'rgba(236,255,224,0.26)', 'rgba(30,76,28,0.22)', '#68a85c', '#457a3c', '#528c47', '#32592c', '#9e9484', '#756c5e', '#388e3c', '#ba68c8'],
      ['#ba96eb', '#8e66ca', '#6842a3', 'rgba(242,228,255,0.28)', 'rgba(50,20,90,0.24)', '#7a54b2', '#523580', '#614091', '#3b2461', '#948984', '#6b625e', '#4a148c', '#f8bbd0']
    ])
  },

  jungle_ruins: {
    id: 'jungle_ruins',
    name: 'Emerald Jungle Ruins',
    accentHex: '#26a69a',
    skyStops: [[0, '#185c68'], [0.14, '#2d888c'], [0.25, '#6ec8b8'], [0.31, '#c8f0cf'], [0.34, '#2aa898'], [0.58, '#177c76'], [0.84, '#0f5658'], [1, '#09393e']],
    celestial: { type: 'sun', x: 118, y: 150, r: 32, core: 'rgba(255,252,222,0.94)', mid: 'rgba(178,244,204,0.54)', outer: 'rgba(110,214,192,0.22)' },
    horizonFar: ['rgba(48,118,116,0.52)', 'rgba(28,84,88,0.18)'],
    horizonMid: ['rgba(24,96,74,0.70)', 'rgba(16,68,58,0.28)'],
    reflectionColors: ['rgba(186,250,214,0.36)', 'rgba(104,228,202,0.26)', 'rgba(255,232,172,0.20)'],
    shoalColors: ['rgba(94,232,196,0.24)', 'rgba(172,244,166,0.20)', 'rgba(24,148,142,0.24)', 'rgba(10,64,70,0.32)'],
    waterTop: 'rgba(84,234,202,0.56)',
    waterMid: 'rgba(32,166,152,0.50)',
    waterDeep: 'rgba(16,108,106,0.48)',
    sandLight: '#9ca894',
    sandDark: '#6e7a68',
    coralColors: ['#69f0ae', '#40c4ff', '#ffd54f', '#ff8a65'],
    floatingType: 'lilypad',
    tilePalettes: makeTilePalettes([
      ['#74d468', '#44a342', '#28752c', 'rgba(218,255,186,0.26)', 'rgba(12,56,22,0.28)', '#358a36', '#1f5e24', '#28702b', '#144219', '#6e7568', '#4c5248', '#1b5e20', '#4dd0e1'],
      ['#8ce074', '#58b34b', '#368532', 'rgba(230,255,192,0.26)', 'rgba(18,64,20,0.26)', '#47963e', '#2c6628', '#367a30', '#1d471c', '#767d70', '#52584d', '#2e7d32', '#fff176'],
      ['#64cca0', '#389c78', '#207058', 'rgba(196,255,236,0.24)', 'rgba(8,52,44,0.28)', '#2c8264', '#1a5744', '#226952', '#113d30', '#68746c', '#47514b', '#004d40', '#80cbc4'],
      ['#98c47a', '#6c9954', '#4a6e39', 'rgba(222,246,196,0.24)', 'rgba(32,52,24,0.26)', '#5a8246', '#3a572e', '#466936', '#283d20', '#7e8476', '#585e52', '#33691e', '#64ffda'],
      ['#7ed984', '#4eab58', '#307d3c', 'rgba(214,255,208,0.25)', 'rgba(14,58,24,0.26)', '#3f8f48', '#27612f', '#317339', '#194520', '#70786a', '#4e544a', '#1b5e20', '#ffb74d'],
      ['#a4ba8c', '#7a9266', '#566b48', 'rgba(228,242,212,0.22)', 'rgba(36,48,30,0.26)', '#687e56', '#455739', '#526644', '#303e28', '#82887a', '#5d6356', '#558b2f', '#40c4ff']
    ])
  },

  aurora_fjord: {
    id: 'aurora_fjord',
    name: 'Aurora Glacier Fjord',
    accentHex: '#64ffda',
    skyStops: [[0, '#0c1b3a'], [0.12, '#183d5e'], [0.22, '#227c7e'], [0.29, '#62d8b4'], [0.33, '#8eb8ff'], [0.36, '#2898c8'], [0.60, '#196ba0'], [0.85, '#114776'], [1, '#0b2f52']],
    celestial: { type: 'aurora', x: 360, y: 145, r: 90, core: 'rgba(130,255,214,0.58)', mid: 'rgba(136,164,255,0.36)', outer: 'rgba(98,234,255,0.16)' },
    horizonFar: ['rgba(94,132,182,0.54)', 'rgba(54,88,136,0.20)'],
    horizonMid: ['rgba(52,112,136,0.68)', 'rgba(32,76,104,0.28)'],
    reflectionColors: ['rgba(128,255,218,0.36)', 'rgba(162,182,255,0.28)', 'rgba(176,246,255,0.28)'],
    shoalColors: ['rgba(128,255,222,0.22)', 'rgba(136,214,255,0.26)', 'rgba(172,154,255,0.18)', 'rgba(14,56,104,0.30)'],
    waterTop: 'rgba(136,240,255,0.56)',
    waterMid: 'rgba(44,162,216,0.50)',
    waterDeep: 'rgba(24,100,162,0.48)',
    sandLight: '#cfe2ec',
    sandDark: '#92afc2',
    coralColors: ['#80deea', '#a7ffeb', '#b388ff', '#fff59d'],
    floatingType: 'icefloe',
    tilePalettes: makeTilePalettes([
      ['#78d9b8', '#48a88e', '#2a7868', 'rgba(224,255,248,0.30)', 'rgba(12,56,54,0.26)', '#388e78', '#215e52', '#2b7362', '#15423a', '#6b7e8e', '#4a5a68', '#00695c', '#e0f7fa'],
      ['#98e8d4', '#64bba8', '#3e8a7d', 'rgba(238,255,252,0.32)', 'rgba(18,64,62,0.24)', '#509e8e', '#326e64', '#3d8275', '#214f48', '#758898', '#526270', '#00897b', '#ffffff'],
      ['#82cee6', '#4ea0c2', '#307294', 'rgba(228,250,255,0.30)', 'rgba(14,48,74,0.26)', '#3e87a6', '#265c75', '#306e8a', '#194054', '#687b8e', '#485868', '#0277bd', '#a7ffeb'],
      ['#8ee0aa', '#5cb07c', '#3b8258', 'rgba(228,255,234,0.28)', 'rgba(16,60,36,0.26)', '#4b9668', '#2f6645', '#3a7a54', '#1f4730', '#6d7f8c', '#4c5b66', '#2e7d32', '#e0f2f1'],
      ['#b0ece2', '#7cc4ba', '#53968e', 'rgba(245,255,254,0.34)', 'rgba(24,68,66,0.22)', '#66a89e', '#427870', '#4f8c82', '#2d5750', '#7a8c9a', '#576775', '#00796b', '#b3e5fc'],
      ['#7cc4c8', '#4a949e', '#2d6874', 'rgba(218,252,255,0.28)', 'rgba(12,48,58,0.26)', '#3c7d87', '#24525c', '#2e636e', '#173840', '#667888', '#465564', '#00838f', '#84ffff']
    ])
  },

  desert_oasis: {
    id: 'desert_oasis',
    name: 'Terracotta Desert Oasis',
    accentHex: '#ff9800',
    skyStops: [[0, '#2a84c2'], [0.13, '#58b4da'], [0.24, '#bfe8e8'], [0.30, '#ffe09c'], [0.335, '#ffaa72'], [0.365, '#26b89e'], [0.60, '#148e82'], [0.85, '#0e6664'], [1, '#094448']],
    celestial: { type: 'sun', x: 122, y: 148, r: 36, core: 'rgba(255,252,220,0.98)', mid: 'rgba(255,204,118,0.64)', outer: 'rgba(255,152,88,0.24)' },
    horizonFar: ['rgba(196,126,98,0.52)', 'rgba(148,94,82,0.18)'],
    horizonMid: ['rgba(182,92,62,0.68)', 'rgba(126,64,48,0.28)'],
    reflectionColors: ['rgba(255,216,138,0.40)', 'rgba(255,164,116,0.26)', 'rgba(84,238,202,0.28)'],
    shoalColors: ['rgba(94,240,204,0.26)', 'rgba(255,208,134,0.22)', 'rgba(244,142,102,0.18)', 'rgba(12,86,88,0.30)'],
    waterTop: 'rgba(88,242,206,0.58)',
    waterMid: 'rgba(24,182,158,0.50)',
    waterDeep: 'rgba(14,118,112,0.48)',
    sandLight: '#e6a878',
    sandDark: '#b8764c',
    coralColors: ['#ffb74d', '#64ffda', '#ff7043', '#fff176'],
    floatingType: 'sandspark',
    tilePalettes: makeTilePalettes([
      ['#f2b476', '#d6884e', '#a85e30', 'rgba(255,240,202,0.28)', 'rgba(92,42,16,0.24)', '#bd723e', '#874c24', '#9e5a2e', '#663516', '#9e4c36', '#703222', '#558b2f', '#64ffda'],
      ['#a6e272', '#76b848', '#508a2c', 'rgba(232,255,192,0.28)', 'rgba(34,72,18,0.24)', '#629e3a', '#3f6e22', '#4c802a', '#2b4d16', '#964a36', '#693022', '#2e7d32', '#ffd54f'],
      ['#f7cb82', '#dca052', '#b07630', 'rgba(255,246,208,0.30)', 'rgba(96,58,14,0.22)', '#c28840', '#8c5c24', '#a36e2e', '#6b4216', '#a4523a', '#753726', '#827717', '#ff8a65'],
      ['#8ad682', '#5cab58', '#3c7d3a', 'rgba(218,255,204,0.26)', 'rgba(22,68,24,0.24)', '#4b9148', '#30632e', '#3a7538', '#20451e', '#944834', '#662e20', '#1b5e20', '#80cbc4'],
      ['#eba06e', '#c97446', '#994e28', 'rgba(255,228,192,0.26)', 'rgba(84,32,12,0.24)', '#ad5f36', '#7a3e1e', '#914c28', '#5c2b12', '#994632', '#6b2e1e', '#689f38', '#fff59d'],
      ['#bae076', '#8ab848', '#628a2c', 'rgba(242,255,196,0.28)', 'rgba(46,74,16,0.22)', '#749e3a', '#4d6e22', '#5c802a', '#354d16', '#9a4c36', '#6c3222', '#33691e', '#40c4ff']
    ])
  },

  bamboo_cloud: {
    id: 'bamboo_cloud',
    name: 'Misty Bamboo Cloud Peak',
    accentHex: '#4db6ac',
    skyStops: [[0, '#4f9c9a'], [0.13, '#82c4b8'], [0.24, '#cdebd8'], [0.305, '#fbf4dc'], [0.34, '#5ec4ba'], [0.58, '#369ca0'], [0.84, '#217280'], [1, '#144c5c']],
    celestial: { type: 'sun', x: 126, y: 154, r: 34, core: 'rgba(255,253,234,0.96)', mid: 'rgba(224,248,214,0.58)', outer: 'rgba(176,232,216,0.24)' },
    horizonFar: ['rgba(122,174,168,0.48)', 'rgba(86,142,144,0.16)'],
    horizonMid: ['rgba(58,128,116,0.62)', 'rgba(38,98,96,0.24)'],
    reflectionColors: ['rgba(252,244,212,0.38)', 'rgba(196,244,228,0.28)', 'rgba(116,226,214,0.24)'],
    shoalColors: ['rgba(164,244,224,0.24)', 'rgba(255,242,202,0.20)', 'rgba(88,204,196,0.22)', 'rgba(22,94,108,0.26)'],
    waterTop: 'rgba(128,242,226,0.56)',
    waterMid: 'rgba(54,182,176,0.48)',
    waterDeep: 'rgba(28,122,134,0.46)',
    sandLight: '#d8d6c4',
    sandDark: '#a6a692',
    coralColors: ['#ff8a80', '#ffd180', '#80cbc4', '#b9f6ca'],
    floatingType: 'lotus',
    tilePalettes: makeTilePalettes([
      ['#9ae698', '#68be6e', '#44924c', 'rgba(232,255,222,0.28)', 'rgba(20,72,32,0.24)', '#54a35a', '#37733c', '#428748', '#27542b', '#6d7468', '#4c5248', '#2e7d32', '#ff8a80'],
      ['#b4eba2', '#82c778', '#5aa054', 'rgba(244,255,228,0.28)', 'rgba(30,78,30,0.22)', '#6dad64', '#487d42', '#558f4e', '#335c2f', '#757c70', '#52584d', '#388e3c', '#ffd180'],
      ['#86dec0', '#54b59c', '#348a76', 'rgba(220,255,244,0.26)', 'rgba(14,68,58,0.24)', '#429c85', '#2a6e5d', '#33806c', '#1c4f43', '#66726c', '#47504b', '#00695c', '#f8bbd0'],
      ['#a6e88e', '#76c264', '#509644', 'rgba(236,255,216,0.26)', 'rgba(24,74,26,0.22)', '#61a652', '#3f7835', '#4c8a40', '#2d5726', '#6e7668', '#4d5448', '#2e7d32', '#fff59d'],
      ['#c2eca8', '#90cc7c', '#68a258', 'rgba(248,255,228,0.28)', 'rgba(38,80,32,0.20)', '#78b066', '#528044', '#609150', '#3a5e30', '#787e70', '#545a4e', '#558b2f', '#ffab91'],
      ['#94dfc8', '#62b8a2', '#3f8f7c', 'rgba(228,255,246,0.26)', 'rgba(16,70,58,0.22)', '#4e9e8a', '#327060', '#3c8270', '#225246', '#6a746e', '#49524d', '#00796b', '#ffccbc']
    ])
  },

  mangrove_sanctuary: {
    id: 'mangrove_sanctuary',
    name: 'Mangrove Emerald Sanctuary',
    accentHex: '#20b2aa',
    skyStops: [[0, '#3aa4bf'], [0.14, '#7cd4da'], [0.26, '#d9f6ec'], [0.31, '#fff3d4'], [0.35, '#4accc4'], [0.60, '#229ca2'], [0.85, '#157282'], [1, '#0d4e5e']],
    celestial: { type: 'sun', x: 120, y: 152, r: 34, core: 'rgba(255,254,232,0.96)', mid: 'rgba(218,250,224,0.58)', outer: 'rgba(138,236,222,0.24)' },
    horizonFar: ['rgba(104,174,172,0.48)', 'rgba(64,142,146,0.18)'],
    horizonMid: ['rgba(44,132,108,0.64)', 'rgba(26,98,94,0.26)'],
    reflectionColors: ['rgba(248,244,212,0.36)', 'rgba(148,244,228,0.28)', 'rgba(98,224,206,0.24)'],
    shoalColors: ['rgba(108,242,216,0.26)', 'rgba(196,246,192,0.20)', 'rgba(54,198,188,0.22)', 'rgba(14,94,108,0.28)'],
    waterTop: 'rgba(98,242,222,0.58)',
    waterMid: 'rgba(34,176,172,0.50)',
    waterDeep: 'rgba(16,112,126,0.46)',
    sandLight: '#e4d5b2',
    sandDark: '#b6a078',
    coralColors: ['#64ffda', '#ffab91', '#ffe57f', '#80deea'],
    floatingType: 'lilypad',
    tilePalettes: makeTilePalettes([
      ['#8ae68c', '#58bc62', '#369044', 'rgba(220,255,204,0.28)', 'rgba(18,74,34,0.24)', '#47a052', '#2d7036', '#368440', '#1f5027', '#78624d', '#544232', '#2e7d32', '#fff59d'],
      ['#a8eb98', '#74c86c', '#4e9c4a', 'rgba(236,255,214,0.28)', 'rgba(28,78,28,0.22)', '#60ab58', '#3e7a3a', '#4b8e44', '#2b5829', '#7d664f', '#584634', '#388e3c', '#ffab91'],
      ['#72deb6', '#42b490', '#26886d', 'rgba(210,255,244,0.26)', 'rgba(12,68,56,0.24)', '#349c7b', '#206c56', '#288065', '#154e3e', '#6c5d4c', '#4c4034', '#00695c', '#e0f7fa'],
      ['#98ea88', '#66c258', '#42963a', 'rgba(228,255,198,0.26)', 'rgba(22,76,24,0.22)', '#54a648', '#35742f', '#408838', '#245421', '#745f4b', '#504031', '#2e7d32', '#ffd180'],
      ['#b4ee9c', '#82cc72', '#5aa050', 'rgba(244,255,218,0.28)', 'rgba(34,82,28,0.20)', '#6eb05e', '#497e3f', '#57924b', '#335c2d', '#7a644e', '#564433', '#558b2f', '#ffffff'],
      ['#7ee2c8', '#4cb89e', '#2d8e7a', 'rgba(220,255,248,0.26)', 'rgba(14,70,58,0.22)', '#3da088', '#256e5e', '#2f8270', '#1a5045', '#6e5e4e', '#4e4135', '#00796b', '#80deea']
    ])
  },

  sunflower_mill: {
    id: 'sunflower_mill',
    name: 'Sunflower Meadow Mill',
    accentHex: '#ffb300',
    skyStops: [[0, '#5ea8d6'], [0.14, '#a2d4dc'], [0.25, '#ffe7a6'], [0.31, '#fff3c8'], [0.35, '#4cc9de'], [0.60, '#2a9bc2'], [0.85, '#196f98'], [1, '#104c6e']],
    celestial: { type: 'sun', x: 122, y: 152, r: 36, core: 'rgba(255,254,226,0.98)', mid: 'rgba(255,222,118,0.62)', outer: 'rgba(255,186,104,0.24)' },
    horizonFar: ['rgba(162,174,116,0.50)', 'rgba(116,138,94,0.18)'],
    horizonMid: ['rgba(104,148,74,0.64)', 'rgba(66,112,68,0.26)'],
    reflectionColors: ['rgba(255,232,148,0.42)', 'rgba(255,204,132,0.28)', 'rgba(126,236,244,0.26)'],
    shoalColors: ['rgba(255,222,126,0.24)', 'rgba(124,238,242,0.26)', 'rgba(182,238,128,0.18)', 'rgba(20,94,138,0.26)'],
    waterTop: 'rgba(112,242,248,0.58)',
    waterMid: 'rgba(38,184,218,0.50)',
    waterDeep: 'rgba(22,124,168,0.46)',
    sandLight: '#ebd6a4',
    sandDark: '#c0a26c',
    coralColors: ['#ffca28', '#81c784', '#4dd0e1', '#ff8a65'],
    floatingType: 'glints',
    tilePalettes: makeTilePalettes([
      ['#b6eb6a', '#88c644', '#5f9a2c', 'rgba(248,255,188,0.28)', 'rgba(44,78,16,0.22)', '#71ab35', '#4c7a22', '#5b8f2a', '#355716', '#856547', '#5e452e', '#558b2f', '#ffd54f'],
      ['#d6f072', '#a8d14c', '#7da632', 'rgba(255,255,204,0.30)', 'rgba(58,84,18,0.20)', '#8eb63c', '#618224', '#70962b', '#445e17', '#8c6b4b', '#634a31', '#689f38', '#ffca28'],
      ['#8ee6a8', '#5cc280', '#3b965d', 'rgba(224,255,226,0.26)', 'rgba(20,76,40,0.22)', '#4aa66b', '#307449', '#3b8856', '#205232', '#7d6247', '#57422e', '#2e7d32', '#fff59d'],
      ['#c6ec6c', '#98cb46', '#6fa02d', 'rgba(252,255,196,0.28)', 'rgba(48,80,16,0.22)', '#7fb037', '#567c22', '#669129', '#3b5816', '#886848', '#604730', '#558b2f', '#ffab40'],
      ['#e2ea7a', '#b6c64e', '#8b9c32', 'rgba(255,252,208,0.30)', 'rgba(66,76,18,0.20)', '#9cac3f', '#6d7a27', '#7e8d2e', '#4c5718', '#906e4d', '#664c33', '#827717', '#ffffff'],
      ['#9ce896', '#6cc668', '#489c46', 'rgba(232,255,212,0.26)', 'rgba(26,76,24,0.22)', '#59aa55', '#3a7837', '#468c43', '#275525', '#826448', '#5b442f', '#33691e', '#ffe082']
    ])
  },

  amethyst_cove: {
    id: 'amethyst_cove',
    name: 'Amethyst Crystal Cove',
    accentHex: '#ba68c8',
    skyStops: [[0, '#7274c8'], [0.14, '#a896e4'], [0.25, '#f2c8e8'], [0.31, '#ffe4ec'], [0.35, '#54c8dc'], [0.60, '#2a92ba'], [0.85, '#196294'], [1, '#103e68']],
    celestial: { type: 'moon', x: 556, y: 148, r: 30, core: 'rgba(255,244,254,0.96)', mid: 'rgba(226,176,255,0.56)', outer: 'rgba(164,224,255,0.24)' },
    horizonFar: ['rgba(154,126,196,0.52)', 'rgba(116,104,168,0.18)'],
    horizonMid: ['rgba(114,96,154,0.64)', 'rgba(68,84,126,0.26)'],
    reflectionColors: ['rgba(246,204,255,0.40)', 'rgba(255,196,222,0.30)', 'rgba(128,238,248,0.26)'],
    shoalColors: ['rgba(208,162,252,0.24)', 'rgba(120,238,248,0.26)', 'rgba(255,196,224,0.20)', 'rgba(24,78,136,0.28)'],
    waterTop: 'rgba(120,242,252,0.56)',
    waterMid: 'rgba(42,164,218,0.48)',
    waterDeep: 'rgba(26,100,168,0.48)',
    sandLight: '#e6d8ec',
    sandDark: '#b4a2c2',
    coralColors: ['#ce93d8', '#f48fb1', '#80deea', '#ffe082'],
    floatingType: 'biolum',
    tilePalettes: makeTilePalettes([
      ['#98e6a8', '#66c27e', '#43965c', 'rgba(232,255,242,0.28)', 'rgba(20,74,46,0.22)', '#53a668', '#357446', '#418853', '#245432', '#7e6f8c', '#584c64', '#2e7d32', '#f8bbd0'],
      ['#7ee2cc', '#4ebca6', '#2f8e7e', 'rgba(220,255,250,0.28)', 'rgba(14,70,62,0.24)', '#3fa18e', '#266e60', '#318272', '#1a4e44', '#766b88', '#524960', '#00695c', '#e1bee7'],
      ['#b0e8a4', '#7ec472', '#56994d', 'rgba(240,255,228,0.26)', 'rgba(28,76,28,0.22)', '#68a85e', '#44783e', '#528c4b', '#30572c', '#82748e', '#5b5066', '#388e3c', '#ff80ab'],
      ['#8ae2b8', '#58bc8e', '#389068', 'rgba(226,255,244,0.26)', 'rgba(16,72,48,0.22)', '#47a078', '#2d7052', '#378461', '#1f503a', '#7a6c8a', '#554a62', '#00796b', '#fff59d'],
      ['#bceaa6', '#8cc674', '#639c4f', 'rgba(244,255,226,0.28)', 'rgba(34,78,28,0.20)', '#75ab60', '#4f7a40', '#5d8e4c', '#37582c', '#857790', '#5e5268', '#558b2f', '#ce93d8'],
      ['#8cded6', '#5ab8b2', '#398c88', 'rgba(224,255,254,0.26)', 'rgba(16,68,68,0.22)', '#489c97', '#2e6c69', '#38807c', '#1e4d4b', '#746a88', '#504860', '#00838f', '#f48fb1']
    ])
  },

  coral_atoll: {
    id: 'coral_atoll',
    name: 'Living Coral Atoll',
    accentHex: '#26c6da',
    skyStops: [[0, '#1ca4de'], [0.14, '#5cd6f2'], [0.25, '#c4f8f6'], [0.31, '#fff3dc'], [0.35, '#42e0e2'], [0.60, '#1aa8c6'], [0.85, '#12769e'], [1, '#0c4e74']],
    celestial: { type: 'sun', x: 118, y: 152, r: 34, core: 'rgba(255,254,236,0.98)', mid: 'rgba(182,250,248,0.58)', outer: 'rgba(255,214,178,0.24)' },
    horizonFar: ['rgba(104,196,216,0.48)', 'rgba(64,166,196,0.16)'],
    horizonMid: ['rgba(44,158,166,0.62)', 'rgba(28,124,148,0.24)'],
    reflectionColors: ['rgba(255,244,218,0.38)', 'rgba(150,252,248,0.30)', 'rgba(255,192,214,0.22)'],
    shoalColors: ['rgba(128,252,248,0.28)', 'rgba(255,196,218,0.20)', 'rgba(255,226,158,0.18)', 'rgba(14,104,144,0.26)'],
    waterTop: 'rgba(116,252,252,0.58)',
    waterMid: 'rgba(32,194,222,0.50)',
    waterDeep: 'rgba(16,138,180,0.46)',
    sandLight: '#f4dfba',
    sandDark: '#c9ae80',
    coralColors: ['#ff80ab', '#ffb74d', '#64ffda', '#ce93d8'],
    floatingType: 'coral',
    tilePalettes: makeTilePalettes([
      ['#98ee7c', '#66cb58', '#429e3a', 'rgba(230,255,198,0.28)', 'rgba(22,82,28,0.22)', '#54af48', '#367e30', '#42923a', '#245a21', '#9a8062', '#6e5942', '#2e7d32', '#ff80ab'],
      ['#ebd988', '#c6b058', '#9c8638', 'rgba(255,248,204,0.28)', 'rgba(78,64,18,0.22)', '#ad9747', '#7a692b', '#8f7b34', '#544619', '#a48a6a', '#776148', '#827717', '#4dd0e1'],
      ['#7ee8c4', '#4ec29c', '#2e9676', 'rgba(214,255,246,0.26)', 'rgba(12,74,58,0.22)', '#3da684', '#26745b', '#30886b', '#195240', '#927b62', '#685542', '#00695c', '#ffb74d'],
      ['#acee7c', '#7ac852', '#529c34', 'rgba(238,255,196,0.26)', 'rgba(28,82,20,0.22)', '#66ad42', '#447a2a', '#518f33', '#2d571a', '#987e62', '#6d5842', '#388e3c', '#f48fb1'],
      ['#e2d282', '#bca654', '#927e36', 'rgba(255,246,198,0.26)', 'rgba(72,60,18,0.22)', '#a48f44', '#72622a', '#857432', '#4e4219', '#9f8568', '#735d46', '#689f38', '#80deea'],
      ['#8ee89a', '#5ec26e', '#3c944c', 'rgba(222,255,216,0.26)', 'rgba(18,78,34,0.22)', '#4ca65b', '#31743d', '#3c8849', '#20522a', '#967c62', '#6a5642', '#1b5e20', '#ffe082']
    ])
  },

  alpine_terrace: {
    id: 'alpine_terrace',
    name: 'Alpine Edelweiss Terrace',
    accentHex: '#4fc3f7',
    skyStops: [[0, '#968cd4'], [0.13, '#d8b6de'], [0.24, '#ffe6db'], [0.31, '#dff4fa'], [0.35, '#64d4e6'], [0.60, '#2aa2c8'], [0.85, '#19709e'], [1, '#114a72']],
    celestial: { type: 'sun', x: 120, y: 150, r: 32, core: 'rgba(255,254,244,0.98)', mid: 'rgba(255,222,210,0.56)', outer: 'rgba(176,230,255,0.24)' },
    horizonFar: ['rgba(172,178,208,0.52)', 'rgba(132,148,184,0.18)'],
    horizonMid: ['rgba(94,138,142,0.64)', 'rgba(58,104,124,0.26)'],
    reflectionColors: ['rgba(255,232,222,0.38)', 'rgba(184,242,255,0.30)', 'rgba(128,234,238,0.26)'],
    shoalColors: ['rgba(164,244,252,0.26)', 'rgba(255,218,214,0.18)', 'rgba(146,232,188,0.20)', 'rgba(18,86,132,0.28)'],
    waterTop: 'rgba(136,244,254,0.58)',
    waterMid: 'rgba(44,174,218,0.50)',
    waterDeep: 'rgba(24,110,166,0.46)',
    sandLight: '#dbe4e6',
    sandDark: '#a6b4bc',
    coralColors: ['#80deea', '#fff59d', '#90caf9', '#f48fb1'],
    floatingType: 'icefloe',
    tilePalettes: makeTilePalettes([
      ['#98e892', '#66c268', '#429648', 'rgba(230,255,216,0.28)', 'rgba(20,76,30,0.22)', '#54a656', '#357438', '#418845', '#245428', '#757d84', '#52585e', '#2e7d32', '#ffffff'],
      ['#b0ec9a', '#7ec670', '#569a4c', 'rgba(242,255,222,0.28)', 'rgba(28,80,26,0.22)', '#68aa5c', '#44783c', '#528c48', '#30572a', '#7c848c', '#585e64', '#388e3c', '#90caf9'],
      ['#7ee2be', '#4eb898', '#2f8c72', 'rgba(220,255,248,0.26)', 'rgba(12,70,58,0.22)', '#3f9e82', '#266c58', '#318068', '#1a4e40', '#6e7982', '#4d555c', '#00695c', '#fff59d'],
      ['#a2ea8c', '#70c25e', '#4a963e', 'rgba(234,255,210,0.26)', 'rgba(24,76,24,0.22)', '#5ca64d', '#3c7432', '#48883c', '#295422', '#788088', '#545a60', '#2e7d32', '#e1f5fe'],
      ['#bceea2', '#8ac876', '#629c52', 'rgba(246,255,226,0.28)', 'rgba(34,80,28,0.20)', '#74ac62', '#4e7a42', '#5c8e4e', '#36582e', '#808890', '#5a6068', '#558b2f', '#ffffff'],
      ['#8ce0cf', '#5bb4a6', '#3a887e', 'rgba(224,255,252,0.26)', 'rgba(14,68,62,0.22)', '#4a988c', '#2e6a62', '#397e74', '#1f4c46', '#727b84', '#50575e', '#00796b', '#b3e5fc']
    ])
  }
};

const BASE_STAGE_BIOME_IDS = [
  'crystal_lagoon',
  'sunset_atoll',
  'autumn_maple',
  'jungle_ruins',
  'bamboo_cloud'
];

export function getBiomeForStage(index, stageData) {
  if (stageData && stageData.biomeId && BIOMES[stageData.biomeId]) {
    return BIOMES[stageData.biomeId];
  }
  const id = BASE_STAGE_BIOME_IDS[index % BASE_STAGE_BIOME_IDS.length];
  return BIOMES[id] || BIOMES.crystal_lagoon;
}

/**
 * Paint a rich 720x1280 golden-hour/biome background with optional real painted sky/cloud
 * strip, organic atmospheric variation, horizon islands, mirror water reflections, shoals, and wave crests.
 */
export function paintBiomeBackground(biome, skyImg = null) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1280;
  const ctx = c.getContext('2d');

  // 1. Multi-stop sky-to-ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 1280);
  for (const [stop, color] of biome.skyStops) {
    grad.addColorStop(stop, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 720, 1280);

  // 1b. If real painted Nano Banana sky/clouds artwork is loaded, blend across upper sky (Y: 0..420)
  if (skyImg && skyImg.width && skyImg.height) {
    const tmp = document.createElement('canvas');
    tmp.width = 720;
    tmp.height = 420;
    const tctx = tmp.getContext('2d');
    tctx.drawImage(skyImg, 0, 0, 720, 420);
    // Feather bottom edge (Y: 315..420) smoothly into horizon glow & water
    tctx.globalCompositeOperation = 'destination-in';
    const maskG = tctx.createLinearGradient(0, 0, 0, 420);
    maskG.addColorStop(0, 'rgba(255,255,255,0.96)');
    maskG.addColorStop(0.74, 'rgba(255,255,255,0.90)');
    maskG.addColorStop(1, 'rgba(255,255,255,0)');
    tctx.fillStyle = maskG;
    tctx.fillRect(0, 0, 720, 420);
    ctx.drawImage(tmp, 0, 0);
  }

  // 1c. Subtle organic painterly color washes across sky & sea (prevents flat single-color zones)
  const skyMottles = [
    [130, 110, 240, 95, biome.reflectionColors[0], 0.14],
    [570, 145, 250, 105, biome.reflectionColors[1 % biome.reflectionColors.length], 0.14],
    [360, 210, 310, 90, biome.celestial.mid, 0.10],
    [110, 620, 220, 110, biome.shoalColors[0], 0.18],
    [605, 680, 235, 115, biome.shoalColors[1 % biome.shoalColors.length], 0.18],
    [365, 890, 320, 130, biome.shoalColors[2 % biome.shoalColors.length], 0.16]
  ];
  for (const [mx, my, rx, ry, col, op] of skyMottles) {
    ctx.save();
    ctx.globalAlpha = op;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, rx);
    mg.addColorStop(0, col);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Celestial lighting (Sun rays, Moon + Stars, or Aurora Borealis ribbons)
  const cel = biome.celestial;
  if (cel.type === 'aurora') {
    const ribbons = [
      [140, 110, 480, 180, 'rgba(110,255,212,0.28)'],
      [280, 70, 460, 160, 'rgba(154,166,255,0.24)'],
      [420, 130, 420, 150, 'rgba(92,236,255,0.22)']
    ];
    for (const [rx, ry, rw, rh, col] of ribbons) {
      const ag = ctx.createRadialGradient(rx, ry, 10, rx, ry + 30, rw * 0.65);
      ag.addColorStop(0, col);
      ag.addColorStop(1, 'rgba(18,61,94,0)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.ellipse(rx, ry + 30, rw * 0.65, rh * 0.45, -0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(235, 252, 255, 0.78)';
    for (let s = 0; s < 36; s++) {
      const sx = (s * 97 + 41) % 700 + 10;
      const sy = (s * 53 + 23) % 250 + 25;
      ctx.beginPath();
      ctx.arc(sx, sy, (s % 3 === 0 ? 1.8 : 1.1), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Diagonal sun/moon wedges
    for (const [a0, a1, op] of [[0.06, 0.25, 0.13], [0.35, 0.56, 0.10], [0.68, 0.90, 0.08]]) {
      ctx.fillStyle = cel.mid.replace(/[\d.]+\)$/, `${op})`);
      ctx.beginPath();
      ctx.moveTo(cel.x, cel.y);
      ctx.lineTo(cel.x + Math.cos(a0) * 900, cel.y + Math.sin(a0) * 900);
      ctx.lineTo(cel.x + Math.cos(a1) * 900, cel.y + Math.sin(a1) * 900);
      ctx.closePath();
      ctx.fill();
    }
    const gCel = ctx.createRadialGradient(cel.x, cel.y, 6, cel.x, cel.y, 240);
    gCel.addColorStop(0, cel.core);
    gCel.addColorStop(0.22, cel.mid);
    gCel.addColorStop(0.58, cel.outer);
    gCel.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gCel;
    ctx.fillRect(0, 0, 720, 440);

    ctx.fillStyle = cel.core;
    ctx.beginPath();
    ctx.arc(cel.x, cel.y, cel.r, 0, Math.PI * 2);
    ctx.fill();

    if (cel.type === 'moon') {
      ctx.fillStyle = 'rgba(230, 248, 255, 0.80)';
      for (let s = 0; s < 42; s++) {
        const sx = (s * 103 + 29) % 700 + 10;
        const sy = (s * 61 + 19) % 260 + 20;
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 4 === 0 ? 1.9 : 1.1), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 3. Soft horizon glow & distant layered mountain/island silhouettes
  const hGlow = ctx.createRadialGradient(360, 326, 20, 360, 326, 480);
  hGlow.addColorStop(0, biome.reflectionColors[0]);
  hGlow.addColorStop(0.55, biome.reflectionColors[1]);
  hGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hGlow;
  ctx.fillRect(0, 160, 720, 340);

  const drawPeak = (cx, baseY, w, h, off, cTop, cBot) => {
    const ig = ctx.createLinearGradient(cx, baseY - h, cx, baseY + 10);
    ig.addColorStop(0, cTop);
    ig.addColorStop(1, cBot);
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.5, baseY);
    ctx.quadraticCurveTo(cx - w * 0.25, baseY - h * 0.68, cx + off, baseY - h);
    ctx.quadraticCurveTo(cx + w * 0.26, baseY - h * 0.58, cx + w * 0.5, baseY);
    ctx.closePath();
    ctx.fill();
  };
  drawPeak(145, 336, 275, 76, -20, biome.horizonFar[0], biome.horizonFar[1]);
  drawPeak(530, 336, 290, 82, 24, biome.horizonFar[0], biome.horizonFar[1]);
  drawPeak(72, 338, 200, 52, -10, biome.horizonMid[0], biome.horizonMid[1]);
  drawPeak(250, 340, 175, 40, 8, biome.horizonMid[0], biome.horizonMid[1]);
  drawPeak(626, 340, 215, 56, 14, biome.horizonMid[0], biome.horizonMid[1]);

  // Horizon trees / pines silhouettes
  const drawMiniTree = (px, py, sc) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sc, sc);
    ctx.strokeStyle = 'rgba(18, 56, 64, 0.52)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -10, 4, -18);
    ctx.stroke();
    ctx.fillStyle = 'rgba(18, 56, 64, 0.52)';
    for (const [ang, rx] of [[-0.6, 10], [0.0, 9], [0.6, 10], [2.4, 9], [3.1, 10]]) {
      ctx.beginPath();
      ctx.ellipse(4 + Math.cos(ang) * 6, -18 + Math.sin(ang) * 4, rx, 2.6, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  drawMiniTree(64, 294, 0.85);
  drawMiniTree(88, 298, 0.72);
  drawMiniTree(618, 292, 0.90);
  drawMiniTree(644, 298, 0.75);

  // 4. Horizon shimmer & mirror water reflections (matching Stage 4 reflection richness!)
  const hLine = ctx.createLinearGradient(0, 336, 0, 358);
  hLine.addColorStop(0, 'rgba(255, 250, 234, 0.66)');
  hLine.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = hLine;
  ctx.fillRect(0, 336, 720, 22);

  // Mirror reflection column under celestial body + broad horizon water reflections tapering deep
  const refX = cel.type === 'aurora' ? 360 : cel.x;
  for (let i = 0; i < 18; i++) {
    const ry = 342 + i * 21;
    const rw = (cel.type === 'aurora' ? 210 : 122) - i * 4.5;
    ctx.save();
    ctx.globalAlpha = Math.max(0.16, 0.88 - i * 0.04);
    ctx.fillStyle = biome.reflectionColors[i % biome.reflectionColors.length];
    ctx.beginPath();
    ctx.ellipse(refX + Math.sin(i * 1.4) * 14, ry, Math.max(22, rw), 3.6 + (i % 3) * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Inverted island shadow reflections along the shoreline
  for (const [rx, rw, col] of [[95, 118, biome.horizonMid[1]], [610, 128, biome.horizonMid[1]], [360, 168, biome.reflectionColors[2]]]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(rx, 356, rw, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4b. Submerged underwater reef shelves & bathymetric current ribbons (zero flat blue anywhere!)
  const drawReefPatch = (cx, cy, rx, ry, rot, colA, colB) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    const rg = ctx.createRadialGradient(-rx * 0.18, -ry * 0.18, rx * 0.08, 0, 0, rx);
    rg.addColorStop(0, colA);
    rg.addColorStop(0.65, colB);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    for (let a = 0; a <= 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const lobe = 1 + 0.14 * Math.sin(a * 3) + 0.08 * Math.cos(a * 5);
      const px = Math.cos(ang) * rx * lobe;
      const py = Math.sin(ang) * ry * lobe;
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawReefPatch(78, 520, 145, 76, -0.22, biome.shoalColors[0], biome.horizonMid[1]);
  drawReefPatch(642, 560, 152, 82, 0.18, biome.shoalColors[1 % biome.shoalColors.length], biome.horizonMid[1]);
  drawReefPatch(88, 860, 168, 92, 0.15, biome.shoalColors[1 % biome.shoalColors.length], biome.shoalColors[2 % biome.shoalColors.length]);
  drawReefPatch(636, 910, 165, 88, -0.16, biome.shoalColors[0], biome.shoalColors[2 % biome.shoalColors.length]);
  drawReefPatch(360, 1020, 290, 96, 0.04, biome.shoalColors[2 % biome.shoalColors.length], biome.horizonMid[1]);

  // Flowing ocean current ribbons across Y: 370..1160
  for (let cIdx = 0; cIdx < 5; cIdx++) {
    const cy = 415 + cIdx * 155;
    const cGrad = ctx.createLinearGradient(0, cy - 30, 720, cy + 40);
    cGrad.addColorStop(0, 'rgba(255,255,255,0)');
    cGrad.addColorStop(0.28, biome.reflectionColors[cIdx % biome.reflectionColors.length]);
    cGrad.addColorStop(0.72, biome.shoalColors[cIdx % biome.shoalColors.length]);
    cGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = cGrad;
    ctx.lineWidth = 22 + (cIdx % 2) * 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-20, cy + (cIdx % 2 === 0 ? -18 : 18));
    ctx.bezierCurveTo(210, cy + (cIdx % 2 === 0 ? 44 : -42), 500, cy + (cIdx % 2 === 0 ? -38 : 42), 740, cy + (cIdx % 2 === 0 ? 14 : -14));
    ctx.stroke();
    ctx.restore();
  }

  // 5. Multi-colored submerged shoals, shadows & highlights across entire ocean (Y: 360..1280)
  const shoalPositions = [
    [145, 455, 260, 78, -0.14],
    [575, 505, 250, 72, 0.12],
    [102, 650, 235, 68, 0.14],
    [108, 775, 290, 86, 0.10],
    [608, 825, 275, 80, -0.11],
    [178, 965, 250, 72, 0.08],
    [540, 1015, 265, 76, -0.08],
    [360, 1140, 420, 112, 0.03]
  ];
  shoalPositions.forEach(([sx, sy, rx, ry, rot], idx) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    const col = biome.shoalColors[idx % biome.shoalColors.length];
    const sg = ctx.createRadialGradient(0, 0, rx * 0.10, 0, 0, rx);
    sg.addColorStop(0, col);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 5b. Delicate underwater sunlight caustic lattice (visible on zoom-out & ocean flanks)
  ctx.save();
  ctx.strokeStyle = 'rgba(226, 254, 255, 0.14)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 8; row++) {
    const baseY = 420 + row * 95;
    for (let col = 0; col < 6; col++) {
      const cx = (col * 138 + (row % 2) * 68) % 740 - 10;
      const cy = baseY + Math.sin(col * 1.3 + row) * 14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46 + (row % 3) * 10, 18 + (col % 2) * 5, (col % 2 ? 0.18 : -0.18), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 6. Stylized curved wave crests, sparkles, and concentric ripple rings
  ctx.strokeStyle = 'rgba(236, 254, 255, 0.30)';
  ctx.lineWidth = 2.2;
  for (const [wx, wy, ww] of [
    [86, 402, 62], [612, 392, 68], [68, 560, 58], [648, 608, 62],
    [74, 720, 60], [642, 745, 58], [92, 932, 68], [622, 956, 64],
    [220, 995, 76], [495, 985, 72], [136, 488, 52], [584, 524, 54],
    [52, 818, 48], [664, 838, 50]
  ]) {
    ctx.beginPath();
    ctx.moveTo(wx - ww * 0.5, wy);
    ctx.quadraticCurveTo(wx, wy - 9, wx + ww * 0.5, wy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx - ww * 0.28, wy + 5);
    ctx.quadraticCurveTo(wx, wy - 1, wx + ww * 0.28, wy + 5);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(220, 252, 255, 0.22)';
  ctx.lineWidth = 2;
  for (const [rx, ry, rad] of [[110, 440, 56], [610, 470, 64], [88, 860, 72], [632, 910, 58], [360, 1005, 84], [140, 665, 52], [578, 685, 54]]) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, rad, rad * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rx, ry, rad * 0.62, rad * 0.25, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 6b. Multi-layered shaded watercolor clouds + overlapping luminous bokeh orbs & celestial orbital arcs (zero flat blue!)
  for (const [cxp, cyp, rxc, ryc, shCol] of [
    [130, 128, 86, 22, 'rgba(182, 212, 236, 0.24)'],
    [590, 168, 92, 24, 'rgba(255, 206, 188, 0.24)'],
    [480, 92, 68, 17, 'rgba(218, 228, 248, 0.22)']
  ]) {
    const cgBase = ctx.createRadialGradient(cxp, cyp + ryc * 0.4, 6, cxp, cyp + ryc * 0.2, rxc);
    cgBase.addColorStop(0, shCol);
    cgBase.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cgBase;
    ctx.beginPath(); ctx.ellipse(cxp, cyp + ryc * 0.35, rxc * 1.04, ryc * 0.9, 0, 0, Math.PI * 2); ctx.fill();
    const cgTop = ctx.createRadialGradient(cxp - rxc * 0.16, cyp - ryc * 0.2, 4, cxp, cyp, rxc);
    cgTop.addColorStop(0, 'rgba(255, 255, 250, 0.52)');
    cgTop.addColorStop(0.65, 'rgba(255, 255, 250, 0.20)');
    cgTop.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cgTop;
    ctx.beginPath(); ctx.ellipse(cxp, cyp, rxc, ryc, 0, 0, Math.PI * 2); ctx.fill();
  }

  for (let bk = 0; bk < 14; bk++) {
    const bx = 42 + ((bk * 149 + 37) % 636);
    const by = 88 + ((bk * 193 + 53) % 940);
    const br = 22 + (bk % 4) * 18;
    const colA = biome.reflectionColors[bk % biome.reflectionColors.length];
    const bkg = ctx.createRadialGradient(bx - br * 0.25, by - br * 0.25, 2, bx, by, br);
    bkg.addColorStop(0, 'rgba(255, 255, 244, 0.22)');
    bkg.addColorStop(0.55, colA.replace(/[\d.]+\)$/, '0.16)'));
    bkg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bkg;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255, 254, 240, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(bx, by, br * 0.78, 0, Math.PI * 2); ctx.stroke();
  }

  // Sweeping graceful cartographer orbital arcs & layered luminous mist rings across frame
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 226, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(360, 480, 320, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(360, 620, 365, Math.PI * 0.10, Math.PI * 0.90);
  ctx.stroke();
  ctx.setLineDash([5, 9]);
  ctx.strokeStyle = 'rgba(218, 252, 255, 0.20)';
  ctx.beginPath();
  ctx.arc(360, 520, 286, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Tiny sunlit diamond glints across the ocean
  ctx.fillStyle = 'rgba(255, 252, 232, 0.55)';
  for (let g = 0; g < 18; g++) {
    const gx = 36 + ((g * 173 + 41) % 648);
    const gy = 385 + ((g * 127 + 29) % 620);
    ctx.beginPath();
    ctx.moveTo(gx, gy - 4);
    ctx.lineTo(gx + 3, gy);
    ctx.lineTo(gx, gy + 4);
    ctx.lineTo(gx - 3, gy);
    ctx.closePath();
    ctx.fill();
  }

  return c;
}

/**
 * Paint 12 uniquely micro-detailed 220x176 isometric 3D cushioned tiles per biome
 * (varied flagstone pavers, wildflower & dewdrop meadows, carved stone relief circles/tidepools,
 * velvet moss mounds, layered rock cliff strata, and rich dappled brushwork).
 */
export function paintBiomeIsoTile(biome, variantIdx = 0) {
  if (typeof document === 'undefined') return null;
  const vIdx = ((variantIdx % 12) + 12) % 12;
  const pal = biome.tilePalettes[vIdx % biome.tilePalettes.length];
  const arch = vIdx % 4;
  const sub = Math.floor(vIdx / 4); // 0, 1, 2
  const W = 220;
  const padX = 6;
  const topH = 128;
  const sideD = 36;
  const H = 176;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const cx = W / 2;
  const ty = 6;
  const my = ty + topH / 2;
  const by = ty + topH;
  const rx = cx - padX;
  const ry = topH / 2;

  let seed = (vIdx + 1) * 9301 + biome.id.charCodeAt(0) * 497;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const traceRoundedDiamond = (xC, yC, dRx, dRy, rCorner = 9) => {
    const pts = [
      { x: xC, y: yC - dRy },
      { x: xC + dRx, y: yC },
      { x: xC, y: yC + dRy },
      { x: xC - dRx, y: yC }
    ];
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const prev = pts[(i + 3) % 4];
      const curr = pts[i];
      const next = pts[(i + 1) % 4];
      const lenPrev = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      const lenNext = Math.hypot(next.x - curr.x, next.y - curr.y);
      const tA = Math.min(0.28, rCorner / lenPrev);
      const tB = Math.min(0.28, rCorner / lenNext);
      const sx = curr.x - (curr.x - prev.x) * tA;
      const sy = curr.y - (curr.y - prev.y) * tA;
      const ex = curr.x + (next.x - curr.x) * tB;
      const ey = curr.y + (next.y - curr.y) * tB;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
      ctx.quadraticCurveTo(curr.x, curr.y, ex, ey);
    }
    ctx.closePath();
  };

  // Grounded AO shadow
  ctx.fillStyle = 'rgba(0, 42, 52, 0.28)';
  traceRoundedDiamond(cx, my + sideD + 6, rx + 3, ry + 3, 10);
  ctx.fill();

  // Left 3D extruded wall (lit turf overhang + stratified rock cliff)
  const leftGrad = ctx.createLinearGradient(padX, my, cx, by + sideD);
  leftGrad.addColorStop(0, pal.leftTop);
  leftGrad.addColorStop(0.36, pal.leftBot);
  leftGrad.addColorStop(0.50, pal.cliffLeft);
  leftGrad.addColorStop(0.82, pal.cliffRight);
  leftGrad.addColorStop(1, '#26201e');
  ctx.fillStyle = leftGrad;
  ctx.beginPath();
  ctx.moveTo(padX, my);
  ctx.lineTo(cx, by);
  ctx.lineTo(cx, by + sideD);
  ctx.lineTo(padX, my + sideD);
  ctx.closePath();
  ctx.fill();

  // Right 3D extruded wall (deeper shadow)
  const rightGrad = ctx.createLinearGradient(cx, by, W - padX, my + sideD);
  rightGrad.addColorStop(0, pal.rightTop);
  rightGrad.addColorStop(0.36, pal.rightBot);
  rightGrad.addColorStop(0.50, pal.cliffRight);
  rightGrad.addColorStop(1, 'rgba(18, 16, 20, 0.90)');
  ctx.fillStyle = rightGrad;
  ctx.beginPath();
  ctx.moveTo(cx, by);
  ctx.lineTo(W - padX, my);
  ctx.lineTo(W - padX, my + sideD);
  ctx.lineTo(cx, by + sideD);
  ctx.closePath();
  ctx.fill();

  // Stratified cliff strata bands & vertical crevices + wet shoreline darkening
  ctx.strokeStyle = 'rgba(255, 244, 224, 0.16)';
  ctx.lineWidth = 1.4;
  for (const syOff of [19, 27]) {
    ctx.beginPath();
    ctx.moveTo(padX + 2, my + syOff);
    ctx.lineTo(cx, by + syOff);
    ctx.lineTo(W - padX - 2, my + syOff);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(12, 16, 20, 0.32)';
  ctx.lineWidth = 1.6;
  for (const frac of [0.22, 0.48, 0.74, 0.88]) {
    const jx = (rand() - 0.5) * 4;
    const lx = padX + (cx - padX) * frac;
    const ly = my + (by - my) * frac;
    ctx.beginPath();
    ctx.moveTo(lx, ly + 14);
    ctx.lineTo(lx + jx, ly + 24);
    ctx.lineTo(lx + jx * 0.5, ly + sideD - 1);
    ctx.stroke();

    const rrx = cx + (W - padX - cx) * frac;
    const rry = by + (my - by) * frac;
    ctx.beginPath();
    ctx.moveTo(rrx, rry + 14);
    ctx.lineTo(rrx - jx, rry + 25);
    ctx.lineTo(rrx, rry + sideD - 1);
    ctx.stroke();
  }

  // Organic scalloped overhanging moss lip with draping grass blades
  ctx.fillStyle = pal.leftBot;
  ctx.beginPath();
  ctx.moveTo(padX + 4, my + 12);
  ctx.quadraticCurveTo(cx * 0.36, by - 12, cx * 0.62, by + 3);
  ctx.quadraticCurveTo(cx * 0.84, by - 2, cx, by + 14);
  ctx.quadraticCurveTo(cx * 1.25, by - 2, cx * 1.54, by - 9);
  ctx.quadraticCurveTo(cx * 1.78, my + 18, W - padX - 4, my + 12);
  ctx.lineTo(W - padX - 4, my + 3);
  ctx.lineTo(cx, by + 3);
  ctx.lineTo(padX + 4, my + 3);
  ctx.closePath();
  ctx.fill();

  // Top surface gradient + multi-tone dappled light & shadow brushwork
  const topGrad = ctx.createLinearGradient(18, ty + 8, W - 18, by - 4);
  topGrad.addColorStop(0, pal.topLit);
  topGrad.addColorStop(0.48, pal.topMid);
  topGrad.addColorStop(1, pal.topShade);
  ctx.fillStyle = topGrad;
  traceRoundedDiamond(cx, my, rx, ry, 10);
  ctx.fill();

  ctx.save();
  traceRoundedDiamond(cx, my, rx - 6, ry - 4, 8);
  ctx.clip();

  // 10 soft overlapping translucent radial-gradient foliage & light washes (zero flat patches or hard oval edges!)
  for (let w = 0; w < 10; w++) {
    const wx = cx + (rand() - 0.5) * 130;
    const wy = my + (rand() - 0.5) * 72;
    const wr = 18 + rand() * 34;
    const isLit = w % 2 === 0;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.scale(1.15, 0.70);
    const rg = ctx.createRadialGradient(0, 0, wr * 0.10, 0, 0, wr);
    rg.addColorStop(0, isLit ? pal.dappleLit : pal.dappleDark);
    rg.addColorStop(0.58, isLit ? pal.dappleLit : pal.dappleDark);
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = isLit ? 0.78 : 0.68;
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, wr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft overlapping luminous bokeh highlights so grass shimmers organically
  for (let b = 0; b < 5; b++) {
    const bx = cx + (rand() - 0.5) * 124;
    const bySpot = my + (rand() - 0.5) * 62;
    const br = 8 + rand() * 14;
    const bg = ctx.createRadialGradient(bx, bySpot, 0, bx, bySpot, br);
    bg.addColorStop(0, b % 2 === 0 ? 'rgba(255, 255, 232, 0.24)' : 'rgba(18, 62, 42, 0.18)');
    bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(bx, bySpot, br * 1.15, br * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle fine painterly surface grain (zero flat color blocks!)
  for (let g = 0; g < 46; g++) {
    const gx = cx + (rand() - 0.5) * 156;
    const gy = my + (rand() - 0.5) * 84;
    ctx.fillStyle = g % 2 === 0 ? 'rgba(255, 255, 236, 0.14)' : 'rgba(12, 38, 28, 0.14)';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 1.4 + rand() * 2.2, 0.9 + rand() * 1.4, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Helper: Draw a beveled hand-carved flagstone paver
  const drawStone = (sx, sy, srx, sry, rot) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(12, 28, 22, 0.28)';
    ctx.beginPath(); ctx.ellipse(1.5, 3, srx + 1, sry + 1, 0, 0, Math.PI * 2); ctx.fill();
    const sg = ctx.createLinearGradient(-srx, -sry, srx, sry);
    sg.addColorStop(0, '#eae4d6');
    sg.addColorStop(0.55, '#c6bfb2');
    sg.addColorStop(1, '#8c887d');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(0, 0, srx, sry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 248, 0.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, -0.8, srx * 0.85, sry * 0.78, 0, Math.PI * 1.05, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  };

  if (arch === 0) {
    // Archetype 0: Embedded Hand-Carved Stepping Stones (Stage 5 Bamboo Cloud craft)
    const layouts = [
      [[-24, -10, 21, 11, -0.22], [18, -14, 16, 8.5, 0.18], [-6, 12, 22, 11.5, 0.12], [28, 10, 14, 7.5, -0.28]],
      [[-18, 2, 24, 12, 0.10], [22, -4, 18, 9.5, -0.15], [4, 20, 15, 8, 0.25], [-4, -22, 16, 8, -0.10]],
      [[0, -6, 25, 13, -0.08], [-32, 6, 15, 8, 0.22], [28, 12, 16, 8.5, -0.20]]
    ];
    for (const [ox, oy, srx, sry, rot] of layouts[sub]) {
      drawStone(cx + ox, my + oy, srx, sry, rot);
    }
    ctx.fillStyle = pal.tuft;
    for (const [gx, gy] of [[cx - 2, my - 2], [cx + 24, my + 2], [cx - 34, my + 12]]) {
      ctx.beginPath();
      ctx.moveTo(gx - 4, gy); ctx.lineTo(gx - 1, gy - 8); ctx.lineTo(gx + 2, gy);
      ctx.lineTo(gx + 5, gy - 7); ctx.lineTo(gx + 7, gy); ctx.fill();
    }
  } else if (arch === 1) {
    // Archetype 1: Botanical Wildflowers, Fallen Leaves/Petals & Sparkling Dewdrops
    ctx.fillStyle = pal.tuft;
    for (let t = 0; t < 4; t++) {
      const gx = cx - 42 + t * 28 + sub * 3;
      const gy = my - 10 + ((t % 2) * 20) - sub * 2;
      ctx.beginPath();
      ctx.moveTo(gx - 6, gy); ctx.lineTo(gx - 3, gy - 11); ctx.lineTo(gx, gy - 2);
      ctx.lineTo(gx + 3, gy - 12); ctx.lineTo(gx + 6, gy); ctx.fill();
    }
    // Fallen petals / leaves / coastal shells tinted per biome
    for (let f = 0; f < 4 + sub; f++) {
      const fx = cx + (rand() - 0.5) * 96;
      const fy = my + (rand() - 0.5) * 52;
      ctx.fillStyle = pal.blossom;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 4.8, 2.7, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
      if (f % 2 === 0) {
        ctx.fillStyle = '#fff9c4';
        ctx.beginPath(); ctx.arc(fx, fy, 1.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Glistening dewdrops with drop shadows
    for (const [dx, dy] of [[cx - 18, my + 8], [cx + 22, my - 10]]) {
      ctx.fillStyle = 'rgba(10, 42, 38, 0.24)';
      ctx.beginPath(); ctx.ellipse(dx + 1, dy + 1.5, 4.2, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(218, 254, 255, 0.85)';
      ctx.beginPath(); ctx.ellipse(dx, dy, 3.8, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(dx - 1, dy - 0.6, 1.1, 0, Math.PI * 2); ctx.fill();
    }
  } else if (arch === 2) {
    // Archetype 2: Sunlit Dappled Clover Meadow (sub === 1) or Carved Stone Relief Circles (sub !== 1)
    if (sub === 1) {
      // Soft sunlit dappled foliage highlights, tiny warm clover tufts & micro-blossoms (no grey oval puddle)
      ctx.save();
      ctx.globalAlpha = 0.34;
      for (const [fx, fy, rxF, ryF, rotF] of [
        [cx - 16, my - 4, 24, 11, -0.18],
        [cx + 18, my + 6, 20, 9.5, 0.22],
        [cx - 2, my + 12, 16, 7.5, 0.05]
      ]) {
        const fg = ctx.createRadialGradient(fx - 3, fy - 2, 2, fx, fy, rxF);
        fg.addColorStop(0, pal.topLit);
        fg.addColorStop(0.75, pal.topMid);
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.ellipse(fx, fy, rxF, ryF, rotF, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = pal.tuft;
      for (const [gx, gy] of [[cx - 20, my + 2], [cx + 14, my - 8], [cx + 4, my + 14]]) {
        ctx.beginPath();
        ctx.moveTo(gx - 4, gy);
        ctx.lineTo(gx - 1, gy - 8);
        ctx.lineTo(gx + 2, gy);
        ctx.lineTo(gx + 5, gy - 6);
        ctx.lineTo(gx + 7, gy);
        ctx.fill();
      }
      for (const [bx, byo] of [[cx - 10, my - 10], [cx + 22, my + 8], [cx - 24, my + 10]]) {
        ctx.fillStyle = pal.blossom;
        ctx.beginPath();
        ctx.arc(bx, byo, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff9c4';
        ctx.beginPath();
        ctx.arc(bx - 0.5, byo - 0.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Concentric ancient stone medallion rings & swirl carving
      ctx.strokeStyle = 'rgba(22, 46, 38, 0.22)';
      ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.ellipse(cx, my + 1, 36, 17, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 240, 0.28)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(cx, my, 24, 11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx, my, 10, 4.8, 0, 0, Math.PI * 2); ctx.stroke();
      drawStone(cx + (sub === 0 ? -36 : 36), my - 10, 11, 5.5, 0.2);
    }
  } else {
    // Archetype 3: Soft Velvet Moss Cushions, Layered Pebbles & Tiny Botanical Clusters
    ctx.save();
    ctx.globalAlpha = 0.42;
    for (const [mx, myo, mrx, mry] of [[-24, 6, 24, 11], [18, -10, 22, 10], [6, 16, 20, 9]]) {
      const mg = ctx.createRadialGradient(cx + mx - 4, my + myo - 3, 2, cx + mx, my + myo, mrx);
      mg.addColorStop(0, pal.topLit);
      mg.addColorStop(0.7, pal.topMid);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.ellipse(cx + mx, my + myo, mrx, mry, 0.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    for (const [px, py, prx, pry, col] of [
      [cx - 12, my - 12, 9, 4.6, '#eae3d4'],
      [cx + 26, my + 6, 8, 4.2, '#cfd6dc'],
      [cx - 32, my + 14, 6.5, 3.4, '#d8cab8']
    ]) {
      ctx.fillStyle = 'rgba(14, 32, 26, 0.24)';
      ctx.beginPath(); ctx.ellipse(px + 1, py + 2, prx, pry, 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(px, py, prx, pry, 0.12, 0, Math.PI * 2); ctx.fill();
    }
    // Tiny clover / blossom buds
    for (const [bx, byo] of [[cx - 2, my + 2], [cx + 16, my - 14]]) {
      ctx.fillStyle = pal.blossom;
      ctx.beginPath(); ctx.arc(bx, byo, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // Sunlit rim highlight + crisp outline
  ctx.strokeStyle = 'rgba(255, 255, 248, 0.64)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(padX + 10, my - 4);
  ctx.lineTo(cx - 12, ty + 8);
  ctx.quadraticCurveTo(cx, ty + 2, cx + 12, ty + 8);
  ctx.lineTo(W - padX - 10, my - 4);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(16, 48, 32, 0.44)';
  ctx.lineWidth = 2.0;
  traceRoundedDiamond(cx, my, rx, ry, 10);
  ctx.stroke();

  return c;
}

/**
 * Paint left & right 320x320 high-craft 3D-shaded biome landmarks with
 * cylindrical/spherical gradients, cast shadows, specular highlights, and micro-details.
 */
export function paintBiomeLandmarks(biome) {
  if (typeof document === 'undefined') return null;

  const S = 320;
  const CX = 160;
  const PAD_Y = 274;

  const makePad = (ctx, groundHi, groundLo, cliffCol = '#5c4b3c') => {
    // Soft ambient contact shadow
    ctx.fillStyle = 'rgba(6, 34, 44, 0.34)';
    ctx.beginPath();
    ctx.ellipse(CX + 4, PAD_Y + 12, 118, 32, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D beveled cliff/rock rim beneath island pad
    const rg = ctx.createLinearGradient(CX - 110, PAD_Y - 12, CX + 110, PAD_Y + 28);
    rg.addColorStop(0, groundLo);
    rg.addColorStop(0.55, cliffCol);
    rg.addColorStop(1, '#26242a');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(CX, PAD_Y + 7, 112, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main sunlit curved island pad
    const g = ctx.createRadialGradient(CX - 26, PAD_Y - 14, 12, CX, PAD_Y, 112);
    g.addColorStop(0, groundHi);
    g.addColorStop(0.68, groundLo);
    g.addColorStop(1, cliffCol);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(CX, PAD_Y, 110, 29, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit top-left edge highlight + pebble texture dots
    ctx.strokeStyle = 'rgba(255, 255, 240, 0.36)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(CX, PAD_Y, 108, 27, 0, Math.PI * 1.05, Math.PI * 1.88);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 245, 0.24)';
    for (const [px, py, pr] of [[-62, 6, 4], [-34, -8, 3], [48, 8, 5], [70, -4, 3.5]]) {
      ctx.beginPath();
      ctx.ellipse(CX + px, PAD_Y + py, pr * 1.4, pr * 0.7, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const makeCylGrad = (ctx, xL, xR, cLit, cMid, cDark, cRim) => {
    const g = ctx.createLinearGradient(xL, 0, xR, 0);
    g.addColorStop(0, cLit);
    g.addColorStop(0.32, cMid);
    g.addColorStop(0.84, cDark);
    g.addColorStop(1, cRim || cMid);
    return g;
  };

  const drawFoliageCanopy = (ctx, clusters) => {
    for (const [fx, fy, r, cLit, cDark] of clusters) {
      const g = ctx.createRadialGradient(fx - r * 0.32, fy - r * 0.34, Math.max(2, r * 0.08), fx, fy, r);
      g.addColorStop(0, '#fffef4');
      g.addColorStop(0.18, cLit);
      g.addColorStop(0.85, cDark);
      g.addColorStop(1, 'rgba(10, 32, 22, 0.72)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const lc = document.createElement('canvas');
  lc.width = S; lc.height = S;
  const lctx = lc.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = S; rc.height = S;
  const rctx = rc.getContext('2d');

  switch (biome.id) {
    case 'sakura_onsen': {
      makePad(lctx, '#92dc8a', '#488d4d', '#49423a');
      // Blossoms on moss pad
      lctx.fillStyle = '#ff9ec2';
      for (const [px, py] of [[104, 274], [126, 282], [202, 270], [220, 278]]) {
        lctx.beginPath(); lctx.ellipse(px, py, 5, 2.8, 0.4, 0, Math.PI * 2); lctx.fill();
      }
      // Gnarled 3D cylindrical cherry trunk
      const tGrad = makeCylGrad(lctx, 138, 184, '#8d6e63', '#5d4037', '#33201b', '#6d4c41');
      lctx.fillStyle = tGrad;
      lctx.beginPath();
      lctx.moveTo(138, 272); lctx.quadraticCurveTo(150, 206, 136, 148);
      lctx.lineTo(174, 148); lctx.quadraticCurveTo(166, 206, 184, 272);
      lctx.closePath(); lctx.fill();
      drawFoliageCanopy(lctx, [
        [160, 120, 70, '#ffd6e7', '#d25e8c'],
        [104, 146, 50, '#ffe4ef', '#db749c'],
        [216, 144, 50, '#ffc2da', '#be4e7a'],
        [142, 86, 48, '#fff2f7', '#eb84ab'],
        [192, 98, 42, '#ffd9e8', '#d66892']
      ]);
      // Right: 3D Vermilion Torii Gate & Steaming Hot Spring Basin
      makePad(rctx, '#92ddd6', '#3a908a', '#39545c');
      rctx.fillStyle = makeCylGrad(rctx, 74, 246, '#78909c', '#546e7a', '#263238', '#607d8b');
      rctx.beginPath(); rctx.ellipse(160, 268, 90, 27, 0, 0, Math.PI * 2); rctx.fill();
      const poolG = rctx.createRadialGradient(148, 262, 6, 160, 266, 62);
      poolG.addColorStop(0, '#c8fffc'); poolG.addColorStop(0.65, '#48dfd8'); poolG.addColorStop(1, '#128c88');
      rctx.fillStyle = poolG;
      rctx.beginPath(); rctx.ellipse(160, 266, 62, 16, 0, 0, Math.PI * 2); rctx.fill();
      // Cylindrical vermilion pillars + stone pedestals
      for (const px of [100, 200]) {
        rctx.fillStyle = '#37474f';
        rctx.fillRect(px - 3, 246, 26, 18);
        rctx.fillStyle = makeCylGrad(rctx, px, px + 20, '#ff7043', '#d32f2f', '#7f0000', '#e53935');
        rctx.fillRect(px, 118, 20, 132);
      }
      // Curved Kasagi upper beam + Nuki crossbeam with dark underside shadow
      rctx.fillStyle = makeCylGrad(rctx, 72, 248, '#ff7043', '#c62828', '#6e0000', '#d32f2f');
      rctx.beginPath();
      rctx.moveTo(70, 96); rctx.quadraticCurveTo(160, 112, 250, 96);
      rctx.lineTo(244, 120); rctx.quadraticCurveTo(160, 130, 76, 120); rctx.closePath(); rctx.fill();
      rctx.fillStyle = '#263238';
      rctx.fillRect(68, 92, 184, 8);
      rctx.fillStyle = makeCylGrad(rctx, 88, 232, '#ff8a65', '#e53935', '#8e0000', '#e53935');
      rctx.fillRect(88, 144, 144, 14);
      // Soft rising onsen steam wisps
      rctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
      for (const [sx, sy, sr] of [[132, 234, 15], [164, 218, 18], [186, 236, 14]]) {
        rctx.beginPath(); rctx.arc(sx, sy, sr, 0, Math.PI * 2); rctx.fill();
      }
      break;
    }
    case 'sunset_atoll': {
      // Left: Coral & Limestone Pad with Twin Curved 3D Palms & Hibiscus
      makePad(lctx, '#d4e272', '#7da238', '#6e5c44');
      lctx.fillStyle = '#ff7066';
      for (const [fx, fy] of [[92, 272], [222, 270], [198, 282]]) {
        lctx.beginPath(); lctx.arc(fx, fy, 5, 0, Math.PI * 2); lctx.fill();
      }
      for (const [tx, curve] of [[138, -32], [186, 28]]) {
        // Shaded trunk + ringed segments
        const pGrad = lctx.createLinearGradient(tx - 10, 120, tx + curve + 10, 270);
        pGrad.addColorStop(0, '#b08264'); pGrad.addColorStop(0.6, '#795548'); pGrad.addColorStop(1, '#3e2723');
        lctx.strokeStyle = pGrad; lctx.lineWidth = 16; lctx.lineCap = 'round';
        lctx.beginPath(); lctx.moveTo(tx, 272); lctx.quadraticCurveTo(tx + curve * 0.42, 188, tx + curve, 114); lctx.stroke();
        // Coconuts under crown
        lctx.fillStyle = '#4e342e';
        lctx.beginPath(); lctx.arc(tx + curve - 5, 118, 6, 0, Math.PI * 2); lctx.arc(tx + curve + 5, 120, 6, 0, Math.PI * 2); lctx.fill();
        drawFoliageCanopy(lctx, [
          [tx + curve - 28, 112, 26, '#c8f86e', '#457c20'],
          [tx + curve + 28, 112, 26, '#b8ea5e', '#3a6e1c'],
          [tx + curve, 90, 28, '#dcfb82', '#528e26']
        ]);
      }

      // Right: AAA 3D Cylindrical Coastal Lighthouse on Rocky Headland with Light Beam
      makePad(rctx, '#f0d2a2', '#b98d5c', '#5e4b3c');
      // Rocky granite headland & steps at base
      for (const [rx, ry, rw, rh, cA, cB] of [
        [102, 262, 34, 20, '#90a4ae', '#455a64'],
        [218, 260, 36, 22, '#78909c', '#37474f'],
        [160, 264, 58, 18, '#cfd8dc', '#546e7a']
      ]) {
        const hg = rctx.createRadialGradient(rx - rw * 0.25, ry - rh * 0.25, 4, rx, ry, rw);
        hg.addColorStop(0, cA); hg.addColorStop(1, cB);
        rctx.fillStyle = hg;
        rctx.beginPath(); rctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2); rctx.fill();
      }

      // Sweeping translucent dusk beam from lantern room (behind lantern core)
      const beamL = rctx.createLinearGradient(160, 92, 12, 54);
      beamL.addColorStop(0, 'rgba(255, 244, 178, 0.58)');
      beamL.addColorStop(1, 'rgba(255, 224, 130, 0)');
      rctx.fillStyle = beamL;
      rctx.beginPath(); rctx.moveTo(160, 92); rctx.lineTo(12, 36); rctx.lineTo(12, 126); rctx.closePath(); rctx.fill();

      const beamR = rctx.createLinearGradient(160, 92, 308, 66);
      beamR.addColorStop(0, 'rgba(255, 244, 178, 0.52)');
      beamR.addColorStop(1, 'rgba(255, 224, 130, 0)');
      rctx.fillStyle = beamR;
      rctx.beginPath(); rctx.moveTo(160, 92); rctx.lineTo(308, 42); rctx.lineTo(308, 132); rctx.closePath(); rctx.fill();

      // Stone plinth base cylinder
      rctx.fillStyle = makeCylGrad(rctx, 112, 208, '#eceff1', '#b0bec5', '#455a64', '#90a4ae');
      rctx.beginPath();
      rctx.moveTo(112, 266); rctx.lineTo(118, 240); rctx.lineTo(202, 240); rctx.lineTo(208, 266); rctx.closePath(); rctx.fill();

      // 3D Tapered Lighthouse Shaft clipped for crisp cylindrical striped masonry bands
      rctx.save();
      rctx.beginPath();
      rctx.moveTo(118, 242);
      rctx.lineTo(135, 114);
      rctx.lineTo(185, 114);
      rctx.lineTo(202, 242);
      rctx.closePath();
      rctx.clip();

      const coralCyl = makeCylGrad(rctx, 118, 202, '#ff8a65', '#e04826', '#7e1c0a', '#c94c32');
      const creamCyl = makeCylGrad(rctx, 118, 202, '#ffffff', '#f7ebd9', '#a69682', '#d9cab6');

      // 4 Alternating horizontal bands (bottom coral -> cream -> coral -> upper cream)
      rctx.fillStyle = coralCyl;
      rctx.fillRect(114, 204, 92, 42);
      rctx.fillStyle = creamCyl;
      rctx.fillRect(114, 168, 92, 36);
      rctx.fillStyle = coralCyl;
      rctx.fillRect(114, 136, 92, 32);
      rctx.fillStyle = creamCyl;
      rctx.fillRect(114, 112, 92, 24);

      // Subtle masonry seams
      rctx.strokeStyle = 'rgba(42, 28, 22, 0.20)';
      rctx.lineWidth = 1.4;
      for (const sy of [136, 168, 204]) {
        rctx.beginPath(); rctx.moveTo(114, sy); rctx.lineTo(206, sy); rctx.stroke();
      }
      rctx.restore();

      // Crisp lighthouse tower silhouette shading & keeper's arched door + glowing windows
      rctx.strokeStyle = 'rgba(46, 28, 22, 0.45)';
      rctx.lineWidth = 1.8;
      rctx.beginPath(); rctx.moveTo(118, 242); rctx.lineTo(135, 114); rctx.lineTo(185, 114); rctx.lineTo(202, 242); rctx.stroke();

      // Arched wooden doorway at base
      rctx.fillStyle = '#3e2723';
      rctx.beginPath(); rctx.arc(160, 246, 11, Math.PI, 0); rctx.lineTo(171, 264); rctx.lineTo(149, 264); rctx.closePath(); rctx.fill();
      rctx.fillStyle = '#795548';
      rctx.beginPath(); rctx.arc(160, 247, 8, Math.PI, 0); rctx.lineTo(168, 263); rctx.lineTo(152, 263); rctx.closePath(); rctx.fill();

      // Two recessed warm-lit tower windows with stone sills
      for (const [wy, ww, wh] of [[180, 12, 16], [146, 10, 14]]) {
        rctx.fillStyle = '#37474f';
        rctx.fillRect(160 - ww / 2 - 2, wy - 2, ww + 4, wh + 4);
        rctx.fillStyle = '#ffe082';
        rctx.fillRect(160 - ww / 2, wy, ww, wh);
        rctx.fillStyle = '#cfd8dc';
        rctx.fillRect(160 - ww / 2 - 4, wy + wh + 2, ww + 8, 4);
      }

      // 3D Projected Stone Gallery Deck + Iron Railing Stanchions
      rctx.fillStyle = makeCylGrad(rctx, 124, 196, '#cfd8dc', '#78909c', '#37474f', '#90a4ae');
      rctx.beginPath();
      rctx.moveTo(135, 114); rctx.lineTo(124, 106); rctx.lineTo(196, 106); rctx.lineTo(185, 114); rctx.closePath(); rctx.fill();
      rctx.fillStyle = '#263238';
      rctx.fillRect(126, 98, 68, 5);
      rctx.strokeStyle = '#37474f'; rctx.lineWidth = 2;
      rctx.strokeRect(128, 86, 64, 12);
      for (let rx = 136; rx <= 184; rx += 12) {
        rctx.beginPath(); rctx.moveTo(rx, 86); rctx.lineTo(rx, 98); rctx.stroke();
      }

      // Glass Fresnel Lantern Room + Glowing Warm Amber Core
      const halo = rctx.createRadialGradient(160, 82, 6, 160, 82, 46);
      halo.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
      halo.addColorStop(0.45, 'rgba(255, 214, 110, 0.48)');
      halo.addColorStop(1, 'rgba(255, 180, 90, 0)');
      rctx.fillStyle = halo;
      rctx.beginPath(); rctx.arc(160, 82, 46, 0, Math.PI * 2); rctx.fill();

      rctx.fillStyle = makeCylGrad(rctx, 140, 180, '#fffdf0', '#ffe082', '#e09826', '#fff4b8');
      rctx.fillRect(140, 68, 40, 28);
      rctx.strokeStyle = '#263238'; rctx.lineWidth = 2.2;
      rctx.strokeRect(140, 68, 40, 28);
      rctx.beginPath(); rctx.moveTo(153, 68); rctx.lineTo(153, 96); rctx.moveTo(167, 68); rctx.lineTo(167, 96); rctx.stroke();

      // 3D Domed Copper/Slate Cupola Roof & Lightning Finial
      rctx.fillStyle = makeCylGrad(rctx, 130, 190, '#78909c', '#37474f', '#182228', '#546e7a');
      rctx.beginPath();
      rctx.moveTo(130, 68);
      rctx.quadraticCurveTo(160, 34, 190, 68);
      rctx.closePath();
      rctx.fill();
      rctx.strokeStyle = '#cfd8dc'; rctx.lineWidth = 2.5;
      rctx.beginPath(); rctx.moveTo(160, 46); rctx.lineTo(160, 26); rctx.stroke();
      rctx.fillStyle = '#ffd54f';
      rctx.beginPath(); rctx.arc(160, 26, 4, 0, Math.PI * 2); rctx.fill();
      break;
    }
    case 'starlight_reef': {
      makePad(lctx, '#42c4a4', '#165a4e', '#103838');
      lctx.fillStyle = makeCylGrad(lctx, 146, 174, '#6a648c', '#3e3a56', '#1e1c2e', '#4c4868');
      lctx.fillRect(146, 154, 28, 118);
      drawFoliageCanopy(lctx, [
        [160, 120, 68, '#6ef7dc', '#14585c'],
        [108, 156, 46, '#84faea', '#1b6c6e'],
        [212, 156, 46, '#4de0ca', '#124e54']
      ]);
      lctx.fillStyle = '#fff59d';
      for (const [fx, fy] of [[108, 190], [134, 206], [186, 198], [210, 178]]) {
        lctx.beginPath(); lctx.arc(fx, fy, 5.5, 0, Math.PI * 2); lctx.fill();
      }
      // Right: Faceted 3D Bioluminescent Crystal Cluster Spire
      makePad(rctx, '#3aa6be', '#164866', '#0e283c');
      const cHalo = rctx.createRadialGradient(160, 160, 10, 160, 160, 115);
      cHalo.addColorStop(0, 'rgba(100, 248, 255, 0.42)'); cHalo.addColorStop(1, 'rgba(0,0,0,0)');
      rctx.fillStyle = cHalo; rctx.beginPath(); rctx.arc(160, 160, 115, 0, Math.PI * 2); rctx.fill();
      for (const [pts, col] of [
        [[[160, 38], [208, 146], [186, 268], [134, 268], [112, 146]], '#26c6da'],
        [[[160, 38], [208, 146], [160, 268]], '#00838f'],
        [[[160, 38], [112, 146], [138, 166]], '#b2ebf2'],
        [[[88, 162], [118, 118], [136, 268], [96, 268]], '#80deea'],
        [[[232, 168], [202, 124], [182, 268], [222, 268]], '#b388ff']
      ]) {
        rctx.fillStyle = col;
        rctx.beginPath();
        pts.forEach(([x, y], idx) => (idx === 0 ? rctx.moveTo(x, y) : rctx.lineTo(x, y)));
        rctx.closePath(); rctx.fill();
      }
      break;
    }
    case 'autumn_maple': {
      makePad(lctx, '#e2a854', '#8e5c24', '#4e3422');
      lctx.fillStyle = makeCylGrad(lctx, 146, 174, '#795548', '#4e342e', '#261814', '#5d4037');
      lctx.fillRect(146, 156, 28, 116);
      drawFoliageCanopy(lctx, [
        [160, 118, 68, '#ff945c', '#b71c1c'],
        [104, 148, 48, '#ffd242', '#e65100'],
        [216, 144, 48, '#ff784c', '#9a1b1b'],
        [146, 84, 44, '#ffe066', '#ef6c00']
      ]);
      // Right: 3-Tier 3D Shaded Stone Pagoda & Spoked Wooden Waterwheel
      makePad(rctx, '#96c260', '#4d6e26', '#3a4a24');
      for (const [y, w] of [[240, 102], [188, 80], [140, 58]]) {
        rctx.fillStyle = makeCylGrad(rctx, 160 - w * 0.35, 160 + w * 0.35, '#b0bec5', '#78909c', '#37474f', '#90a4ae');
        rctx.fillRect(160 - w * 0.35, y - 30, w * 0.7, 32);
        rctx.fillStyle = makeCylGrad(rctx, 160 - w * 0.65, 160 + w * 0.65, '#ff7043', '#c62828', '#680808', '#d32f2f');
        rctx.beginPath();
        rctx.moveTo(160 - w * 0.68, y - 24); rctx.lineTo(160, y - 50); rctx.lineTo(160 + w * 0.68, y - 24);
        rctx.closePath(); rctx.fill();
      }
      rctx.strokeStyle = '#6d4c41'; rctx.lineWidth = 7;
      rctx.beginPath(); rctx.arc(224, 242, 30, 0, Math.PI * 2); rctx.stroke();
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 4;
        rctx.lineWidth = 3;
        rctx.beginPath();
        rctx.moveTo(224 + Math.cos(ang) * 28, 242 + Math.sin(ang) * 28);
        rctx.lineTo(224 - Math.cos(ang) * 28, 242 - Math.sin(ang) * 28);
        rctx.stroke();
      }
      break;
    }
    case 'lavender_isle': {
      makePad(lctx, '#a8e6b0', '#569458', '#446844');
      lctx.fillStyle = makeCylGrad(lctx, 146, 174, '#8d7868', '#6d5c4e', '#3e322a', '#79685a');
      lctx.fillRect(146, 160, 28, 112);
      drawFoliageCanopy(lctx, [
        [160, 122, 62, '#b8e08a', '#558b2f'],
        [110, 148, 46, '#cce8ae', '#689f38'],
        [210, 148, 46, '#d8a0e6', '#7b1fa2']
      ]);
      // Right: Cylindrical 3D Whitewashed Santorini Windmill with Canvas Sails
      makePad(rctx, '#e6decb', '#a89c88', '#6e6456');
      rctx.fillStyle = makeCylGrad(rctx, 118, 202, '#ffffff', '#f5efe4', '#a89c88', '#ded6c6');
      rctx.beginPath(); rctx.moveTo(118, 268); rctx.lineTo(130, 122); rctx.lineTo(190, 122); rctx.lineTo(202, 268); rctx.closePath(); rctx.fill();
      rctx.fillStyle = makeCylGrad(rctx, 130, 190, '#64b5f6', '#1e88e5', '#0d47a1', '#2196f3');
      rctx.beginPath(); rctx.arc(160, 122, 30, Math.PI, 0); rctx.fill();
      rctx.fillStyle = '#37474f';
      rctx.beginPath(); rctx.arc(160, 248, 12, Math.PI, 0); rctx.lineTo(172, 268); rctx.lineTo(148, 268); rctx.closePath(); rctx.fill();
      for (const ang of [0.4, 1.97, 3.54, 5.11]) {
        const ex = 160 + Math.cos(ang) * 74;
        const ey = 152 + Math.sin(ang) * 74;
        rctx.strokeStyle = '#795548'; rctx.lineWidth = 6;
        rctx.beginPath(); rctx.moveTo(160, 152); rctx.lineTo(ex, ey); rctx.stroke();
        rctx.fillStyle = 'rgba(255, 252, 240, 0.88)';
        rctx.beginPath(); rctx.moveTo(160 + Math.cos(ang) * 18, 152 + Math.sin(ang) * 18);
        rctx.lineTo(ex, ey);
        rctx.lineTo(ex + Math.cos(ang + 0.35) * 18, ey + Math.sin(ang + 0.35) * 18);
        rctx.closePath(); rctx.fill();
      }
      break;
    }
    case 'jungle_ruins': {
      makePad(lctx, '#72cc6e', '#2c702e', '#2c482c');
      lctx.fillStyle = makeCylGrad(lctx, 118, 206, '#795548', '#5d4037', '#2c1c16', '#6d4c41');
      lctx.beginPath(); lctx.moveTo(118, 270); lctx.quadraticCurveTo(150, 188, 144, 134); lctx.lineTo(180, 134); lctx.quadraticCurveTo(178, 192, 208, 270); lctx.closePath(); lctx.fill();
      drawFoliageCanopy(lctx, [
        [160, 108, 70, '#88d08c', '#1b5e20'],
        [104, 140, 48, '#6ec472', '#256029'],
        [216, 140, 48, '#54b658', '#1b5e20']
      ]);
      // Right: 3D Stepped Mayan Stone Temple with Central Stairs & Glowing Jade Altar
      makePad(rctx, '#84ae74', '#425e3c', '#2c3d2a');
      for (const [y, w] of [[262, 168], [214, 132], [166, 98], [124, 66]]) {
        rctx.fillStyle = makeCylGrad(rctx, 160 - w / 2, 160 + w / 2, '#b0bec5', '#78909c', '#37474f', '#90a4ae');
        rctx.fillRect(160 - w / 2, y - 42, w, 42);
      }
      rctx.fillStyle = '#455a64';
      rctx.fillRect(142, 166, 36, 96);
      rctx.fillStyle = '#1c262b';
      rctx.fillRect(148, 224, 24, 38);
      rctx.fillStyle = '#64ffda';
      rctx.fillRect(128, 144, 64, 7);
      break;
    }
    case 'aurora_fjord': {
      makePad(lctx, '#a0e2d2', '#3c7a74', '#2a4a4c');
      for (const [px, py] of [[96, 250], [224, 248]]) {
        lctx.fillStyle = makeCylGrad(lctx, px - 32, px + 32, '#43a047', '#2e7d32', '#144418', '#388e3c');
        lctx.beginPath(); lctx.moveTo(px - 32, py); lctx.lineTo(px, py - 106); lctx.lineTo(px + 32, py); lctx.closePath(); lctx.fill();
        lctx.fillStyle = '#f5fbff';
        lctx.beginPath(); lctx.moveTo(px - 18, py - 58); lctx.lineTo(px, py - 106); lctx.lineTo(px + 18, py - 58); lctx.closePath(); lctx.fill();
      }
      lctx.fillStyle = makeCylGrad(lctx, 120, 200, '#8d6e63', '#6d4c41', '#3e2723', '#795548');
      lctx.fillRect(120, 190, 80, 72);
      lctx.fillStyle = '#ffe082';
      lctx.fillRect(146, 212, 28, 24);
      lctx.fillStyle = makeCylGrad(lctx, 108, 212, '#ffffff', '#eceff1', '#90a4ae', '#cfd8dc');
      lctx.beginPath(); lctx.moveTo(106, 192); lctx.lineTo(160, 146); lctx.lineTo(214, 192); lctx.closePath();
      lctx.fill();
      // Right: Sculpted 3D Translucent Glacier Ice Arch
      makePad(rctx, '#c4eef8', '#5698b6', '#2e5874');
      const iceG = makeCylGrad(rctx, 72, 248, '#e1f5fe', '#4fc3f7', '#0277bd', '#81d4fa');
      rctx.fillStyle = iceG;
      rctx.beginPath();
      rctx.arc(160, 258, 88, Math.PI, 0);
      rctx.lineTo(212, 258);
      rctx.arc(160, 258, 45, 0, Math.PI, true);
      rctx.closePath(); rctx.fill();
      rctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      rctx.beginPath(); rctx.arc(160, 258, 78, Math.PI * 1.08, Math.PI * 1.62); rctx.lineTo(160, 192); rctx.closePath(); rctx.fill();
      break;
    }
    case 'desert_oasis': {
      makePad(lctx, '#9ce072', '#4c822c', '#6e5234');
      const oPool = lctx.createRadialGradient(162, 264, 8, 168, 266, 62);
      oPool.addColorStop(0, '#a8fff2'); oPool.addColorStop(1, '#12a898');
      lctx.fillStyle = oPool;
      lctx.beginPath(); lctx.ellipse(168, 266, 60, 18, 0, 0, Math.PI * 2); lctx.fill();
      for (const [tx, curve] of [[122, -24], [186, 26]]) {
        lctx.strokeStyle = '#795548'; lctx.lineWidth = 15; lctx.lineCap = 'round';
        lctx.beginPath(); lctx.moveTo(tx, 266); lctx.quadraticCurveTo(tx + curve * 0.4, 186, tx + curve, 118); lctx.stroke();
        drawFoliageCanopy(lctx, [
          [tx + curve - 26, 115, 24, '#b4ec64', '#3c7a22'],
          [tx + curve + 26, 115, 24, '#a4de54', '#346e1c'],
          [tx + curve, 94, 26, '#c8f874', '#488a28']
        ]);
      }
      // Right: 3D Stratified Red Sandstone Canyon Arch
      makePad(rctx, '#eca26c', '#9e5434', '#5c2e1c');
      rctx.fillStyle = makeCylGrad(rctx, 68, 252, '#f49a6c', '#c65c3a', '#6e2614', '#d8704a');
      rctx.beginPath();
      rctx.arc(160, 262, 92, Math.PI, 0);
      rctx.lineTo(214, 262);
      rctx.arc(160, 262, 48, 0, Math.PI, true);
      rctx.closePath(); rctx.fill();
      rctx.strokeStyle = 'rgba(255, 212, 168, 0.38)'; rctx.lineWidth = 4;
      rctx.beginPath(); rctx.arc(160, 262, 74, Math.PI * 1.15, Math.PI * 1.85); rctx.stroke();
      break;
    }
    case 'bamboo_cloud':
    default: {
      makePad(lctx, '#9ee4a2', '#468a50', '#325236');
      for (const [bx, bh] of [[108, 186], [136, 216], [168, 206], [198, 184]]) {
        lctx.strokeStyle = makeCylGrad(lctx, bx - 6, bx + 6, '#81c784', '#43a047', '#1b5e20', '#66bb6a');
        lctx.lineWidth = 11; lctx.lineCap = 'round';
        lctx.beginPath(); lctx.moveTo(bx, 268); lctx.lineTo(bx + 5, 268 - bh); lctx.stroke();
        lctx.fillStyle = '#9ccc65';
        lctx.beginPath(); lctx.ellipse(bx + 18, 268 - bh * 0.72, 18, 6.5, -0.35, 0, Math.PI * 2); lctx.fill();
        lctx.beginPath(); lctx.ellipse(bx - 16, 268 - bh * 0.48, 18, 6.5, 0.35, 0, Math.PI * 2); lctx.fill();
      }
      // Right: 3D Curved Vermilion Arched Moon Bridge & Carved Stone Lantern
      makePad(rctx, '#94ded4', '#347c78', '#224a4c');
      rctx.strokeStyle = makeCylGrad(rctx, 68, 252, '#ff7043', '#d32f2f', '#7f0000', '#e53935');
      rctx.lineWidth = 18; rctx.lineCap = 'round';
      rctx.beginPath(); rctx.arc(160, 290, 92, Math.PI * 1.15, Math.PI * 1.85); rctx.stroke();
      rctx.strokeStyle = '#ffab91'; rctx.lineWidth = 5;
      rctx.beginPath(); rctx.arc(160, 268, 92, Math.PI * 1.15, Math.PI * 1.85); rctx.stroke();
      rctx.fillStyle = makeCylGrad(rctx, 204, 232, '#b0bec5', '#78909c', '#37474f', '#90a4ae');
      rctx.fillRect(204, 182, 28, 84);
      rctx.fillStyle = '#ffe082'; rctx.fillRect(210, 190, 16, 18);
      break;
    }
  }

  return { leftCanvas: lc, rightCanvas: rc };
}

const STAGE_CELEBRATIONS = [
  { headline: 'SPLASHING VICTORY!', praise: 'Crystal Lagoon is sparkling and safe again thanks to your smart boulder move!' },
  { headline: 'SUNSET HERO!', praise: 'You protected the glowing coral ridge and reef fish just as sunset arrived!' },
  { headline: 'AUTUMN GUARDIAN!', praise: 'Brilliant navigating! The fiery maple terrace and basalt shoals are safe!' },
  { headline: 'TEMPLE PROTECTOR!', praise: 'You flanked every hazard and preserved Gaia Sanctuary for wildlife!' },
  { headline: 'CLOUD SANCTUARY MASTER!', praise: 'Amazing patience across the winding bamboo labyrinth—the island breathes easy!' },
  { headline: 'SAKURA SAVIOR!', praise: 'You crossed the narrow causeway cleanly and protected every cherry blossom!' },
  { headline: 'STARLIGHT CHAMPION!', praise: 'Every bioluminescent reef pool glows brighter because you looped the atoll!' },
  { headline: 'WINDMILL HERO!', praise: 'Masterful strategy across twin sandbridges—the meadow breeze stays pure!' },
  { headline: 'AURORA DEFENDER!', praise: 'Even icy crescent shores could not slow you down—the fjord sparkles!' },
  { headline: 'OASIS RESCUER!', praise: 'You threaded the sunken desert pools cleanly to keep the oasis thriving!' },
  { headline: 'SPRING KEEPER!', praise: 'Your Aqua Splash Orb drenched the cherry-grove fires in one shimmering wave!' },
  { headline: 'LIGHTHOUSE LEGEND!', praise: 'The coastal beacon shines safely over calm sunset reefs tonight!' },
  { headline: 'LAGOON LUMINARY!', praise: 'That crystal Aqua Orb splash quenched twin starry cove flames together!' },
  { headline: 'HARVEST HERO!', praise: 'Crimson leaves and the wooden waterwheel spin safely once more!' },
  { headline: 'MEADOW PROTECTOR!', praise: 'Fragrant lavender ridges and honeybees shine after a well-placed Aqua Splash!' },
  { headline: 'CENOTE GUARDIAN!', praise: 'Crystal underground springs and mossy temple stones remain untouched!' },
  { headline: 'FROST EXPLORER!', praise: 'Your sliding Aqua Orb bathed the icy shoreline in cool mist!' },
  { headline: 'CANYON CHAMPION!', praise: 'Date palms and emerald desert waters flourish thanks to your rescue!' },
  { headline: 'SKY BRIDGE HERO!', praise: 'A crisp 3x3 Aqua Orb splash saved the misty bamboo peaks in style!' },
  { headline: 'CLOUD SANCTUARY CHAMPION!', praise: 'Amazing! You mastered Act 2 high above the sunlit cloud sea!' },
  { headline: 'MANGROVE GUARDIAN!', praise: 'You rolled the stone cleanly into the sunken pit and drenched every blaze in the cove!' },
  { headline: 'MILLHOUSE HERO!', praise: 'Pit-filling strategy and an Aqua Orb splash kept the sunflower waterwheel turning!' },
  { headline: 'AMETHYST DEFENDER!', praise: 'You filled the amethyst pit chasm and quenched all three crystal cove flames!' },
  { headline: 'CORAL SAVIOR!', praise: 'Smart pit-hole crossing and Aqua Orbs kept pastel reefs and sea turtles safe!' },
  { headline: 'ALPINE RANGER!', praise: 'Pure mountain slopes cleared past playful spirits to protect every edelweiss bloom!' },
  { headline: 'TIDEPOOL MASTER!', praise: 'Timing tidal spirits and bridging the sunken tidepool restored the estuary!' },
  { headline: 'HARVEST PROTECTOR!', praise: 'Smart boulder routing across the weir pit let pollinators and sunflowers thrive!' },
  { headline: 'GEODE LUMINARY!', praise: 'Plugging the amethyst gorge hole let you rescue both sides of the crystal terrace!' },
  { headline: 'REEF LEGEND!', praise: 'Filling coral arches and guiding Aqua Orbs keeps sea turtle nesting beaches safe!' },
  { headline: 'GRAND GAIA GUARDIAN!', praise: 'Incredible! You mastered every boulder, Aqua Orb, and sunken Pit Hole across all 30 islands!' }
];

const BIOME_CELEBRATION_THEMES = {
  crystal_lagoon: { ribbonTop: '#1ab8cc', ribbonBot: '#0c7c94', cardTint: '#e6f9fb', accentColor: '#138d9e', effectType: 'ribbons', confettiColors: ['#26c6da', '#ffd54f', '#ff8a80', '#66bb6a', '#ffffff'] },
  sakura_onsen: { ribbonTop: '#f06292', ribbonBot: '#ad1457', cardTint: '#fdebf2', accentColor: '#c2185b', effectType: 'petals', confettiColors: ['#ff80ab', '#ffc1e3', '#ffd54f', '#80deea', '#ffffff'] },
  sunset_atoll: { ribbonTop: '#ff7043', ribbonBot: '#c63f17', cardTint: '#fff0e6', accentColor: '#d84315', effectType: 'ribbons', confettiColors: ['#ff8a65', '#ffca28', '#ff4081', '#4dd0e1', '#fff59d'] },
  starlight_reef: { ribbonTop: '#29b6f6', ribbonBot: '#283593', cardTint: '#e8f4fd', accentColor: '#1565c0', effectType: 'stars', confettiColors: ['#40e0ff', '#b388ff', '#69f0ae', '#ffd54f', '#ffffff'] },
  autumn_maple: { ribbonTop: '#ef6c00', ribbonBot: '#b71c1c', cardTint: '#fff3e0', accentColor: '#bf360c', effectType: 'maple', confettiColors: ['#ff7043', '#ffca28', '#e53935', '#8bc34a', '#ffe082'] },
  lavender_isle: { ribbonTop: '#ab47bc', ribbonBot: '#6a1b9a', cardTint: '#f5ebfa', accentColor: '#7b1fa2', effectType: 'petals', confettiColors: ['#ce93d8', '#ab47bc', '#80deea', '#fff59d', '#ffffff'] },
  jungle_ruins: { ribbonTop: '#26a69a', ribbonBot: '#1b5e20', cardTint: '#e8f6ef', accentColor: '#2e7d32', effectType: 'petals', confettiColors: ['#66bb6a', '#26c6da', '#ffd54f', '#ff8a65', '#b9f6ca'] },
  aurora_fjord: { ribbonTop: '#00bfa5', ribbonBot: '#1565c0', cardTint: '#e6fbf8', accentColor: '#00796b', effectType: 'snow', confettiColors: ['#64ffda', '#80d8ff', '#b388ff', '#ffffff', '#ffd54f'] },
  desert_oasis: { ribbonTop: '#fb8c00', ribbonBot: '#bf360c', cardTint: '#fff4e3', accentColor: '#e65100', effectType: 'stars', confettiColors: ['#ffb74d', '#26e2c4', '#ff7043', '#fff176', '#ffffff'] },
  bamboo_cloud: { ribbonTop: '#43a047', ribbonBot: '#00695c', cardTint: '#eaf8ee', accentColor: '#2e7d32', effectType: 'lotus', confettiColors: ['#81c784', '#ff8a80', '#ffd54f', '#80cbc4', '#ffffff'] },
  mangrove_sanctuary: { ribbonTop: '#26a69a', ribbonBot: '#00695c', cardTint: '#e6f9f4', accentColor: '#00796b', effectType: 'lotus', confettiColors: ['#64ffda', '#81c784', '#ffd54f', '#80deea', '#ffffff'] },
  sunflower_mill: { ribbonTop: '#ffb300', ribbonBot: '#e65100', cardTint: '#fff8e1', accentColor: '#ef6c00', effectType: 'ribbons', confettiColors: ['#ffca28', '#81c784', '#4dd0e1', '#ff8a65', '#ffffff'] },
  amethyst_cove: { ribbonTop: '#ba68c8', ribbonBot: '#6a1b9a', cardTint: '#f7ecfc', accentColor: '#7b1fa2', effectType: 'stars', confettiColors: ['#ce93d8', '#f48fb1', '#80deea', '#ffe082', '#ffffff'] },
  coral_atoll: { ribbonTop: '#26c6da', ribbonBot: '#00838f', cardTint: '#e6fbfd', accentColor: '#0097a7', effectType: 'ribbons', confettiColors: ['#4dd0e1', '#ff80ab', '#ffb74d', '#64ffda', '#ffffff'] },
  alpine_terrace: { ribbonTop: '#4fc3f7', ribbonBot: '#1565c0', cardTint: '#eaf6fe', accentColor: '#0277bd', effectType: 'snow', confettiColors: ['#81d4fa', '#a5d6a7', '#fff59d', '#ffffff', '#b3e5fc'] }
};

export function getStageCelebrationMeta(stageIndex, biome) {
  const idx = ((stageIndex % STAGE_CELEBRATIONS.length) + STAGE_CELEBRATIONS.length) % STAGE_CELEBRATIONS.length;
  const entry = STAGE_CELEBRATIONS[idx];
  const bId = (biome && biome.id) || 'crystal_lagoon';
  const theme = BIOME_CELEBRATION_THEMES[bId] || BIOME_CELEBRATION_THEMES.crystal_lagoon;
  return { ...entry, ...theme };
}

/**
 * Paint a 560x560 rotating golden-and-biome-tinted sunburst halo for Victory Modal.
 */
export function paintVictorySunburstCanvas(biome) {
  if (typeof document === 'undefined') return null;
  const meta = getStageCelebrationMeta(0, biome);
  const S = 560;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;
  const rays = 16;

  for (let i = 0; i < rays; i++) {
    const a0 = (i * Math.PI * 2) / rays;
    const a1 = a0 + (Math.PI * 2) / (rays * 2.1);
    const rg = ctx.createRadialGradient(cx, cy, 18, cx, cy, S * 0.48);
    const col = i % 2 === 0 ? 'rgba(255, 240, 150, 0.52)' : `${meta.confettiColors[i % meta.confettiColors.length]}44`;
    rg.addColorStop(0, i % 2 === 0 ? 'rgba(255, 252, 210, 0.72)' : 'rgba(255, 244, 180, 0.42)');
    rg.addColorStop(0.55, col);
    rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, S * 0.48, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  return c;
}

/**
 * Paint a 660x990 richly illustrated per-biome Victory Card with curved ribbon,
 * corner floral garlands, watermark arcs, framed stat wells, and Eco Discovery inset.
 */
export function paintVictoryCardCanvas(stageIndex, biome) {
  if (typeof document === 'undefined') return null;
  const meta = getStageCelebrationMeta(stageIndex, biome);
  const W = 660;
  const H = 990;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const roundRectPath = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // 1. Soft outer drop shadow & frosted luminous bezel
  ctx.fillStyle = 'rgba(4, 24, 34, 0.36)';
  roundRectPath(12, 24, W - 24, H - 30, 38);
  ctx.fill();

  const bezelGrad = ctx.createLinearGradient(0, 10, W, H - 10);
  bezelGrad.addColorStop(0, '#fffdf5');
  bezelGrad.addColorStop(0.5, '#e8fbf8');
  bezelGrad.addColorStop(1, '#f6e7c4');
  ctx.fillStyle = bezelGrad;
  roundRectPath(10, 12, W - 20, H - 24, 36);
  ctx.fill();

  // 2. Warm creamy ivory inner body with double gold trim
  const bodyGrad = ctx.createLinearGradient(0, 24, 0, H - 24);
  bodyGrad.addColorStop(0, '#fffdf6');
  bodyGrad.addColorStop(0.55, '#fbf5e6');
  bodyGrad.addColorStop(1, '#f4ebd4');
  ctx.fillStyle = bodyGrad;
  roundRectPath(20, 22, W - 40, H - 44, 30);
  ctx.fill();

  // Clip inside card for rich warm filigree, botanical mandala rings, feathers & sparkles (zero blank space)
  ctx.save();
  roundRectPath(20, 22, W - 40, H - 44, 30);
  ctx.clip();

  // Warm radiant halo behind the hero medallion & secondary lower glow
  const halo = ctx.createRadialGradient(W / 2, 245, 20, W / 2, 245, 310);
  halo.addColorStop(0, 'rgba(255, 236, 158, 0.72)');
  halo.addColorStop(0.5, `${meta.confettiColors[0]}2A`);
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(20, 22, W - 40, 520);

  const lowerWash = ctx.createRadialGradient(W / 2, 720, 20, W / 2, 720, 320);
  lowerWash.addColorStop(0, 'rgba(182, 228, 176, 0.24)');
  lowerWash.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = lowerWash;
  ctx.fillRect(20, 440, W - 40, 520);

  // Celebratory mandala rings + dotted sunburst rays + sparkles across card
  ctx.strokeStyle = `${meta.accentColor}1E`;
  ctx.lineWidth = 2.0;
  for (const rad of [130, 185, 245, 310, 380]) {
    ctx.beginPath();
    ctx.arc(W / 2, 245, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.save();
  ctx.setLineDash([5, 8]);
  ctx.strokeStyle = `${meta.accentColor}26`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(W / 2, 245, 275, 0, Math.PI * 2);
  ctx.arc(W / 2, 540, 260, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.restore();

  // Subtle decorative card feather & leaf accents framing mid & lower regions
  const drawWinFeather = (fx, fy, sc, rot, tint) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(22, -13, 56, -2);
    ctx.quadraticCurveTo(24, 12, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(154, 134, 78, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(52, -2);
    ctx.stroke();
    ctx.restore();
  };
  drawWinFeather(66, 290, 1.15, -0.45, 'rgba(128, 198, 146, 0.18)');
  drawWinFeather(W - 66, 290, 1.15, Math.PI + 0.45, 'rgba(128, 198, 146, 0.18)');
  drawWinFeather(82, 845, 1.10, -0.25, 'rgba(232, 184, 112, 0.20)');
  drawWinFeather(W - 82, 845, 1.10, Math.PI + 0.25, 'rgba(232, 184, 112, 0.20)');

  // 4-point cheerful star sparkles scattered symmetrically around margin
  const drawSparkle4 = (sx, sy, sr, col) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr);
    ctx.quadraticCurveTo(sx + sr * 0.22, sy - sr * 0.22, sx + sr, sy);
    ctx.quadraticCurveTo(sx + sr * 0.22, sy + sr * 0.22, sx, sy + sr);
    ctx.quadraticCurveTo(sx - sr * 0.22, sy + sr * 0.22, sx - sr, sy);
    ctx.quadraticCurveTo(sx - sr * 0.22, sy - sr * 0.22, sx, sy - sr);
    ctx.fill();
  };
  for (const [sx, sy, sr] of [[106, 214, 14], [W - 106, 214, 14], [90, 448, 11], [W - 90, 448, 11], [96, 825, 12], [W - 96, 825, 12]]) {
    drawSparkle4(sx, sy, sr, `${meta.confettiColors[1]}78`);
  }
  ctx.restore();

  // Double gold frame border
  ctx.strokeStyle = '#d4b46c';
  ctx.lineWidth = 3.2;
  roundRectPath(20, 22, W - 40, H - 44, 30);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.85)';
  ctx.lineWidth = 1.6;
  roundRectPath(26, 28, W - 52, H - 56, 26);
  ctx.stroke();

  // 3. Vibrant biome-colored curved top celebration ribbon banner
  const ribGrad = ctx.createLinearGradient(0, 24, 0, 152);
  ribGrad.addColorStop(0, meta.ribbonTop);
  ribGrad.addColorStop(1, meta.ribbonBot);
  ctx.fillStyle = ribGrad;
  ctx.beginPath();
  ctx.moveTo(32, 34);
  ctx.quadraticCurveTo(W / 2, 16, W - 32, 34);
  ctx.lineTo(W - 44, 142);
  ctx.quadraticCurveTo(W / 2, 164, 44, 142);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffe082';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Ribbon top specular gloss
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.beginPath();
  ctx.ellipse(W / 2, 54, 240, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Lush Biome-Specific Corner Floral & Foliage Garlands (4 corners + mid buds)
  const drawFlowerCluster = (fx, fy, scale, petalCol, leafCol) => {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.scale(scale, scale);
    ctx.fillStyle = leafCol;
    for (const [lx, ly, rot] of [[-22, 6, -0.5], [22, 6, 0.5], [0, 22, 0.1], [-14, -18, 0.8], [16, -16, -0.8]]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 16, 7.5, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let p = 0; p < 5; p++) {
      const ang = (p * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.fillStyle = petalCol;
      ctx.beginPath();
      ctx.ellipse(Math.cos(ang) * 12, Math.sin(ang) * 12, 10, 7, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff59d';
    ctx.beginPath();
    ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb300';
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const leafMain = biome.tilePalettes[0].leftTop;
  const leafDark = biome.tilePalettes[0].leftBot;
  const pColA = meta.confettiColors[0];
  const pColB = meta.confettiColors[1];

  drawFlowerCluster(56, 56, 1.08, pColA, leafMain);
  drawFlowerCluster(W - 56, 56, 1.08, pColB, leafMain);
  drawFlowerCluster(54, H - 56, 1.12, pColB, leafDark);
  drawFlowerCluster(W - 54, H - 56, 1.12, pColA, leafDark);
  drawFlowerCluster(46, 398, 0.78, pColA, leafMain);
  drawFlowerCluster(W - 46, 398, 0.78, pColB, leafMain);
  drawFlowerCluster(44, 690, 0.72, pColB, leafMain);
  drawFlowerCluster(W - 44, 690, 0.72, pColA, leafMain);

  // 5. Shaded 3D Gradient Reward Stat Wells
  for (const sx of [126, 330, 534]) {
    ctx.fillStyle = 'rgba(12, 62, 74, 0.10)';
    roundRectPath(sx - 84, 496, 168, 86, 18);
    ctx.fill();
    const wellG = ctx.createLinearGradient(0, 492, 0, 578);
    wellG.addColorStop(0, '#ffffff');
    wellG.addColorStop(1, '#f4efe0');
    ctx.fillStyle = wellG;
    roundRectPath(sx - 84, 492, 168, 86, 18);
    ctx.fill();
    ctx.strokeStyle = '#d8c59e';
    ctx.lineWidth = 2.2;
    roundRectPath(sx - 84, 492, 168, 86, 18);
    ctx.stroke();
  }

  // 6. Enriched Warm Sunlit Botanical Cream-Sage Eco Discovery Inset Box (zero flat blue)
  const ecoGrad = ctx.createLinearGradient(44, 598, W - 44, 804);
  ecoGrad.addColorStop(0, '#faf6e8');
  ecoGrad.addColorStop(0.5, '#f2f6e9');
  ecoGrad.addColorStop(1, '#e8efe0');
  ctx.fillStyle = ecoGrad;
  roundRectPath(44, 598, W - 88, 206, 24);
  ctx.fill();

  ctx.save();
  roundRectPath(44, 598, W - 88, 206, 24);
  ctx.clip();
  const ecoHalo = ctx.createRadialGradient(W / 2, 700, 16, W / 2, 700, 260);
  ecoHalo.addColorStop(0, 'rgba(255, 232, 174, 0.34)');
  ecoHalo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = ecoHalo;
  ctx.fillRect(44, 598, W - 88, 206);
  drawWinFeather(100, 766, 0.9, -0.35, 'rgba(130, 188, 128, 0.18)');
  drawWinFeather(W - 100, 766, 0.9, Math.PI + 0.35, 'rgba(130, 188, 128, 0.18)');
  ctx.fillStyle = `${leafMain}2C`;
  ctx.beginPath();
  ctx.ellipse(W - 88, 764, 38, 15, -0.3, 0, Math.PI * 2);
  ctx.ellipse(W - 66, 748, 24, 11, 0.3, 0, Math.PI * 2);
  ctx.ellipse(86, 636, 30, 12, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(128, 168, 118, 0.72)';
  ctx.lineWidth = 2.4;
  roundRectPath(44, 598, W - 88, 206, 24);
  ctx.stroke();

  return c;
}
