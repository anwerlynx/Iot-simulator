export interface ModelCredit {
  id: number;
  title: string;
  author: string;
  url: string;
  license: 'CC BY' | 'Free Standard';
  category: 'shared' | 'farm' | 'home' | 'factory' | 'traffic' | 'street' | 'iot';
  file: string;
}

export const MODEL_CREDITS: ModelCredit[] = [
  { id: 1, title: 'Low Poly Tree Pack', author: 'louieoliva', url: 'https://sketchfab.com/3d-models/low-poly-tree-pack-ea6e844754da494a9c38501b4fff92ad', license: 'CC BY', category: 'shared', file: 'models/shared/trees.glb' },
  { id: 4, title: 'Classic Park Bench (Low Poly)', author: 'Berk Gedik', url: 'https://sketchfab.com/3d-models/classic-park-bench-low-poly-01a5b64427984632bb44242da3813bb1', license: 'CC BY', category: 'shared', file: 'models/shared/bench.glb' },
  { id: 9, title: 'Low Poly Farm V2', author: 'EdwiixGG (@Edwin3D)', url: 'https://sketchfab.com/3d-models/low-poly-farm-v2-0e91a96ca6ee44569cf94972e30b5be4', license: 'CC BY', category: 'farm', file: 'models/farm/farm-v2.glb' },
  { id: 11, title: 'Tractor Low Poly Farming', author: 'samaru (@samaru3D)', url: 'https://sketchfab.com/3d-models/tractor-low-poly-farming-61bd830ac58b46778fa5d3fe30bce842', license: 'CC BY', category: 'farm', file: 'models/farm/tractor.glb' },
  { id: 13, title: 'Irrigation sprinkler', author: 'Abokhalil', url: 'https://sketchfab.com/3d-models/irrigation-sprinkler-7b8df94239d5415b8f37e9d0c47c813c', license: 'CC BY', category: 'farm', file: 'models/farm/sprinkler.glb' },
  { id: 14, title: 'Overhead Water tank', author: 'Nodeaxis Interactive (@ar.jethin)', url: 'https://sketchfab.com/3d-models/overhead-water-tank-1745c92e50b441c6bf6588e11cdba538', license: 'CC BY', category: 'farm', file: 'models/farm/water-tank.glb' },
  { id: 15, title: 'Weather Station', author: 'TrentPierce', url: 'https://sketchfab.com/3d-models/weather-station-ede03d7195c346b5b43bb20c9de2a421', license: 'CC BY', category: 'farm', file: 'models/farm/weather-station.glb' },
  { id: 19, title: 'Low Poly House Interior', author: 'Paolo Mercogliano (@paolo.mercoglia)', url: 'https://sketchfab.com/3d-models/low-poly-house-interior-62b1714ef66f4e0d9f42dcd12efb3f52', license: 'CC BY', category: 'home', file: 'models/home/house-interior.glb' },
  { id: 20, title: 'Air Conditioner', author: 'Daniyal Malik', url: 'https://sketchfab.com/3d-models/air-conditioner-777cbe0d26aa4f1588050419ec24f4e4', license: 'CC BY', category: 'home', file: 'models/home/ac-unit.glb' },
  { id: 21, title: 'Smart Lamp', author: 'fchaolshi', url: 'https://sketchfab.com/3d-models/smart-lamp-b81958f85ca74aed8852916429719b74', license: 'CC BY', category: 'iot', file: 'models/iot/smart-lamp.glb' },
  { id: 22, title: 'Simple smoke detector', author: 'Sousinho', url: 'https://sketchfab.com/3d-models/simple-smoke-detector-8db756d4c1564f3197f2415ec2ef7fec', license: 'CC BY', category: 'home', file: 'models/home/smoke-detector.glb' },
  { id: 23, title: 'Security Camera (with Animations & Textures)', author: 'TampaJoey', url: 'https://sketchfab.com/3d-models/security-camera-with-animations-textures-631834aba23f43a482e4de7120d68d19', license: 'CC BY', category: 'iot', file: 'models/iot/security-camera.glb' },
  { id: 25, title: 'warehouse FREE LOW-POLY FOR GAMES', author: 'dasy444 (@dasy444)', url: 'https://sketchfab.com/3d-models/warehouse-free-low-poly-for-games-32eeb06ebf8a45db85ea5f98b26f33de', license: 'Free Standard', category: 'factory', file: 'models/factory/warehouse-slice.glb' },
  { id: 28, title: 'Warehouse Shelving Unit', author: 'jimbogies', url: 'https://sketchfab.com/3d-models/warehouse-shelving-unit-788cc9b477684951934ff8b1ebb978e1', license: 'CC BY', category: 'factory', file: 'models/factory/shelving.glb' },
  { id: 29, title: 'Forklift with Rig', author: 'Daniel Orozco (@danorzc)', url: 'https://sketchfab.com/3d-models/forklift-with-rig-bb8b8dab8b4c4fc1ac6af310b70f1b6e', license: 'CC BY', category: 'factory', file: 'models/factory/forklift-rig.glb' },
  { id: 30, title: 'Low-Poly Conveyor for SCADA & HMI', author: 'bucbucket (@bucbucket)', url: 'https://sketchfab.com/3d-models/low-poly-conveyor-for-scada-hmi-fe72a89566b04b45b79d3e9297a6a5cf', license: 'CC BY', category: 'factory', file: 'models/factory/conveyor.glb' },
  { id: 31, title: 'Robotic Arm', author: 'SLASH / RENDAR (@SLASH-RENDAR)', url: 'https://sketchfab.com/3d-models/robotic-arm-bf82d2c6b8ff4ac183098d51b7cc4896', license: 'CC BY', category: 'factory', file: 'models/factory/robot-arm.glb' },
  { id: 32, title: 'Low Poly City', author: 'AlessioPassera (@AlessioPassera)', url: 'https://sketchfab.com/3d-models/low-poly-city-675a63829c2f475da42b187cc86d7ea0', license: 'CC BY', category: 'traffic', file: 'models/traffic/low-poly-city.glb' },
  { id: 33, title: 'Traffic Lights [Street Assets Vol. 02]', author: 'Alt (@whisper.alt)', url: 'https://sketchfab.com/3d-models/traffic-lights-street-assets-vol-02-ab3efdd259a54d4aba5f878eacbe3f20', license: 'CC BY', category: 'traffic', file: 'models/traffic/traffic-lights.glb' },
  { id: 34, title: 'Pedestrian Traffic Light', author: 'ASA21', url: 'https://sketchfab.com/3d-models/pedestrian-traffic-light-2f720ea69cb2407ba8598c02305ce524', license: 'CC BY', category: 'traffic', file: 'models/traffic/pedestrian-light.glb' },
  { id: 35, title: 'Generic Sedan Car', author: 'assetfactory (@assetfactory)', url: 'https://sketchfab.com/3d-models/generic-sedan-car-d43114aa25b144f0a11c564d74aaac1b', license: 'Free Standard', category: 'traffic', file: 'models/traffic/sedan.glb' },
  { id: 36, title: 'European Delivery Van', author: 'Evan Hiltz (@evan.hiltz)', url: 'https://sketchfab.com/3d-models/european-delivery-van-0b2f1ad95a79419f9a092420024d329c', license: 'CC BY', category: 'traffic', file: 'models/traffic/van.glb' },
  { id: 37, title: 'City Bus - rigged | РоАЗ-5236', author: 'Yo.Ri (@grox777)', url: 'https://sketchfab.com/3d-models/city-bus-rigged-5236-36646fcf41da498ca24a02f4b6fb1d95', license: 'CC BY', category: 'traffic', file: 'models/traffic/city-bus.glb' },
  { id: 38, title: 'Bus Stop [Low Poly]', author: 'Islide', url: 'https://sketchfab.com/3d-models/bus-stop-low-poly-6c129121b1474f24816fa5244394f4a0', license: 'CC BY', category: 'traffic', file: 'models/traffic/bus-stop.glb' },
  { id: 39, title: 'People at Restaurant Street', author: '@agung.ihackstuff', url: 'https://sketchfab.com/3d-models/people-at-restaurant-street-95322707c129486f990e9f9fa394d4dc', license: 'CC BY', category: 'street', file: 'models/street/restaurant-street.glb' },
  { id: 40, title: 'Street light', author: 'Mehdi Shahsavan (@ahmagh2e)', url: 'https://sketchfab.com/3d-models/street-light-a7021b383f9a438a9e96a3d4b9b1c27a', license: 'CC BY', category: 'street', file: 'models/street/street-light.glb' },
  { id: 41, title: 'Lamppost with CCTV cameras', author: 'warchq (@ewarchq)', url: 'https://sketchfab.com/3d-models/lamppost-with-cctv-cameras-ec0c6852860b4b0e9553d3778d13650b', license: 'CC BY', category: 'street', file: 'models/street/lamppost-cctv.glb' },
  { id: 42, title: 'Arduino Uno R3, Elegoo', author: 'Lassi Kaukonen (@thesidekick)', url: 'https://sketchfab.com/3d-models/arduino-uno-r3-elegoo-69d58a27ae814b429e39b2c19d648cdd', license: 'CC BY', category: 'iot', file: 'models/iot/arduino-uno-r3.glb' },
  { id: 43, title: 'ESP32 WROOM 32 - Low Poly Photorealistic', author: 'wojteX (@wojteX)', url: 'https://sketchfab.com/3d-models/esp32-wroom-32-low-poly-photorealistic-af0851c326ef4cbaa42439f801acbe98', license: 'CC BY', category: 'iot', file: 'models/iot/esp32-wroom-v2.glb' },
  { id: 44, title: 'Raspberry Pi 3', author: 'JoSaCo', url: 'https://sketchfab.com/3d-models/raspberry-pi-3-2d308283fc0f4d27b81f17a2793c5c4d', license: 'CC BY', category: 'iot', file: 'models/iot/raspberry-pi.glb' },
  { id: 45, title: 'PIR Sensor', author: 'Zeyad Ibrahim Hamed (@ZeyadIbrahimHamed)', url: 'https://sketchfab.com/3d-models/pir-sensor-2f64edc09d4c4be5aaa26acecacb36ea', license: 'CC BY', category: 'iot', file: 'models/iot/pir-zeyad.glb' },
  { id: 46, title: 'DHT22 Temperature Sensor Module', author: 'YouniqueĪdeaStudio (@sinnervoncrawsz)', url: 'https://sketchfab.com/3d-models/dht22-temperature-sensor-module-c46a658784034c679e4907bbddad0093', license: 'CC BY', category: 'iot', file: 'models/iot/dht22.glb' },
  { id: 47, title: 'DISTANCE SENSOR - dummy (HC-SR04)', author: 'YouniqueĪdeaStudio (@sinnervoncrawsz)', url: 'https://sketchfab.com/3d-models/distance-sensor-dummy-7f3c064412414b628e216e2d3e9b0922', license: 'CC BY', category: 'iot', file: 'models/iot/ultrasonic.glb' },
  { id: 48, title: 'Sensor de Gás e Fumaça MQ-2', author: 'Robótica Paraná (@roboticaparana)', url: 'https://sketchfab.com/3d-models/sensor-de-gas-e-fumaca-mq-2-ad43e8754f374ab98a086ff19d78777a', license: 'CC BY', category: 'iot', file: 'models/iot/mq2.glb' },
  { id: 49, title: 'Router with antennas', author: 'assetfactory (@assetfactory)', url: 'https://sketchfab.com/3d-models/router-with-antennas-53f359380d704088bbfd8d108209b57a', license: 'Free Standard', category: 'iot', file: 'models/iot/router.glb' },
  { id: 50, title: 'Solar Panel', author: 'rivetech (@rivetech)', url: 'https://sketchfab.com/3d-models/solar-panel-83483a66f8974d7e8f2e7bbde518d606', license: 'CC BY', category: 'iot', file: 'models/iot/solar-rivetech.glb' },
  { id: 51, title: 'Akku 18650', author: 'Adwers (@Adwers)', url: 'https://sketchfab.com/3d-models/akku-18650-91fd89c55eac4a678544974edbfbcb63', license: 'CC BY', category: 'iot', file: 'models/iot/battery-18650.glb' },
  { id: 52, title: 'Water Pump', author: 'OOtis_Pro (@Mohit.Lodhi)', url: 'https://sketchfab.com/3d-models/water-pump-76ca12fd7aec4748b96445892b1a5d95', license: 'CC BY', category: 'iot', file: 'models/iot/water-pump.glb' },
  { id: 53, title: 'Server V2 console', author: 'Sketchfab Creator', url: 'https://sketchfab.com/3d-models/server-v2-console-f24594ece9634cec9c1210c041838371', license: 'CC BY', category: 'iot', file: 'models/iot/server-v2.glb' },
  { id: 54, title: 'Ecobee Smart Thermostat', author: 'Sketchfab Creator', url: 'https://sketchfab.com/3d-models/ecobee-smart-thermostat-7361efda93db4d4298277f4c62870bc1', license: 'CC BY', category: 'iot', file: 'models/iot/thermostat-ecobee.glb' },
  { id: 55, title: 'Smartphone', author: 'assetfactory (@assetfactory)', url: 'https://sketchfab.com/3d-models/smartphone-58344807dfc54a2f807e6af4ddd5af38', license: 'Free Standard', category: 'iot', file: 'models/iot/smartphone.glb' },
];
