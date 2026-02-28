import { vi } from 'vitest';

const mockMediaStream = {
  getTracks: () => [{ stop: () => {} }],
};

const createMockAudioContext = () => ({
  createAnalyser: () => ({
    fftSize: 256,
    frequencyBinCount: 128,
    getByteFrequencyData: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
  createMediaStreamSource: vi.fn().mockReturnValue({
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
  close: vi.fn().mockResolvedValue(undefined),
  resume: vi.fn().mockResolvedValue(undefined),
  suspend: vi.fn().mockResolvedValue(undefined),
});

const mockSpeechSynthesis = {
  speak: vi.fn(),
  cancel: vi.fn(),
  pause: vi.fn(),
  resume: vi.fn(),
  getVoices: vi.fn().mockReturnValue([
    { name: 'Spanish Voice', lang: 'es-ES' },
    { name: 'English Voice', lang: 'en-US' },
  ]),
  pending: false,
  speaking: false,
  paused: false,
};

class MockMediaRecorder {
  state: string = 'inactive';
  ondataavailable: ((event: any) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((event: any) => void) | null = null;
  
  start(_interval?: number) {
    this.state = 'recording';
  }
  
  stop() {
    this.state = 'inactive';
    if (this.ondataavailable) {
      this.ondataavailable({ data: new Blob(['test'], { type: 'audio/webm' }) });
    }
    if (this.onstop) {
      this.onstop();
    }
  }
}

class MockSpeechSynthesisUtterance {
  lang: string = '';
  rate: number = 1;
  volume: number = 1;
  pitch: number = 1;
  voice: any = null;
  text: string = '';
  onstart: ((event: any) => void) | null = null;
  onend: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;
  onboundary: ((event: any) => void) | null = null;
  
  constructor(text: string) {
    this.text = text;
  }
}

class MockAudio {
  play: () => Promise<void>;
  pause: () => void;
  load: () => Promise<void>;
  currentTime: number = 0;
  duration: number = 0;
  volume: number = 1;
  muted: boolean = false;
  src: string = '';
  
  constructor() {
    this.play = vi.fn().mockResolvedValue(undefined);
    this.pause = vi.fn();
    this.load = vi.fn().mockResolvedValue(undefined);
  }
}

class MockSpeechRecognition {
  continuous: boolean = false;
  interimResults: boolean = false;
  lang: string = 'es-ES';
  maxAlternatives: number = 1;
  onaudioend: ((event: any) => void) | null = null;
  onaudiostart: ((event: any) => void) | null = null;
  onend: ((event: any) => void) | null = null;
  onerror: ((event: any) => void) | null = null;
  onnomatch: ((event: any) => void) | null = null;
  onresult: ((event: any) => void) | null = null;
  onsoundend: ((event: any) => void) | null = null;
  onsoundstart: ((event: any) => void) | null = null;
  onspeechend: ((event: any) => void) | null = null;
  onspeechstart: ((event: any) => void) | null = null;
  onstart: ((event: any) => void) | null = null;
  
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();
}

function createMockGetUserMedia() {
  return vi.fn().mockResolvedValue(mockMediaStream);
}

(global as any).navigator = {
  mediaDevices: {
    getUserMedia: createMockGetUserMedia(),
    enumerateDevices: vi.fn().mockResolvedValue([]),
  },
  permissions: {
    query: vi.fn().mockResolvedValue({ state: 'granted' }),
  },
  userAgent: 'test-agent',
};

(global as any).AudioContext = createMockAudioContext;
(global as any).webkitAudioContext = createMockAudioContext;

(global as any).window = {
  AudioContext: createMockAudioContext,
  webkitAudioContext: createMockAudioContext,
  speechSynthesis: mockSpeechSynthesis,
  SpeechSynthesis: vi.fn().mockImplementation(() => mockSpeechSynthesis),
  SpeechRecognition: MockSpeechRecognition,
  webkitSpeechRecognition: MockSpeechRecognition,
  Audio: MockAudio,
  SpeechSynthesisUtterance: MockSpeechSynthesisUtterance,
  MediaRecorder: MockMediaRecorder,
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
};

(global as any).window.SpeechRecognition = MockSpeechRecognition;
(global as any).window.webkitSpeechRecognition = MockSpeechRecognition;

(global as any).document = {
  querySelectorAll: vi.fn().mockReturnValue([]),
  querySelector: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  createElement: vi.fn().mockReturnValue({
    setAttribute: vi.fn(),
    getAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    appendChild: vi.fn(),
    removeChild: vi.fn(),
    style: {},
    classList: {
      add: vi.fn(),
      remove: vi.fn(),
      toggle: vi.fn(),
    },
  }),
  body: {
    classList: {
      add: vi.fn(),
      remove: vi.fn(),
      toggle: vi.fn(),
      contains: vi.fn().mockReturnValue(false),
    },
    appendChild: vi.fn(),
    removeChild: vi.fn(),
  },
};

(global as any).fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: vi.fn().mockResolvedValue({}),
  text: vi.fn().mockResolvedValue(''),
  blob: vi.fn().mockResolvedValue(new Blob()),
  headers: new Map(),
});

(global as any).MediaRecorder = MockMediaRecorder;
(global as any).SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
(global as any).Blob = class Blob {
  size: number;
  type: string;
  
  constructor(data?: any, options?: any) {
    this.size = data ? JSON.stringify(data).length : 0;
    this.type = options?.type || '';
  }
  
  text = vi.fn().mockResolvedValue('');
  arrayBuffer = vi.fn().mockResolvedValue(new ArrayBuffer(0));
  stream = vi.fn();
  slice = vi.fn();
};

(global as any).File = class File {
  name: string;
  size: number;
  type: string;
  
  constructor(data: any[], filename: string, options?: any) {
    this.name = filename;
    this.size = data ? JSON.stringify(data).length : 0;
    this.type = options?.type || '';
  }
  
  text = vi.fn().mockResolvedValue('');
  arrayBuffer = vi.fn().mockResolvedValue(new ArrayBuffer(0));
  stream = vi.fn();
  slice = vi.fn();
};

(global as any).URL = class URL {
  href: string;
  origin: string;
  pathname: string;
  search: string;
  hash: string;
  
  constructor(url: string) {
    this.href = url;
    this.origin = 'http://localhost';
    this.pathname = '/';
    this.search = '';
    this.hash = '';
  }
};

(global as any).URLSearchParams = class URLSearchParams {
  private params = new Map();
  
  constructor(_init?: any) {}
  
  get = vi.fn();
  set = vi.fn();
  delete = vi.fn();
  has = vi.fn().mockReturnValue(false);
  entries = vi.fn().mockReturnValue([]);
  keys = vi.fn().mockReturnValue([]);
  values = vi.fn().mockReturnValue([]);
  forEach = vi.fn();
  toString = vi.fn().mockReturnValue('');
};
