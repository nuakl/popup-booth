export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'sand' | 'grass' | 'bridge' | 'stone' | 'island';
  moving?: boolean;
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
}

export interface CollectibleDef {
  id: string;
  x: number;
  y: number;
  kind: 'mango' | 'pineapple' | 'coconut' | 'coin';
}

export interface EnemyDef {
  id: string;
  x: number;
  y: number;
  kind: 'crab' | 'bee' | 'monster';
  patrolMinX: number;
  patrolMaxX: number;
  baseY: number;
}

export interface SceneryPropDef {
  x: number;
  y: number;
  kind: 'palm' | 'bush' | 'waterfall' | 'cave' | 'cliff';
  width?: number;
  height?: number;
}

export interface CheckpointDef {
  x: number;
  y: number;
}

export interface LevelDefinition {
  id: number;
  nameId: string;
  nameEn: string;
  worldWidth: number;
  waterY: number;
  spawnX: number;
  spawnY: number;
  checkpointX: number;
  checkpointY: number;
  checkpoints: CheckpointDef[];
  goalX: number;
  goalY: number;
  platforms: PlatformDef[];
  collectibles: CollectibleDef[];
  enemies: EnemyDef[];
  scenery: SceneryPropDef[];
}

export const LEVELS: LevelDefinition[] = [
  {
    id: 1,
    nameId: 'Pulau 1 · Pantai Pasir Putih & Jembatan Kayu',
    nameEn: 'Island 1 · White Sand Beach & Wooden Bridge',
    worldWidth: 7800,
    waterY: 430,
    spawnX: 90,
    spawnY: 300,
    checkpointX: 2560,
    checkpointY: 330,
    checkpoints: [
      { x: 2560, y: 330 },
      { x: 5220, y: 320 },
    ],
    goalX: 7580,
    goalY: 300,
    platforms: [
      // Sector 1 (0 - 2600)
      { id: 'p1_1', x: 0, y: 380, width: 460, height: 140, kind: 'sand' },
      { id: 'p1_2', x: 520, y: 345, width: 150, height: 24, kind: 'bridge' },
      { id: 'p1_3', x: 730, y: 305, width: 140, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 40, moveSpeed: 1.4 },
      { id: 'p1_4', x: 930, y: 345, width: 220, height: 24, kind: 'bridge' },
      { id: 'p1_5', x: 1200, y: 340, width: 320, height: 180, kind: 'grass' },
      { id: 'p1_6', x: 1580, y: 285, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 55, moveSpeed: 1.5 },
      { id: 'p1_7', x: 1820, y: 240, width: 170, height: 24, kind: 'stone' },
      { id: 'p1_8', x: 2050, y: 305, width: 170, height: 24, kind: 'bridge' },
      { id: 'p1_9', x: 2280, y: 330, width: 360, height: 190, kind: 'sand' },
      // Sector 2 (2600 - 5200)
      { id: 'p1_10', x: 2710, y: 295, width: 160, height: 24, kind: 'bridge' },
      { id: 'p1_11', x: 2940, y: 245, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 42, moveSpeed: 1.5 },
      { id: 'p1_12', x: 3170, y: 280, width: 260, height: 240, kind: 'grass' },
      { id: 'p1_13', x: 3490, y: 235, width: 150, height: 24, kind: 'stone' },
      { id: 'p1_14', x: 3710, y: 275, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 50, moveSpeed: 1.6 },
      { id: 'p1_15', x: 3960, y: 325, width: 340, height: 195, kind: 'sand' },
      { id: 'p1_16', x: 4370, y: 280, width: 180, height: 24, kind: 'bridge' },
      { id: 'p1_17', x: 4620, y: 230, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 38, moveSpeed: 1.4 },
      { id: 'p1_18', x: 4850, y: 285, width: 170, height: 24, kind: 'bridge' },
      { id: 'p1_19', x: 5080, y: 320, width: 350, height: 200, kind: 'grass' },
      // Sector 3 (5200 - 7800)
      { id: 'p1_20', x: 5500, y: 275, width: 160, height: 24, kind: 'stone' },
      { id: 'p1_21', x: 5730, y: 225, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 55, moveSpeed: 1.7 },
      { id: 'p1_22', x: 5980, y: 270, width: 220, height: 24, kind: 'bridge' },
      { id: 'p1_23', x: 6270, y: 330, width: 320, height: 190, kind: 'sand' },
      { id: 'p1_24', x: 6660, y: 280, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 44, moveSpeed: 1.6 },
      { id: 'p1_25', x: 6880, y: 235, width: 170, height: 24, kind: 'stone' },
      { id: 'p1_26', x: 7120, y: 285, width: 180, height: 24, kind: 'bridge' },
      { id: 'p1_27', x: 7370, y: 300, width: 430, height: 220, kind: 'grass' },
    ],
    scenery: [
      { x: 70, y: 380, kind: 'palm' },
      { x: 340, y: 380, kind: 'bush' },
      { x: 400, y: 380, kind: 'palm' },
      { x: 1250, y: 340, kind: 'waterfall', width: 90, height: 170 },
      { x: 1440, y: 340, kind: 'palm' },
      { x: 1840, y: 240, kind: 'bush' },
      { x: 2340, y: 330, kind: 'cave', width: 110, height: 100 },
      { x: 2590, y: 330, kind: 'palm' },
      { x: 3230, y: 280, kind: 'waterfall', width: 95, height: 185 },
      { x: 3360, y: 280, kind: 'palm' },
      { x: 4040, y: 325, kind: 'palm' },
      { x: 4180, y: 325, kind: 'bush' },
      { x: 5140, y: 320, kind: 'cave', width: 115, height: 100 },
      { x: 5340, y: 320, kind: 'palm' },
      { x: 6340, y: 330, kind: 'palm' },
      { x: 6450, y: 330, kind: 'waterfall', width: 90, height: 175 },
      { x: 7440, y: 300, kind: 'bush' },
      { x: 7690, y: 300, kind: 'palm' },
    ],
    collectibles: [
      { id: 'c1_1', x: 210, y: 335, kind: 'coin' },
      { id: 'c1_2', x: 265, y: 335, kind: 'mango' },
      { id: 'c1_3', x: 590, y: 295, kind: 'coin' },
      { id: 'c1_4', x: 795, y: 230, kind: 'pineapple' },
      { id: 'c1_5', x: 1030, y: 295, kind: 'coin' },
      { id: 'c1_6', x: 1085, y: 295, kind: 'coconut' },
      { id: 'c1_7', x: 1370, y: 290, kind: 'mango' },
      { id: 'c1_8', x: 1650, y: 230, kind: 'coin' },
      { id: 'c1_9', x: 1895, y: 190, kind: 'pineapple' },
      { id: 'c1_10', x: 2130, y: 255, kind: 'coin' },
      { id: 'c1_11', x: 2420, y: 280, kind: 'mango' },
      { id: 'c1_12', x: 2790, y: 245, kind: 'coin' },
      { id: 'c1_13', x: 3020, y: 185, kind: 'pineapple' },
      { id: 'c1_14', x: 3290, y: 230, kind: 'coconut' },
      { id: 'c1_15', x: 3560, y: 185, kind: 'coin' },
      { id: 'c1_16', x: 3790, y: 220, kind: 'mango' },
      { id: 'c1_17', x: 4120, y: 275, kind: 'coin' },
      { id: 'c1_18', x: 4460, y: 230, kind: 'pineapple' },
      { id: 'c1_19', x: 4700, y: 170, kind: 'coin' },
      { id: 'c1_20', x: 4930, y: 235, kind: 'coconut' },
      { id: 'c1_21', x: 5160, y: 270, kind: 'mango' },
      { id: 'c1_22', x: 5580, y: 225, kind: 'coin' },
      { id: 'c1_23', x: 5800, y: 170, kind: 'pineapple' },
      { id: 'c1_24', x: 6090, y: 220, kind: 'coin' },
      { id: 'c1_25', x: 6410, y: 280, kind: 'mango' },
      { id: 'c1_26', x: 6735, y: 215, kind: 'coin' },
      { id: 'c1_27', x: 6965, y: 185, kind: 'coconut' },
      { id: 'c1_28', x: 7210, y: 235, kind: 'coin' },
      { id: 'c1_29', x: 7450, y: 250, kind: 'pineapple' },
    ],
    enemies: [
      { id: 'e1_1', x: 290, y: 354, kind: 'crab', patrolMinX: 180, patrolMaxX: 420, baseY: 354 },
      { id: 'e1_2', x: 1010, y: 260, kind: 'bee', patrolMinX: 930, patrolMaxX: 1140, baseY: 260 },
      { id: 'e1_3', x: 1380, y: 312, kind: 'monster', patrolMinX: 1230, patrolMaxX: 1490, baseY: 312 },
      { id: 'e1_4', x: 1880, y: 170, kind: 'bee', patrolMinX: 1780, patrolMaxX: 1990, baseY: 170 },
      { id: 'e1_5', x: 2420, y: 304, kind: 'crab', patrolMinX: 2310, patrolMaxX: 2520, baseY: 304 },
      { id: 'e1_6', x: 3290, y: 252, kind: 'monster', patrolMinX: 3190, patrolMaxX: 3400, baseY: 252 },
      { id: 'e1_7', x: 3560, y: 170, kind: 'bee', patrolMinX: 3470, patrolMaxX: 3660, baseY: 170 },
      { id: 'e1_8', x: 4120, y: 299, kind: 'crab', patrolMinX: 3990, patrolMaxX: 4270, baseY: 299 },
      { id: 'e1_9', x: 4700, y: 165, kind: 'bee', patrolMinX: 4590, patrolMaxX: 4800, baseY: 165 },
      { id: 'e1_10', x: 5250, y: 292, kind: 'monster', patrolMinX: 5110, patrolMaxX: 5400, baseY: 292 },
      { id: 'e1_11', x: 6080, y: 205, kind: 'bee', patrolMinX: 5980, patrolMaxX: 6190, baseY: 205 },
      { id: 'e1_12', x: 6420, y: 304, kind: 'crab', patrolMinX: 6290, patrolMaxX: 6560, baseY: 304 },
      { id: 'e1_13', x: 6960, y: 170, kind: 'bee', patrolMinX: 6860, patrolMaxX: 7070, baseY: 170 },
      { id: 'e1_14', x: 7460, y: 272, kind: 'monster', patrolMinX: 7390, patrolMaxX: 7530, baseY: 272 },
    ],
  },
  {
    id: 2,
    nameId: 'Pulau 2 · Air Terjun & Hutan Tropis',
    nameEn: 'Island 2 · Waterfall & Tropical Jungle',
    worldWidth: 8400,
    waterY: 435,
    spawnX: 80,
    spawnY: 300,
    checkpointX: 2800,
    checkpointY: 300,
    checkpoints: [
      { x: 2800, y: 300 },
      { x: 5620, y: 290 },
    ],
    goalX: 8180,
    goalY: 280,
    platforms: [
      // Sector 1 (0 - 2800)
      { id: 'p2_1', x: 0, y: 380, width: 390, height: 140, kind: 'grass' },
      { id: 'p2_2', x: 450, y: 325, width: 140, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 48, moveSpeed: 1.6 },
      { id: 'p2_3', x: 660, y: 270, width: 180, height: 24, kind: 'bridge' },
      { id: 'p2_4', x: 910, y: 330, width: 220, height: 190, kind: 'sand' },
      { id: 'p2_5', x: 1190, y: 280, width: 130, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 50, moveSpeed: 1.7 },
      { id: 'p2_6', x: 1380, y: 300, width: 300, height: 220, kind: 'grass' },
      { id: 'p2_7', x: 1750, y: 245, width: 150, height: 24, kind: 'stone' },
      { id: 'p2_8', x: 1970, y: 195, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 45, moveSpeed: 1.8 },
      { id: 'p2_9', x: 2190, y: 240, width: 190, height: 24, kind: 'bridge' },
      { id: 'p2_10', x: 2450, y: 300, width: 420, height: 220, kind: 'grass' },
      // Sector 2 (2800 - 5600)
      { id: 'p2_11', x: 2940, y: 255, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 55, moveSpeed: 1.7 },
      { id: 'p2_12', x: 3180, y: 215, width: 180, height: 24, kind: 'stone' },
      { id: 'p2_13', x: 3430, y: 270, width: 200, height: 24, kind: 'bridge' },
      { id: 'p2_14', x: 3700, y: 325, width: 310, height: 195, kind: 'sand' },
      { id: 'p2_15', x: 4080, y: 275, width: 140, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 46, moveSpeed: 1.8 },
      { id: 'p2_16', x: 4290, y: 220, width: 180, height: 24, kind: 'bridge' },
      { id: 'p2_17', x: 4540, y: 280, width: 290, height: 240, kind: 'grass' },
      { id: 'p2_18', x: 4900, y: 235, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 55, moveSpeed: 1.8 },
      { id: 'p2_19', x: 5130, y: 205, width: 180, height: 24, kind: 'stone' },
      { id: 'p2_20', x: 5380, y: 290, width: 360, height: 230, kind: 'grass' },
      // Sector 3 (5600 - 8400)
      { id: 'p2_21', x: 5810, y: 245, width: 160, height: 24, kind: 'bridge' },
      { id: 'p2_22', x: 6040, y: 195, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 48, moveSpeed: 1.9 },
      { id: 'p2_23', x: 6270, y: 255, width: 280, height: 265, kind: 'grass' },
      { id: 'p2_24', x: 6620, y: 210, width: 150, height: 24, kind: 'stone' },
      { id: 'p2_25', x: 6840, y: 265, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 55, moveSpeed: 1.8 },
      { id: 'p2_26', x: 7080, y: 315, width: 280, height: 205, kind: 'sand' },
      { id: 'p2_27', x: 7430, y: 265, width: 160, height: 24, kind: 'bridge' },
      { id: 'p2_28', x: 7660, y: 225, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 42, moveSpeed: 1.7 },
      { id: 'p2_29', x: 7890, y: 280, width: 510, height: 240, kind: 'grass' },
    ],
    scenery: [
      { x: 100, y: 380, kind: 'palm' },
      { x: 250, y: 380, kind: 'waterfall', width: 95, height: 185 },
      { x: 980, y: 330, kind: 'palm' },
      { x: 1450, y: 300, kind: 'bush' },
      { x: 1560, y: 300, kind: 'waterfall', width: 100, height: 195 },
      { x: 2540, y: 300, kind: 'palm' },
      { x: 2660, y: 300, kind: 'bush' },
      { x: 3780, y: 325, kind: 'palm' },
      { x: 4620, y: 280, kind: 'waterfall', width: 100, height: 190 },
      { x: 4760, y: 280, kind: 'palm' },
      { x: 5450, y: 290, kind: 'cave', width: 115, height: 100 },
      { x: 6340, y: 255, kind: 'waterfall', width: 95, height: 195 },
      { x: 6460, y: 255, kind: 'bush' },
      { x: 7160, y: 315, kind: 'palm' },
      { x: 7980, y: 280, kind: 'palm' },
      { x: 8080, y: 280, kind: 'bush' },
    ],
    collectibles: [
      { id: 'c2_1', x: 200, y: 330, kind: 'mango' },
      { id: 'c2_2', x: 520, y: 250, kind: 'coin' },
      { id: 'c2_3', x: 740, y: 220, kind: 'pineapple' },
      { id: 'c2_4', x: 1000, y: 280, kind: 'coconut' },
      { id: 'c2_5', x: 1250, y: 230, kind: 'coin' },
      { id: 'c2_6', x: 1510, y: 250, kind: 'mango' },
      { id: 'c2_7', x: 1810, y: 195, kind: 'coin' },
      { id: 'c2_8', x: 2030, y: 135, kind: 'pineapple' },
      { id: 'c2_9', x: 2280, y: 190, kind: 'coin' },
      { id: 'c2_10', x: 2600, y: 250, kind: 'mango' },
      { id: 'c2_11', x: 3020, y: 205, kind: 'coin' },
      { id: 'c2_12', x: 3270, y: 165, kind: 'pineapple' },
      { id: 'c2_13', x: 3530, y: 220, kind: 'coin' },
      { id: 'c2_14', x: 3850, y: 275, kind: 'coconut' },
      { id: 'c2_15', x: 4150, y: 215, kind: 'coin' },
      { id: 'c2_16', x: 4380, y: 170, kind: 'mango' },
      { id: 'c2_17', x: 4680, y: 230, kind: 'coin' },
      { id: 'c2_18', x: 4975, y: 185, kind: 'pineapple' },
      { id: 'c2_19', x: 5220, y: 155, kind: 'coin' },
      { id: 'c2_20', x: 5500, y: 240, kind: 'mango' },
      { id: 'c2_21', x: 5890, y: 195, kind: 'coin' },
      { id: 'c2_22', x: 6115, y: 135, kind: 'coconut' },
      { id: 'c2_23', x: 6410, y: 205, kind: 'coin' },
      { id: 'c2_24', x: 6695, y: 160, kind: 'mango' },
      { id: 'c2_25', x: 6920, y: 215, kind: 'coin' },
      { id: 'c2_26', x: 7220, y: 265, kind: 'pineapple' },
      { id: 'c2_27', x: 7510, y: 215, kind: 'coin' },
      { id: 'c2_28', x: 7735, y: 165, kind: 'mango' },
      { id: 'c2_29', x: 8030, y: 230, kind: 'coin' },
    ],
    enemies: [
      { id: 'e2_1', x: 240, y: 352, kind: 'monster', patrolMinX: 140, patrolMaxX: 350, baseY: 352 },
      { id: 'e2_2', x: 740, y: 205, kind: 'bee', patrolMinX: 660, patrolMaxX: 840, baseY: 205 },
      { id: 'e2_3', x: 1010, y: 304, kind: 'crab', patrolMinX: 920, patrolMaxX: 1100, baseY: 304 },
      { id: 'e2_4', x: 1520, y: 272, kind: 'monster', patrolMinX: 1410, patrolMaxX: 1640, baseY: 272 },
      { id: 'e2_5', x: 2030, y: 135, kind: 'bee', patrolMinX: 1920, patrolMaxX: 2150, baseY: 135 },
      { id: 'e2_6', x: 2630, y: 274, kind: 'crab', patrolMinX: 2490, patrolMaxX: 2750, baseY: 274 },
      { id: 'e2_7', x: 3270, y: 155, kind: 'bee', patrolMinX: 3170, patrolMaxX: 3360, baseY: 155 },
      { id: 'e2_8', x: 3850, y: 299, kind: 'crab', patrolMinX: 3720, patrolMaxX: 3980, baseY: 299 },
      { id: 'e2_9', x: 4380, y: 160, kind: 'bee', patrolMinX: 4280, patrolMaxX: 4470, baseY: 160 },
      { id: 'e2_10', x: 4680, y: 252, kind: 'monster', patrolMinX: 4560, patrolMaxX: 4800, baseY: 252 },
      { id: 'e2_11', x: 5220, y: 145, kind: 'bee', patrolMinX: 5120, patrolMaxX: 5310, baseY: 145 },
      { id: 'e2_12', x: 5520, y: 262, kind: 'monster', patrolMinX: 5400, patrolMaxX: 5580, baseY: 262 },
      { id: 'e2_13', x: 6410, y: 227, kind: 'monster', patrolMinX: 6290, patrolMaxX: 6520, baseY: 227 },
      { id: 'e2_14', x: 6690, y: 150, kind: 'bee', patrolMinX: 6600, patrolMaxX: 6780, baseY: 150 },
      { id: 'e2_15', x: 7220, y: 289, kind: 'crab', patrolMinX: 7100, patrolMaxX: 7340, baseY: 289 },
      { id: 'e2_16', x: 8030, y: 254, kind: 'crab', patrolMinX: 7910, patrolMaxX: 8130, baseY: 254 },
    ],
  },
  {
    id: 3,
    nameId: 'Pulau 3 · Gua Karang & Mercusuar iSTTS',
    nameEn: 'Island 3 · Coral Cave & iSTTS Lighthouse',
    worldWidth: 9000,
    waterY: 435,
    spawnX: 80,
    spawnY: 300,
    checkpointX: 3000,
    checkpointY: 280,
    checkpoints: [
      { x: 3000, y: 280 },
      { x: 6040, y: 270 },
    ],
    goalX: 8780,
    goalY: 260,
    platforms: [
      // Sector 1 (0 - 3000)
      { id: 'p3_1', x: 0, y: 375, width: 350, height: 150, kind: 'stone' },
      { id: 'p3_2', x: 420, y: 325, width: 150, height: 24, kind: 'bridge', moving: true, moveAxis: 'x', moveRange: 50, moveSpeed: 1.7 },
      { id: 'p3_3', x: 660, y: 265, width: 170, height: 24, kind: 'stone' },
      { id: 'p3_4', x: 900, y: 215, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 50, moveSpeed: 1.9 },
      { id: 'p3_5', x: 1130, y: 280, width: 220, height: 24, kind: 'bridge' },
      { id: 'p3_6', x: 1420, y: 280, width: 290, height: 240, kind: 'grass' },
      { id: 'p3_7', x: 1780, y: 220, width: 140, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 60, moveSpeed: 2.0 },
      { id: 'p3_8', x: 2020, y: 170, width: 160, height: 24, kind: 'stone' },
      { id: 'p3_9', x: 2250, y: 230, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 45, moveSpeed: 1.9 },
      { id: 'p3_10', x: 2480, y: 280, width: 580, height: 240, kind: 'grass' },
      // Sector 2 (3000 - 6000)
      { id: 'p3_11', x: 3130, y: 235, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 55, moveSpeed: 1.9 },
      { id: 'p3_12', x: 3380, y: 195, width: 170, height: 24, kind: 'stone' },
      { id: 'p3_13', x: 3630, y: 250, width: 200, height: 24, kind: 'bridge' },
      { id: 'p3_14', x: 3900, y: 300, width: 320, height: 220, kind: 'sand' },
      { id: 'p3_15', x: 4290, y: 245, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 50, moveSpeed: 2.0 },
      { id: 'p3_16', x: 4520, y: 195, width: 170, height: 24, kind: 'stone' },
      { id: 'p3_17', x: 4770, y: 255, width: 300, height: 265, kind: 'grass' },
      { id: 'p3_18', x: 5140, y: 210, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 60, moveSpeed: 2.0 },
      { id: 'p3_19', x: 5380, y: 255, width: 190, height: 24, kind: 'bridge' },
      { id: 'p3_20', x: 5640, y: 270, width: 470, height: 250, kind: 'stone' },
      // Sector 3 (6000 - 9000)
      { id: 'p3_21', x: 6180, y: 225, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 48, moveSpeed: 2.0 },
      { id: 'p3_22', x: 6420, y: 185, width: 170, height: 24, kind: 'stone' },
      { id: 'p3_23', x: 6670, y: 240, width: 190, height: 24, kind: 'bridge' },
      { id: 'p3_24', x: 6930, y: 285, width: 310, height: 235, kind: 'grass' },
      { id: 'p3_25', x: 7310, y: 230, width: 150, height: 24, kind: 'island', moving: true, moveAxis: 'x', moveRange: 60, moveSpeed: 2.0 },
      { id: 'p3_26', x: 7550, y: 185, width: 170, height: 24, kind: 'stone' },
      { id: 'p3_27', x: 7800, y: 235, width: 160, height: 24, kind: 'island', moving: true, moveAxis: 'y', moveRange: 46, moveSpeed: 1.9 },
      { id: 'p3_28', x: 8040, y: 270, width: 200, height: 24, kind: 'bridge' },
      { id: 'p3_29', x: 8310, y: 260, width: 690, height: 260, kind: 'grass' },
    ],
    scenery: [
      { x: 120, y: 375, kind: 'cave', width: 120, height: 105 },
      { x: 710, y: 265, kind: 'bush' },
      { x: 1510, y: 280, kind: 'waterfall', width: 105, height: 200 },
      { x: 1640, y: 280, kind: 'palm' },
      { x: 2570, y: 280, kind: 'palm' },
      { x: 2720, y: 280, kind: 'bush' },
      { x: 3980, y: 300, kind: 'palm' },
      { x: 4860, y: 255, kind: 'waterfall', width: 105, height: 195 },
      { x: 4990, y: 255, kind: 'palm' },
      { x: 5720, y: 270, kind: 'cave', width: 120, height: 105 },
      { x: 7010, y: 285, kind: 'waterfall', width: 100, height: 195 },
      { x: 7140, y: 285, kind: 'palm' },
      { x: 8410, y: 260, kind: 'palm' },
      { x: 8580, y: 260, kind: 'bush' },
      { x: 8880, y: 260, kind: 'palm' },
    ],
    collectibles: [
      { id: 'c3_1', x: 230, y: 325, kind: 'coin' },
      { id: 'c3_2', x: 495, y: 270, kind: 'mango' },
      { id: 'c3_3', x: 740, y: 215, kind: 'coin' },
      { id: 'c3_4', x: 970, y: 150, kind: 'pineapple' },
      { id: 'c3_5', x: 1230, y: 230, kind: 'coconut' },
      { id: 'c3_6', x: 1550, y: 230, kind: 'coin' },
      { id: 'c3_7', x: 1850, y: 165, kind: 'mango' },
      { id: 'c3_8', x: 2090, y: 120, kind: 'coin' },
      { id: 'c3_9', x: 2320, y: 170, kind: 'pineapple' },
      { id: 'c3_10', x: 2680, y: 230, kind: 'coin' },
      { id: 'c3_11', x: 2850, y: 230, kind: 'mango' },
      { id: 'c3_12', x: 3210, y: 185, kind: 'coin' },
      { id: 'c3_13', x: 3465, y: 145, kind: 'pineapple' },
      { id: 'c3_14', x: 3730, y: 200, kind: 'coin' },
      { id: 'c3_15', x: 4050, y: 250, kind: 'coconut' },
      { id: 'c3_16', x: 4365, y: 185, kind: 'coin' },
      { id: 'c3_17', x: 4605, y: 145, kind: 'mango' },
      { id: 'c3_18', x: 4910, y: 205, kind: 'coin' },
      { id: 'c3_19', x: 5215, y: 160, kind: 'pineapple' },
      { id: 'c3_20', x: 5475, y: 205, kind: 'coin' },
      { id: 'c3_21', x: 5830, y: 220, kind: 'mango' },
      { id: 'c3_22', x: 6260, y: 165, kind: 'coin' },
      { id: 'c3_23', x: 6505, y: 135, kind: 'coconut' },
      { id: 'c3_24', x: 6765, y: 190, kind: 'coin' },
      { id: 'c3_25', x: 7075, y: 235, kind: 'mango' },
      { id: 'c3_26', x: 7385, y: 180, kind: 'coin' },
      { id: 'c3_27', x: 7635, y: 135, kind: 'pineapple' },
      { id: 'c3_28', x: 7880, y: 175, kind: 'coin' },
      { id: 'c3_29', x: 8140, y: 220, kind: 'mango' },
      { id: 'c3_30', x: 8510, y: 210, kind: 'coin' },
      { id: 'c3_31', x: 8620, y: 210, kind: 'pineapple' },
    ],
    enemies: [
      { id: 'e3_1', x: 250, y: 349, kind: 'crab', patrolMinX: 130, patrolMaxX: 330, baseY: 349 },
      { id: 'e3_2', x: 740, y: 237, kind: 'monster', patrolMinX: 670, patrolMaxX: 810, baseY: 237 },
      { id: 'e3_3', x: 1220, y: 215, kind: 'bee', patrolMinX: 1130, patrolMaxX: 1340, baseY: 215 },
      { id: 'e3_4', x: 1560, y: 252, kind: 'monster', patrolMinX: 1440, patrolMaxX: 1680, baseY: 252 },
      { id: 'e3_5', x: 2090, y: 115, kind: 'bee', patrolMinX: 1990, patrolMaxX: 2210, baseY: 115 },
      { id: 'e3_6', x: 2680, y: 254, kind: 'crab', patrolMinX: 2520, patrolMaxX: 2920, baseY: 254 },
      { id: 'e3_7', x: 3465, y: 135, kind: 'bee', patrolMinX: 3370, patrolMaxX: 3560, baseY: 135 },
      { id: 'e3_8', x: 4050, y: 274, kind: 'crab', patrolMinX: 3920, patrolMaxX: 4190, baseY: 274 },
      { id: 'e3_9', x: 4605, y: 135, kind: 'bee', patrolMinX: 4510, patrolMaxX: 4695, baseY: 135 },
      { id: 'e3_10', x: 4920, y: 227, kind: 'monster', patrolMinX: 4790, patrolMaxX: 5040, baseY: 227 },
      { id: 'e3_11', x: 5475, y: 195, kind: 'bee', patrolMinX: 5380, patrolMaxX: 5570, baseY: 195 },
      { id: 'e3_12', x: 5830, y: 242, kind: 'monster', patrolMinX: 5670, patrolMaxX: 5980, baseY: 242 },
      { id: 'e3_13', x: 6505, y: 125, kind: 'bee', patrolMinX: 6410, patrolMaxX: 6595, baseY: 125 },
      { id: 'e3_14', x: 7075, y: 257, kind: 'monster', patrolMinX: 6950, patrolMaxX: 7210, baseY: 257 },
      { id: 'e3_15', x: 7635, y: 125, kind: 'bee', patrolMinX: 7540, patrolMaxX: 7725, baseY: 125 },
      { id: 'e3_16', x: 8480, y: 234, kind: 'crab', patrolMinX: 8340, patrolMaxX: 8690, baseY: 234 },
    ],
  },
];
