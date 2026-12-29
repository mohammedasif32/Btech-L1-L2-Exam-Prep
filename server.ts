import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TEACHER_PIN = process.env.TEACHER_PIN || '2026';

type DojoGameId = 'binary-blitz' | 'hardware-snap' | 'network-rush' | 'command-clash';

interface DojoChallenge {
  id: string;
  gameId: DojoGameId;
  prompt: string;
  detail?: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  explanation: string;
  timeLimitSec: number;
}

interface DojoPlayer {
  id: string;
  name: string;
  score: number;
  streak: number;
  answeredCurrent: boolean;
  lastCorrect?: boolean;
  isHost: boolean;
  connected: boolean;
  avatarColor: string;
  ws?: WebSocket;
}

interface ServerRoom {
  code: string;
  gameId: DojoGameId;
  status: 'lobby' | 'playing' | 'round-result' | 'finished';
  roundIndex: number;
  totalRounds: number;
  roundStartedAt: number;
  roundEndsAt: number;
  challenges: DojoChallenge[];
  currentChallenge: DojoChallenge | null;
  players: Map<string, DojoPlayer>;
  timer?: NodeJS.Timeout;
  lastExplanation?: string;
}

const AVATAR_COLORS = ['#40A5D3', '#4DA994', '#56AA4A', '#0284C7', '#0F766E', '#15803D', '#2563EB', '#0D9488'];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toBin8(n: number): string {
  return n.toString(2).padStart(8, '0');
}

