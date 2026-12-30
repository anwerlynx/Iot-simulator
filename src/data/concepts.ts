import type { ConceptCard } from '../types/sim';

export const CONCEPTS: Record<string, ConceptCard> = {
  sensor_needs_board: {
    id: 'sensor_needs_board',
    enTerm: 'IoT Node = Sensor + Controller',
    arTitle: 'الحساس لوحده مبيتكلمش!',
    arSubtitle: 'عشان الحساس يبعت قراءة، لازم بوردة (Microcontroller) تقرأه وتبعتها',
    arBody:
      'الحساس بيحوّل الظاهرة الفيزيائية (رطوبة، حرارة، ضوء) لإشارة كهربائية بس، ومفيهوش راديو ولا معالج. البوردة (زي ESP32 أو Arduino) بتاخد الإشارة عبر ADC أو GPIO وتحولها لبيانات رقمية وتبعتها على الشبكة.',
    chapterRef: 'Raj Kamal — Ch. 1 & Ch. 2',
    imageKey: 'board',
  },
  adc_conversion: {
    id: 'adc_conversion',
    enTerm: 'ADC (Analog-to-Digital Converter)',
    arTitle: 'تحويل الإشارة التناظرية لرقمية',
    arSubtitle: 'إزاي الميكروكنترولر بيفهم فولت الحساس؟',
    arBody:
      'حساسات زي حساس التربة بتطلع جهد كهربائي متغير (Analog: 0–3.3V). وحدة الـ ADC جوه البوردة بتحوّل الجهد ده لرقم (مثلاً 0–4095 في ESP32 بدقة 12-bit) عشان البرنامج يحسب نسبة الرطوبة.',
    chapterRef: 'Raj Kamal — Ch. 2 (Hardware & Interfacing)',
    imageKey: 'soil-sensor',
  },
  protocol_translation: {
    id: 'protocol_translation',
    enTerm: 'Gateway & Protocol Translation',
    arTitle: 'البوابة بتترجم بين اللغات المختلفة',
    arSubtitle: 'ZigBee و Wi-Fi راديوهات مختلفة مبيفهموش بعض مباشرة',
    arBody:
      'عقدة ZigBee بتتكلم IEEE 802.15.4، والموبايل/السحابة بيتكلموا IP/Wi-Fi/Ethernet. البوابة (Gateway) فيها الراديوهين مع بعض، فبتستقبل قراءة ZigBee وتترجمها لبروتوكول IP/MQTT وتبعتها للإنترنت.',
    chapterRef: 'Raj Kamal — Ch. 1 & Ch. 3 (Gateway & M2M)',
    imageKey: 'gateway',
  },
  zigbee_mesh: {
    id: 'zigbee_mesh',
    enTerm: 'ZigBee Mesh (Coordinator / Router / End Device)',
    arTitle: 'شبكة الـ Mesh وإعادة التوجيه التلقائي',
    arSubtitle: 'الراوتر بينقل لغيره، والـ End Device بينام ومبينقلش لحد',
    arBody:
      'في شبكة ZigBee: يوجد Coordinator واحد فقط (غالباً جوه البوابة) يبدأ الشبكة. الـ Router بيفضل صاحي وينقل رسايل جيرانه خطوة بخطوة (Multi-hop) ولو عقدة عطلت الشبكة بتلف من طريق تاني. أما الـ End Device فبينام عشان يوفر البطارية ومبينقلش لحد.',
    chapterRef: 'Raj Kamal — Ch. 2 (WPAN / ZigBee IEEE 802.15.4)',
    imageKey: 'zigbee',
  },
  camera_endpoint: {
    id: 'camera_endpoint',
    enTerm: 'IP Camera = Endpoint (No Mesh Relay)',
    arTitle: 'الكاميرا طرفية (Endpoint) مش راوتر',
    arSubtitle: 'الفيديو محتاج سرعة عالية (Wi-Fi / Ethernet) مش شبكة Mesh',
    arBody:
      'الكاميرا بتبعت ستريم فيديو تقيل عبر Wi-Fi أو Ethernet مباشرة للبوابة أو الراوتر ومنها للسحابة والموبايل. الكاميرا مبتعملش شبكة Mesh؛ اللي بيعمل الـ Mesh هو عقد الـ ZigBee Router.',
    chapterRef: 'Raj Kamal — Ch. 2 & Ch. 3',
    imageKey: 'camera',
  },
  mqtt_json: {
    id: 'mqtt_json',
    enTerm: 'MQTT Publish / Subscribe + JSON',
    arTitle: 'النشر والاشتراك عبر السحابة',
    arSubtitle: 'البوابة بتنشر (Publish) والموبايل بيشترك (Subscribe)',
    arBody:
      'البوابة بتبعت القراءة في رسالة JSON خفيفة لوسيط MQTT Broker على السحابة على Topic محدد (مثلاً farm/bed1/moisture). تطبيق الموبايل بيشترك في نفس الـ Topic فتوصله القراءة لحظياً.',
    chapterRef: 'Raj Kamal — Ch. 3 (Data Enrichment & Cloud)',
    imageKey: 'server',
  },
  store_and_forward: {
    id: 'store_and_forward',
    enTerm: 'Store-and-Forward Buffering',
    arTitle: 'التخزين المؤقت وقت قطع النت',
    arSubtitle: 'البوابة بتخزن القراءات في الذاكرة لحد ما النت يرجع',
    arBody:
      'لما الإنترنت يفصل، البوابة بتحفظ القراءات محلياً في Buffer، ولما يرجع بتعيد إرسالها بالترتيب. لو الـ Buffer اتملى على آخره، القراءات الزيادة بتضيع فعلاً — عشان كده حجم الـ Buffer وسرعة إعادة الإرسال مهمين.',
    chapterRef: 'Raj Kamal — Ch. 3 (Data Consolidation & Edge)',
    imageKey: 'spi-sd',
  },
  solar_battery_power: {
    id: 'solar_battery_power',
    enTerm: 'Solar Panel → Charge Controller → Battery',
    arTitle: 'الشمس بتشحن البطارية والبطارية بتشغّل العقدة',
    arSubtitle: 'توصيل اللوح الشمسي بالبطارية صحيح ومهم للاستمرارية',
    arBody:
      'اللوح الشمسي بيحوّل ضوء الشمس لكهرباء تشحن البطارية عن طريق منظم شحن (Charge Controller) يحميها من الشحن الزائد، والبطارية بتدي جهد ثابت للعقدة بالليل أو في الغيوم.',
    chapterRef: 'Raj Kamal — Ch. 2 (Power Management)',
    imageKey: 'solar-field',
    isSimplification: true,
    simplificationNoteAr: 'تبسيط محاكاة: منظم الشحن (Charge Controller) مدمج تلقائياً في وصلة اللوح الشمسي بالبطارية.',
  },
  security_access: {
    id: 'security_access',
    enTerm: 'Device Identity vs Access Management',
    arTitle: 'الهوية لوحدها مش كفاية — لازم صلاحية ومصادقة',
    arSubtitle: 'المخترق ممكن يقلد عنوان أو يحاول يدخل الشبكة',
    arBody:
      'كل جهاز ليه هوية (Device ID / MAC)، لكن إدارة الوصول (Access Management) والمصادقة (Authentication) في البوابة هي اللي بتحدد مين مسموحله يبعت ويستقبل، وتطرد أي جهاز دخيل من القائمة.',
    chapterRef: 'Raj Kamal — Ch. 4 (Privacy, Security & Governance)',
    imageKey: 'padlock',
  },
  internal_buses: {
    id: 'internal_buses',
    enTerm: 'UART / I2C / SPI Internal Buses',
    arTitle: 'ناقلات البيانات جوه الجهاز',
    arSubtitle: 'TX/RX و SDA/SCL و MOSI/MISO — كل خط وليه وظيفته',
    arBody:
      'جوه البوردة الواحدة: UART (TX/RX) للاتصال التسلسلي المباشر، I2C (SDA/SCL) لربط كذا حساس بسلكين، SPI (MOSI/MISO/SCK) للسرعات العالية، و ADC/GPIO لقراءة الحساسات وتشغيل المخرجات.',
    chapterRef: 'Raj Kamal — Ch. 2 (Embedded Computing & Buses)',
    imageKey: 'uart',
  },
  range_tradeoff: {
    id: 'range_tradeoff',
    enTerm: 'Range vs Bandwidth vs Power Trade-off',
    arTitle: 'المدى والاستهلاك والسرعة',
    arSubtitle: 'مفيش راديو واحد مثالي لكل حاجة',
    arBody:
      'NFC للمسافات القريبة جداً (سم)، Bluetooth للمدى القصير (~10م)، ZigBee لمدى متوسط واستهلاك قليل مع Mesh، Wi-Fi لسرعة عالية واستهلاك كهرباء أكبر، والخلوي (Cellular) لأبعد مدى بس محتاج SIM وطاقة أعلى.',
    chapterRef: 'Raj Kamal — Ch. 2 (Communication Protocols)',
    imageKey: 'cell-tower',
    isSimplification: true,
    simplificationNoteAr: 'تبسيط محاكاة: مسافات مشهد الـ 3D مصغرة نسبياً عشان تناسب الشاشة، والمدى الحقيقي مكتوب في بطاقة كل قطعة.',
  },
};
