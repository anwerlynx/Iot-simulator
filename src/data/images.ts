declare global {
  interface Window {
    [key: `__IOT_IMG_${number}__`]: string | undefined;
  }
}

const KEYS = [
  'arduino',
  'barcode',
  'battery',
  'bluetooth',
  'board',
  'camera',
  'cell-tower',
  'chat-phone',
  'code-screen',
  'dry-soil',
  'esp32',
  'ethernet',
  'factory',
  'fan',
  'farmer',
  'fingerprint',
  'gateway',
  'gps',
  'greenhouse',
  'gsm',
  'hacker',
  'i2c-oled',
  'keypad',
  'laptop-web',
  'lcd',
  'light-sensor',
  'mesh-field',
  'motion-sensor',
  'nfc',
  'padlock',
  'phone-app',
  'pump',
  'qr-code',
  'raspberry',
  'relay',
  'rfid',
  'satellite',
  'server',
  'sim-card',
  'smart-bulb',
  'smart-meter',
  'smartwatch',
  'soil-sensor',
  'solar-field',
  'spi-sd',
  'temp-sensor',
  'thermostat',
  'uart',
  'usb',
  'valve',
  'zigbee',
] as const;

export type ImageKey = (typeof KEYS)[number];

export function getImage(key: ImageKey): string {
  const idx = KEYS.indexOf(key);
  if (idx === -1) return '';
  return (window[`__IOT_IMG_${idx}__`] as string | undefined) ?? '';
}