function generateChallenges(gameId: DojoGameId, count = 6): DojoChallenge[] {
  if (gameId === 'binary-blitz') {
    const pool = shuffle([13, 19, 25, 29, 37, 42, 45, 53, 66, 74, 85, 90, 93, 102, 130, 150, 170, 200]).slice(0, count);
    return pool.map((val, idx) => {
      const askToDenary = idx % 2 === 0;
      const distractors = new Set<number>();
      while (distractors.size < 3) {
        const delta = shuffle([-16, -8, -4, -2, -1, 1, 2, 4, 8, 16, 32])[0];
        const cand = Math.max(1, Math.min(255, val + delta));
        if (cand !== val) distractors.add(cand);
      }
      const choices = shuffle([val, ...Array.from(distractors)]);
      const options = choices.map((c, ci) => ({
        id: ['a', 'b', 'c', 'd'][ci],
        text: askToDenary ? String(c) : toBin8(c),
      }));
      const correctOptionId = options[choices.indexOf(val)].id;
      const activeWeights = [128, 64, 32, 16, 8, 4, 2, 1].filter((w) => (val & w) !== 0).join(' + ');
      return {
        id: `bin-${idx}-${val}`,
        gameId,
        prompt: askToDenary
          ? `Convert 8-bit binary ${toBin8(val)} to denary:`
          : `Convert denary ${val} into 8-bit binary:`,
        detail: 'Weights: 128 · 64 · 32 · 16 · 8 · 4 · 2 · 1',
        options,
        correctOptionId,
        explanation: `${toBin8(val)} = ${activeWeights} = ${val}.`,
        timeLimitSec: 20,
      };
    });
  }

  if (gameId === 'hardware-snap') {
    const bank: Omit<DojoChallenge, 'id' | 'gameId' | 'timeLimitSec'>[] = [
      {
        prompt: 'Which memory loses everything when power is switched off?',
        options: [
          { id: 'a', text: 'RAM' },
          { id: 'b', text: 'ROM' },
          { id: 'c', text: 'NVMe SSD' },
          { id: 'd', text: 'USB drive' },
        ],
        correctOptionId: 'a',
        explanation: 'RAM is volatile memory holding currently open programs.',
      },
      {
        prompt: 'Which CPU part performs maths (+, -) and logic checks (>, <)?',
        options: [
          { id: 'a', text: 'Control Unit' },
          { id: 'b', text: 'ALU' },
          { id: 'c', text: 'ROM' },
          { id: 'd', text: 'NIC' },
        ],
        correctOptionId: 'b',
        explanation: 'The Arithmetic Logic Unit (ALU) runs calculations and comparisons.',
      },
      {
        prompt: 'Which software manages memory, drivers and user logins?',
        options: [
          { id: 'a', text: 'Web browser' },
          { id: 'b', text: 'Operating system' },
          { id: 'c', text: 'Spreadsheet' },
          { id: 'd', text: 'Photo editor' },
        ],
        correctOptionId: 'b',
        explanation: 'Operating systems are system software managing core hardware and files.',
      },
      {
        prompt: 'Which component holds permanent startup instructions (BIOS/UEFI)?',
        options: [
          { id: 'a', text: 'Cache' },
          { id: 'b', text: 'Registers' },
          { id: 'c', text: 'ROM' },
          { id: 'd', text: 'RAM' },
        ],
        correctOptionId: 'c',
        explanation: 'ROM is non-volatile memory storing boot firmware.',
      },
      {
        prompt: 'Which device works as BOTH input and output?',
        options: [
          { id: 'a', text: 'Barcode scanner' },
          { id: 'b', text: 'Touchscreen' },
          { id: 'c', text: 'Speakers' },
          { id: 'd', text: 'Microphone' },
        ],
        correctOptionId: 'b',
        explanation: 'A touchscreen displays output and detects finger input.',
      },
      {
        prompt: 'What is the correct CPU cycle order?',
        options: [
          { id: 'a', text: 'Decode → Fetch → Execute' },
          { id: 'b', text: 'Fetch → Decode → Execute' },
          { id: 'c', text: 'Execute → Decode → Fetch' },
          { id: 'd', text: 'Fetch → Save → Print' },
        ],
        correctOptionId: 'b',
        explanation: 'The CPU fetches an instruction, decodes it, then executes it.',
      },
      {
        prompt: 'Why is an SSD better than an HDD for a travelling student laptop?',
        options: [
          { id: 'a', text: 'No moving parts, shock-resistant & faster' },
          { id: 'b', text: 'Clears files on shutdown for privacy' },
          { id: 'c', text: 'Uses spinning magnetic platters' },
          { id: 'd', text: 'Increases monitor resolution' },
        ],
        correctOptionId: 'a',
        explanation: 'Flash storage has no moving parts so bumps are less likely to damage it.',
      },
      {
        prompt: 'Which flowchart shape marks a Yes/No decision?',
        options: [
          { id: 'a', text: 'Oval' },
          { id: 'b', text: 'Rectangle' },
          { id: 'c', text: 'Diamond' },
          { id: 'd', text: 'Parallelogram' },
        ],
        correctOptionId: 'c',
        explanation: 'A Diamond always asks a branching Yes/No decision question.',
      },
    ];
    return shuffle(bank).slice(0, count).map((item, idx) => ({
      ...item,
      id: `hw-${idx}`,
      gameId,
      timeLimitSec: 15,
    }));
  }

  if (gameId === 'network-rush') {
    const bank: Omit<DojoChallenge, 'id' | 'gameId' | 'timeLimitSec'>[] = [
      {
        prompt: 'Which network connects Bluetooth earbuds to a phone?',
        options: [
          { id: 'a', text: 'WAN' },
          { id: 'b', text: 'PAN' },
          { id: 'c', text: 'LAN' },
          { id: 'd', text: 'ISP' },
        ],
        correctOptionId: 'b',
        explanation: 'A Personal Area Network (PAN) spans a few metres around one user.',
      },
      {
        prompt: 'Which device links a college LAN to the wider internet (WAN)?',
        options: [
          { id: 'a', text: 'Switch' },
          { id: 'b', text: 'Router' },
          { id: 'c', text: 'Keyboard' },
          { id: 'd', text: 'Patch cable' },
        ],
        correctOptionId: 'b',
        explanation: 'Routers forward traffic between separate networks such as LAN and WAN.',
      },
      {
        prompt: 'Which cable sends data as pulses of light?',
        options: [
          { id: 'a', text: 'Copper Cat6' },
          { id: 'b', text: 'Fibre optic' },
          { id: 'c', text: 'Coaxial' },
          { id: 'd', text: 'HDMI' },
        ],
        correctOptionId: 'b',
        explanation: 'Fibre optic uses glass fibres and light pulses for high-speed long links.',
      },
      {
        prompt: 'In a star topology, what happens if ONE PC cable breaks?',
        options: [
          { id: 'a', text: 'All PCs stop working' },
          { id: 'b', text: 'Only that PC loses connection' },
          { id: 'c', text: 'The router explodes' },
          { id: 'd', text: 'All passwords reset' },
        ],
        correctOptionId: 'b',
        explanation: 'Because every device has its own cable to the switch, others stay online.',
      },
      {
        prompt: 'What does "latency" measure?',
        options: [
          { id: 'a', text: 'Delay before data starts arriving (ms)' },
          { id: 'b', text: 'Hard drive storage size (GB)' },
          { id: 'c', text: 'Number of CPU cores' },
          { id: 'd', text: 'Monitor refresh rate' },
        ],
        correctOptionId: 'a',
        explanation: 'Lower latency means faster responsiveness with less lag.',
      },
      {
        prompt: 'Which modern Wi-Fi standard handles busy classrooms best?',
        options: [
          { id: 'a', text: 'Wi-Fi 6 (802.11ax)' },
          { id: 'b', text: 'Infrared' },
          { id: 'c', text: 'Dial-up' },
          { id: 'd', text: '2G EDGE' },
        ],
        correctOptionId: 'a',
        explanation: 'Wi-Fi 6 boosts capacity and reduces congestion in crowded spaces.',
      },
      {
        prompt: 'How long does 1,600 Megabits take at 80 Mbps?',
        options: [
          { id: 'a', text: '2 seconds' },
          { id: 'b', text: '20 seconds' },
          { id: 'c', text: '80 seconds' },
          { id: 'd', text: '200 seconds' },
        ],
        correctOptionId: 'b',
        explanation: '1,600 ÷ 80 = 20 seconds.',
      },
    ];
    return shuffle(bank).slice(0, count).map((item, idx) => ({
      ...item,
      id: `net-${idx}`,
      gameId,
      timeLimitSec: 15,
    }));
  }

  // command-clash
  const bank: Omit<DojoChallenge, 'id' | 'gameId' | 'timeLimitSec'>[] = [
    {
      prompt: 'For a 2-mark "Explain" question, what earns BOTH marks?',
      options: [
        { id: 'a', text: 'Two separate facts with no link' },
        { id: 'b', text: '1 clear point + 1 linked reason ("because/so")' },
        { id: 'c', text: 'One single word' },
        { id: 'd', text: 'Copying the question wording' },
      ],
      correctOptionId: 'b',
      explanation: 'BTEC Explain questions award 1 mark for the point and 1 for the linked reason.',
    },
    {
      prompt: 'Which law protects personal data and replaced DPA 1998?',
      options: [
        { id: 'a', text: 'UK GDPR & Data Protection Act 2018' },
        { id: 'b', text: 'Computer Misuse Act 1990' },
        { id: 'c', text: 'Copyright Act 1988' },
        { id: 'd', text: 'WEEE Regulations' },
      ],
      correctOptionId: 'a',
      explanation: 'Always cite UK GDPR and the Data Protection Act 2018 in modern exams.',
    },
    {
      prompt: 'Which malware locks files and demands payment?',
      options: [
        { id: 'a', text: 'Spyware' },
        { id: 'b', text: 'Ransomware' },
        { id: 'c', text: 'Adware' },
        { id: 'd', text: 'Cookies' },
      ],
      correctOptionId: 'b',
      explanation: 'Ransomware encrypts victim data and demands a ransom for the key.',
    },
    {
      prompt: 'How many minutes per mark should you aim for in a 60-min, 50-mark test?',
      options: [
        { id: 'a', text: '0.5 minutes per mark' },
        { id: 'b', text: '1.2 minutes per mark' },
        { id: 'c', text: '3.0 minutes per mark' },
        { id: 'd', text: '5.0 minutes per mark' },
      ],
      correctOptionId: 'b',
      explanation: '60 ÷ 50 = 1.2 minutes per mark (about 10 minutes for Q18).',
    },
    {
      prompt: 'Which test input checks a box expecting ages 16–19 as INVALID?',
      options: [
        { id: 'a', text: '16' },
        { id: 'b', text: '18' },
        { id: 'c', text: '19' },
        { id: 'd', text: '"hello"' },
      ],
      correctOptionId: 'd',
      explanation: '16 and 19 are valid boundary values; text "hello" is invalid data.',
    },
    {
      prompt: 'Which law requires safe recycling of old computers and monitors?',
      options: [
        { id: 'a', text: 'WEEE Regulations' },
        { id: 'b', text: 'Computer Misuse Act' },
        { id: 'c', text: 'Copyright Act' },
        { id: 'd', text: 'Official Secrets Act' },
      ],
      correctOptionId: 'a',
      explanation: 'WEEE covers Waste Electrical and Electronic Equipment disposal.',
    },
    {
      prompt: 'In an 8-mark "Discuss" question, what separates Level 3 from Level 1?',
      options: [
        { id: 'a', text: 'Only writing advantages in bullet points' },
        { id: 'b', text: 'Both sides, linked to scenario, explained + conclusion' },
        { id: 'c', text: 'Writing in all capital letters' },
        { id: 'd', text: 'Drawing a smiley face' },
      ],
      correctOptionId: 'b',
      explanation: 'Level 3 requires balanced pros/cons tied directly to the scenario plus a justified conclusion.',
    },
  ];
  return shuffle(bank).slice(0, count).map((item, idx) => ({
    ...item,
    id: `cmd-${idx}`,
    gameId,
    timeLimitSec: 16,
  }));
}

