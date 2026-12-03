import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import "./App.css";

const TOWNS = ["Frostpeak", "Ironvale", "Kingsport", "Mistwood", "Dragonfall", "Emberkeep"];
const ICONS = { potions: "🧪", swords: "⚔️", rings: "💍", scrolls: "📜", scales: "🐉" };

// How each kingdom looks: sky, ground, a big building, scenery and people.
const SCENES = {
  Frostpeak:  { sky: "linear-gradient(#8ec5ff,#e6f4ff)", ground: "#e8f4ff", castle: "🏰", scenery: ["🏔️", "🌲", "❄️"], people: ["🧝", "🧙"] },
  Ironvale:   { sky: "linear-gradient(#5c5470,#d98b5f)", ground: "#4b4453", castle: "🏯", scenery: ["⛏️", "🪨", "🔨"], people: ["💂", "🧑‍🔧"] },
  Kingsport:  { sky: "linear-gradient(#4aa8ff,#bfe6ff)", ground: "#2e86c1", castle: "🏰", scenery: ["⛵", "⚓", "🌊"], people: ["👑", "🧑‍✈️"] },
  Mistwood:   { sky: "linear-gradient(#2d5a4a,#a8c8b4)", ground: "#2f6b3f", castle: "🛖", scenery: ["🌲", "🍄", "🌳"], people: ["🧙", "🧝"] },
  Dragonfall: { sky: "linear-gradient(#4a1c1c,#ff7a3d)", ground: "#5a2a1f", castle: "🏯", scenery: ["🌋", "🔥", "🦴"], people: ["🥷", "💂"] },
  Emberkeep:  { sky: "linear-gradient(#2b1030,#ff9f43)", ground: "#3b1d1d", castle: "🏰", scenery: ["🌋", "💎", "🔥"], people: ["🧙", "👑"] },
};

