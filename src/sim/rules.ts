import { CATALOG } from '../data/catalog';
import type {
  ComponentKind,
  EnvId,
  JourneyResult,
  JourneyStage,
  JourneyStageId,
  LinkType,
  RadioType,
  SimLink,
  SimNode,
} from '../types/sim';

export const RADIO_RANGE: Record<RadioType, number> = {
  none: 0,
  nfc: 4.0,
  ble: 9.5,
  zigbee: 16.5,
  wifi: 21.0,
  cellular: 45.0,
  ethernet: 999,
};

export function distance2D(a: { x: number; z: number }, b: { x: number; z: number }): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

// Farm planting bed bounds (6 beds arranged in 2x3 grid)
export const FARM_BEDS = [
  { id: 1, x: -7, z: -4, w: 4.2, d: 3.2 },
  { id: 2, x: 0, z: -4, w: 4.2, d: 3.2 },
  { id: 3, x: 7, z: -4, w: 4.2, d: 3.2 },
  { id: 4, x: -7, z: 3, w: 4.2, d: 3.2 },
  { id: 5, x: 0, z: 3, w: 4.2, d: 3.2 },
  { id: 6, x: 7, z: 3, w: 4.2, d: 3.2 },
];

export function isInsideFarmBed(x: number, z: number): boolean {
  return FARM_BEDS.some(
    (b) => Math.abs(x - b.x) <= b.w / 2 + 0.3 && Math.abs(z - b.z) <= b.d / 2 + 0.3
  );
}

export interface PlacementResult {
  ok: boolean;
  errorAr?: string;
  snapY?: number;
}

export function validatePlacement(
  kind: ComponentKind,
  x: number,
  z: number,
  envId: EnvId,
  existingNodes: SimNode[] = []
): PlacementResult {
  const item = CATALOG[kind];

  if (item.isGateway && existingNodes.some((n) => CATALOG[n.kind].isGateway)) {
    return {
      ok: false,
      errorAr: 'شبكة ZigBee فيها منسّق واحد فقط (Coordinator / Gateway)! مينفعش تحط بوابتين في نفس الشبكة.',
    };
  }

  if (envId === 'farm') {
    const inBed = isInsideFarmBed(x, z);
    // Farmer's house is around x: -13.. -9, z: -13..-8
    const inHouse = x < -9.5 && z < -8.5;

    if (kind === 'soil_sensor') {
      if (inHouse) {
        return {
          ok: false,
          errorAr: 'حساس التربة مكانه في التربة (الأحواض الزراعية)، مش جوه بيت المزارع!',
        };
      }
      return { ok: true, snapY: 0 };
    }

    if (item.isController || kind === 'battery') {
      if (inBed) {
        return {
          ok: false,
          errorAr:
            'ما ينفعش تحط البوردة أو البطارية جوّه التربة! الميه والرطوبة هتبوظها. حطها في علبة محمية جنب الحوض أو على عمود.',
        };
      }
      return { ok: true, snapY: 0 };
    }

    if (kind === 'gateway') {
      if (inBed) {
        return {
          ok: false,
          errorAr: 'البوابة (Gateway) مكانها عالي جنب البيت أو المبنى، مش في طين التربة!',
        };
      }
      return { ok: true, snapY: 0 };
    }

    if (kind === 'solar_panel') {
      if (inBed) {
        return {
          ok: false,
          errorAr: 'اللوح الشمسي يتحط جنب العلبة أو فوق السقف باصص للشمس، مش وسط النباتات في التربة.',
        };
      }
      return { ok: true, snapY: 0 };
    }
  }

  return { ok: true, snapY: 0 };
}

export interface ConnectionValidation {
  ok: boolean;
  linkType?: LinkType;
  label?: string;
  errorAr?: string;
  spark?: boolean;
  conceptId?: string;
}