const rooms = new Map<string, ServerRoom>();

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? makeRoomCode() : code;
}

function serializeRoom(room: ServerRoom) {
  const players = Array.from(room.players.values())
    .map(({ ws: _ws, ...p }) => p)
    .sort((a, b) => b.score - a.score);
  const safeChallenge = room.currentChallenge
    ? room.status === 'playing'
      ? {
          id: room.currentChallenge.id,
          gameId: room.currentChallenge.gameId,
          prompt: room.currentChallenge.prompt,
          detail: room.currentChallenge.detail,
          options: room.currentChallenge.options,
          correctOptionId: '', // hidden during active play
          explanation: '',
          timeLimitSec: room.currentChallenge.timeLimitSec,
        }
      : room.currentChallenge
    : null;
  return {
    code: room.code,
    gameId: room.gameId,
    status: room.status,
    roundIndex: room.roundIndex,
    totalRounds: room.totalRounds,
    roundStartedAt: room.roundStartedAt,
    roundEndsAt: room.roundEndsAt,
    currentChallenge: safeChallenge,
    players,
    answersCount: players.filter((p) => p.answeredCurrent && p.connected).length,
    lastExplanation: room.lastExplanation,
  };
}

function broadcastRoom(room: ServerRoom) {
  const payload = JSON.stringify({ type: 'room:state', room: serializeRoom(room) });
  for (const player of room.players.values()) {
    if (player.ws && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(payload);
    }
  }
}