// Slide the scene in from the side we travel towards.
const slide = {
  enter: (d) => ({ x: d * 400, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d) => ({ x: -d * 400, opacity: 0 }),
};

async function api(path, body) {
  const res = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

// One big kingdom picture: castle, scenery, people walking and a dragon flying by.
function Scene({ town }) {
  const s = SCENES[town];
  return (
    <div className="scene" style={{ background: s.sky }}>
      <div className="ground" style={{ background: s.ground }} />
      <motion.span className="flyer" animate={{ left: ["-12%", "108%"] }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}>🐉</motion.span>
      {s.scenery.map((e, i) => (
        <span key={i} className="prop" style={{ left: ["6%", "80%", "91%"][i] }}>{e}</span>
      ))}
      <motion.span className="castle" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        {s.castle}
      </motion.span>
      {s.people.map((e, i) => (
        <motion.span key={i} className="person" style={{ left: ["27%", "64%"][i] }}
          animate={{ y: [0, -10, 0] }} transition={{ duration: 1.1 + i * 0.4, repeat: Infinity }}>{e}</motion.span>
      ))}
      <h2 className="town-name">{town}</h2>
    </div>
  );
}

export default function App() {
  const [game, setGame] = useState(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [event, setEvent] = useState(null);
  const [floats, setFloats] = useState([]);
  const [traveling, setTraveling] = useState(false);  // true while the dragon flies
  const [dir, setDir] = useState(1);                  // 1 = travelling right, -1 = left
  const prevCoins = useRef(null);

  function handle(data) {
    if (data.state) {
      const diff = prevCoins.current === null ? 0 : data.state.coins - prevCoins.current;
      prevCoins.current = data.state.coins;
      if (diff !== 0) {
        const id = Date.now() + Math.random();
        setFloats((f) => [...f, { id, diff }]);
        setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1200);
      }
      setGame(data.state);
    }
    setMessage(data.message || "");
    setEvent(data.event || null);
  }

  const act = (path, body) => api(path, body).then(handle);

  // The event pop-up waits until the dragon has landed, then hides after 3.5 s.
  useEffect(() => {
    if (!event || traveling) return;
    const timer = setTimeout(() => setEvent(null), 3500);
    return () => clearTimeout(timer);
  }, [event, traveling]);

  useEffect(() => {
    api("state").then((data) => { if (data.state) handle({ state: data.state }); });
  }, []);

  function startGame() {
    prevCoins.current = null;
    act("new", { name });
  }

  if (!game) {
    return (
      <div className="screen center">
        <motion.h1 initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>🐉 Dragon Kingdom Trader</motion.h1>
        <input value={name} placeholder="Your name, merchant" maxLength={20}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && startGame()} />
        <button className="big" onClick={startGame}>Start journey</button>
      </div>
    );
  }

  if (game.over) {
    return (
      <div className="screen center">
        <motion.h1 initial={{ scale: 0 }} animate={{ scale: 1 }}>The journey is over!</motion.h1>
        <motion.p className="score" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          {game.name}, your fortune: {game.worth} coins
        </motion.p>
        {game.debt > 0 && <p>(includes {game.debt} coins you still owe the bank)</p>}
        <button className="big" onClick={() => { setGame(null); setEvent(null); setMessage(""); setTraveling(false); }}>Play again</button>
      </div>
    );
  }

  const here = TOWNS.indexOf(game.town);
  const pos = (i) => `${(i / (TOWNS.length - 1)) * 100}%`;
  const used = Object.values(game.cargo).reduce((a, b) => a + b, 0);

  // Click a town on the map: the dragon flies for ~2 seconds, then the market appears.
  function goTo(i) {
    setDir(i > here ? 1 : -1);
    setTraveling(true);
    api("travel", { town: TOWNS[i] }).then((data) => {
      handle(data);
      if (data.ok) setTimeout(() => setTraveling(false), 2200);
      else setTraveling(false);
    });
  }

  return (
    <div className="screen">
      <header>
        <span>🗓️ Day {game.day} / {game.max_days}</span>
        <span className="coins">
          💰 <motion.b key={game.coins} initial={{ scale: 1.5 }} animate={{ scale: 1 }}>{game.coins}</motion.b>
          {floats.map((f) => (
            <motion.i key={f.id} className={f.diff > 0 ? "up" : "down"}
              initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: -40 }} transition={{ duration: 1.2 }}>
              {f.diff > 0 ? "+" : ""}{f.diff}
            </motion.i>
          ))}
        </span>
        {game.debt > 0 && <span className="debt">🏦 Debt {game.debt}</span>}
        <span>🎒 {used} / {game.limit}</span>
      </header>

      {/* Travel map: click a kingdom to fly there. */}
      <div className="map">
        <div className="road" />
        {TOWNS.map((t, i) => (
          <button key={t} className={"node" + (i === here ? " here" : "")} style={{ left: pos(i) }}
            disabled={i === here || traveling} onClick={() => goTo(i)}>
            <span className="dot" />
            <span className="label">{t}</span>
            {i !== here && <small>{Math.abs(i - here)}d</small>}
          </button>
        ))}
        <motion.div className="rider" animate={{ left: pos(here) }}
          transition={{ type: "spring", stiffness: 40, damping: 12 }}>🐉</motion.div>
      </div>

      {/* The kingdom you are in. It slides away when you travel. */}
      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={game.town} custom={dir} variants={slide} initial="enter" animate="center" exit="exit"
          transition={{ duration: 0.6 }}>
          <Scene town={game.town} />
        </motion.div>
      </AnimatePresence>

      {traveling ? (
        <p className="travelling">🐉 Flying through the sky...</p>
      ) : (
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}>
          <AnimatePresence mode="wait">
            <motion.p key={message} className="message" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              {message}
            </motion.p>
          </AnimatePresence>

          <div className="panels">
            <div className="panel">
              <h3>🛒 Market in {game.town}</h3>
              {Object.keys(game.prices).map((item) => (
                <div className="row" key={item}>
                  <span className="item">{ICONS[item]} {item}</span>
                  <b>{game.prices[item]}</b>
                  <span className="buttons">
                    {[1, 5].map((n) => <button key={"b" + n} onClick={() => act("buy", { item, amount: n })}>Buy {n}</button>)}
                    {[1, 5].map((n) => <button key={"s" + n} className="sell" onClick={() => act("sell", { item, amount: n })}>Sell {n}</button>)}
                  </span>
                </div>
              ))}
            </div>

            <div className="side">
              {/* Cargo: every item and how many you carry. */}
              <div className="panel">
                <h3>🎒 Cargo {used} / {game.limit}</h3>
                <div className="cargo">
                  {Object.keys(game.cargo).map((item) => (
                    <div key={item} className={"slot" + (game.cargo[item] === 0 ? " empty" : "")}>
                      <span className="big-icon">{ICONS[item]}</span>
                      <motion.b key={game.cargo[item]} initial={{ scale: 1.7 }} animate={{ scale: 1 }}>{game.cargo[item]}</motion.b>
                      <small>{item}</small>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bank: borrow with 20% interest, repay any time. */}
              <div className="panel">
                <h3>🏦 Bank</h3>
                <p className="small">
                  {game.debt > 0 ? `You owe ${game.debt} coins.` : "No loan. Borrow up to 500 coins (20% interest)."}
                </p>
                <div className="buttons left">
                  {game.debt === 0
                    ? [100, 300, 500].map((n) => <button key={n} onClick={() => act("borrow", { amount: n })}>Borrow {n}</button>)
                    : [50, 100].map((n) => <button key={n} onClick={() => act("repay", { amount: n })}>Repay {n}</button>)}
                  {game.debt > 0 && <button onClick={() => act("repay", { amount: game.debt })}>Repay all</button>}
                </div>
              </div>
            </div>
          </div>

          <button className="quit" onClick={() => act("finish", {})}>End journey</button>
        </motion.div>
      )}

      <AnimatePresence>
        {event && !traveling && (
          <motion.div key="event" className={"event " + event.kind}
            initial={{ scale: 0.4, opacity: 0, y: -60 }}
            animate={event.kind === "bad"
              ? { scale: 1, opacity: 1, y: 0, x: [0, -14, 14, -10, 10, 0] }
              : { scale: [0.4, 1.15, 1], opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}>
            <span className="icon">{event.icon}</span> {event.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}