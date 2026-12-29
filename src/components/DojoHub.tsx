import { useEffect, useRef, useState } from 'react';
import { DojoGameId, DojoRoomState } from '../types/dojo';
import { playCorrect, playWrong } from '../utils/audio';
import { Cpu, Network, Binary, ShieldCheck, Users, Copy, Check, Play, ArrowRight, RotateCcw } from 'lucide-react';

const GAMES: { id: DojoGameId; title: string; subtitle: string; icon: typeof Binary }[] = [
  { id: 'binary-blitz', title: 'Binary Blitz', subtitle: 'Fast 8-bit binary & denary conversions', icon: Binary },
  { id: 'hardware-snap', title: 'Hardware Snap', subtitle: 'RAM, ROM, CPU, SSD & flowchart shapes', icon: Cpu },
  { id: 'network-rush', title: 'Network Rush', subtitle: 'LAN/WAN/PAN, switches, Wi-Fi 6 & fibre', icon: Network },
  { id: 'command-clash', title: 'Command Clash', subtitle: 'Explain rules, UK GDPR 2018 & threats', icon: ShieldCheck },
];

interface DojoHubProps {
  initialRoomCode?: string;
}

export function DojoHub({ initialRoomCode = '' }: DojoHubProps) {
  const [name, setName] = useState(() => localStorage.getItem('cadbury_dojo_name') || '');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [selectedGame, setSelectedGame] = useState<DojoGameId>('binary-blitz');
  const [room, setRoom] = useState<DojoRoomState | null>(null);
  const [playerId, setPlayerId] = useState<string>('');
  const [error, setError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const wsRef = useRef<WebSocket | null>(null);
  const lastFeedbackRoundRef = useRef<number>(-1);

  useEffect(() => {
    if (initialRoomCode) setJoinCode(initialRoomCode);
  }, [initialRoomCode]);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  // Round countdown synced to server roundEndsAt
  useEffect(() => {
    if (!room || room.status !== 'playing') {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((room.roundEndsAt - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [room?.status, room?.roundEndsAt, room?.roundIndex]);

  // Sound cue when round result arrives
  useEffect(() => {
    if (!room || room.status !== 'round-result' || !playerId) return;
    if (lastFeedbackRoundRef.current === room.roundIndex) return;
    lastFeedbackRoundRef.current = room.roundIndex;
    const me = room.players.find((p) => p.id === playerId);
    if (me?.lastCorrect === true) playCorrect();
    else if (me?.lastCorrect === false) playWrong();
  }, [room, playerId]);

  const connectAndSend = (firstPayload: Record<string, unknown>) => {
    setError('');
    setConnecting(true);
    const trimmed = name.trim() || 'Learner';
    localStorage.setItem('cadbury_dojo_name', trimmed);

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/dojo`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnecting(false);
      ws.send(JSON.stringify({ ...firstPayload, name: trimmed }));
    };
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'room:joined') {
          setPlayerId(msg.playerId);
        } else if (msg.type === 'room:state') {
          setRoom(msg.room);
          setError('');
        } else if (msg.type === 'room:error') {
          setError(msg.message || 'Could not complete room action.');
          setConnecting(false);
        }
      } catch {
        setError('Received an unexpected server message.');
      }
    };
    ws.onerror = () => {
      setConnecting(false);
      setError('Could not connect to the live Dojo server. Please refresh and try again.');
    };
  };

  const handleCreateRoom = () => {
    connectAndSend({ type: 'room:create', gameId: selectedGame });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length < 3) {
      setError('Enter the 4-character room code shown on the teacher or host screen.');
      return;
    }
    connectAndSend({ type: 'room:join', code });
  };

  const sendAction = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  const handleCopyCode = () => {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const leaveRoom = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setRoom(null);
    setPlayerId('');
    setError('');
  };

  const me = room?.players.find((p) => p.id === playerId);
  const isHost = Boolean(me?.isHost);

  if (!room) {
    return (
      <section className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Live Classroom Arena · BTEC Unit 2</p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
                Host or join a live Multiplayer Dojo
              </h2>
              <p className="text-slate-600 mt-2 max-w-[60ch]">
                Play short, high-contrast quiz rounds with classmates on phones or PCs—or launch a room on your own to warm up before a mock exam.
              </p>

              <div className="mt-6">
                <label htmlFor="dojo-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Your first name or nickname
                </label>
                <input
                  id="dojo-name"
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Priya or Dev"
                  className="w-full max-w-sm rounded-lg border border-slate-300 px-3.5 py-2.5 text-slate-900 focus:border-sky-600 focus:ring-1 focus:ring-sky-600"
                />
              </div>

              <div className="mt-6">
                <p className="text-sm font-semibold text-slate-800 mb-2">Pick a game mode to host</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {GAMES.map((g) => {
                    const Icon = g.icon;
                    const active = selectedGame === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setSelectedGame(g.id)}
                        className={`text-left p-4 rounded-xl border transition-colors min-h-[76px] ${
                          active
                            ? 'border-sky-700 bg-sky-50 text-slate-900'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-sky-700' : 'text-slate-500'}`} />
                          <span className="font-semibold text-sm">{g.title}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{g.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={connecting}
                onClick={handleCreateRoom}
                className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 flex items-center gap-2"
              >
                <Play className="w-4 h-4" />
                {connecting ? 'Connecting…' : 'Create Live Room'}
              </button>
              <span className="text-xs text-slate-500">Opens a 4-letter code for classmates to join</span>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-6">
            <form
              onSubmit={handleJoinRoom}
              className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 flex flex-col gap-4"
            >
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Join with a room code</h3>
                <p className="text-sm text-slate-600 mt-1">Ask your lecturer or host for the 4-letter code.</p>
              </div>
              <input
                type="text"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ABCD"
                aria-label="4-letter room code"
                className="rounded-lg border border-slate-300 px-4 py-3 font-mono text-2xl font-bold tracking-[0.25em] uppercase text-center text-slate-900"
              />
              <button
                type="submit"
                disabled={connecting}
                className="w-full px-4 py-2.5 rounded-lg cadbury-gradient-horizontal text-white font-semibold text-sm hover:opacity-95 disabled:opacity-50 whitespace-nowrap"
              >
                Join Room
              </button>
              {error && (
                <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
            </form>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white flex-1 min-h-[190px] flex flex-col">
              <div className="relative h-44 sm:h-48 w-full overflow-hidden bg-slate-100">
                <img
                  src="/src/assets/images/dojo_hardware_desk_1798553471330.jpg"
                  alt="Computer hardware components laid neatly on a studio desk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500">Speed + Accuracy Scoring</p>
                <p className="text-sm text-slate-800 mt-0.5 font-medium">
                  Right answers earn 100 base points plus speed and streak bonuses across 6 quick rounds.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const gameMeta = GAMES.find((g) => g.id === room.gameId) ?? GAMES[0];

  return (
    <section className="space-y-6">
      {/* Room header bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div>
            <p className="text-xs text-slate-500">Room Code</p>
            <div className="flex items-center gap-2">
              <span className="font-mono text-2xl font-bold tracking-[0.2em] text-slate-900">{room.code}</span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy room code"
                className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" />
          <div>
            <p className="text-xs text-slate-500">Active Game</p>
            <p className="font-semibold text-slate-900">{gameMeta.title}</p>
          </div>
          <div className="h-8 w-px bg-slate-200 hidden sm:block" />
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Users className="w-4 h-4 text-slate-500" />
            <span className="tabular-nums">{room.players.filter((p) => p.connected).length} joined</span>
          </div>
        </div>
        <button
          type="button"
          onClick={leaveRoom}
          className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
        >
          Leave Room
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main stage */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 min-h-[340px]">
          {room.status === 'lobby' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">Waiting in the Dojo Lobby</h2>
                <p className="text-slate-600 mt-1">
                  Share code <strong className="font-mono text-slate-900">{room.code}</strong> with classmates. You can also start right away to practise solo.
                </p>
              </div>
              {isHost ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {GAMES.map((g) => {
                      const active = room.gameId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => sendAction({ type: 'game:changeMode', gameId: g.id })}
                          className={`text-left p-3.5 rounded-xl border transition-colors ${
                            active ? 'border-sky-700 bg-sky-50' : 'border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="font-semibold text-sm text-slate-900">{g.title}</div>
                          <div className="text-xs text-slate-600 mt-0.5">{g.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => sendAction({ type: 'game:start', gameId: room.gameId })}
                    className="px-6 py-3 rounded-lg bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    Start 6-Round Match
                  </button>
                </>
              ) : (
                <p className="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  Waiting for the host to start the match…
                </p>
              )}
            </div>
          )}

          {(room.status === 'playing' || room.status === 'round-result') && room.currentChallenge && (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-slate-700 tabular-nums">
                  Round {room.roundIndex + 1} of {room.totalRounds}
                </span>
                {room.status === 'playing' ? (
                  <span className="font-mono font-bold text-slate-900 tabular-nums">{secondsLeft}s left</span>
                ) : (
                  <span className="font-semibold text-emerald-700">Round Complete</span>
                )}
              </div>

              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                <h3 className="text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                  {room.currentChallenge.prompt}
                </h3>
                {room.currentChallenge.detail && (
                  <p className="font-mono text-xs sm:text-sm text-slate-600 mt-2">{room.currentChallenge.detail}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {room.currentChallenge.options.map((opt) => {
                  const isCorrect =
                    room.status === 'round-result' && opt.id === room.currentChallenge?.correctOptionId;
                  const locked = Boolean(me?.answeredCurrent) || room.status === 'round-result';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={locked}
                      onClick={() => sendAction({ type: 'game:answer', optionId: opt.id })}
                      className={`text-left p-4 rounded-xl border-2 font-medium transition-colors min-h-[60px] flex items-center gap-3 ${
                        isCorrect
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                          : locked
                            ? 'border-slate-200 bg-slate-50 text-slate-600 cursor-default'
                            : 'border-slate-200 bg-white hover:border-sky-600 hover:bg-sky-50 text-slate-900'
                      }`}
                    >
                      <span className="font-mono font-bold uppercase text-sm text-slate-500">{opt.id}</span>
                      <span className="text-base">{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              {room.status === 'playing' && me?.answeredCurrent && (
                <p className="text-sm font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-4 py-2.5">
                  Answer locked in! Waiting for other players ({room.answersCount}/{room.players.filter((p) => p.connected).length}).
                </p>
              )}

              {room.status === 'round-result' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-lg">
                    <p className="text-sm font-semibold text-slate-900">
                      {me?.lastCorrect === true
                        ? 'Correct — points awarded!'
                        : me?.lastCorrect === false
                          ? 'Not quite this time.'
                          : 'Time is up.'}
                    </p>
                    <p className="text-sm text-slate-700 mt-1">{room.lastExplanation}</p>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => sendAction({ type: 'game:next' })}
                      className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center gap-2 whitespace-nowrap"
                    >
                      {room.roundIndex + 1 < room.totalRounds ? 'Next Round' : 'See Podium'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {room.status === 'finished' && (
            <div className="space-y-5">
              <div>
                <p className="text-xs text-slate-500">Match Complete</p>
                <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">Final Dojo Standings</h2>
              </div>
              <ol className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {room.players.map((p, idx) => (
                  <li key={p.id} className="flex items-center justify-between px-4 py-3.5 bg-white">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold w-6 text-slate-500 tabular-nums">#{idx + 1}</span>
                      <span
                        className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="font-semibold text-slate-900">{p.name}</span>
                      {p.id === playerId && <span className="text-xs text-slate-500">(you)</span>}
                    </div>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">{p.score} pts</span>
                  </li>
                ))}
              </ol>
              {isHost && (
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => sendAction({ type: 'game:start', gameId: room.gameId })}
                    className="px-5 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => sendAction({ type: 'room:lobby' })}
                    className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Pick Different Game
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Leaderboard */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Live Scoreboard</h3>
          <ul className="divide-y divide-slate-100">
            {room.players.map((p, idx) => (
              <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-xs text-slate-500 w-4 tabular-nums">{idx + 1}</span>
                  <span
                    className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                    style={{ backgroundColor: p.avatarColor }}
                  >
                    {p.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-sm font-medium text-slate-900 truncate">
                    {p.name}
                    {p.isHost ? ' · Host' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {p.streak >= 2 && <span className="text-[11px] font-semibold text-emerald-700">{p.streak}×</span>}
                  {room.status === 'playing' && p.answeredCurrent && (
                    <span className="text-[11px] text-sky-700 font-semibold">Done</span>
                  )}
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{p.score}</span>
                </div>
              </li>
            ))}
          </ul>
          {error && <p className="text-xs text-red-700 mt-3">{error}</p>}
        </aside>
      </div>
    </section>
  );
}
