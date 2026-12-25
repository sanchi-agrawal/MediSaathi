// Phone makers whose battery savers are known to delay or drop scheduled
// reminders, with short steps for each. Pure, so it can be unit tested.

export type Maker = 'xiaomi' | 'samsung' | 'oneplus' | 'oppo' | 'realme' | 'vivo';

export interface MakerGuide {
  maker: Maker;
  label: string;
  steps: string[];
}

const GUIDES: Record<Maker, Omit<MakerGuide, 'maker'>> = {
  xiaomi: {
    label: 'Xiaomi, Redmi or POCO',
    steps: [
      'In App info, turn on Autostart.',
      'In App info → Battery saver, choose No restrictions.',
    ],
  },
  samsung: {
    label: 'Samsung',
    steps: [
      'In App info → Battery, choose Unrestricted.',
      'In Settings → Battery → Background usage limits, make sure MediSaathi is not in Sleeping or Deep sleeping apps.',
    ],
  },
  oneplus: {
    label: 'OnePlus',
    steps: ['In App info → Battery usage, turn on Allow background activity and Allow auto launch.'],
  },
  oppo: {
    label: 'Oppo',
    steps: ['In App info → Battery usage, turn on Allow background activity and Allow auto launch.'],
  },
  realme: {
    label: 'Realme',
    steps: ['In App info → Battery usage, turn on Allow background activity and Allow auto launch.'],
  },
  vivo: {
    label: 'Vivo or iQOO',
    steps: [
      'In App info → Battery, allow high background power consumption.',
      'If your phone has i Manager → App manager → Autostart, turn it on for MediSaathi.',
    ],
  },
};

const PATTERNS: [RegExp, Maker][] = [
  [/xiaomi|redmi|poco/, 'xiaomi'],
  [/samsung/, 'samsung'],
  [/oneplus/, 'oneplus'],
  [/realme/, 'realme'],
  [/oppo/, 'oppo'],
  [/vivo|iqoo/, 'vivo'],
];

/** Detect from Android's Build.MANUFACTURER and Build.BRAND. Null for other makers. */
export function detectMaker(manufacturer?: string | null, brand?: string | null): MakerGuide | null {
  const text = `${brand ?? ''} ${manufacturer ?? ''}`.toLowerCase();
  for (const [pattern, maker] of PATTERNS) {
    if (pattern.test(text)) return { maker, ...GUIDES[maker] };
  }
  return null;
}
