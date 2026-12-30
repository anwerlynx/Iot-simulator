import type { ImageKey } from '../data/images';

export type EnvId = 'farm' | 'home' | 'factory' | 'traffic' | 'street';

export type InteractionMode = 'camera' | 'arrange' | 'connect';

export type RadioType = 'none' | 'wifi' | 'zigbee' | 'ble' | 'nfc' | 'cellular' | 'ethernet';

export type PowerMode = 'always_on' | 'duty_cycle' | 'sleep';

export type MountZone =
  | 'soil'
  | 'pole_box'
  | 'high_wall'
  | 'water_line'
  | 'roof_sun'
  | 'indoor'
  | 'machine'
  | 'road'
  | 'any';

export type ComponentKind =
  | 'soil_sensor'
  | 'temp_sensor'
  | 'motion_sensor'
  | 'light_sensor'
  | 'vibration_sensor'
  | 'vehicle_sensor'
  | 'esp32'
  | 'arduino'
  | 'raspberry_pi'
  | 'zigbee_router'
  | 'zigbee_end'
  | 'gateway'
  | 'camera'
  | 'valve'
  | 'smart_bulb'
  | 'thermostat'
  | 'relay'
  | 'pump'
  | 'solar_panel'
  | 'battery'
  | 'cloud'
  | 'phone'
  | 'intruder'
  | 'cell_tower'
  | 'street_pole';

export interface InternalWire {
  id: string;
  label: string;
  protocol: 'UART' | 'I2C' | 'SPI' | 'POWER' | 'ADC' | 'GPIO';
  fromPart: string;
  toPart: string;
  color: string;
  arExplain: string;
  enTerm: string;
}

export interface InternalPart {
  id: string;
  nameAr: string;
  enTerm: string;
  arDesc: string;
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
}

export interface CatalogItem {
  kind: ComponentKind;
  arName: string;
  enTerm: string;
  oneLineAr: string;
  category: 'sensor' | 'controller' | 'network' | 'actuator' | 'power' | 'cloud' | 'security';
  imageKey: ImageKey;
  mountZone: MountZone;
  mountRuleAr: string;
  defaultRadio: RadioType;
  supportedRadios: RadioType[];
  rangeUnits: number; // 0 if wired/none
  realWorldRange: string;
  voltageV: number;
  currentMa: number;
  sleepCurrentMa?: number;
  batteryCapacityMah?: number;
  powerSourceDescAr: string;
  canRelayMesh: boolean;
  isSensor: boolean;
  isController: boolean;
  isActuator: boolean;
  isPowerSource: boolean;
  isGateway?: boolean;
  isCloud?: boolean;
  isPhone?: boolean;
  isIntruder?: boolean;
  isEndpointOnly?: boolean;
  internalParts: InternalPart[];
  internalWires: InternalWire[];
}

export interface SimNode {
  id: string;
  kind: ComponentKind;
  x: number;
  y: number;
  z: number;
  label: string;
  radio: RadioType;
  powerMode: PowerMode;
  intervalSec: number;
  threshold: number;
  batteryPct: number;
  isFailed: boolean;
  // Gateway / storage settings
  authEnabled: boolean;
  accessAllowlist: boolean;
  blockedIds: string[];
  bufferSize: number;
  bufferedReadings: number;
  lostReadings: number;
  resendSpeed: number; // readings per tick
  // Live telemetry
  readingValue: number;
  actuatorOn: boolean;
  charging: boolean;
  hasPower: boolean;
  isCovered: boolean;
}

export type LinkType =
  | 'wired_adc'
  | 'wired_gpio'
  | 'wired_uart'
  | 'wired_i2c'
  | 'wired_spi'
  | 'wired_power'
  | 'zigbee'
  | 'wifi'
  | 'ble'
  | 'nfc'
  | 'cellular'
  | 'ethernet'
  | 'internet';

export interface SimLink {
  id: string;
  fromId: string;
  toId: string;
  linkType: LinkType;
  label: string;
  active: boolean;
  outOfRange: boolean;
  blocked: boolean;
}

export type JourneyStageId =
  | 'sensor'
  | 'controller'
  | 'wireless'
  | 'gateway'
  | 'cloud'
  | 'phone'
  | 'actuator';

export interface JourneyStage {
  id: JourneyStageId;
  arLabel: string;
  enTerm: string;
  reached: boolean;
}

export interface JourneyResult {
  stages: JourneyStage[];
  furthestStage: JourneyStageId | 'none';
  stopReasonAr: string;
  completeEndToEnd: boolean;
  activePaths: string[][];
  connectedSensorIds: string[];
  connectedActuatorIds: string[];
}

export interface ConceptCard {
  id: string;
  enTerm: string;
  arTitle: string;
  arSubtitle: string;
  arBody: string;
  chapterRef: string;
  imageKey: ImageKey;
  isSimplification?: boolean;
  simplificationNoteAr?: string;
}

export interface MissionDef {
  id: string;
  titleAr: string;
  enTerm: string;
  points: number;
  goalAr: string;
  stepsAr: string[];
  check: (ctx: {
    nodes: SimNode[];
    links: SimLink[];
    journey: JourneyResult;
    internetCut: boolean;
    hadOutage: boolean;
  }) => boolean;
}

export interface EnvDef {
  id: EnvId;
  arName: string;
  enTerm: string;
  accentHex: string;
  groundColor: string;
  skyTop: string;
  descAr: string;
  starterNodes: SimNode[];
  starterLinks: SimLink[];
  missions: MissionDef[];
}

export interface LogEntry {
  id: string;
  time: string;
  type: 'info' | 'success' | 'error' | 'warning';
  textAr: string;
  enTag?: string;
}