function endRound(room: ServerRoom) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = undefined;
  }
  if (room.status !== 'playing') return;
  room.status = 'round-result';
  room.lastExplanation = room.currentChallenge?.explanation || '';
  broadcastRoom(room);
}

function startRound(room: ServerRoom, idx: number) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = undefined;
  }
  if (idx >= room.challenges.length) {
    room.status = 'finished';
    room.currentChallenge = null;
    broadcastRoom(room);
    return;
  }
  room.roundIndex = idx;
  room.currentChallenge = room.challenges[idx];
  room.status = 'playing';
  room.lastExplanation = '';
  const now = Date.now();
  room.roundStartedAt = now;
  room.roundEndsAt = now + room.currentChallenge.timeLimitSec * 1000;
  for (const p of room.players.values()) {
    p.answeredCurrent = false;
    p.lastCorrect = undefined;
  }
  broadcastRoom(room);
  room.timer = setTimeout(() => endRound(room), room.currentChallenge.timeLimitSec * 1000 + 200);
}

// Persistent JSON storage for submitted exam attempts
const DATA_DIR = path.resolve(__dirname, 'data');
const ATTEMPTS_FILE = path.join(DATA_DIR, 'attempts.json');

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(ATTEMPTS_FILE)) fs.writeFileSync(ATTEMPTS_FILE, '[]', 'utf8');
}

