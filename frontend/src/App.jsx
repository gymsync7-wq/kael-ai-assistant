import { useState, useRef, useEffect } from "react";
import * as THREE from "three";

const SESSION_ID = "user_" + Math.random().toString(36).substr(2, 9);

function ParticleScene({ canvasRef, thinkingRef }) {
  useEffect(() => {
    const canvas = canvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 14;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    // ---- Particle cloud (sphere-ish brain/network shape) ----
    const PARTICLE_COUNT = 1400;
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const basePositions = new Float32Array(PARTICLE_COUNT * 3);
    const speeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const r = 16 + Math.random() * 3;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta) * 1.15;
      const z = r * Math.cos(phi) * 0.85;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      basePositions[i * 3] = x;
      basePositions[i * 3 + 1] = y;
      basePositions[i * 3 + 2] = z;
      speeds[i] = 0.3 + Math.random() * 0.7;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x4ff2ff,
      size: 0.09,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const points = new THREE.Points(geometry, material);
    scene.add(points);

    // ---- Connecting lines between nearby particles ----
    const lineGeo = new THREE.BufferGeometry();
    const maxLines = 500;
    const linePositions = new Float32Array(maxLines * 2 * 3);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x39c9ff,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
    });
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    const lines = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(lines);

    function rebuildLines() {
      let idx = 0;
      const arr = lineGeo.attributes.position.array;
      for (let i = 0; i < PARTICLE_COUNT && idx < maxLines; i += 7) {
        const j = (i + 13 + Math.floor(Math.random() * 40)) % PARTICLE_COUNT;
        const ax = positions[i * 3], ay = positions[i * 3 + 1], az = positions[i * 3 + 2];
        const bx = positions[j * 3], by = positions[j * 3 + 1], bz = positions[j * 3 + 2];
        const dist = Math.hypot(ax - bx, ay - by, az - bz);
        if (dist < 8) {
          arr[idx * 6] = ax; arr[idx * 6 + 1] = ay; arr[idx * 6 + 2] = az;
          arr[idx * 6 + 3] = bx; arr[idx * 6 + 4] = by; arr[idx * 6 + 5] = bz;
          idx++;
        }
      }
      for (let k = idx; k < maxLines; k++) {
        arr[k * 6] = 0; arr[k * 6 + 1] = 0; arr[k * 6 + 2] = 0;
        arr[k * 6 + 3] = 0; arr[k * 6 + 4] = 0; arr[k * 6 + 5] = 0;
      }
      lineGeo.attributes.position.needsUpdate = true;
    }
    rebuildLines();

    // ---- Outer drifting ambient particles ----
    const AMBIENT_COUNT = 300;
    const ambientPos = new Float32Array(AMBIENT_COUNT * 3);
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      ambientPos[i * 3] = (Math.random() - 0.5) * 100;
      ambientPos[i * 3 + 1] = (Math.random() - 0.5) * 70;
      ambientPos[i * 3 + 2] = (Math.random() - 0.5) * 60 - 10;
    }
    const ambientGeo = new THREE.BufferGeometry();
    ambientGeo.setAttribute("position", new THREE.BufferAttribute(ambientPos, 3));
    const ambientMat = new THREE.PointsMaterial({
      color: 0x2a6f8a,
      size: 0.06,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
    scene.add(ambientPoints);

    let mouseX = 0, mouseY = 0;
    function onMouseMove(e) {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }
    window.addEventListener("mousemove", onMouseMove);

    let t = 0;
    let lineTimer = 0;
    let raf;

    function animate() {
      raf = requestAnimationFrame(animate);
      t += 0.01;
      lineTimer += 1;

      const thinking = thinkingRef.current;
      const pulse = thinking ? Math.sin(t * 6) * 0.3 + 1.15 : 1;
      const noiseAmt = thinking ? 0.55 : 0.18;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const bx = basePositions[i * 3], by = basePositions[i * 3 + 1], bz = basePositions[i * 3 + 2];
        const s = speeds[i];
        const n = Math.sin(t * s * 2 + i) * noiseAmt;
        positions[i * 3] = bx * pulse + n;
        positions[i * 3 + 1] = by * pulse + Math.cos(t * s * 2 + i) * noiseAmt;
        positions[i * 3 + 2] = bz * pulse + n * 0.6;
      }
      geometry.attributes.position.needsUpdate = true;

      if (lineTimer % 12 === 0) rebuildLines();

      points.rotation.y = t * 0.18 + mouseX * 0.3;
      points.rotation.x = mouseY * 0.15;
      lines.rotation.y = points.rotation.y;
      lines.rotation.x = points.rotation.x;

      ambientPoints.rotation.y = t * 0.02;

      material.size = 0.09 * (thinking ? 1.3 : 1);
      material.color.setHSL(0.52, 1, thinking ? 0.65 : 0.55);

      renderer.render(scene, camera);
    }
    animate();

    function onResize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      geometry.dispose();
      material.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      ambientGeo.dispose();
      ambientMat.dispose();
      renderer.dispose();
    };
  }, []);

  return null;
}