export function validateConnection(a: SimNode, b: SimNode): ConnectionValidation {
  if (a.id === b.id) {
    return { ok: false, errorAr: 'ما ينفعش توصّل القطعة بنفسها!' };
  }

  const catA = CATALOG[a.kind];
  const catB = CATALOG[b.kind];

  // 1. Power connections
  if (catA.isPowerSource || catB.isPowerSource) {
    const pwr = catA.isPowerSource ? a : b;
    const other = catA.isPowerSource ? b : a;
    const otherCat = CATALOG[other.kind];

    if (otherCat.isCloud || otherCat.isPhone) {
      return {
        ok: false,
        spark: true,
        errorAr: 'شرار! السحابة والموبايل مش بيتغذوا من بطارية أو لوح شمسي المزرعة.',
      };
    }

    // Solar -> Battery is explicitly valid & encouraged!
    if (pwr.kind === 'solar_panel' && other.kind === 'battery') {
      return {
        ok: true,
        linkType: 'wired_power',
        label: 'شحن شمسي (Charge Controller)',
        conceptId: 'solar_battery_power',
      };
    }

    if (pwr.kind === 'solar_panel' && other.kind === 'solar_panel') {
      return {
        ok: true,
        linkType: 'wired_power',
        label: 'توصيل ألواح',
      };
    }

    return {
      ok: true,
      linkType: 'wired_power',
      label: pwr.kind === 'solar_panel' ? 'تغذية شمسية DC' : 'تغذية بطارية DC',
      conceptId: pwr.kind === 'solar_panel' ? 'solar_battery_power' : undefined,
    };
  }

  // 2. Sensor alone cannot talk to Gateway / Cloud / Phone / Router / Tower
  if (catA.isSensor && !catA.isController && (catB.isGateway || catB.isCloud || catB.isPhone || b.kind === 'zigbee_router' || b.kind === 'zigbee_end')) {
    return {
      ok: false,
      spark: true,
      conceptId: 'sensor_needs_board',
      errorAr:
        'شرار! الحساس لوحده مفيهوش راديو ومبيتكلمش مع الشبكة. الحساس لازم يتوصل ببوردة (ESP32 أو Arduino) الأول عشان تحوله لعقدة (Node)!',
    };
  }
  if (catB.isSensor && !catB.isController && (catA.isGateway || catA.isCloud || catA.isPhone || a.kind === 'zigbee_router' || a.kind === 'zigbee_end')) {
    return {
      ok: false,
      spark: true,
      conceptId: 'sensor_needs_board',
      errorAr:
        'شرار! الحساس لوحده مفيهوش راديو ومبيتكلمش مع الشبكة. الحساس لازم يتوصل ببوردة (ESP32 أو Arduino) الأول عشان تحوله لعقدة (Node)!',
    };
  }

  // 3. Sensor to Sensor
  if (catA.isSensor && !catA.isController && catB.isSensor && !catB.isController) {
    return {
      ok: false,
      spark: true,
      conceptId: 'sensor_needs_board',
      errorAr: 'شرار! الحساسين مبيفهموش بعض لوحدهم — وصّل كل حساس ببوردة ميكروكنترولر.',
    };
  }

  // 4. Sensor <-> Controller (Wired ADC / I2C / SPI / GPIO)
  if ((catA.isSensor && !catA.isController && catB.isController) || (catB.isSensor && !catB.isController && catA.isController)) {
    const sensor = catA.isSensor ? a : b;
    const isAnalog = sensor.kind === 'soil_sensor' || sensor.kind === 'light_sensor';
    const isSpi = sensor.kind === 'vibration_sensor';
    const isI2c = sensor.kind === 'temp_sensor';
    const linkType: LinkType = isAnalog ? 'wired_adc' : isSpi ? 'wired_spi' : isI2c ? 'wired_i2c' : 'wired_gpio';
    const label = isAnalog ? 'سلك ADC' : isSpi ? 'ناقل SPI' : isI2c ? 'ناقل I2C' : 'طرف GPIO';
    return {
      ok: true,
      linkType,
      label,
      conceptId: isAnalog ? 'adc_conversion' : 'internal_buses',
    };
  }

  // 5. Actuator (valve, relay, pump) <-> Controller / Gateway
  if ((catA.isActuator && !catA.isController && catA.defaultRadio === 'none') || (catB.isActuator && !catB.isController && catB.defaultRadio === 'none')) {
    const other = (catA.isActuator && !catA.isController && catA.defaultRadio === 'none') ? b : a;
    const otherCat = CATALOG[other.kind];
    if (otherCat.isCloud || otherCat.isPhone) {
      return {
        ok: false,
        spark: true,
        errorAr: 'شرار! المحبس أو الطلمبة مفيهمش Wi-Fi ومبيتكلموش مع السحابة مباشرة. وصّلهم ببوردة أو ريلاي أو بوابة!',
      };
    }
    if (otherCat.isController || otherCat.isGateway || otherCat.isActuator) {
      return {
        ok: true,
        linkType: 'wired_gpio',
        label: 'تحكم GPIO / Relay',
      };
    }
  }

  // 6. Camera is an endpoint (Wi-Fi / Ethernet only, no ZigBee mesh)
  if (a.kind === 'camera' || b.kind === 'camera') {
    const other = a.kind === 'camera' ? b : a;
    const cam = a.kind === 'camera' ? a : b;
    if (other.kind === 'zigbee_router' || other.kind === 'zigbee_end' || other.radio === 'zigbee' && !CATALOG[other.kind].isGateway) {
      return {
        ok: false,
        spark: true,
        conceptId: 'camera_endpoint',
        errorAr:
          'شرار! الكاميرا طرفية (Endpoint) بتبعت فيديو تقيل عبر Wi-Fi أو Ethernet ومبتعملش شبكة ZigBee Mesh. وصّلها بالبوابة مباشرة!',
      };
    }
    if (CATALOG[other.kind].isGateway || CATALOG[other.kind].isCloud) {
      const dist = distance2D(cam, other);
      const maxR = RADIO_RANGE[cam.radio];
      if (cam.radio !== 'ethernet' && dist > maxR) {
        return {
          ok: false,
          spark: true,
          conceptId: 'range_tradeoff',
          errorAr: `شرار! الكاميرا بعيدة عن البوابة ومش واصلة لمدى الـ ${cam.radio.toUpperCase()}. قرّبها أو استخدم Ethernet.`,
        };
      }
      return {
        ok: true,
        linkType: cam.radio === 'ethernet' ? 'ethernet' : 'wifi',
        label: cam.radio === 'ethernet' ? 'Ethernet (فيديو)' : 'Wi-Fi (فيديو)',
        conceptId: 'camera_endpoint',
      };
    }
  }

  // 7. Cloud <-> Phone / Gateway
  if (catA.isCloud || catB.isCloud) {
    const other = catA.isCloud ? b : a;
    const otherCat = CATALOG[other.kind];
    if (otherCat.isPhone) {
      return {
        ok: true,
        linkType: 'internet',
        label: 'MQTT Subscribe (JSON)',
        conceptId: 'mqtt_json',
      };
    }
    if (otherCat.isGateway || other.kind === 'cell_tower' || other.kind === 'raspberry_pi') {
      return {
        ok: true,
        linkType: 'internet',
        label: 'MQTT Publish (JSON)',
        conceptId: 'mqtt_json',
      };
    }
    // Controller directly to Cloud?
    if (other.radio === 'zigbee' || other.radio === 'ble' || other.radio === 'nfc') {
      return {
        ok: false,
        spark: true,
        conceptId: 'protocol_translation',
        errorAr: `شرار! البوردة شغالة بـ ${other.radio.toUpperCase()} وده مش بيتوصل بالإنترنت مباشرة. لازم تعدي على البوابة (Gateway) الأول عشان تترجم البروتوكول!`,
      };
    }
    if (other.radio === 'wifi' || other.radio === 'cellular' || other.radio === 'ethernet') {
      return {
        ok: true,
        linkType: 'internet',
        label: `${other.radio.toUpperCase()} → Cloud`,
        conceptId: 'mqtt_json',
      };
    }
  }

  // 8. Phone <-> Gateway / Cloud
  if (catA.isPhone || catB.isPhone) {
    const other = catA.isPhone ? b : a;
    const otherCat = CATALOG[other.kind];
    if (otherCat.isGateway) {
      return {
        ok: true,
        linkType: 'wifi',
        label: 'تحكم محلي Wi-Fi',
      };
    }
    return {
      ok: false,
      spark: true,
      errorAr: 'شرار! الموبايل بيتصل بالسحابة (Cloud) أو البوابة، مش بالحساسات أو البوردات مباشرة (إلا عبر BLE/Wi-Fi).',
    };
  }

  // 9. Wireless connections between Controllers / Routers / Gateways / Intruders
  // Check End Device trying to relay
  if (a.kind === 'zigbee_end' && b.kind === 'zigbee_end') {
    return {
      ok: false,
      spark: true,
      conceptId: 'zigbee_mesh',
      errorAr:
        'شرار! عقدتين End Device مبيكلموش بعض ومبينقلوش لحد! الـ End Device بينام لتوفير البطارية ولازم يتصل بـ ZigBee Router أو البوابة.',
    };
  }

  // Protocol compatibility check
  const rA = a.radio;
  const rB = b.radio;

  // Gateway supports zigbee, wifi, ethernet, cellular
  if (catA.isGateway || catB.isGateway) {
    const gw = catA.isGateway ? a : b;
    const dev = catA.isGateway ? b : a;
    const devRadio = dev.radio;

    if (devRadio === 'none') {
      return {
        ok: false,
        spark: true,
        errorAr: 'شرار! القطعة دي مفيهاش راديو لاسلكي.',
      };
    }

    if (!catA.supportedRadios.includes(devRadio) && !catB.supportedRadios.includes(devRadio)) {
      // e.g. NFC or BLE to Gateway
      if (devRadio === 'nfc' || devRadio === 'ble') {
        return {
          ok: false,
          spark: true,
          conceptId: 'protocol_translation',
          errorAr: `شرار! البوابة مش بتستقبل ${devRadio.toUpperCase()} مباشرة — البوابة فيها ZigBee و Wi-Fi. حوّل راديو البوردة لـ ZigBee أو Wi-Fi.`,
        };
      }
    }

    const dist = distance2D(gw, dev);
    const maxR = RADIO_RANGE[devRadio];
    if (dist > maxR) {
      if (devRadio === 'nfc') {
        return {
          ok: false,
          spark: true,
          conceptId: 'range_tradeoff',
          errorAr: 'شرار! مدى الـ NFC قريب جداً (سنتيمترات قليلة). قرّب القطعتين من بعض جداً!',
        };
      }
      // For ZigBee/Wi-Fi, if out of range on connect, warn or allow red link?
      // Let's allow ZigBee/Wi-Fi to connect as out-of-range (red) OR if NFC reject!
      // Actually, connecting red shows the learner "add a Router in between!"
    }

    const lt: LinkType =
      devRadio === 'zigbee'
        ? 'zigbee'
        : devRadio === 'wifi'
        ? 'wifi'
        : devRadio === 'cellular'
        ? 'cellular'
        : devRadio === 'ethernet'
        ? 'ethernet'
        : 'wifi';

    return {
      ok: true,
      linkType: lt,
      label: devRadio.toUpperCase(),
      conceptId: devRadio === 'zigbee' ? 'zigbee_mesh' : 'protocol_translation',
    };
  }

  // Non-gateway wireless connection: must share the SAME radio protocol!
  if (rA !== rB) {
    if ((rA === 'zigbee' && rB === 'wifi') || (rA === 'wifi' && rB === 'zigbee')) {
      return {
        ok: false,
        spark: true,
        conceptId: 'protocol_translation',
        errorAr:
          'شرار! لغتين مختلفتين — ZigBee و Wi-Fi راديوهات مختلفة مبيفهموش بعض. اللي بيترجم بينهم هي البوابة (Gateway)، وصّل كل واحد بالبوابة.',
      };
    }
    return {
      ok: false,
      spark: true,
      conceptId: 'protocol_translation',
      errorAr: `شرار! بروتوكولين مختلفين (${rA.toUpperCase()} و ${rB.toUpperCase()}) مبيفهموش بعض مباشرة.`,
    };
  }

  if (rA === 'none') {
    return {
      ok: false,
      spark: true,
      errorAr: 'شرار! مفيش راديو مفعّل بين القطعتين دول.',
    };
  }

  // NFC distance check on connect
  const dist = distance2D(a, b);
  if (rA === 'nfc' && dist > RADIO_RANGE.nfc) {
    return {
      ok: false,
      spark: true,
      conceptId: 'range_tradeoff',
      errorAr: 'شرار! مدى الـ NFC قريب جداً (سنتيمترات قليلة). قرّب القطعتين من بعض جداً عشان يشتغلوا!',
    };
  }

  // Two controllers on ZigBee: at least one must be a Router if relaying, or direct peer
  if (rA === 'zigbee' && !catA.canRelayMesh && !catB.canRelayMesh) {
    return {
      ok: false,
      spark: true,
      conceptId: 'zigbee_mesh',
      errorAr:
        'شرار! البوردات العادية أو الـ End Devices مبتعملش Mesh لوحدها. استخدم ZigBee Router في النص عشان ينقل القراءات للبوابة.',
    };
  }

  const lt: LinkType =
    rA === 'zigbee'
      ? 'zigbee'
      : rA === 'wifi'
      ? 'wifi'
      : rA === 'ble'
      ? 'ble'
      : rA === 'nfc'
      ? 'nfc'
      : rA === 'cellular'
      ? 'cellular'
      : 'ethernet';

  return {
    ok: true,
    linkType: lt,
    label: rA.toUpperCase() + (rA === 'zigbee' ? ' Mesh' : ''),
    conceptId: rA === 'zigbee' ? 'zigbee_mesh' : undefined,
  };
}

