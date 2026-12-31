import type { EnvDef, EnvId, MissionDef, SimNode } from '../types/sim';
import { CATALOG } from './catalog';

export function makeNode(
  id: string,
  kind: SimNode['kind'],
  x: number,
  z: number,
  overrides: Partial<SimNode> = {}
): SimNode {
  const cat = CATALOG[kind];
  return {
    id,
    kind,
    x,
    y: 0,
    z,
    label: cat.arName,
    radio: cat.defaultRadio,
    powerMode: kind === 'zigbee_end' ? 'sleep' : 'always_on',
    intervalSec: 5,
    threshold: 35,
    batteryPct: 100,
    isFailed: false,
    authEnabled: false,
    accessAllowlist: false,
    blockedIds: [],
    bufferSize: 12,
    bufferedReadings: 0,
    lostReadings: 0,
    resendSpeed: 2,
    readingValue: kind === 'soil_sensor' ? 28 : kind === 'temp_sensor' ? 26 : 45,
    actuatorOn: false,
    charging: false,
    hasPower: true,
    isCovered: false,
    ...overrides,
  };
}

const COMMON_MISSIONS: MissionDef[] = [
  {
    id: 'm_end_to_end',
    titleAr: 'أول قراءة توصل للموبايل',
    enTerm: 'End-to-End IoT Pipeline',
    points: 100,
    goalAr: 'وصّل الحساس ← البوردة ← البوابة ← السحابة ← الموبايل عشان القراءة الحية تظهر.',
    stepsAr: [
      'وصّل الحساس ببوردة (ESP32 أو Arduino) عشان يتحول لعقدة (Node).',
      'وصّل البوردة بالبوابة (Gateway) بنفس البروتوكول (ZigBee أو Wi-Fi).',
      'وصّل البوابة بالسحابة (Cloud) ثم السحابة بالموبايل (Phone).',
    ],
    check: ({ journey }) => journey.completeEndToEnd,
  },
  {
    id: 'm_mesh_heal',
    titleAr: 'شبكة Mesh وإعادة التوجيه',
    enTerm: 'ZigBee Mesh Self-Healing',
    points: 150,
    goalAr: 'غطّي عقدة بعيدة عن طريق ZigBee Router، وجرّب تعطل راوتر وتشوف الشبكة بتلف إزاي.',
    stepsAr: [
      'حط ZigBee Router بين البوردة البعيدة والبوابة.',
      'وصّل البوردة بالراوتر، والراوتر بالبوابة.',
      'لو ضفت راوتر تاني احتياطي وعطلت الأول، القراءة هتكمل من الطريق التاني.',
    ],
    check: ({ nodes, links, journey }) => {
      const hasRouter = nodes.some((n) => n.kind === 'zigbee_router' && !n.isFailed);
      const hasZigbeeLink = links.some((l) => l.active && l.linkType === 'zigbee');
      return hasRouter && hasZigbeeLink && journey.completeEndToEnd;
    },
  },
  {
    id: 'm_solar_power',
    titleAr: 'طاقة مستدامة (لوح شمسي + بطارية)',
    enTerm: 'Solar Charging & Power Management',
    points: 120,
    goalAr: 'وصّل لوح شمسي ببطارية، والبطارية ببوردة عشان تفضل شغالة من غير كهرباء.',
    stepsAr: [
      'اسحب Solar Panel و Battery وحطهم جنب البوردة (بره التربة).',
      'وصّل اللوح الشمسي بالبطارية (شحن عبر منظم شحن).',
      'وصّل البطارية بالبوردة عشان تغذيها.',
    ],
    check: ({ nodes, links }) => {
      return links.some((l) => {
        if (!l.active || l.linkType !== 'wired_power') return false;
        const a = nodes.find((n) => n.id === l.fromId);
        const b = nodes.find((n) => n.id === l.toId);
        return (a?.kind === 'solar_panel' && b?.kind === 'battery') || (b?.kind === 'solar_panel' && a?.kind === 'battery');
      });
    },
  },
  {
    id: 'm_outage',
    titleAr: 'تخطي قطع الإنترنت بدون فقد بيانات',
    enTerm: 'Store-and-Forward Buffering',
    points: 180,
    goalAr: 'اقطع النت، سيب البوابة تخزن القراءات، ورجّعه قبل ما الـ Buffer يتملي من غير ما تضيع ولا قراءة.',
    stepsAr: [
      'اتأكد إن النظام شغال والسحابة متوصلة بالبوابة.',
      'دوس «قطع النت» فوق، وراقب عداد الـ Buffer في تفاصيل البوابة.',
      'دوس «رجّع النت» قبل ما الـ Buffer يتملي (لو ضاعت قراءات المهمة مش بتكمل).',
    ],
    check: ({ nodes, internetCut, hadOutage, journey }) => {
      if (!hadOutage || internetCut || !journey.completeEndToEnd) return false;
      const gws = nodes.filter((n) => CATALOG[n.kind].isGateway);
      return gws.length > 0 && gws.every((g) => g.lostReadings === 0 && g.bufferedReadings === 0);
    },
  },
  {
    id: 'm_security',
    titleAr: 'تأمين الشبكة ضد الدخيل',
    enTerm: 'Authentication & Access Management',
    points: 160,
    goalAr: 'اكشف الجهاز الدخيل، فعّل المصادقة (Authentication)، واطرده من إعدادات البوابة.',
    stepsAr: [
      'ضيف جهاز دخيل (Intruder) ووصّله بالبوابة أو راقب تنبيهه.',
      'افتح تفاصيل البوابة، فعّل «المصادقة Authentication» و «قائمة السماح Allowlist».',
      'اضغط «طرد الدخيل» عشان تقطع اتصاله.',
    ],
    check: ({ nodes }) => {
      const hasIntruder = nodes.some((n) => n.kind === 'intruder');
      const gwSecured = nodes.some(
        (n) => CATALOG[n.kind].isGateway && n.authEnabled && n.blockedIds.length > 0
      );
      return hasIntruder && gwSecured;
    },
  },
];