export default function App() {
  const [messages, setMessages] = useState([
    { role: "ai", text: "Hey! I'm Kael, your AI assistant. Ask me anything." }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const taRef = useRef(null);
  const canvasRef = useRef(null);
  const thinkingRef = useRef(false);

  useEffect(() => {
    thinkingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  ParticleScene({ canvasRef, thinkingRef });

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    if (taRef.current) taRef.current.style.height = "auto";
    setMessages(prev => [...prev, { role: "user", text: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: SESSION_ID, message: userMsg })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: "ai", text: data.reply }]);
    } catch {
      setMessages(prev => [...prev, { role: "ai", text: "Couldn't reach the server. Is the backend running?" }]);
    }
    setLoading(false);
  };

  return (
    <div style={styles.page}>
      <canvas ref={canvasRef} style={styles.canvas} />
      <div style={styles.vignette} />

      <div style={styles.container}>
        <div style={styles.header}>
          <div style={styles.statusPill}>
            <span style={styles.dot} /> {loading ? "Thinking..." : "Online"}
          </div>
          <div style={styles.title}>Kael</div>
        </div>

        <div style={styles.chat}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: "flex",
              justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
              marginBottom: 18,
              animation: "riseIn 0.4s ease",
            }}>
              <div style={msg.role === "user" ? styles.userBubble : styles.aiBubble}>
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div style={{ display: "flex", marginBottom: 18 }}>
              <div style={styles.aiBubble}>
                <div style={styles.thinkRow}>
                  <span style={{ ...styles.thinkDot, animationDelay: "0s" }} />
                  <span style={{ ...styles.thinkDot, animationDelay: "0.15s" }} />
                  <span style={{ ...styles.thinkDot, animationDelay: "0.3s" }} />
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div style={styles.inputWrap}>
          <div style={styles.inputBar}>
            <textarea
              ref={taRef}
              style={styles.input}
              value={input}
              onChange={e => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
              }}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
              placeholder="Ask Kael anything..."
              rows={1}
            />
            <button style={styles.btn} onClick={sendMessage} disabled={loading}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M3 11L21 3L13 21L11 13L3 11Z" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes riseIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-5px); opacity: 1; }
        }
        textarea::placeholder { color: #8090b8; }
        textarea:focus { outline: none; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1c3a52; border-radius: 10px; }
      `}</style>
    </div>
  );
}

const styles = {
  page: {
    position: "fixed",
    top: 0, left: 0,
    width: "100vw",
    height: "100vh",
    background: "#020a12",
    overflow: "hidden",
    display: "flex",
    justifyContent: "center",
    fontFamily: "'Inter', -apple-system, system-ui, sans-serif",
  },
  canvas: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    zIndex: 0,
  },
  vignette: {
    position: "absolute", inset: 0,
    background: "radial-gradient(ellipse 90% 90% at 50% 50%, transparent 55%, #020a12 96%)",
    pointerEvents: "none",
    zIndex: 1,
  },
  container: {
    position: "relative",
    zIndex: 2,
    width: "100%",
    maxWidth: 720,
    height: "100%",
    display: "flex",
    flexDirection: "column",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "22px 24px 14px",
  },
  title: { fontSize: 16, fontWeight: 600, color: "#eafdff", letterSpacing: "0.02em" },
  statusPill: {
    display: "flex", alignItems: "center", gap: 6,
    fontSize: 11.5, color: "#8fd9ec",
    background: "rgba(0,230,255,0.08)",
    border: "none",
    borderRadius: 20, padding: "5px 12px",
  },
  dot: {
    width: 6, height: 6, borderRadius: "50%", background: "#4ade80",
    boxShadow: "0 0 6px #4ade80",
  },
  chat: {
    flex: 1,
    overflowY: "auto",
    padding: "10px 24px",
    display: "flex",
    flexDirection: "column",
  },
  aiBubble: {
    background: "transparent",
    border: "none",
    boxShadow: "none",
    padding: "13px 17px",
    maxWidth: "76%",
    color: "#e3fbff",
    fontSize: 14.5,
    lineHeight: 1.65,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  userBubble: {
    background: "transparent",
    border: "none",
    boxShadow: "none",
    padding: "13px 17px",
    maxWidth: "76%",
    color: "#7ee8ff",
    fontSize: 14.5,
    lineHeight: 1.65,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  },
  thinkRow: { display: "flex", gap: 5, padding: "2px 0" },
  thinkDot: {
    width: 6, height: 6, borderRadius: "50%", background: "#5be8ff",
    animation: "bounce 1.1s infinite",
  },
  inputWrap: {
    padding: "14px 24px 26px",
  },
  inputBar: {
    display: "flex",
    alignItems: "flex-end",
    gap: 10,
    background: "rgba(5,18,28,0.7)",
    border: "none",
    borderRadius: 20,
    padding: "8px 8px 8px 20px",
    backdropFilter: "blur(20px)",
    boxShadow: "0 10px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
  },
  input: {
    flex: 1,
    background: "transparent",
    border: "none",
    color: "#eafdff",
    fontSize: 15,
    resize: "none",
    fontFamily: "inherit",
    lineHeight: 1.6,
    padding: "8px 0",
  },
  btn: {
    width: 42, height: 42, borderRadius: 14, flexShrink: 0,
    border: "none", cursor: "pointer",
    background: "linear-gradient(135deg, #00c6e0, #0891b2)",
    display: "flex", alignItems: "center", justifyContent: "center",
    boxShadow: "0 0 18px rgba(0,200,224,0.55)",
  },
};