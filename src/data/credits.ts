export interface ModelCredit {
  id: number;
  title: string;
  author: string;
  url: string;
  license: 'CC BY' | 'CC BY-NC' | 'Free Standard';
  category: 'farm' | 'iot';
  file: string;
}

export const MODEL_CREDITS: ModelCredit[] = [
  { id: 1, title: 'Low Poly Farm', author: 'BConnolly', url: 'https://sketchfab.com/3d-models/low-poly-farm-4ee929f6f461470f9e97f8f0e5c004e1', license: 'CC BY-NC', category: 'farm', file: 'models/farm/low-poly-farm.glb' },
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
