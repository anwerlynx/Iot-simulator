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
    descAr: 'بيئة المزرعة الذكية ثلاثية الأبعاد — ضيف الحساسات والبوردات والبوابة والسحابة والموبايل وابدأ التوصيل.',
    starterNodes: [
      makeNode('farm_soil_1', 'soil_sensor', 1.5, 3.5, { label: 'حساس تربة ١ (اليقطين)', readingValue: 26 }),
      makeNode('farm_soil_2', 'soil_sensor', -9.5, 5.5, { label: 'حساس تربة ٢ (الجزر)', readingValue: 42 }),
      makeNode('farm_temp_1', 'temp_sensor', -2.2, 1.5, { label: 'حساس حرارة ورطوبة', readingValue: 28 }),
      makeNode('farm_esp_1', 'esp32', -4.8, 2.5, { label: 'ESP32 المزرعة', radio: 'zigbee' }),
      makeNode('farm_gw', 'gateway', -5.2, -2.8, { label: 'بوابة المزرعة' }),
      makeNode('farm_cloud', 'cloud', 8.5, -6.5, { label: 'السحابة MQTT' }),
      makeNode('farm_phone', 'phone', 12.0, -2.5, { label: 'موبايل المزارع' }),
    ],
    starterLinks: [],
    missions: COMMON_MISSIONS,
  },
};

export const ENV_LIST: EnvDef[] = [ENVIRONMENTS.farm];

export const ENV_IDS: EnvId[] = ['farm'];
