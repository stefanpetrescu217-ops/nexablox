const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_WORLDS = [
  {
    id: 'rivals',
    name: 'Blox Rivals: Arena Duel',
    description: 'Arena shooter 1v1 / FFA stil Rivals! Trage cu blasterul (Click Stanga / F) si domina clasamentul.',
    creator: 'System',
    gameMode: 'rivals',
    genre: 'Arena Shooter',
    themeColor: '#ef4444',
    skyColor: '#0f172a',
    blocks: [
      { id: 'r-floor', name: 'ArenaFloor', pos: [0, -1, 0], size: [64, 2, 64], color: '#1e293b', type: 'normal' },
      { id: 'r-wall-n', name: 'WallNorth', pos: [0, 4, -32], size: [64, 10, 2], color: '#334155', type: 'normal' },
      { id: 'r-wall-s', name: 'WallSouth', pos: [0, 4, 32], size: [64, 10, 2], color: '#334155', type: 'normal' },
      { id: 'r-wall-w', name: 'WallWest', pos: [-32, 4, 0], size: [2, 10, 64], color: '#334155', type: 'normal' },
      { id: 'r-wall-e', name: 'WallEast', pos: [32, 4, 0], size: [2, 10, 64], color: '#334155', type: 'normal' },
      { id: 'r-spawn-a', name: 'SpawnRed', pos: [-22, 0.25, 0], size: [5, 0.5, 5], color: '#ef4444', type: 'spawn' },
      { id: 'r-spawn-b', name: 'SpawnBlue', pos: [22, 0.25, 0], size: [5, 0.5, 5], color: '#3b82f6', type: 'spawn' },
      { id: 'r-mid-plat', name: 'CenterDeck', pos: [0, 2.5, 0], size: [10, 1, 10], color: '#475569', type: 'normal' },
      { id: 'r-mid-cover', name: 'CenterCover', pos: [0, 4, 0], size: [3, 2.2, 3], color: '#f97316', type: 'normal' },
      { id: 'r-cov-1', name: 'CoverNW', pos: [-11, 1.5, -10], size: [4, 3, 2], color: '#64748b', type: 'normal' },
      { id: 'r-cov-2', name: 'CoverSW', pos: [-11, 1.5, 10], size: [4, 3, 2], color: '#64748b', type: 'normal' },
      { id: 'r-cov-3', name: 'CoverNE', pos: [11, 1.5, -10], size: [4, 3, 2], color: '#64748b', type: 'normal' },
      { id: 'r-cov-4', name: 'CoverSE', pos: [11, 1.5, 10], size: [4, 3, 2], color: '#64748b', type: 'normal' },
      { id: 'r-bounce-n', name: 'LaunchNorth', pos: [0, 0.35, -18], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'r-bounce-s', name: 'LaunchSouth', pos: [0, 0.35, 18], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'r-high-n', name: 'HighTowerN', pos: [0, 6.5, -23], size: [8, 1, 6], color: '#8b5cf6', type: 'normal' },
      { id: 'r-high-s', name: 'HighTowerS', pos: [0, 6.5, 23], size: [8, 1, 6], color: '#8b5cf6', type: 'normal' }
    ]
  },
  {
    id: 'plaza',
    name: 'NexaBlox Plaza',
    description: 'Hub social cu turn, trambuline si monede de colectat in multiplayer.',
    creator: 'System',
    gameMode: 'social',
    genre: 'Social & Coins',
    themeColor: '#3b82f6',
    skyColor: '#87ceeb',
    blocks: [
      { id: 'b-base', name: 'Baseplate', pos: [0, -1, 0], size: [80, 2, 80], color: '#4ade80', type: 'normal' },
      { id: 'b-plaza', name: 'CenterPlaza', pos: [0, 0.25, 0], size: [18, 0.5, 18], color: '#cbd5e1', type: 'normal' },
      { id: 'b-spawn', name: 'SpawnLocation', pos: [0, 0.65, 0], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'b-p1', name: 'PillarNW', pos: [-7, 3.5, -7], size: [2, 6, 2], color: '#f8fafc', type: 'normal' },
      { id: 'b-p2', name: 'PillarNE', pos: [7, 3.5, -7], size: [2, 6, 2], color: '#f8fafc', type: 'normal' },
      { id: 'b-p3', name: 'PillarSW', pos: [-7, 3.5, 7], size: [2, 6, 2], color: '#f8fafc', type: 'normal' },
      { id: 'b-p4', name: 'PillarSE', pos: [7, 3.5, 7], size: [2, 6, 2], color: '#f8fafc', type: 'normal' },
      { id: 'b-bounce1', name: 'JumpPadEast', pos: [14, 0.4, 0], size: [3, 0.8, 3], color: '#facc15', type: 'bounce' },
      { id: 'b-tower1', name: 'SkyDeck', pos: [18, 8, 0], size: [8, 1, 8], color: '#60a5fa', type: 'normal' },
      { id: 'b-bridge', name: 'SkyBridge', pos: [18, 8, -10], size: [3, 0.6, 12], color: '#93c5fd', type: 'normal' },
      { id: 'b-goal', name: 'PlazaTrophy', pos: [18, 9, -17], size: [4, 1, 4], color: '#fbbf24', type: 'goal' },
      { id: 'b-step1', name: 'Step1', pos: [-14, 1.5, 0], size: [4, 1, 4], color: '#a78bfa', type: 'normal' },
      { id: 'b-step2', name: 'Step2', pos: [-19, 3, 0], size: [4, 1, 4], color: '#8b5cf6', type: 'normal' },
      { id: 'b-step3', name: 'Step3', pos: [-24, 4.5, 0], size: [4, 1, 4], color: '#7c3aed', type: 'normal' },
      { id: 'b-tree1-trunk', name: 'TreeTrunk', pos: [-14, 2.5, 14], size: [1.5, 5, 1.5], color: '#92400e', type: 'normal' },
      { id: 'b-tree1-top', name: 'TreeCanopy', pos: [-14, 6, 14], size: [5, 3.5, 5], color: '#16a34a', type: 'normal' },
      { id: 'b-tree2-trunk', name: 'TreeTrunk2', pos: [14, 2.5, 14], size: [1.5, 5, 1.5], color: '#92400e', type: 'normal' },
      { id: 'b-tree2-top', name: 'TreeCanopy2', pos: [14, 6, 14], size: [5, 3.5, 5], color: '#15803d', type: 'normal' }
    ]
  },
  {
    id: 'obby',
    name: 'Sky Obby Parkour',
    description: 'Traseu de parkour cu lava, platforme plutitoare si Finish.',
    creator: 'System',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#f97316',
    skyColor: '#7dd3fc',
    blocks: [
      { id: 'o-start', name: 'StartIsland', pos: [0, 0, 0], size: [10, 2, 10], color: '#4ade80', type: 'normal' },
      { id: 'o-spawn', name: 'SpawnLocation', pos: [0, 1.15, 0], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'o-1', name: 'Pad1', pos: [0, 0.5, -9], size: [3.5, 1, 3.5], color: '#f8fafc', type: 'normal' },
      { id: 'o-2', name: 'Pad2', pos: [0, 1.2, -15], size: [3.5, 1, 3.5], color: '#f8fafc', type: 'normal' },
      { id: 'o-lava1', name: 'LavaPool', pos: [0, -2, -22], size: [14, 1, 14], color: '#ef4444', type: 'hazard' },
      { id: 'o-3', name: 'Bridge1', pos: [-3, 1.8, -21], size: [2.5, 0.8, 3.5], color: '#fb923c', type: 'normal' },
      { id: 'o-4', name: 'Bridge2', pos: [3, 2.5, -26], size: [2.5, 0.8, 3.5], color: '#fb923c', type: 'normal' },
      { id: 'o-5', name: 'CheckIsland', pos: [0, 3, -34], size: [7, 1.5, 7], color: '#94a3b8', type: 'normal' },
      { id: 'o-bounce', name: 'SuperBounce', pos: [0, 4.1, -35], size: [3, 0.7, 3], color: '#facc15', type: 'bounce' },
      { id: 'o-6', name: 'HighPlat1', pos: [0, 11, -44], size: [5, 1, 5], color: '#a78bfa', type: 'normal' },
      { id: 'o-7', name: 'HighPlat2', pos: [5, 12, -51], size: [3.5, 1, 3.5], color: '#c084fc', type: 'normal' },
      { id: 'o-8', name: 'HighPlat3', pos: [0, 13, -58], size: [3.5, 1, 3.5], color: '#e879f9', type: 'normal' },
      { id: 'o-goal-plat', name: 'FinishPlatform', pos: [0, 13.5, -67], size: [9, 1.5, 9], color: '#fde047', type: 'normal' },
      { id: 'o-goal', name: 'VictoryPad', pos: [0, 14.5, -67], size: [4, 0.6, 4], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'sandbox',
    name: 'Builder Baseplate',
    description: 'Harta curata stil Roblox Studio pentru constructii multiplayer.',
    creator: 'System',
    gameMode: 'sandbox',
    genre: 'Studio Builder',
    themeColor: '#22c55e',
    skyColor: '#bae6fd',
    blocks: [
      { id: 's-base', name: 'Baseplate', pos: [0, -1, 0], size: [100, 2, 100], color: '#64748b', type: 'normal' },
      { id: 's-spawn', name: 'SpawnLocation', pos: [0, 0.15, 0], size: [6, 0.3, 6], color: '#38bdf8', type: 'spawn' }
    ]
  },
  {
    id: 'lava-tower',
    name: 'Lava Survival Tower',
    description: 'Urca pe turnul spiralat deasupra marii de lava si atinge trofeul din varf!',
    creator: 'NexaStudio',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#dc2626',
    skyColor: '#450a0a',
    blocks: [
      { id: 'lt-lava', name: 'LavaSea', pos: [0, -3, 0], size: [70, 1, 70], color: '#ef4444', type: 'hazard' },
      { id: 'lt-start', name: 'StartDeck', pos: [0, 0, 0], size: [9, 1.5, 9], color: '#334155', type: 'normal' },
      { id: 'lt-spawn', name: 'SpawnLocation', pos: [0, 0.9, 0], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'lt-1', name: 'Step1', pos: [6, 1.8, 0], size: [4, 0.8, 4], color: '#f97316', type: 'normal' },
      { id: 'lt-2', name: 'Step2', pos: [6, 3.6, -6], size: [4, 0.8, 4], color: '#fb923c', type: 'normal' },
      { id: 'lt-3', name: 'BounceMid', pos: [0, 5.2, -7], size: [3.5, 0.8, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'lt-4', name: 'UpperDeck', pos: [-6, 12.5, -4], size: [6, 1, 6], color: '#94a3b8', type: 'normal' },
      { id: 'lt-5', name: 'UpperBridge', pos: [-2, 14, 4], size: [4, 0.8, 5], color: '#a855f7', type: 'normal' },
      { id: 'lt-top', name: 'SummitDeck', pos: [0, 15.5, 11], size: [8, 1.2, 8], color: '#fde047', type: 'normal' },
      { id: 'lt-goal', name: 'SummitGoal', pos: [0, 16.4, 11], size: [4, 0.6, 4], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'neon-duel',
    name: 'Neon Sniper Arena',
    description: 'Duel tactic 1v1 pe poduri suspendate si turnuri neon cu blaster!',
    creator: 'RivalsTeam',
    gameMode: 'rivals',
    genre: 'Arena Shooter',
    themeColor: '#06b6d4',
    skyColor: '#020617',
    blocks: [
      { id: 'nd-floor', name: 'ArenaBase', pos: [0, -1, 0], size: [68, 2, 52], color: '#0f172a', type: 'normal' },
      { id: 'nd-sp1', name: 'SpawnCyan', pos: [-24, 0.3, 0], size: [5, 0.4, 5], color: '#06b6d4', type: 'spawn' },
      { id: 'nd-sp2', name: 'SpawnPink', pos: [24, 0.3, 0], size: [5, 0.4, 5], color: '#ec4899', type: 'spawn' },
      { id: 'nd-b1', name: 'LaunchWest', pos: [-16, 0.35, -12], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'nd-b2', name: 'LaunchEast', pos: [16, 0.35, 12], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'nd-t1', name: 'SniperTowerW', pos: [-14, 6.5, -18], size: [7, 1, 7], color: '#0ea5e9', type: 'normal' },
      { id: 'nd-t2', name: 'SniperTowerE', pos: [14, 6.5, 18], size: [7, 1, 7], color: '#ec4899', type: 'normal' },
      { id: 'nd-mid', name: 'NeonBridge', pos: [0, 3.5, 0], size: [12, 1, 22], color: '#1e293b', type: 'normal' },
      { id: 'nd-cov1', name: 'WallA', pos: [-6, 1.5, 0], size: [2, 3, 6], color: '#38bdf8', type: 'normal' },
      { id: 'nd-cov2', name: 'WallB', pos: [6, 1.5, 0], size: [2, 3, 6], color: '#f472b6', type: 'normal' }
    ]
  },
  {
    id: 'speed-run',
    name: 'Speed Run Canyon',
    description: 'Sari din trambulina in trambulina cu viteza maxima spre linia de sosire!',
    creator: 'ParkourLab',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#eab308',
    skyColor: '#7dd3fc',
    blocks: [
      { id: 'sr-start', name: 'CanyonStart', pos: [0, 0, 0], size: [10, 2, 10], color: '#334155', type: 'normal' },
      { id: 'sr-spawn', name: 'SpawnLocation', pos: [0, 1.15, 0], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'sr-j1', name: 'Bounce1', pos: [0, 1.3, -8], size: [4, 0.7, 4], color: '#facc15', type: 'bounce' },
      { id: 'sr-p1', name: 'CanyonDeck1', pos: [0, 7, -20], size: [8, 1.2, 8], color: '#22c55e', type: 'normal' },
      { id: 'sr-j2', name: 'Bounce2', pos: [0, 8, -28], size: [4, 0.7, 4], color: '#facc15', type: 'bounce' },
      { id: 'sr-p2', name: 'CanyonDeck2', pos: [0, 14, -42], size: [8, 1.2, 8], color: '#3b82f6', type: 'normal' },
      { id: 'sr-goal', name: 'CanyonGoal', pos: [0, 15, -42], size: [4, 0.6, 4], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'island',
    name: 'Tropical Coin Island',
    description: 'Insula tropicala cu palmieri si monede aurii de colectat impreuna!',
    creator: 'IslandCrew',
    gameMode: 'social',
    genre: 'Social & Coins',
    themeColor: '#14b8a6',
    skyColor: '#bae6fd',
    blocks: [
      { id: 'is-sea', name: 'OceanFloor', pos: [0, -2, 0], size: [96, 1, 96], color: '#0284c7', type: 'normal' },
      { id: 'is-sand', name: 'IslandSand', pos: [0, -0.5, 0], size: [44, 2, 44], color: '#fde68a', type: 'normal' },
      { id: 'is-grass', name: 'IslandGrass', pos: [0, 0.6, 0], size: [30, 1, 30], color: '#4ade80', type: 'normal' },
      { id: 'is-spawn', name: 'SpawnLocation', pos: [0, 1.25, 0], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
      { id: 'is-t1', name: 'PalmTrunk1', pos: [-9, 4, -9], size: [1.5, 6, 1.5], color: '#92400e', type: 'normal' },
      { id: 'is-c1', name: 'PalmCanopy1', pos: [-9, 7.5, -9], size: [6, 2, 6], color: '#16a34a', type: 'normal' },
      { id: 'is-t2', name: 'PalmTrunk2', pos: [9, 4, 9], size: [1.5, 6, 1.5], color: '#92400e', type: 'normal' },
      { id: 'is-c2', name: 'PalmCanopy2', pos: [9, 7.5, 9], size: [6, 2, 6], color: '#15803d', type: 'normal' },
      { id: 'is-bounce', name: 'LagoonBounce', pos: [10, 1.4, -8], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' }
    ]
  },
  {
    id: 'laser-maze',
    name: 'Laser Escape Maze',
    description: 'Evita laserele rosii si gaseste iesirea din labirintul 3D!',
    creator: 'MazeStudio',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#e11d48',
    skyColor: '#090d16',
    blocks: [
      { id: 'lm-floor', name: 'MazeFloor', pos: [0, -1, 0], size: [54, 2, 54], color: '#1e293b', type: 'normal' },
      { id: 'lm-spawn', name: 'SpawnLocation', pos: [0, 0.2, 20], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'lm-outer-w', name: 'WallOuterWest', pos: [-26.5, 55, 0], size: [1.5, 110, 54], color: '#1e293b', type: 'normal' },
      { id: 'lm-outer-e', name: 'WallOuterEast', pos: [26.5, 55, 0], size: [1.5, 110, 54], color: '#1e293b', type: 'normal' },
      { id: 'lm-outer-s', name: 'WallOuterSouth', pos: [0, 55, 26.5], size: [54, 110, 1.5], color: '#1e293b', type: 'normal' },
      { id: 'lm-outer-n', name: 'WallOuterNorth', pos: [0, 55, -26.5], size: [54, 110, 1.5], color: '#1e293b', type: 'normal' },
      { id: 'lm-w1', name: 'Wall1', pos: [-10.5, 55, 12], size: [31, 110, 1.8], color: '#334155', type: 'normal' },
      { id: 'lm-w2', name: 'Wall2', pos: [10.5, 55, 4], size: [31, 110, 1.8], color: '#334155', type: 'normal' },
      { id: 'lm-w3', name: 'Wall3', pos: [-10.5, 55, -6], size: [31, 110, 1.8], color: '#334155', type: 'normal' },
      { id: 'lm-las1', name: 'LaserBeam1', pos: [0, 0.7, 8], size: [28, 1.1, 0.7], color: '#ef4444', type: 'hazard' },
      { id: 'lm-las2', name: 'LaserBeam2', pos: [0, 0.7, -1], size: [28, 1.1, 0.7], color: '#ef4444', type: 'hazard' },
      { id: 'lm-las3', name: 'LaserBeam3', pos: [0, 0.7, -11], size: [28, 1.1, 0.7], color: '#ef4444', type: 'hazard' },
      { id: 'lm-bounce', name: 'JumpEscape', pos: [12, 0.4, -13], size: [3.5, 0.6, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'lm-goal-plat', name: 'GoalDeck', pos: [0, 0.1, -20], size: [10, 0.8, 8], color: '#475569', type: 'normal' },
      { id: 'lm-goal', name: 'EscapePad', pos: [0, 0.7, -20], size: [5, 0.5, 5], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'sky-fortress',
    name: 'Sky Fortress Wars',
    description: 'Fortarete plutitoare unite prin poduri pentru dueluri Rivals!',
    creator: 'RivalsTeam',
    gameMode: 'rivals',
    genre: 'Arena Shooter',
    themeColor: '#6366f1',
    skyColor: '#1e1b4b',
    blocks: [
      { id: 'sf-f1', name: 'FortWest', pos: [-18, 0, 0], size: [16, 2, 20], color: '#312e81', type: 'normal' },
      { id: 'sf-f2', name: 'FortEast', pos: [18, 0, 0], size: [16, 2, 20], color: '#312e81', type: 'normal' },
      { id: 'sf-sp1', name: 'SpawnWest', pos: [-21, 1.2, 0], size: [4, 0.4, 4], color: '#ef4444', type: 'spawn' },
      { id: 'sf-sp2', name: 'SpawnEast', pos: [21, 1.2, 0], size: [4, 0.4, 4], color: '#3b82f6', type: 'spawn' },
      { id: 'sf-w1', name: 'TowerWest', pos: [-16, 3, -6], size: [4, 4, 4], color: '#6366f1', type: 'normal' },
      { id: 'sf-w2', name: 'TowerEast', pos: [16, 3, 6], size: [4, 4, 4], color: '#6366f1', type: 'normal' },
      { id: 'sf-b1', name: 'JumpWest', pos: [-13, 1.3, 6], size: [3, 0.6, 3], color: '#facc15', type: 'bounce' },
      { id: 'sf-b2', name: 'JumpEast', pos: [13, 1.3, -6], size: [3, 0.6, 3], color: '#facc15', type: 'bounce' },
      { id: 'sf-br', name: 'CenterBridge', pos: [0, 0.2, 0], size: [22, 1, 7], color: '#475569', type: 'normal' },
      { id: 'sf-cov', name: 'BridgeCover', pos: [0, 1.7, 0], size: [3, 2.2, 3], color: '#f97316', type: 'normal' }
    ]
  },
  {
    id: 'bounce-party',
    name: 'Mega Bounce Party',
    description: 'Parc urias de trambuline cu platforme plutitoare si monede!',
    creator: 'FunCrew',
    gameMode: 'social',
    genre: 'Social & Coins',
    themeColor: '#f59e0b',
    skyColor: '#7dd3fc',
    blocks: [
      { id: 'bp-base', name: 'PartyFloor', pos: [0, -1, 0], size: [68, 2, 68], color: '#334155', type: 'normal' },
      { id: 'bp-spawn', name: 'SpawnLocation', pos: [0, 0.2, 0], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
      { id: 'bp-b1', name: 'Bounce1', pos: [8, 0.4, 0], size: [4, 0.7, 4], color: '#facc15', type: 'bounce', bouncePower: 80 },
      { id: 'bp-b2', name: 'Bounce2', pos: [-8, 0.4, 0], size: [4, 0.7, 4], color: '#facc15', type: 'bounce', bouncePower: 80 },
      { id: 'bp-b3', name: 'Bounce3', pos: [0, 0.4, -10], size: [4, 0.7, 4], color: '#facc15', type: 'bounce', bouncePower: 80 },
      { id: 'bp-b4', name: 'Bounce4', pos: [0, 0.4, 10], size: [4, 0.7, 4], color: '#facc15', type: 'bounce', bouncePower: 80 },
      { id: 'bp-p1', name: 'TowerPillar1', pos: [-12, 4, -12], size: [2.5, 8, 2.5], color: '#ec4899', type: 'normal' },
      { id: 'bp-p2', name: 'TowerPillar2', pos: [12, 4, -12], size: [2.5, 8, 2.5], color: '#38bdf8', type: 'normal' },
      { id: 'bp-sky', name: 'SkyStage', pos: [0, 9, 0], size: [14, 1, 14], color: '#a855f7', type: 'normal' },
      { id: 'bp-goal', name: 'PartyTrophy', pos: [0, 9.8, 0], size: [4, 0.6, 4], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'rainbow-obby',
    name: 'Mega Rainbow Obby',
    description: 'Traseu colorat cu scari curcubeu in aer pana la linia de finish!',
    creator: 'ObbyMaster',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#ec4899',
    skyColor: '#bae6fd',
    blocks: [
      { id: 'ro-start', name: 'StartPad', pos: [0, 0, 0], size: [8, 1.5, 8], color: '#f8fafc', type: 'normal' },
      { id: 'ro-spawn', name: 'SpawnLocation', pos: [0, 0.9, 0], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'ro-bounce', name: 'RainbowBounce', pos: [6.5, 1.0, 0], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'ro-1', name: 'RedStep', pos: [0, 1.2, -7], size: [4, 0.8, 4], color: '#ef4444', type: 'normal' },
      { id: 'ro-2', name: 'OrangeStep', pos: [0, 2.2, -13], size: [4, 0.8, 4], color: '#f97316', type: 'normal' },
      { id: 'ro-3', name: 'YellowStep', pos: [0, 3.2, -19], size: [4, 0.8, 4], color: '#eab308', type: 'normal' },
      { id: 'ro-4', name: 'GreenStep', pos: [0, 4.2, -25], size: [4, 0.8, 4], color: '#22c55e', type: 'normal' },
      { id: 'ro-5', name: 'BlueStep', pos: [0, 5.2, -31], size: [4, 0.8, 4], color: '#3b82f6', type: 'normal' },
      { id: 'ro-goal', name: 'RainbowGoal', pos: [0, 6.0, -39], size: [7, 1, 7], color: '#a855f7', type: 'goal' }
    ]
  },
  {
    id: 'mc-speedrun',
    name: 'BlockCraft Speedrun: End Portal',
    description: 'Speedrun stil Minecraft: sari peste rauri de lava, treci prin Portalul Nether si ajungi la End Portal!',
    creator: 'CraftRunner',
    gameMode: 'speedrun',
    genre: 'Parkour Obby',
    themeColor: '#16a34a',
    skyColor: '#7dd3fc',
    blocks: [
      { id: 'mc-grass', name: 'OverworldGrass', pos: [0, -1, 0], size: [16, 2, 16], color: '#4ade80', type: 'normal' },
      { id: 'mc-spawn', name: 'SpawnLocation', pos: [0, 0.2, 4], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'mc-trunk', name: 'OakTrunk', pos: [-5, 2, 2], size: [1.5, 4, 1.5], color: '#92400e', type: 'normal' },
      { id: 'mc-leaves', name: 'OakCanopy', pos: [-5, 4.8, 2], size: [4.5, 2.5, 4.5], color: '#16a34a', type: 'normal' },
      { id: 'mc-lava-sea', name: 'NetherLava', pos: [0, -2.5, -24], size: [26, 1, 28], color: '#ef4444', type: 'hazard' },
      { id: 'mc-obs1', name: 'ObsidianPad1', pos: [0, 0.4, -12], size: [4, 0.8, 4], color: '#1e1b4b', type: 'normal' },
      { id: 'mc-obs2', name: 'ObsidianPad2', pos: [-3.5, 1.2, -19], size: [3.5, 0.8, 3.5], color: '#312e81', type: 'normal' },
      { id: 'mc-obs3', name: 'ObsidianPad3', pos: [3.5, 2.0, -26], size: [3.5, 0.8, 3.5], color: '#312e81', type: 'normal' },
      { id: 'mc-portal-l', name: 'NetherFrameL', pos: [-2.2, 4.6, -34], size: [1, 5, 1], color: '#1e1b4b', type: 'normal' },
      { id: 'mc-portal-r', name: 'NetherFrameR', pos: [2.2, 4.6, -34], size: [1, 5, 1], color: '#1e1b4b', type: 'normal' },
      { id: 'mc-portal-t', name: 'NetherFrameTop', pos: [0, 7.2, -34], size: [5.4, 1, 1], color: '#1e1b4b', type: 'normal' },
      { id: 'mc-nether-deck', name: 'NetherBridge', pos: [0, 2.2, -35], size: [8, 1, 8], color: '#7f1d1d', type: 'normal' },
      { id: 'mc-bounce', name: 'PearlLaunch', pos: [0, 3.0, -37], size: [3.5, 0.7, 3.5], color: '#a855f7', type: 'bounce' },
      { id: 'mc-end-stone', name: 'EndIsland', pos: [0, 9.5, -50], size: [12, 1.5, 12], color: '#fef08a', type: 'normal' },
      { id: 'mc-end-goal', name: 'EndPortal', pos: [0, 10.6, -50], size: [5, 0.6, 5], color: '#06b6d4', type: 'goal' }
    ]
  },
  {
    id: 'iq-test',
    name: 'IQ Test 3D: Brain Challenge',
    description: 'Testeaza-ti inteligenta cu 8 intrebari de logica, secvente si puzzle-uri in arena 3D!',
    creator: 'BrainLab',
    gameMode: 'iq',
    genre: 'Puzzle & IQ',
    themeColor: '#a855f7',
    skyColor: '#1e1b4b',
    blocks: [
      { id: 'iq-floor', name: 'BrainArena', pos: [0, -1, 0], size: [56, 2, 56], color: '#1e293b', type: 'normal' },
      { id: 'iq-spawn', name: 'SpawnLocation', pos: [0, 0.2, 8], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
      { id: 'iq-stage', name: 'QuizStage', pos: [0, 0.6, -8], size: [18, 1.2, 14], color: '#4c1d95', type: 'normal' },
      { id: 'iq-p1', name: 'OptPillar1', pos: [-6, 2.5, -12], size: [2.5, 4, 2.5], color: '#3b82f6', type: 'normal' },
      { id: 'iq-p2', name: 'OptPillar2', pos: [0, 2.5, -12], size: [2.5, 4, 2.5], color: '#a855f7', type: 'normal' },
      { id: 'iq-p3', name: 'OptPillar3', pos: [6, 2.5, -12], size: [2.5, 4, 2.5], color: '#ec4899', type: 'normal' },
      { id: 'iq-bounce', name: 'GeniusBounce', pos: [0, 1.4, -4], size: [3.5, 0.6, 3.5], color: '#facc15', type: 'bounce', bouncePower: 30 },
      { id: 'iq-goal', name: 'BrainTrophy', pos: [0, 1.5, -10], size: [3, 0.5, 3], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'color-code-puzzle',
    name: 'Color Code Vault 3D',
    description: 'Sparge codurile de culori si secventele secrete ca sa deschizi seiful 3D!',
    creator: 'PuzzleStudio',
    gameMode: 'iq',
    genre: 'Puzzle & IQ',
    themeColor: '#06b6d4',
    skyColor: '#0f172a',
    blocks: [
      { id: 'ccp-floor', name: 'VaultFloor', pos: [0, -1, 0], size: [58, 2, 58], color: '#0f172a', type: 'normal' },
      { id: 'ccp-spawn', name: 'SpawnLocation', pos: [0, 0.2, 12], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
      { id: 'ccp-p1', name: 'CodeRed', pos: [-9, 2.5, 0], size: [4, 5, 4], color: '#ef4444', type: 'normal' },
      { id: 'ccp-p2', name: 'CodeGreen', pos: [-3, 2.5, -6], size: [4, 5, 4], color: '#22c55e', type: 'normal' },
      { id: 'ccp-p3', name: 'CodeBlue', pos: [3, 2.5, -6], size: [4, 5, 4], color: '#3b82f6', type: 'normal' },
      { id: 'ccp-p4', name: 'CodePurple', pos: [9, 2.5, 0], size: [4, 5, 4], color: '#a855f7', type: 'normal' },
      { id: 'ccp-las', name: 'VaultLaser', pos: [0, 0.4, -12], size: [18, 0.6, 1.5], color: '#ef4444', type: 'hazard' },
      { id: 'ccp-bounce', name: 'VaultBounce', pos: [0, 0.4, 2], size: [4, 0.7, 4], color: '#facc15', type: 'bounce' },
      { id: 'ccp-vault', name: 'VaultDeck', pos: [0, 6.5, -18], size: [10, 1, 10], color: '#06b6d4', type: 'normal' },
      { id: 'ccp-goal', name: 'VaultCore', pos: [0, 7.4, -18], size: [4, 0.6, 4], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'logic-escape-puzzle',
    name: 'Logic Escape Room 3D',
    description: 'Rezolva ghicitorile si enigmele camerei misterioase ca sa gasesti cheia de iesire!',
    creator: 'EscapeLabs',
    gameMode: 'iq',
    genre: 'Puzzle & IQ',
    themeColor: '#f59e0b',
    skyColor: '#1e1b4b',
    blocks: [
      { id: 'lep-floor', name: 'MysteryFloor', pos: [0, -1, 0], size: [54, 2, 54], color: '#1e293b', type: 'normal' },
      { id: 'lep-spawn', name: 'SpawnLocation', pos: [0, 0.2, 16], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
      { id: 'lep-wall1', name: 'PuzzleWallW', pos: [-10, 3, 2], size: [16, 6, 2], color: '#475569', type: 'normal' },
      { id: 'lep-wall2', name: 'PuzzleWallE', pos: [10, 3, -6], size: [16, 6, 2], color: '#475569', type: 'normal' },
      { id: 'lep-trap', name: 'LockTrap', pos: [0, 0.35, 6], size: [10, 0.5, 2], color: '#ef4444', type: 'hazard' },
      { id: 'lep-bounce', name: 'AtticBounce', pos: [-7, 0.4, -10], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'lep-attic', name: 'AtticDeck', pos: [0, 8.5, -18], size: [12, 1, 10], color: '#7c3aed', type: 'normal' },
      { id: 'lep-goal', name: 'EscapeKey', pos: [0, 9.3, -18], size: [4, 0.6, 4], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'cyber-city',
    name: 'Cyber City: Rooftop Run',
    description: 'Sari intre zgarie-nori neon si evita laserele de securitate!',
    creator: 'CyberDev',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#06b6d4',
    skyColor: '#090d16',
    blocks: [
      { id: 'cc-r1', name: 'RoofStart', pos: [0, 0, 0], size: [12, 6, 12], color: '#1e293b', type: 'normal' },
      { id: 'cc-spawn', name: 'SpawnLocation', pos: [0, 3.2, 0], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'cc-b1', name: 'NeonPad1', pos: [0, 3.4, -5], size: [3.5, 0.6, 3.5], color: '#facc15', type: 'bounce', bouncePower: 28 },
      { id: 'cc-r2', name: 'NeonTower2', pos: [0, 6, -18], size: [10, 8, 10], color: '#0f172a', type: 'normal' },
      { id: 'cc-las', name: 'CyberLaser', pos: [0, 10.4, -18], size: [10, 0.5, 0.7], color: '#ef4444', type: 'hazard' },
      { id: 'cc-r3', name: 'HelipadRoof', pos: [0, 7, -34], size: [12, 6, 12], color: '#334155', type: 'normal' },
      { id: 'cc-goal', name: 'HelipadGoal', pos: [0, 10.3, -34], size: [5, 0.5, 5], color: '#06b6d4', type: 'goal' }
    ]
  },
  {
    id: 'pirate-bay',
    name: 'Pirate Bay: Treasure Hunt',
    description: 'Exploreaza corabia piratilor, insula comorilor si colecteaza monede!',
    creator: 'CaptainBlox',
    gameMode: 'social',
    genre: 'Social & Coins',
    themeColor: '#d97706',
    skyColor: '#7dd3fc',
    blocks: [
      { id: 'pb-sea', name: 'OceanFloor', pos: [0, -2, 0], size: [90, 1, 90], color: '#0284c7', type: 'normal' },
      { id: 'pb-sand', name: 'TreasureIsland', pos: [0, -0.5, 0], size: [34, 2, 34], color: '#fde68a', type: 'normal' },
      { id: 'pb-spawn', name: 'SpawnLocation', pos: [0, 0.7, 6], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
      { id: 'pb-dock', name: 'WoodDock', pos: [0, 0.2, -16], size: [5, 0.8, 16], color: '#92400e', type: 'normal' },
      { id: 'pb-ship', name: 'PirateDeck', pos: [0, 1.2, -30], size: [14, 2, 22], color: '#78350f', type: 'normal' },
      { id: 'pb-mast', name: 'ShipMast', pos: [0, 7, -30], size: [1.5, 11, 1.5], color: '#451a03', type: 'normal' },
      { id: 'pb-bounce', name: 'CannonBounce', pos: [6, 1.0, 0], size: [3.5, 0.6, 3.5], color: '#facc15', type: 'bounce', bouncePower: 28 }
    ]
  },
  {
    id: 'space-station',
    name: 'Space Station Zero: Sniper',
    description: 'Duel cu sniperul in spatiu printre module orbitale si turnuri!',
    creator: 'AstroTeam',
    gameMode: 'rivals',
    genre: 'Arena Shooter',
    themeColor: '#38bdf8',
    skyColor: '#020617',
    blocks: [
      { id: 'ss-main', name: 'StationDeck', pos: [0, -1, 0], size: [64, 2, 64], color: '#1e293b', type: 'normal' },
      { id: 'ss-sp1', name: 'SpawnAlpha', pos: [-22, 0.3, -18], size: [4.5, 0.4, 4.5], color: '#38bdf8', type: 'spawn' },
      { id: 'ss-sp2', name: 'SpawnBeta', pos: [22, 0.3, 18], size: [4.5, 0.4, 4.5], color: '#f43f5e', type: 'spawn' },
      { id: 'ss-core', name: 'ReactorCore', pos: [0, 3, 0], size: [8, 6, 8], color: '#0ea5e9', type: 'normal' },
      { id: 'ss-c1', name: 'ModuleW', pos: [-14, 1.5, 8], size: [6, 3, 4], color: '#475569', type: 'normal' },
      { id: 'ss-c2', name: 'ModuleE', pos: [14, 1.5, -8], size: [6, 3, 4], color: '#475569', type: 'normal' },
      { id: 'ss-b1', name: 'ZeroGBounce1', pos: [-12, 0.35, -10], size: [3.5, 0.6, 3.5], color: '#facc15', type: 'bounce', bouncePower: 30 },
      { id: 'ss-b2', name: 'ZeroGBounce2', pos: [12, 0.35, 10], size: [3.5, 0.6, 3.5], color: '#facc15', type: 'bounce', bouncePower: 30 }
    ]
  },
  {
    id: 'ice-castle',
    name: 'Frost Kingdom Obby',
    description: 'Escaladeaza castelul de gheata si gheizerele pana la coroana de aur!',
    creator: 'FrostLab',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#60a5fa',
    skyColor: '#e0f2fe',
    blocks: [
      { id: 'ic-base', name: 'FrozenLake', pos: [0, -1, 0], size: [70, 2, 70], color: '#bae6fd', type: 'normal' },
      { id: 'ic-spawn', name: 'SpawnLocation', pos: [0, 0.2, 16], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
      { id: 'ic-s1', name: 'IceStep1', pos: [0, 1.4, 8], size: [5, 1, 5], color: '#7dd3fc', type: 'normal' },
      { id: 'ic-s2', name: 'IceStep2', pos: [-5, 2.8, 1], size: [4, 1, 4], color: '#38bdf8', type: 'normal' },
      { id: 'ic-b1', name: 'GeyserPad', pos: [0, 3.8, -6], size: [4, 0.7, 4], color: '#facc15', type: 'bounce', bouncePower: 32 },
      { id: 'ic-top', name: 'CastleRoof', pos: [0, 11, -18], size: [12, 1.5, 12], color: '#e2e8f0', type: 'normal' },
      { id: 'ic-goal', name: 'IceCrown', pos: [0, 12.1, -18], size: [4, 0.6, 4], color: '#f59e0b', type: 'goal' }
    ]
  },
  {
    id: 'paintball-arena',
    name: 'Color Paintball Clash',
    description: 'Arena colorata rapida pentru dueluri Rivals cu obstacole si trambuline!',
    creator: 'RivalsTeam',
    gameMode: 'rivals',
    genre: 'Arena Shooter',
    themeColor: '#ec4899',
    skyColor: '#bae6fd',
    blocks: [
      { id: 'pa-floor', name: 'PaintFloor', pos: [0, -1, 0], size: [58, 2, 58], color: '#cbd5e1', type: 'normal' },
      { id: 'pa-sp1', name: 'SpawnPink', pos: [-20, 0.2, 0], size: [4, 0.4, 4], color: '#ec4899', type: 'spawn' },
      { id: 'pa-sp2', name: 'SpawnGreen', pos: [20, 0.2, 0], size: [4, 0.4, 4], color: '#22c55e', type: 'spawn' },
      { id: 'pa-b1', name: 'BunkerYellow', pos: [-8, 1.5, -8], size: [4, 3, 4], color: '#facc15', type: 'normal' },
      { id: 'pa-b2', name: 'BunkerBlue', pos: [8, 1.5, 8], size: [4, 3, 4], color: '#3b82f6', type: 'normal' },
      { id: 'pa-b3', name: 'BunkerRed', pos: [-8, 1.5, 8], size: [4, 3, 4], color: '#ef4444', type: 'normal' },
      { id: 'pa-b4', name: 'BunkerPurple', pos: [8, 1.5, -8], size: [4, 3, 4], color: '#a855f7', type: 'normal' },
      { id: 'pa-mid', name: 'CenterBounce', pos: [0, 0.4, 0], size: [4, 0.7, 4], color: '#facc15', type: 'bounce', bouncePower: 30 }
    ]
  },
  {
    id: 'horror-mansion',
    name: 'Spooky Maze Escape',
    description: 'Evadeaza din conacul bantuit trecand peste capcanele rosii spre acoperis!',
    creator: 'ShadowForge',
    gameMode: 'obby',
    genre: 'Parkour Obby',
    themeColor: '#7c3aed',
    skyColor: '#050814',
    blocks: [
      { id: 'hm-floor', name: 'MansionFloor', pos: [0, -1, 0], size: [54, 2, 54], color: '#1e1b4b', type: 'normal' },
      { id: 'hm-spawn', name: 'SpawnLocation', pos: [0, 0.2, 18], size: [4, 0.3, 4], color: '#38bdf8', type: 'spawn' },
      { id: 'hm-w1', name: 'HallWall1', pos: [-6, 2.5, 8], size: [20, 5, 1.5], color: '#312e81', type: 'normal' },
      { id: 'hm-w2', name: 'HallWall2', pos: [6, 2.5, -2], size: [20, 5, 1.5], color: '#312e81', type: 'normal' },
      { id: 'hm-trap', name: 'GhostTrap', pos: [0, 0.3, 3], size: [12, 0.5, 3], color: '#ef4444', type: 'hazard' },
      { id: 'hm-bounce', name: 'GhostBounce', pos: [8, 0.4, 18], size: [3.5, 0.7, 3.5], color: '#facc15', type: 'bounce' },
      { id: 'hm-goal', name: 'MansionExit', pos: [0, 0.4, -18], size: [5, 0.5, 5], color: '#f59e0b', type: 'goal' }
    ]
  }
];

const MAX_BOUNCE_POWER = 80;
const MAX_LEVELS = 10;

function clampNum(n, min, max) {
  return Math.max(min, Math.min(max, Math.round(n * 100) / 100));
}

function cloneBlock(b, idSuffix = '') {
  const copy = {
    ...b,
    id: idSuffix ? `${b.id}-${idSuffix}` : b.id,
    pos: [...b.pos],
    size: [...b.size]
  };
  return copy;
}

function buildLevelWorld(base, level) {
  if (!base) return null;
  const lvl = Math.max(1, Math.min(MAX_LEVELS, Math.floor(Number(level) || 1)));
  const baseId = base.baseWorldId || base.id;
  const nextWorldId = lvl < MAX_LEVELS ? `${baseId}-lv${lvl + 1}` : null;

  // Ensure even arena/social base worlds have an accessible Finish Crown for Level 1 progression
  const ensureGoalBlocks = (srcBlocks) => {
    const cloned = srcBlocks.map((b) => cloneBlock(b));
    if (!cloned.some((b) => b.type === 'goal')) {
      cloned.push(
        { id: `${baseId}-crown-pad`, name: 'CrownDeck', pos: [0, 6.4, -24], size: [6, 0.8, 6], color: base.themeColor || '#38bdf8', type: 'normal' },
        { id: `${baseId}-crown-goal`, name: 'FinishCrown', pos: [0, 7.2, -24], size: [4, 0.7, 4], color: '#f59e0b', type: 'goal' }
      );
    }
    return cloned;
  };

  if (lvl === 1) {
    return {
      ...base,
      id: baseId,
      baseWorldId: baseId,
      level: 1,
      maxLevel: MAX_LEVELS,
      nextWorldId,
      blocks: ensureGoalBlocks(base.blocks || [])
    };
  }

  const startBlocks = ensureGoalBlocks(base.blocks || []);
  const spawn = startBlocks.find((b) => b.type === 'spawn') || { pos: [0, 0.2, 0] };
  const origGoal = startBlocks.find((b) => b.type === 'goal');
  const dx = origGoal ? origGoal.pos[0] - spawn.pos[0] : 0;
  const dz = origGoal ? origGoal.pos[2] - spawn.pos[2] : -32;
  const dy = origGoal ? Math.max(0, origGoal.pos[1] - spawn.pos[1]) : 4;
  const horizDist = Math.hypot(dx, dz);

  const blocks = startBlocks
    .filter((b) => b.type !== 'goal')
    .map((b) => cloneBlock(b));

  const diffScaleXZ = Math.max(0.56, 1 - (lvl - 1) * 0.05);
  let finalGoalPos;

  if (horizDist >= 14) {
    // Course-style progression: chain (lvl - 1) longer, narrower, more hazardous segments along the same base design
    const courseParts = startBlocks.filter(
      (b) =>
        b.type !== 'spawn' &&
        b.type !== 'goal' &&
        !(b.size[0] >= 36 && b.size[2] >= 36) &&
        !(b.name && b.name.startsWith('WallOuter'))
    );
    const seedParts = courseParts.length > 0
      ? courseParts
      : [{ id: 'seg', name: 'Platform', pos: [spawn.pos[0], spawn.pos[1] + 1, spawn.pos[2] - 10], size: [5, 0.8, 5], color: base.themeColor || '#3b82f6', type: 'normal' }];

    // Stretch giant floor blocks cleanly if present so floor-based worlds support the extended course
    for (const b of blocks) {
      if (b.size[0] >= 36 && b.size[2] >= 36) {
        const stretchZ = Math.min(260, b.size[2] + Math.abs(dz) * (lvl - 1) * 0.6);
        const shiftZ = (dz / (Math.abs(dz) || 1)) * ((stretchZ - b.size[2]) / 2);
        b.size[2] = clampNum(stretchZ, 10, 260);
        b.pos[2] = clampNum(b.pos[2] + shiftZ, -440, 440);
      }
    }

    const segScale = Math.min(1, 320 / (Math.max(1, horizDist) * lvl));
    const stepX = dx * 0.88 * segScale;
    const stepY = dy * 0.55 * segScale;
    const stepZ = dz * 0.88 * segScale;

    for (let seg = 1; seg < lvl; seg += 1) {
      const sideSway = (seg % 2 === 0 ? 1 : -1) * Math.min(4.5, seg * 0.7);
      // Bridge connector pad where the previous goal sat so every segment connects smoothly
      blocks.push({
        id: `${baseId}-lv${lvl}-bridge-${seg}`,
        name: `StageBridge_${seg + 1}`,
        pos: [
          clampNum(spawn.pos[0] + stepX * seg, -450, 450),
          clampNum(spawn.pos[1] + stepY * seg, -20, 380),
          clampNum(spawn.pos[2] + stepZ * seg, -450, 450)
        ],
        size: [clampNum(6 * diffScaleXZ, 2.6, 8), 0.9, clampNum(6 * diffScaleXZ, 2.6, 8)],
        color: base.themeColor || '#38bdf8',
        type: 'normal'
      });

      for (let i = 0; i < seedParts.length; i += 1) {
        const p = cloneBlock(seedParts[i], `lv${lvl}-s${seg}-${i}`);
        p.pos[0] = clampNum(p.pos[0] + stepX * seg + sideSway, -450, 450);
        p.pos[1] = clampNum(p.pos[1] + stepY * seg, -20, 380);
        p.pos[2] = clampNum(p.pos[2] + stepZ * seg, -450, 450);
        p.size[0] = clampNum(p.size[0] * diffScaleXZ, 1.5, 60);
        p.size[2] = clampNum(p.size[2] * diffScaleXZ, 1.5, 60);
        // Never turn a block right over spawn into a hazard
        if (Math.hypot(p.pos[0] - spawn.pos[0], p.pos[2] - spawn.pos[2]) > 7) {
          blocks.push(p);
        }
      }

      // Extra obstacle hazard strip between harder segments
      blocks.push({
        id: `${baseId}-lv${lvl}-haz-${seg}`,
        name: `ChallengeLaser_${seg}`,
        pos: [
          clampNum(spawn.pos[0] + stepX * (seg + 0.45) + sideSway, -450, 450),
          clampNum(spawn.pos[1] + stepY * (seg + 0.45) + 0.5, -20, 380),
          clampNum(spawn.pos[2] + stepZ * (seg + 0.45), -450, 450)
        ],
        size: [clampNum(Math.max(2.5, 4.5 - lvl * 0.2), 1.8, 6), 0.5, 1.4],
        color: '#ef4444',
        type: 'hazard'
      });
    }

    finalGoalPos = [
      clampNum(origGoal.pos[0] + stepX * (lvl - 1), -450, 450),
      clampNum(origGoal.pos[1] + stepY * (lvl - 1) + 0.5, -20, 390),
      clampNum(origGoal.pos[2] + stepZ * (lvl - 1), -450, 450)
    ];
  } else {
    // Arena / Social / Island worlds: keep entire base world and add a longer, harder elevated Gauntlet in -Z
    const stepsCount = 3 + lvl * 2;
    const gap = clampNum(6.5 + (lvl - 1) * 0.45, 6.5, 10.5);
    const padWidth = clampNum(5.2 - (lvl - 1) * 0.28, 2.3, 5.2);
    for (let i = 0; i < stepsCount; i += 1) {
      const px = clampNum((i % 2 === 0 ? 1 : -1) * Math.min(5, 1.6 + lvl * 0.35), -40, 40);
      const py = clampNum(4.5 + i * 1.4, 2, 360);
      const pz = clampNum(-26 - i * gap, -440, 440);
      const isBounceStep = i > 0 && i % 4 === 0;
      blocks.push({
        id: `${baseId}-lv${lvl}-step-${i}`,
        name: isBounceStep ? `LevelBounce_${i}` : `LevelDeck_${i}`,
        pos: [px, py, pz],
        size: [padWidth, 0.85, padWidth],
        color: isBounceStep ? '#facc15' : (base.themeColor || '#38bdf8'),
        type: isBounceStep ? 'bounce' : 'normal',
        ...(isBounceStep ? { bouncePower: MAX_BOUNCE_POWER } : {})
      });
      if (lvl >= 2 && i > 1 && i % 2 === 1) {
        blocks.push({
          id: `${baseId}-lv${lvl}-haz-${i}`,
          name: `LevelTrap_${i}`,
          pos: [px, py + 0.55, clampNum(pz + gap * 0.48, -440, 440)],
          size: [clampNum(padWidth * 0.9, 1.5, 5), 0.45, 1.2],
          color: '#ef4444',
          type: 'hazard'
        });
      }
    }
    const lastZ = clampNum(-26 - stepsCount * gap, -455, 455);
    const lastY = clampNum(4.5 + stepsCount * 1.4, 2, 380);
    blocks.push({
      id: `${baseId}-lv${lvl}-finish-deck`,
      name: 'FinishDeck',
      pos: [0, lastY, lastZ],
      size: [6, 1, 6],
      color: base.themeColor || '#38bdf8',
      type: 'normal'
    });
    finalGoalPos = [0, clampNum(lastY + 0.9, 2, 390), lastZ];
  }

  blocks.push({
    id: `${baseId}-lv${lvl}-goal`,
    name: `Level_${lvl}_Finish`,
    pos: finalGoalPos,
    size: origGoal ? [...origGoal.size] : [4.5, 0.7, 4.5],
    color: '#f59e0b',
    type: 'goal'
  });

  return {
    ...base,
    id: `${baseId}-lv${lvl}`,
    baseWorldId: baseId,
    level: lvl,
    maxLevel: MAX_LEVELS,
    nextWorldId,
    name: `${base.name} — Level ${lvl}`,
    description: `Nivelul ${lvl}/${MAX_LEVELS} — traseu mai lung si mai dificil bazat pe ${base.name}!`,
    blocks
  };
}

// Ensure every trampoline/bounce pad across all worlds launches at maximum power, keeping normal platforms walkable
for (const world of DEFAULT_WORLDS) {
  for (const block of world.blocks) {
    if (block.type === 'bounce') {
      block.bouncePower = MAX_BOUNCE_POWER;
    }
  }
}

class WorldStore {
  constructor(worldsDir) {
    this.worldsDir = worldsDir;
    this.worlds = new Map();
    this.levelCache = new Map();
    this.ensureDir();
    this.seedDefaults();
    this.loadAll();
  }

  ensureDir() {
    if (!fs.existsSync(this.worldsDir)) {
      fs.mkdirSync(this.worldsDir, { recursive: true });
    }
  }

  seedDefaults() {
    for (const w of DEFAULT_WORLDS) {
      const filePath = path.join(this.worldsDir, `${w.id}.json`);
      if (!fs.existsSync(filePath)) {
        fs.writeFileSync(filePath, JSON.stringify(w, null, 2), 'utf8');
      }
    }
  }

  loadAll() {
    this.worlds.clear();
    const files = fs.readdirSync(this.worldsDir).filter((f) => f.endsWith('.json'));
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(this.worldsDir, file), 'utf8');
        const data = JSON.parse(raw);
        if (data && data.id) {
          const def = DEFAULT_WORLDS.find((d) => d.id === data.id);
          if (!data.gameMode) data.gameMode = def ? def.gameMode : 'sandbox';
          if (!data.genre) data.genre = def ? def.genre : 'Studio Builder';
          if (!data.status) data.status = 'approved';
          this.worlds.set(data.id, data);
        }
      } catch (err) {
        console.error(`Failed to load world ${file}:`, err.message);
      }
    }
  }

  listSummaries(playerCounts = new Map(), includeAll = false) {
    return Array.from(this.worlds.values())
      .filter((w) => includeAll || (w.status || 'approved') === 'approved')
      .map((w) => ({
        id: w.id,
        baseWorldId: w.id,
        level: 1,
        maxLevel: MAX_LEVELS,
        nextWorldId: `${w.id}-lv2`,
        name: w.name,
        description: w.description || '',
        creator: w.creator || 'Creator',
        gameMode: w.gameMode || 'sandbox',
        genre: w.genre || 'Studio Builder',
        status: w.status || 'approved',
        themeColor: w.themeColor || '#3b82f6',
        skyColor: w.skyColor || '#87ceeb',
        previewBlocks: Array.isArray(w.blocks) ? w.blocks.slice(0, 14) : [],
        partCount: Array.isArray(w.blocks) ? w.blocks.length : 0,
        playerCount: playerCounts.get(w.id) || 0
      }));
  }

  setStatus(id, status) {
    const world = this.worlds.get(id);
    if (!world) return null;
    if (!['approved', 'pending', 'rejected'].includes(status)) return null;
    world.status = status;
    this.save(id);
    return world;
  }

  get(id) {
    const direct = this.worlds.get(id);
    if (direct) {
      return buildLevelWorld(direct, 1);
    }
    const m = /^([a-z0-9-]+)-lv(\d+)$/i.exec(String(id || ''));
    if (!m) return null;
    const baseId = m[1];
    const lvl = parseInt(m[2], 10);
    if (!Number.isFinite(lvl) || lvl < 2 || lvl > MAX_LEVELS) return null;
    const cacheKey = `${baseId}-lv${lvl}`;
    if (this.levelCache.has(cacheKey)) {
      return this.levelCache.get(cacheKey);
    }
    const base = this.worlds.get(baseId);
    if (!base) return null;
    const built = buildLevelWorld(base, lvl);
    this.levelCache.set(cacheKey, built);
    return built;
  }

  create({ name, description = '', creator = 'Player', themeColor = '#8b5cf6', gameMode = 'sandbox' }) {
    const slugBase = String(name || 'world')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'world';
    let id = slugBase;
    if (this.worlds.has(id)) {
      id = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
    }
    const modeGenres = {
      rivals: 'Arena Shooter',
      obby: 'Parkour Obby',
      speedrun: 'Parkour Obby',
      iq: 'Puzzle & IQ',
      social: 'Social & Coins',
      sandbox: 'Studio Builder'
    };
    const safeMode = modeGenres[gameMode] ? gameMode : 'sandbox';
    const world = {
      id,
      name: String(name || 'Lume Noua').slice(0, 48),
      description: String(description || 'Lume creata in NexaBlox Studio.').slice(0, 140),
      creator: String(creator || 'Player').slice(0, 32),
      gameMode: safeMode,
      genre: modeGenres[safeMode],
      status: 'approved',
      themeColor,
      skyColor: safeMode === 'rivals' ? '#0f172a' : '#93c5fd',
      blocks: [
        { id: 'base-' + id, name: 'Baseplate', pos: [0, -1, 0], size: [80, 2, 80], color: safeMode === 'rivals' ? '#1e293b' : '#4ade80', type: 'normal' },
        { id: 'spawn-' + id, name: 'SpawnLocation', pos: [0, 0.15, 0], size: [5, 0.3, 5], color: '#38bdf8', type: 'spawn' },
        { id: 'plat-' + id, name: 'StarterDeck', pos: [10, 1.5, -8], size: [6, 1, 6], color: '#64748b', type: 'normal' },
        { id: 'bounce-' + id, name: 'StarterBounce', pos: [-8, 0.4, -6], size: [3.5, 0.6, 3.5], color: '#facc15', type: 'bounce', bouncePower: MAX_BOUNCE_POWER },
        { id: 'tree-t-' + id, name: 'TreeTrunk', pos: [-12, 2.5, 10], size: [1.5, 5, 1.5], color: '#92400e', type: 'normal' },
        { id: 'tree-c-' + id, name: 'TreeCanopy', pos: [-12, 6, 10], size: [5, 3, 5], color: '#16a34a', type: 'normal' }
      ]
    };
    this.worlds.set(id, world);
    this.save(id);
    return world;
  }

  delete(id) {
    if (!this.worlds.has(id) || this.worlds.size <= 1) return false;
    this.worlds.delete(id);
    const filePath = path.join(this.worldsDir, `${id}.json`);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    return true;
  }

  save(id) {
    const world = this.worlds.get(id);
    if (!world) return false;
    const filePath = path.join(this.worldsDir, `${id}.json`);
    fs.writeFileSync(filePath, JSON.stringify(world, null, 2), 'utf8');
    return true;
  }
}

module.exports = { WorldStore, DEFAULT_WORLDS, buildLevelWorld };