export const ENVIRONMENTS: Record<EnvId, EnvDef> = {
  farm: {
    id: 'farm',
    arName: 'المزرعة الذكية',
    enTerm: 'Smart Farm (Low Poly 3D)',
    accentHex: '#10b981',
    groundColor: '#3f6212',
    skyTop: '#0f172a',
    descAr: 'مزرعة ذكية متكاملة (6 أحواض زراعية، صوبة بمراوح وإضاءة، رشاشات مياه وخزان، وبوابة IoT) — تحكم في المياه والمراوح والإضاءة من الموبايل أو افصلها وجرّب.',
    starterNodes: [
      makeNode('farm_soil_1', 'soil_sensor', -7, -4, { label: 'حساس تربة ١', readingValue: 26 }),
      makeNode('farm_temp_1', 'temp_sensor', 0, -8.2, { label: 'حساس حرارة الصوبة', readingValue: 29 }),
      makeNode('farm_light_1', 'light_sensor', 2.6, -8.2, { label: 'حساس إضاءة الصوبة', readingValue: 40 }),
      makeNode('farm_esp_1', 'esp32', -10.2, -2.5, { label: 'ESP32 المزرعة', radio: 'zigbee' }),
      makeNode('farm_valve', 'valve', -11, 2.5, { label: 'محبس الري والرشاشات', actuatorOn: true }),
      makeNode('farm_fan', 'thermostat', -3.2, -8.2, { label: 'مراوح تهوية الصوبة', radio: 'zigbee', actuatorOn: true }),
      makeNode('farm_bulb', 'smart_bulb', 0, -6.2, { label: 'كشافات الصوبة', radio: 'zigbee', actuatorOn: true }),
      makeNode('farm_gw', 'gateway', -9.2, -6.2, { label: 'بوابة المزرعة' }),
      makeNode('farm_cloud', 'cloud', 9.5, -2.5, { label: 'السحابة MQTT' }),
      makeNode('farm_phone', 'phone', 13.5, 1.5, { label: 'موبايل المزارع' }),
    ],
    starterLinks: [
      { id: 'sl_1', fromId: 'farm_soil_1', toId: 'farm_esp_1', linkType: 'wired_adc', label: 'سلك ADC', active: true, outOfRange: false, blocked: false },
      { id: 'sl_2', fromId: 'farm_temp_1', toId: 'farm_esp_1', linkType: 'wired_i2c', label: 'ناقل I2C', active: true, outOfRange: false, blocked: false },
      { id: 'sl_3', fromId: 'farm_light_1', toId: 'farm_esp_1', linkType: 'wired_adc', label: 'سلك ADC', active: true, outOfRange: false, blocked: false },
      { id: 'sl_4', fromId: 'farm_valve', toId: 'farm_esp_1', linkType: 'wired_gpio', label: 'تحكم GPIO', active: true, outOfRange: false, blocked: false },
      { id: 'sl_5', fromId: 'farm_esp_1', toId: 'farm_gw', linkType: 'zigbee', label: 'ZIGBEE', active: true, outOfRange: false, blocked: false },
      { id: 'sl_6', fromId: 'farm_fan', toId: 'farm_gw', linkType: 'zigbee', label: 'ZIGBEE', active: true, outOfRange: false, blocked: false },
      { id: 'sl_7', fromId: 'farm_bulb', toId: 'farm_gw', linkType: 'zigbee', label: 'ZIGBEE', active: true, outOfRange: false, blocked: false },
      { id: 'sl_8', fromId: 'farm_gw', toId: 'farm_cloud', linkType: 'internet', label: 'MQTT Publish (JSON)', active: true, outOfRange: false, blocked: false },
      { id: 'sl_9', fromId: 'farm_cloud', toId: 'farm_phone', linkType: 'internet', label: 'MQTT Subscribe (JSON)', active: true, outOfRange: false, blocked: false },
    ],
    missions: COMMON_MISSIONS,
  },
};

export const ENV_LIST: EnvDef[] = [ENVIRONMENTS.farm];

export const ENV_IDS: EnvId[] = ['farm'];
