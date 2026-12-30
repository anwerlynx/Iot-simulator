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
    enTerm: 'Smart Farm & Greenhouse',
    accentHex: '#10b981',
    groundColor: '#3f6212',
    skyTop: '#0f172a',
    descAr: '6 أحواض زراعية، خزان ميه، محبس ري، وبيت المزارع — قِس رطوبة التربة وافتح الري من الموبايل.',
    starterNodes: [
      makeNode('farm_soil_1', 'soil_sensor', -7, -4, { label: 'حساس تربة ١', readingValue: 26 }),
      makeNode('farm_soil_2', 'soil_sensor', 7, 3, { label: 'حساس تربة ٢ (بعيد)', readingValue: 42 }),
      makeNode('farm_esp_1', 'esp32', -10.2, -2.5, { label: 'ESP32 حوض ١', radio: 'zigbee' }),
      makeNode('farm_gw', 'gateway', -9.2, -7.2, { label: 'بوابة المزرعة' }),
      makeNode('farm_valve', 'valve', -11, 2.5, { label: 'محبس الري' }),
      makeNode('farm_cloud', 'cloud', 8.5, -1.5, { label: 'السحابة MQTT' }),
      makeNode('farm_phone', 'phone', 12.8, 1.5, { label: 'موبايل المزارع' }),
    ],
    starterLinks: [
      { id: 'sl_1', fromId: 'farm_soil_1', toId: 'farm_esp_1', linkType: 'wired_adc', label: 'سلك ADC', active: true, outOfRange: false, blocked: false },
      { id: 'sl_2', fromId: 'farm_esp_1', toId: 'farm_gw', linkType: 'zigbee', label: 'ZIGBEE', active: true, outOfRange: false, blocked: false },
    ],
    missions: COMMON_MISSIONS,
  },
  home: {
    id: 'home',
    arName: 'البيت الذكي',
    enTerm: 'Smart Home Automation',
    accentHex: '#38bdf8',
    groundColor: '#1e293b',
    skyTop: '#090d16',
    descAr: 'غرف مفتوحة، حساس حركة وحرارة وإضاءة، لمبة ذكية وثرموستات — اربطهم بالبوابة والسحابة.',
    starterNodes: [
      makeNode('home_temp', 'temp_sensor', -5, -3.5, { label: 'حساس حرارة الصالة', readingValue: 27 }),
      makeNode('home_motion', 'motion_sensor', 4.5, -3.5, { label: 'حساس حركة المدخل', readingValue: 1 }),
      makeNode('home_esp', 'esp32', -2, -5.2, { label: 'ESP32 البيت', radio: 'wifi' }),
      makeNode('home_bulb', 'smart_bulb', 4, 2.5, { label: 'لمبة الصالة الذكية', radio: 'wifi' }),
      makeNode('home_gw', 'gateway', -7.5, -5.5, { label: 'راوتر/بوابة البيت' }),
      makeNode('home_cloud', 'cloud', 11.5, -1.5, { label: 'السحابة MQTT' }),
      makeNode('home_phone', 'phone', 14.5, 2.0, { label: 'موبايل صاحب البيت' }),
    ],
    starterLinks: [
      { id: 'hl_1', fromId: 'home_temp', toId: 'home_esp', linkType: 'wired_i2c', label: 'ناقل I2C', active: true, outOfRange: false, blocked: false },
    ],
    missions: COMMON_MISSIONS,
  },
  factory: {
    id: 'factory',
    arName: 'المصنع الذكي',
    enTerm: 'Smart Factory (IIoT)',
    accentHex: '#f59e0b',
    groundColor: '#334155',
    skyTop: '#0f172a',
    descAr: 'ماكينات صناعية، حساسات اهتزاز وحرارة، بوابة صناعية ولوحة متابعة لاكتشاف الأعطال.',
    starterNodes: [
      makeNode('fac_vib', 'vibration_sensor', -6, -1.5, { label: 'حساس اهتزاز ماكينة ١', readingValue: 64 }),
      makeNode('fac_temp', 'temp_sensor', 4.5, 1.5, { label: 'حساس حرارة الموتور', readingValue: 58 }),
      makeNode('fac_pi', 'raspberry_pi', -2, -4.5, { label: 'Edge Pi المصنع', radio: 'wifi' }),
      makeNode('fac_gw', 'gateway', -8.5, -4.8, { label: 'بوابة المصنع' }),
      makeNode('fac_cloud', 'cloud', 10.5, -1.5, { label: 'سحابة المصنع' }),
      makeNode('fac_phone', 'phone', 14, 2.0, { label: 'موبايل المهندس' }),
    ],
    starterLinks: [
      { id: 'fl_1', fromId: 'fac_vib', toId: 'fac_pi', linkType: 'wired_spi', label: 'ناقل SPI', active: true, outOfRange: false, blocked: false },
    ],
    missions: COMMON_MISSIONS,
  },
  traffic: {
    id: 'traffic',
    arName: 'تقاطع المرور الذكي',
    enTerm: 'Smart Traffic Intersection',
    accentHex: '#f43f5e',
    groundColor: '#1f2937',
    skyTop: '#090d16',
    descAr: 'تقاطع 4 اتجاهات، إشارات مرور، عربيات بتتحرك، وحساسات مركبات مرتبطة بالمتحكم.',
    starterNodes: [
      makeNode('tr_veh_1', 'vehicle_sensor', -4.5, -3.5, { label: 'حساس مركبات شمال', readingValue: 14 }),
      makeNode('tr_cam', 'camera', 5.5, -4.5, { label: 'كاميرا التقاطع', radio: 'wifi' }),
      makeNode('tr_esp', 'esp32', -6.2, -5.5, { label: 'متحكم الإشارة', radio: 'wifi' }),
      makeNode('tr_gw', 'gateway', -9.5, -5.5, { label: 'بوابة المرور' }),
      makeNode('tr_cloud', 'cloud', 10.5, -1.5, { label: 'سحابة المرور' }),
      makeNode('tr_phone', 'phone', 14, 2.0, { label: 'غرفة التحكم' }),
    ],
    starterLinks: [
      { id: 'tl_1', fromId: 'tr_veh_1', toId: 'tr_esp', linkType: 'wired_gpio', label: 'طرف GPIO', active: true, outOfRange: false, blocked: false },
    ],
    missions: COMMON_MISSIONS,
  },
  street: {
    id: 'street',
    arName: 'أعمدة نور الشارع',
    enTerm: 'Smart Street Lighting',
    accentHex: '#eab308',
    groundColor: '#1e293b',
    skyTop: '#020617',
    descAr: 'شارع بأعمدة إنارة ذكية — دوس مرتين على أي عمود عشان تخش جوّاه وتشوف الكشاف والـ UART و I2C و SPI!',
    starterNodes: [
      makeNode('st_pole_1', 'street_pole', -8, -3, { label: 'عمود نور ١', readingValue: 18, actuatorOn: true }),
      makeNode('st_pole_2', 'street_pole', 0, -3, { label: 'عمود نور ٢', readingValue: 24, actuatorOn: true }),
      makeNode('st_pole_3', 'street_pole', 8, -3, { label: 'عمود نور ٣ (غير متصل)', readingValue: 12, actuatorOn: false }),
      makeNode('st_gw', 'gateway', -11, -5.8, { label: 'بوابة الشارع' }),
      makeNode('st_cloud', 'cloud', 10.5, 0.5, { label: 'سحابة البلدية' }),
      makeNode('st_phone', 'phone', 14, 3.0, { label: 'موبايل الصيانة' }),
    ],
    starterLinks: [
      { id: 'stl_1', fromId: 'st_pole_1', toId: 'st_gw', linkType: 'zigbee', label: 'ZIGBEE', active: true, outOfRange: false, blocked: false },
      { id: 'stl_2', fromId: 'st_pole_2', toId: 'st_pole_1', linkType: 'zigbee', label: 'ZIGBEE Mesh', active: true, outOfRange: false, blocked: false },
    ],
    missions: COMMON_MISSIONS,
  },
};

export const ENV_LIST: EnvDef[] = [
  ENVIRONMENTS.farm,
  ENVIRONMENTS.home,
  ENVIRONMENTS.factory,
  ENVIRONMENTS.traffic,
  ENVIRONMENTS.street,
];

export const ENV_IDS: EnvId[] = ['farm', 'home', 'factory', 'traffic', 'street'];