function loadAttempts(): Record<string, unknown>[] {
  ensureStore();
  try {
    const raw = fs.readFileSync(ATTEMPTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAttempts(list: Record<string, unknown>[]) {
  ensureStore();
  fs.writeFileSync(ATTEMPTS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values())
      .filter((r) => r.status === 'lobby' || r.status === 'playing')
      .map((r) => ({
        code: r.code,
        gameId: r.gameId,
        status: r.status,
        playerCount: Array.from(r.players.values()).filter((p) => p.connected).length,
      }));
    res.json(list);
  });

  // Teacher PIN verification
  app.post('/api/teacher/verify', (req, res) => {
    const pin = String(req.body?.pin ?? '').trim();
    if (pin === TEACHER_PIN) {
      res.json({ ok: true });
    } else {
      res.status(401).json({ ok: false, error: 'Incorrect PIN. Ask your department lead for the Teacher Area PIN.' });
    }
  });

  // Attempts CRUD
  app.get('/api/attempts', (_req, res) => {
    res.json(loadAttempts());
  });

  app.post('/api/attempts', (req, res) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || !body.studentName || !body.id) {
      res.status(400).json({ error: 'Invalid attempt payload.' });
      return;
    }
    const list = loadAttempts();
    const existingIdx = list.findIndex((a) => a.id === body.id);
    if (existingIdx >= 0) {
      list[existingIdx] = body;
    } else {
      list.unshift(body);
    }
    saveAttempts(list.slice(0, 500));
    res.json({ ok: true, attempt: body });
  });

  app.patch('/api/attempts/:id', (req, res) => {
    const id = req.params.id;
    const list = loadAttempts();
    const idx = list.findIndex((a) => a.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Attempt not found.' });
      return;
    }
    const merged = { ...list[idx], ...req.body, id };
    list[idx] = merged;
    saveAttempts(list);
    res.json({ ok: true, attempt: merged });
  });

  app.delete('/api/attempts/:id', (req, res) => {
    const id = req.params.id;
    const list = loadAttempts().filter((a) => a.id !== id);
    saveAttempts(list);
    res.json({ ok: true });
  });

  // Vite middleware in dev, dist in prod
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/dojo' });

  wss.on('connection', (ws) => {
    let joinedRoomCode: string | null = null;
    let playerId: string | null = null;

    const sendError = (message: string) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'room:error', message }));
      }
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        sendError('Invalid message format.');
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:create') {
        const name = String(msg.name || '').trim().slice(0, 24) || 'Learner';
        const gameId = (['binary-blitz', 'hardware-snap', 'network-rush', 'command-clash'].includes(String(msg.gameId))
          ? msg.gameId
          : 'binary-blitz') as DojoGameId;
        const code = makeRoomCode();
        const pid = crypto.randomUUID().slice(0, 8);
        const room: ServerRoom = {
          code,
          gameId,
          status: 'lobby',
          roundIndex: -1,
          totalRounds: 6,
          roundStartedAt: 0,
          roundEndsAt: 0,
          challenges: generateChallenges(gameId, 6),
          currentChallenge: null,
          players: new Map(),
        };
        room.players.set(pid, {
          id: pid,
          name,
          score: 0,
          streak: 0,
          answeredCurrent: false,
          isHost: true,
          connected: true,
          avatarColor: AVATAR_COLORS[0],
          ws,
        });
        rooms.set(code, room);
        joinedRoomCode = code;
        playerId = pid;
        ws.send(JSON.stringify({ type: 'room:joined', code, playerId: pid }));
        broadcastRoom(room);
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '').trim().toUpperCase();
        const name = String(msg.name || '').trim().slice(0, 24) || 'Learner';
        const reconnectId = msg.playerId ? String(msg.playerId) : null;
        const room = rooms.get(code);
        if (!room) {
          sendError(`Room "${code}" not found. Check the 4-letter code and try again.`);
          return;
        }
        let pid = reconnectId && room.players.has(reconnectId) ? reconnectId : crypto.randomUUID().slice(0, 8);
        const existing = room.players.get(pid);
        if (existing) {
          existing.ws = ws;
          existing.connected = true;
          existing.name = name || existing.name;
        } else {
          room.players.set(pid, {
            id: pid,
            name,
            score: 0,
            streak: 0,
            answeredCurrent: false,
            isHost: room.players.size === 0,
            connected: true,
            avatarColor: AVATAR_COLORS[room.players.size % AVATAR_COLORS.length],
            ws,
          });
        }
        joinedRoomCode = code;
        playerId = pid;
        ws.send(JSON.stringify({ type: 'room:joined', code, playerId: pid }));
        broadcastRoom(room);
        return;
      }

      if (!joinedRoomCode || !playerId) {
        sendError('Join or create a room first.');
        return;
      }
      const room = rooms.get(joinedRoomCode);
      if (!room) return;
      const player = room.players.get(playerId);
      if (!player) return;

      if (type === 'game:start') {
        if (!player.isHost) {
          sendError('Only the room host can start the game.');
          return;
        }
        const gameId = (['binary-blitz', 'hardware-snap', 'network-rush', 'command-clash'].includes(String(msg.gameId))
          ? msg.gameId
          : room.gameId) as DojoGameId;
        room.gameId = gameId;
        room.challenges = generateChallenges(gameId, 6);
        room.totalRounds = room.challenges.length;
        for (const p of room.players.values()) {
          p.score = 0;
          p.streak = 0;
          p.answeredCurrent = false;
          p.lastCorrect = undefined;
        }
        startRound(room, 0);
        return;
      }

      if (type === 'game:changeMode') {
        if (!player.isHost) return;
        const gameId = String(msg.gameId);
        if (['binary-blitz', 'hardware-snap', 'network-rush', 'command-clash'].includes(gameId)) {
          room.gameId = gameId as DojoGameId;
          broadcastRoom(room);
        }
        return;
      }

      if (type === 'game:answer') {
        if (room.status !== 'playing' || !room.currentChallenge || player.answeredCurrent) return;
        const optionId = String(msg.optionId || '');
        player.answeredCurrent = true;
        const correct = optionId === room.currentChallenge.correctOptionId;
        player.lastCorrect = correct;
        if (correct) {
          player.streak += 1;
          const remainingRatio = Math.max(
            0,
            Math.min(1, (room.roundEndsAt - Date.now()) / (room.currentChallenge.timeLimitSec * 1000))
          );
          const speedBonus = Math.round(remainingRatio * 100);
          const streakBonus = Math.min(50, (player.streak - 1) * 15);
          player.score += 100 + speedBonus + streakBonus;
        } else {
          player.streak = 0;
        }
        broadcastRoom(room);
        const connectedPlayers = Array.from(room.players.values()).filter((p) => p.connected);
        if (connectedPlayers.length > 0 && connectedPlayers.every((p) => p.answeredCurrent)) {
          endRound(room);
        }
        return;
      }

      if (type === 'game:next') {
        if (!player.isHost) return;
        if (room.status === 'round-result') {
          startRound(room, room.roundIndex + 1);
        }
        return;
      }

      if (type === 'room:lobby') {
        if (!player.isHost) return;
        if (room.timer) {
          clearTimeout(room.timer);
          room.timer = undefined;
        }
        room.status = 'lobby';
        room.roundIndex = -1;
        room.currentChallenge = null;
        broadcastRoom(room);
      }
    });

    ws.on('close', () => {
      if (!joinedRoomCode || !playerId) return;
      const room = rooms.get(joinedRoomCode);
      if (!room) return;
      const player = room.players.get(playerId);
      if (player) {
        player.connected = false;
        player.ws = undefined;
        if (player.isHost) {
          const nextHost = Array.from(room.players.values()).find((p) => p.connected);
          if (nextHost) {
            player.isHost = false;
            nextHost.isHost = true;
          }
        }
      }
      broadcastRoom(room);
      // Clean up empty rooms after 10 minutes
      const anyConnected = Array.from(room.players.values()).some((p) => p.connected);
      if (!anyConnected) {
        setTimeout(() => {
          const r = rooms.get(joinedRoomCode!);
          if (r && !Array.from(r.players.values()).some((p) => p.connected)) {
            if (r.timer) clearTimeout(r.timer);
            rooms.delete(joinedRoomCode!);
          }
        }, 10 * 60 * 1000);
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadbury Digital Dojo server running on http://localhost:${PORT}`);
  });
}

startServer();