export interface EvalResult {
  updatedNodes: SimNode[];
  updatedLinks: SimLink[];
  journey: JourneyResult;
}

export function evaluateSimulation(
  nodes: SimNode[],
  links: SimLink[],
  internetCut: boolean
): EvalResult {
  const nodeMap = new Map<string, SimNode>(
    nodes.map((n) => [n.id, { ...n, hasPower: true, charging: false, isCovered: false }])
  );

  // 1. Evaluate power (solar -> battery -> node)
  for (const l of links) {
    if (l.linkType !== 'wired_power') continue;
    const a = nodeMap.get(l.fromId);
    const b = nodeMap.get(l.toId);
    if (!a || !b) continue;
    if ((a.kind === 'solar_panel' && b.kind === 'battery' && !a.isFailed) || (b.kind === 'solar_panel' && a.kind === 'battery' && !b.isFailed)) {
      const bat = a.kind === 'battery' ? a : b;
      bat.charging = true;
    }
  }

  for (const n of nodeMap.values()) {
    if (n.isFailed || n.batteryPct <= 0) {
      n.hasPower = false;
    }
    // Check if fed by a working battery
    const pwrLinks = links.filter((l) => l.linkType === 'wired_power' && (l.fromId === n.id || l.toId === n.id));
    for (const pl of pwrLinks) {
      const other = nodeMap.get(pl.fromId === n.id ? pl.toId : pl.fromId);
      if (other && other.kind === 'battery') {
        if (other.batteryPct > 0 && !other.isFailed && !n.isFailed) {
          n.hasPower = true;
          n.charging = other.charging;
        } else if (other.batteryPct <= 0 || other.isFailed) {
          n.hasPower = false;
        }
      }
    }
  }

  // 2. Evaluate each link's range, block status, and active status
  const updatedLinks: SimLink[] = links.map((l) => {
    const a = nodeMap.get(l.fromId);
    const b = nodeMap.get(l.toId);
    if (!a || !b) return { ...l, active: false };

    let outOfRange = false;
    let blocked = false;

    const isWireless = ['zigbee', 'wifi', 'ble', 'nfc', 'cellular'].includes(l.linkType);
    if (isWireless) {
      const dist = distance2D(a, b);
      const rKey = l.linkType as RadioType;
      if (dist > RADIO_RANGE[rKey]) {
        outOfRange = true;
      }
    }

    // Security check on Gateway
    const gw = CATALOG[a.kind].isGateway ? a : CATALOG[b.kind].isGateway ? b : null;
    const other = gw ? (gw.id === a.id ? b : a) : null;
    if (gw && other) {
      if (gw.blockedIds.includes(other.id) || (gw.authEnabled && other.kind === 'intruder')) {
        blocked = true;
      }
    }

    // Internet cut check
    const touchesCloud = CATALOG[a.kind].isCloud || CATALOG[b.kind].isCloud;
    const touchesPhone = CATALOG[a.kind].isPhone || CATALOG[b.kind].isPhone;
    const cutByInternet = internetCut && (touchesCloud || touchesPhone);

    const active = a.hasPower && b.hasPower && !outOfRange && !blocked && !cutByInternet;
    return { ...l, outOfRange, blocked, active };
  });

  // 3. Build adjacency for active links & trace Journey Map
  const adj = new Map<string, string[]>();
  for (const n of nodeMap.values()) adj.set(n.id, []);
  for (const l of updatedLinks) {
    if (!l.active) continue;
    adj.get(l.fromId)?.push(l.toId);
    adj.get(l.toId)?.push(l.fromId);
  }

  // Mark coverage: gateways & active connected routers
  const gateways = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isGateway && n.hasPower);
  const coveredRelays = new Set<string>(gateways.map((g) => g.id));

  // BFS from gateways over active links through canRelayMesh nodes
  const q = [...gateways.map((g) => g.id)];
  while (q.length > 0) {
    const cur = q.shift()!;
    for (const nxt of adj.get(cur) ?? []) {
      if (coveredRelays.has(nxt)) continue;
      const nxtNode = nodeMap.get(nxt);
      if (!nxtNode) continue;
      if (CATALOG[nxtNode.kind].canRelayMesh && nxtNode.powerMode !== 'sleep') {
        coveredRelays.add(nxt);
        q.push(nxt);
      }
    }
  }

  for (const n of nodeMap.values()) {
    if (coveredRelays.has(n.id)) {
      n.isCovered = true;
    } else {
      for (const rId of coveredRelays) {
        const rNode = nodeMap.get(rId)!;
        const range = CATALOG[rNode.kind].rangeUnits || 15;
        if (distance2D(n, rNode) <= range) {
          n.isCovered = true;
          break;
        }
      }
    }
  }

  // Trace Journey stages
  const sensors = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isSensor && n.hasPower);
  const controllers = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isController && n.hasPower);
  const clouds = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isCloud);
  const phones = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isPhone);
  const actuators = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isActuator && n.hasPower);

  let reachedSensor = sensors.length > 0;
  let reachedController = false;
  let reachedWireless = false;
  let reachedGateway = false;
  let reachedCloud = false;
  let reachedPhone = false;
  let reachedActuator = false;

  const activePaths: string[][] = [];

  // BFS from each sensor to see how far data gets
  // Note: sensors with built-in controller (like street_pole, camera, thermostat) count as both sensor & controller
  const reachedNodes = new Set<string>();
  const bfsQ: { id: string; path: string[] }[] = [];

  for (const s of sensors) {
    reachedNodes.add(s.id);
    bfsQ.push({ id: s.id, path: [s.id] });
    if (CATALOG[s.kind].isController) {
      reachedController = true;
    }
  }

  // Helper: can node relay data?
  // Sensors pass to Controllers. Controllers pass over Wireless/Mesh (via Gateway or canRelayMesh) to Gateway.
  while (bfsQ.length > 0) {
    const { id, path } = bfsQ.shift()!;
    const cur = nodeMap.get(id)!;

    for (const nxtId of adj.get(id) ?? []) {
      if (path.includes(nxtId)) continue;
      const nxt = nodeMap.get(nxtId)!;
      const nxtCat = CATALOG[nxt.kind];

      // End device cannot relay from another controller/sensor if it's just a relay hop
      // (a sensor directly wired to an end device is fine, but an end device cannot relay another wireless node's packet)
      const link = updatedLinks.find(
        (l) => l.active && ((l.fromId === id && l.toId === nxtId) || (l.toId === id && l.fromId === nxtId))
      );
      if (!link || link.linkType === 'wired_power') continue;

      if (cur.kind === 'zigbee_end' && ['zigbee', 'wifi', 'ble'].includes(link.linkType) && !nxtCat.isGateway) {
        continue; // End device doesn't relay wireless packets to peers
      }

      if (nxtCat.isController) reachedController = true;
      if (['zigbee', 'wifi', 'ble', 'nfc', 'cellular'].includes(link.linkType)) reachedWireless = true;
      if (nxtCat.isGateway) reachedGateway = true;
      if (nxtCat.isCloud) reachedCloud = true;
      if (nxtCat.isPhone) {
        reachedPhone = true;
        activePaths.push([...path, nxtId]);
      }
      if (nxtCat.isActuator) reachedActuator = true;

      if (!reachedNodes.has(nxtId)) {
        reachedNodes.add(nxtId);
        // Only continue traversing through controllers, routers, gateways, clouds
        if (nxtCat.isController || nxtCat.canRelayMesh || nxtCat.isGateway || nxtCat.isCloud) {
          bfsQ.push({ id: nxtId, path: [...path, nxtId] });
        }
      }
    }
  }

  const connectedActuatorIds: string[] = [];
  for (const act of actuators) {
    // An actuator is connected if it's in reachedNodes OR has an active link to a controller/gateway
    const hasActiveCtrlLink = (adj.get(act.id) ?? []).some((nid) => {
      const nb = nodeMap.get(nid);
      if (!nb) return false;
      const nbCat = CATALOG[nb.kind];
      return nbCat.isController || nbCat.isGateway || nbCat.isCloud;
    });
    if (reachedNodes.has(act.id) || hasActiveCtrlLink) {
      reachedActuator = true;
      connectedActuatorIds.push(act.id);
    }
  }

  const connectedSensorIds = Array.from(new Set(activePaths.map((p) => p[0])));

  // Determine exact stop stage & reason
  let furthestStage: JourneyStageId | 'none' = 'none';
  let stopReasonAr = '';

  const outOfRangeLinks = updatedLinks.filter((l) => l.outOfRange);

  if (!reachedSensor) {
    furthestStage = 'none';
    stopReasonAr = 'لسه مفيش حساس شغال — حط حساس أو اتأكد إن بطاريته مش فاضية.';
  } else if (!reachedController) {
    furthestStage = 'sensor';
    stopReasonAr =
      controllers.length === 0
        ? 'القراءة واقفة عند الحساس: الحساس لوحده مفيهوش راديو. وصّله ببوردة (ESP32 / Arduino).'
        : 'القراءة واقفة عند الحساس: وصّل الحساس بالبوردة عشان الـ ADC/GPIO يقرأه.';
  } else if (!reachedWireless) {
    furthestStage = 'controller';
    stopReasonAr =
      outOfRangeLinks.length > 0
        ? 'القراءة واقفة عند البوردة: الوصلة اللاسلكية بره المدى (حمراء)! قرّبها أو حط ZigBee Router في النص.'
        : 'القراءة واقفة عند البوردة: البوردة قرأت الحساس، بس لسه مش متوصلة لاسلكياً بالبوابة أو راوتر.';
  } else if (!reachedGateway) {
    furthestStage = 'wireless';
    stopReasonAr =
      outOfRangeLinks.length > 0
        ? 'القراءة واقفة في الهواء: المسافة أبعد من مدى الراديو (خط أحمر) أو الراوتر اللي في النص عطل.'
        : 'القراءة واقفة عند العقدة اللاسلكية: وصّل الشبكة بالبوابة (Gateway).';
  } else if (!reachedCloud) {
    furthestStage = 'gateway';
    if (internetCut) {
      stopReasonAr =
        'القراءة واقفة عند البوابة: الإنترنت مقطوع! البوابة بتخزن القراءات في الـ Buffer لحد ما النت يرجع.';
    } else if (clouds.length === 0) {
      stopReasonAr = 'القراءة وصلت البوابة، بس مفيش سحابة (Cloud) في المشهد — حط Cloud ووصّلها بالبوابة.';
    } else {
      stopReasonAr = 'القراءة واقفة عند البوابة: وصّل البوابة بالسحابة (Cloud) عشان تنشر رسايل MQTT.';
    }
  } else if (!reachedPhone) {
    furthestStage = 'cloud';
    stopReasonAr =
      phones.length === 0
        ? 'القراءة وصلت السحابة (MQTT Broker)، بس مفيش موبايل مشترك! حط Phone ووصّله بالسحابة.'
        : 'القراءة واقفة عند السحابة: وصّل الموبايل بالسحابة عشان يستقبل القراءات.';
  } else if (!reachedActuator) {
    furthestStage = 'phone';
    stopReasonAr =
      'القراءة وصلت الموبايل بنجاح! (اختياري: وصّل مشغّل زي محبس أو لمبة بالبوردة عشان تتحكم فيه).';
  } else {
    const allSensors = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isSensor);
    const allActuators = Array.from(nodeMap.values()).filter((n) => CATALOG[n.kind].isActuator);
    const unreachedSensors = allSensors.filter((s) => !connectedSensorIds.includes(s.id)).length;
    const unreachedActuators = allActuators.filter((a) => !connectedActuatorIds.includes(a.id)).length;
    const totalMissing = unreachedSensors + unreachedActuators;
    furthestStage = 'actuator';
    stopReasonAr =
      totalMissing > 0
        ? `القراءة وصلت الموبايل! لكن لسه فيه ${totalMissing} قطعة غير متصلة بالشبكة (مفصولة أو مطفية).`
        : 'النظام كامل وشغال من الحساس لحد الموبايل والمشغّل!';
  }

  const stages: JourneyStage[] = [
    { id: 'sensor', arLabel: 'الحساس', enTerm: 'Sensor', reached: reachedSensor },
    { id: 'controller', arLabel: 'البوردة', enTerm: 'Controller/ADC', reached: reachedController },
    { id: 'wireless', arLabel: 'اللاسلكي', enTerm: 'Wireless', reached: reachedWireless },
    { id: 'gateway', arLabel: 'البوابة', enTerm: 'Gateway', reached: reachedGateway },
    { id: 'cloud', arLabel: 'السحابة', enTerm: 'Cloud/MQTT', reached: reachedCloud },
    { id: 'phone', arLabel: 'الموبايل', enTerm: 'Phone', reached: reachedPhone },
    { id: 'actuator', arLabel: 'المشغّل', enTerm: 'Actuator', reached: reachedActuator },
  ];

  return {
    updatedNodes: Array.from(nodeMap.values()),
    updatedLinks,
    journey: {
      stages,
      furthestStage,
      stopReasonAr,
      completeEndToEnd: reachedPhone,
      activePaths,
      connectedSensorIds,
      connectedActuatorIds,
    },
  };
}

export interface NextStepAdvice {
  textAr: string;
  hintAr: string;
  autoAction?: () => void;
}

export function getNextStepAdvice(
  nodes: SimNode[],
  links: SimLink[],
  journey: JourneyResult,
  internetCut: boolean
): { textAr: string; hintAr: string; actionType: 'add_sensor' | 'add_board' | 'connect_sensor_board' | 'connect_board_gw' | 'add_router' | 'add_cloud' | 'connect_gw_cloud' | 'add_phone' | 'connect_cloud_phone' | 'fix_internet' | 'kick_intruder' | 'done' } {
  const hasIntruderUnblocked = nodes.some((n) => n.kind === 'intruder') &&
    nodes.some((n) => CATALOG[n.kind].isGateway && !n.authEnabled);
  if (hasIntruderUnblocked) {
    return {
      textAr: 'في جهاز دخيل! افتح تفاصيل البوابة، فعّل المصادقة (Authentication) واطرد الدخيل.',
      hintAr: 'دوس على البوابة ← «التفاصيل» ← فعّل الحماية واضغط «طرد الدخيل».',
      actionType: 'kick_intruder',
    };
  }

  if (internetCut) {
    return {
      textAr: 'الإنترنت مقطوع! راقب البوابة وهي بتخزن القراءات (Buffer) وبعدين رجّع النت.',
      hintAr: 'دوس على زرار «رجّع النت» من شريط المحاكاة فوق عشان البوابة تبعت المخزون.',
      actionType: 'fix_internet',
    };
  }

  const outOfRange = links.find((l) => l.outOfRange);
  if (outOfRange) {
    return {
      textAr: 'في وصلة بره المدى (حمراء)! قرّب القطعة أو حط ZigBee Router في النص.',
      hintAr: 'اسحب القطعة ناحية البوابة أو ضيف ZigBee Router بين العقدة البعيدة والبوابة.',
      actionType: 'add_router',
    };
  }

  const stages = journey.stages;
  const sReached = stages[0].reached;
  const cReached = stages[1].reached;
  const wReached = stages[2].reached;
  const gReached = stages[3].reached;
  const clReached = stages[4].reached;
  const pReached = stages[5].reached;

  if (!sReached) {
    return {
      textAr: 'اسحب حساس من الشريط اللي تحت وحطه في مكانه الصح على الأرض.',
      hintAr: 'اختار حساس التربة (أو حساس البيئة) واسحبه للأحواض.',
      actionType: 'add_sensor',
    };
  }
  if (!cReached) {
    const hasBoard = nodes.some((n) => CATALOG[n.kind].isController);
    if (!hasBoard) {
      return {
        textAr: 'حط بوردة (زي ESP32 أو Arduino) جنب الحساس — الحساس لوحده مبيتكلمش.',
        hintAr: 'اسحب بوردة ESP32 وحطها في المنطقة المحمية جنب الحوض.',
        actionType: 'add_board',
      };
    }
    return {
      textAr: 'وصّل الحساس بالبوردة عشان الـ ADC يقرأ إشارته.',
      hintAr: 'دوس على الحساس ← «وصّلها» ← وبعدين دوس على البوردة (أو Shift+دوس).',
      actionType: 'connect_sensor_board',
    };
  }
  if (!wReached || !gReached) {
    return {
      textAr: 'وصّل البوردة بالبوابة (Gateway) أو عبر ZigBee Router.',
      hintAr: 'اختار البوردة ← «وصّلها» ← البوابة (تأكد إن الاتنين نفس الراديو زي ZigBee أو Wi-Fi).',
      actionType: 'connect_board_gw',
    };
  }
  if (!clReached) {
    const hasCloud = nodes.some((n) => n.kind === 'cloud');
    if (!hasCloud) {
      return {
        textAr: 'حط السحابة (Cloud) في المشهد عشان البوابة تنشر القراءات عليها.',
        hintAr: 'اسحب قطعة Cloud من الشريط اللي تحت وحطها في المشهد.',
        actionType: 'add_cloud',
      };
    }
    return {
      textAr: 'وصّل البوابة بالسحابة (Cloud) لنقل القراءات عبر MQTT.',
      hintAr: 'دوس على البوابة ← «وصّلها» ← السحابة.',
      actionType: 'connect_gw_cloud',
    };
  }
  if (!pReached) {
    const hasPhone = nodes.some((n) => n.kind === 'phone');
    if (!hasPhone) {
      return {
        textAr: 'حط الموبايل (Phone) عشان تستقبل القراءات الحية عليه.',
        hintAr: 'اسحب قطعة Phone من الشريط اللي تحت.',
        actionType: 'add_phone',
      };
    }
    return {
      textAr: 'وصّل السحابة بالموبايل عشان القراءة توصل لتطبيق المستخدم.',
      hintAr: 'دوس على السحابة ← «وصّلها» ← الموبايل.',
      actionType: 'connect_cloud_phone',
    };
  }

  return {
    textAr: 'ممتاز! النظام كامل. جرّب تقطع النت أو تعطل عقدة أو تضيف دخيل وتشوف اللي بيحصل.',
    hintAr: 'تقدر تدوس مرتين على أي قطعة تدخل جوّاها، أو تفتح لوحة الموبايل والمهام.',
    actionType: 'done',
  };
}
