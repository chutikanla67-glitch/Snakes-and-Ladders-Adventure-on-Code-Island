const GRID = 10;
const CELL = 76; // 10 * 76 = 760px

const LADDERS = {
  4: 25, 13: 46, 28: 55, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92
};
const SNAKES = {
  27: 7, 38: 19, 47: 26, 61: 43, 66: 45, 76: 54, 89: 52, 98: 79
};
const QUESTIONS = new Set([6, 15, 22, 31, 41, 53, 64, 72, 83, 94]);
const CRYSTALS = new Set([9, 18, 29, 36, 48, 59, 71, 86]);

const QUIZ_BANK = [
  { q: "การแบ่งปัญหาใหญ่ให้เป็นปัญหาย่อยที่จัดการง่ายขึ้น เรียกว่าอะไร?", c: ["การแยกย่อยปัญหา", "การคิดเชิงนามธรรม", "การหารูปแบบ"], a: 0 },
  { q: "สัญลักษณ์รูปข้าวหลามตัด (◇) ในผังงานใช้แทนอะไร?", c: ["การเริ่มต้น", "การตัดสินใจ/เงื่อนไข", "การแสดงผล"], a: 1 },
  { q: "ขั้นตอนการค้นหาและแก้ไขข้อผิดพลาดของโปรแกรม เรียกว่าอะไร?", c: ["Compiling", "Debugging", "Looping"], a: 1 },
  { q: "หากต้องการให้คำสั่งทำงานซ้ำ 10 รอบ ควรใช้โครงสร้างใด?", c: ["Condition", "Variable", "Loop"], a: 2 },
  { q: "การคัดกรองเฉพาะข้อมูลที่สำคัญและตัดรายละเอียดที่ไม่จำเป็นออก คือข้อใด?", c: ["การคิดเชิงนามธรรม", "อัลกอริทึม", "การวนซ้ำ"], a: 0 },
  { q: "รหัสผ่านแบบใดมีความปลอดภัยมากที่สุด?", c: ["123456", "วันเดือนปีเกิด", "ตัวอักษรใหญ่-เล็ก + ตัวเลข + สัญลักษณ์"], a: 2 },
  { q: "คำสั่ง if...else ใช้เพื่อควบคุมการทำงานแบบใด?", c: ["ทำซ้ำไม่รู้จบ", "เลือกทำตามเงื่อนไข", "จบโปรแกรม"], a: 1 },
  { q: "ลำดับขั้นตอนการแก้ปัญหาที่ชัดเจนและเป็นระบบ เรียกว่าอะไร?", c: ["อัลกอริทึม", "ฮาร์ดแวร์", "อินเทอร์เน็ต"], a: 0 },
  { q: "ข้อใดคือการหารูปแบบ (Pattern Recognition)?", c: ["สังเกตสิ่งที่เหมือนกันซ้ำ ๆ", "ลบทิ้งทั้งหมด", "สุ่มคำตอบ"], a: 0 },
  { q: "ข้อมูลส่วนตัวใดไม่ควรโพสต์ลงโซเชียลมีเดียสาธารณะ?", c: ["สีที่ชอบ", "เลขบัตรประชาชนและที่อยู่บ้าน", "เมนูอาหารโปรด"], a: 1 }
];

const OUTFIT_COLORS = ["#4e9a51", "#3a6ea5", "#7b4ea3", "#8a99ad", "#f28482"];
const BOT_COLORS = ["#ff7f50", "#4dabf7", "#ffd43b"];

const canvas = document.getElementById("boardCanvas");
const ctx = canvas.getContext("2d");
const previewCanvas = document.getElementById("charPreview");
const pCtx = previewCanvas.getContext("2d");

let players = [];
let turn = 0;
let busy = false;

// --- เสียงประกอบ ---
function beep(freq = 440, dur = 0.08, type = "square") {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {}
}

// --- พิกัดช่อง 1-100 ---
function tileCenter(n) {
  const idx = n - 1;
  const rowFromBottom = Math.floor(idx / GRID);
  const colRaw = idx % GRID;
  const col = rowFromBottom % 2 === 0 ? colRaw : GRID - 1 - colRaw;
  const row = GRID - 1 - rowFromBottom;
  return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2, col, row };
}

// --- ฟังก์ชันวาดไอคอน Pixel Art แท้ ๆ ---
function drawPixelDiamond(c, x, y, s = 3) {
  const p = (gx, gy, w, h, col) => { c.fillStyle = col; c.fillRect(x + gx * s, y + gy * s, w * s, h * s); };
  p(2, 0, 4, 1, "#1e1628"); p(1, 1, 1, 1, "#1e1628"); p(6, 1, 1, 1, "#1e1628");
  p(0, 2, 1, 2, "#1e1628"); p(7, 2, 1, 2, "#1e1628");
  p(1, 4, 1, 1, "#1e1628"); p(6, 4, 1, 1, "#1e1628");
  p(2, 5, 1, 1, "#1e1628"); p(5, 5, 1, 1, "#1e1628");
  p(3, 6, 2, 1, "#1e1628");
  p(2, 1, 4, 1, "#a8f0ff"); p(1, 2, 6, 2, "#38bdf8");
  p(2, 2, 2, 1, "#e0f7ff"); p(2, 4, 4, 1, "#0284c7"); p(3, 5, 2, 1, "#0369a1");
}

function drawPixelTrophy(c, x, y, s = 3) {
  const p = (gx, gy, w, h, col) => { c.fillStyle = col; c.fillRect(x + gx * s, y + gy * s, w * s, h * s); };
  p(1, 0, 6, 4, "#1e1628"); p(0, 1, 8, 2, "#1e1628");
  p(2, 1, 4, 2, "#facc15"); p(2, 1, 1, 2, "#fef08a");
  p(3, 4, 2, 2, "#1e1628"); p(3, 4, 2, 1, "#eab308");
  p(2, 6, 4, 2, "#1e1628"); p(2, 6, 4, 1, "#ca8a04");
}

function drawPixelQuestion(c, x, y, s = 3) {
  const p = (gx, gy, w, h, col) => { c.fillStyle = col; c.fillRect(x + gx * s, y + gy * s, w * s, h * s); };
  p(1, 0, 4, 1, "#7c2d12"); p(0, 1, 1, 2, "#7c2d12"); p(5, 1, 1, 2, "#7c2d12");
  p(3, 3, 2, 1, "#7c2d12"); p(2, 4, 2, 1, "#7c2d12");
  p(2, 6, 2, 1, "#7c2d12");
  p(2, 1, 2, 1, "#f97316"); p(4, 2, 1, 1, "#f97316");
}

// --- วาดของตกแต่งหมู่บ้านบนเกาะ (Stardew Valley Style) ---
function drawHouse(c, x, y, roofCol) {
  c.fillStyle = "#2a1d35";
  c.fillRect(x - 2, y - 2, 28, 22);
  c.fillStyle = "#f4e1c1";
  c.fillRect(x, y + 6, 24, 12);
  c.fillStyle = roofCol;
  c.fillRect(x - 2, y, 28, 8);
  c.fillStyle = "#6c4223";
  c.fillRect(x + 9, y + 11, 6, 7);
  c.fillStyle = "#7dd3fc";
  c.fillRect(x + 3, y + 10, 4, 4);
}

function drawTree(c, x, y) {
  c.fillStyle = "#5c3a21";
  c.fillRect(x + 6, y + 12, 6, 8);
  c.fillStyle = "#1e3a1e";
  c.fillRect(x, y + 2, 18, 12);
  c.fillRect(x + 2, y, 14, 14);
  c.fillStyle = "#3f8f3f";
  c.fillRect(x + 2, y + 3, 14, 9);
  c.fillStyle = "#ef4444"; // ผลไม้สีแดง
  c.fillRect(x + 4, y + 5, 3, 3);
  c.fillRect(x + 11, y + 7, 3, 3);
}

// --- วาดตัวละคร Chibi Pixel Art ---
function drawChibi(context, x, y, size, style) {
  const s = size / 16;
  const px = (gx, gy, w, h, color) => {
    context.fillStyle = color;
    context.fillRect(Math.round(x - size / 2 + gx * s), Math.round(y - size / 2 + gy * s), Math.ceil(w * s), Math.ceil(h * s));
  };

  px(4, 14, 8, 2, "rgba(0,0,0,0.22)");
  const outfit = OUTFIT_COLORS[style.outfit % OUTFIT_COLORS.length];
  // ขาและรองเท้า
  px(5, 13, 2, 2, "#3e2723");
  px(9, 13, 2, 2, "#3e2723");
  // ลำตัว
  px(4, 9, 8, 4, "#2a1d35");
  px(5, 9, 6, 4, outfit);
  px(6, 10, 4, 1, "rgba(255,255,255,0.28)");
  // หัว
  px(3, 2, 10, 7, "#2a1d35");
  px(4, 3, 8, 5, "#ffd8b8");
  // แก้มชมพู
  px(4, 6, 1, 1, "#ff99a8");
  px(11, 6, 1, 1, "#ff99a8");
  // ผม
  px(3, 1, 10, 3, style.hairColor);
  if (style.hair === 1 || style.hair === 4) { px(3, 3, 2, 4, style.hairColor); px(11, 3, 2, 4, style.hairColor); }
  if (style.hair === 2) { px(5, 0, 6, 2, style.hairColor); }
  if (style.hair === 3) { px(12, 3, 3, 4, style.hairColor); }
  if (style.hair === 5) { px(2, 2, 12, 3, style.hairColor); }
  // ตา
  px(5, 5, 2, 2, "#2a1d35");
  px(9, 5, 2, 2, "#2a1d35");
  px(5, 5, 1, 1, "#fff");
  px(9, 5, 1, 1, "#fff");
  // เครื่องประดับ
  if (style.acc === 1) { px(4, 5, 8, 1, "#1e293b"); }
  else if (style.acc === 2) { px(2, 1, 12, 2, "#f4a261"); px(4, 0, 8, 1, "#e76f51"); }
  else if (style.acc === 3) { px(9, 1, 3, 2, "#ff4d6d"); }
  else if (style.acc === 4) { px(5, 0, 6, 2, "#ffd166"); px(5, -1, 1, 1, "#ffd166"); px(10, -1, 1, 1, "#ffd166"); }
}

function getSelectedStyle() {
  return {
    hair: +document.getElementById("hairStyle").value,
    hairColor: document.getElementById("hairColor").value,
    outfit: +document.getElementById("outfitStyle").value,
    acc: +document.getElementById("accessory").value
  };
}

function renderPreview() {
  pCtx.clearRect(0, 0, 144, 144);
  drawChibi(pCtx, 72, 76, 112, getSelectedStyle());
}

// --- วาดบันไดไม้พิกเซล ---
function drawLadder(from, to) {
  const a = tileCenter(from);
  const b = tileCenter(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const nx = (-dy / len) * 9;
  const ny = (dx / len) * 9;

  ctx.lineWidth = 6;
  ctx.strokeStyle = "#4b2e19";
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x + nx, b.y + ny);
  ctx.moveTo(a.x - nx, a.y - ny);
  ctx.lineTo(b.x - nx, b.y - ny);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.strokeStyle = "#d9a066";
  ctx.stroke();

  const steps = Math.max(4, Math.floor(len / 22));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const rx = a.x + dx * t;
    const ry = a.y + dy * t;
    ctx.strokeStyle = "#4b2e19";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(rx + nx, ry + ny);
    ctx.lineTo(rx - nx, ry - ny);
    ctx.stroke();
    ctx.strokeStyle = "#e6b87d";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// --- วาดงูสไตล์ Pixel Art ---
function drawPixelSnake(headTile, tailTile, idx) {
  const h = tileCenter(headTile);
  const t = tileCenter(tailTile);
  const palette = idx % 2 === 0 ? ["#2a1d35", "#e63946", "#ffb703"] : ["#2a1d35", "#6a4c93", "#8ac926"];
  const segs = 16;

  for (let i = segs; i >= 0; i--) {
    const p = i / segs;
    const wave = Math.sin(p * Math.PI * 3) * 12;
    const sx = Math.round((h.x + (t.x - h.x) * p + wave) / 4) * 4;
    const sy = Math.round((h.y + (t.y - h.y) * p) / 4) * 4;
    const sz = i === 0 ? 18 : 12;

    ctx.fillStyle = palette[0];
    ctx.fillRect(sx - sz / 2 - 2, sy - sz / 2 - 2, sz + 4, sz + 4);
    ctx.fillStyle = i % 2 === 0 ? palette[1] : palette[2];
    ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);

    if (i === 0) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(sx - 5, sy - 4, 4, 4);
      ctx.fillRect(sx + 1, sy - 4, 4, 4);
      ctx.fillStyle = "#000";
      ctx.fillRect(sx - 4, sy - 3, 2, 2);
      ctx.fillRect(sx + 2, sy - 3, 2, 2);
      ctx.fillStyle = "#ff4d6d";
      ctx.fillRect(sx - 2, sy + 7, 4, 5);
    }
  }
}

// --- วาดกระดาน 100 ช่อง + ฉากหมู่บ้านบนเกาะ ---
function drawBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let n = 1; n <= 100; n++) {
    const { col, row } = tileCenter(n);
    const x = col * CELL;
    const y = row * CELL;

    // พื้นหญ้าและทางเดินสลับสีสไตล์ 16-bit RPG
    ctx.fillStyle = (col + row) % 2 === 0 ? "#82d462" : "#70c450";
    if (row === 4 || row === 5) ctx.fillStyle = (col + row) % 2 === 0 ? "#e8d2a6" : "#dcc292"; // ทางเดินดินกลางเกาะ
    if (LADDERS[n]) ctx.fillStyle = "#b3f2a7";
    if (SNAKES[n]) ctx.fillStyle = "#ffb8c0";
    if (QUESTIONS.has(n)) ctx.fillStyle = "#ffe699";
    if (CRYSTALS.has(n)) ctx.fillStyle = "#a8f0ff";
    if (n === 100) ctx.fillStyle = "#ffd166";

    ctx.fillRect(x, y, CELL, CELL);
    ctx.strokeStyle = "rgba(42, 74, 34, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);

    // ต้นไม้/บ้านจิ๋วตกแต่งมุมช่องว่าง
    if (!LADDERS[n] && !SNAKES[n] && !QUESTIONS.has(n) && !CRYSTALS.has(n) && n !== 100) {
      if (n % 17 === 0) drawHouse(ctx, x + 44, y + 48, n % 2 === 0 ? "#e63946" : "#457b9d");
      else if (n % 11 === 0) drawTree(ctx, x + 50, y + 48);
    }

    // หมายเลขช่อง
    ctx.fillStyle = "#2a1d35";
    ctx.font = "bold 12px Kanit";
    ctx.textAlign = "left";
    ctx.fillText(n, x + 5, y + 15);

    // ไอคอน Pixel Art ประจำช่อง
    if (QUESTIONS.has(n)) drawPixelQuestion(ctx, x + 29, y + 28, 3);
    if (CRYSTALS.has(n)) drawPixelDiamond(ctx, x + 26, y + 28, 3);
    if (n === 100) drawPixelTrophy(ctx, x + 26, y + 26, 3);
  }

  Object.entries(LADDERS).forEach(([f, t]) => drawLadder(+f, t));
  Object.entries(SNAKES).forEach(([f, t], i) => drawPixelSnake(+f, t, i));

  // จัดตำแหน่งตัวละครและป้ายชื่อไม่ให้ทับกัน
  const groups = {};
  players.forEach((p, idx) => {
    if (!groups[p.pos]) groups[p.pos] = [];
    groups[p.pos].push({ p, idx });
  });

  Object.values(groups).forEach((list) => {
    list.forEach(({ p }, gIdx) => {
      const base = tileCenter(p.pos);
      const offsetX = list.length === 1 ? 0 : (gIdx % 2 === 0 ? -15 : 15);
      const offsetY = list.length <= 2 ? 4 : (gIdx < 2 ? -8 : 16);
      const px = base.x + offsetX;
      const py = base.y + offsetY + (p.hopY || 0);

      drawChibi(ctx, px, py, 34, p.style);

      ctx.font = "bold 10px Kanit";
      const label = p.name;
      const tw = ctx.measureText(label).width + 8;
      const ly = py - 24 - (list.length > 1 ? (gIdx % 2) * 12 : 0);
      ctx.fillStyle = "rgba(42,29,53,0.9)";
      ctx.fillRect(px - tw / 2, ly - 9, tw, 13);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.fillText(label, px, ly + 1);
    });
  });
}

// --- HUD ---
function updateHUD() {
  const cur = players[turn];
  document.getElementById("turnBanner").textContent = `ตาของ: ${cur.name} (ช่อง ${cur.pos})`;
  document.getElementById("playerList").innerHTML = players
    .map((p, i) => `
      <div class="player-card ${i === turn ? "active" : ""}">
        <span><strong>${p.name}</strong> ${p.isBot ? "(AI)" : ""}</span>
        <span>ช่อง ${p.pos} | 💎 ${p.gems}</span>
      </div>
    `).join("");
}

function logMsg(msg) {
  document.getElementById("logBox").textContent = msg;
}

// --- ทอยลูกเต๋าเต็มหน้าจอ ---
function rollDiceFullscreen() {
  return new Promise((resolve) => {
    const ov = document.getElementById("diceOverlay");
    const big = document.getElementById("diceBig");
    const cap = document.getElementById("diceCaption");
    ov.classList.remove("hidden");
    big.classList.add("shake");
    cap.textContent = "กำลังทอยลูกเต๋า...";

    let count = 0;
    const timer = setInterval(() => {
      const r = 1 + Math.floor(Math.random() * 6);
      big.textContent = r;
      beep(300 + r * 50, 0.05);
      count++;
      if (count >= 14) {
        clearInterval(timer);
        const finalVal = 1 + Math.floor(Math.random() * 6);
        big.classList.remove("shake");
        big.textContent = finalVal;
        cap.textContent = `ได้ ${finalVal} แต้ม!`;
        beep(660, 0.14, "triangle");
        setTimeout(() => {
          ov.classList.add("hidden");
          resolve(finalVal);
        }, 950);
      }
    }, 85);
  });
}

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function movePlayer(p, steps) {
  for (let i = 0; i < steps; i++) {
    if (p.pos < 100) {
      p.pos++;
      p.hopY = -10;
      beep(420, 0.06, "triangle");
      drawBoard();
      await sleep(220);
      p.hopY = 0;
      drawBoard();
      await sleep(260);
    }
  }
}

function askQuestion(title, isDebug = false) {
  const item = QUIZ_BANK[Math.floor(Math.random() * QUIZ_BANK.length)];
  return new Promise((resolve) => {
    const ov = document.getElementById("modalOverlay");
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").textContent = item.q;
    const choices = document.getElementById("modalChoices");
    const footer = document.getElementById("modalFooter");
    choices.innerHTML = "";
    footer.innerHTML = isDebug ? "<small>ตอบถูกเพื่อกันงูไม่ให้ลื่นตก!</small>" : "";

    item.c.forEach((txt, idx) => {
      const btn = document.createElement("button");
      btn.className = "px-btn yellow";
      btn.textContent = txt;
      btn.onclick = () => {
        const correct = idx === item.a;
        ov.classList.add("hidden");
        beep(correct ? 740 : 200, 0.18);
        resolve(correct);
      };
      choices.appendChild(btn);
    });
    ov.classList.remove("hidden");
  });
}

function showInfo(title, body, btnText = "ตกลง") {
  return new Promise((resolve) => {
    const ov = document.getElementById("modalOverlay");
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").textContent = body;
    document.getElementById("modalChoices").innerHTML = "";
    document.getElementById("modalFooter").innerHTML = `<button id="okBtn" class="px-btn green">${btnText}</button>`;
    document.getElementById("okBtn").onclick = () => {
      ov.classList.add("hidden");
      resolve();
    };
    ov.classList.remove("hidden");
  });
}

async function playTurn() {
  if (busy) return;
  busy = true;
  document.getElementById("btnRoll").disabled = true;

  const p = players[turn];
  const roll = await rollDiceFullscreen();
  logMsg(`${p.name} ทอยได้ ${roll} แต้ม!`);
  await movePlayer(p, roll);

  if (LADDERS[p.pos]) {
    const to = LADDERS[p.pos];
    logMsg(`${p.name} เจอบันไดทางลัด! ขึ้นไปช่อง ${to}`);
    p.pos = to;
    p.gems += 1;
    drawBoard();
    await sleep(500);
  } else if (SNAKES[p.pos]) {
    const to = SNAKES[p.pos];
    if (p.isBot) {
      const ok = Math.random() < 0.5;
      if (!ok) p.pos = to;
      logMsg(ok ? `${p.name} (AI) Debug สำเร็จ! กันงูได้` : `${p.name} (AI) พลาด! ลื่นลงช่อง ${to}`);
    } else {
      const ok = await askQuestion("🐍 เจอบั๊กงู! ตอบคำถามเพื่อ Debug", true);
      if (ok) {
        p.gems += 1;
        await showInfo("Debug สำเร็จ!", "คุณแก้บั๊กได้ทันเวลา รอดจากการตกงูและรับ +1 💎");
      } else {
        p.pos = to;
        await showInfo("โดนบั๊ก!", `ตอบผิด ลื่นลงไปที่ช่อง ${to}`);
      }
    }
    drawBoard();
  } else if (QUESTIONS.has(p.pos)) {
    if (!p.isBot) {
      const ok = await askQuestion("❓ ช่องคำถามวิทยาการคำนวณ");
      if (ok) {
        p.gems += 2;
        await showInfo("เยี่ยมมาก!", "ตอบถูก รับคริสตัล +2 💎");
      }
    } else if (Math.random() < 0.6) {
      p.gems += 1;
    }
  } else if (CRYSTALS.has(p.pos)) {
    p.gems += 1;
    logMsg(`${p.name} เก็บคริสตัลได้ +1 💎`);
  }

  updateHUD();

  if (p.pos >= 100) {
    await showInfo("🏆 ยินดีด้วย!", `${p.name} เดินถึงช่อง 100 และคว้าชัยชนะ! (คริสตัล ${p.gems} 💎)`, "เล่นอีกครั้ง");
    location.reload();
    return;
  }

  turn = (turn + 1) % players.length;
  updateHUD();
  busy = false;

  if (players[turn].isBot) {
    await sleep(650);
    playTurn();
  } else {
    document.getElementById("btnRoll").disabled = false;
  }
}

["hairStyle", "hairColor", "outfitStyle", "accessory"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderPreview);
});

document.getElementById("btnRandomChar").onclick = () => {
  document.getElementById("hairStyle").value = Math.floor(Math.random() * 6);
  document.getElementById("hairColor").value = ["#5b3a29", "#22223b", "#c97b63", "#ffd166", "#8d5b4c"][Math.floor(Math.random() * 5)];
  document.getElementById("outfitStyle").value = Math.floor(Math.random() * 5);
  document.getElementById("accessory").value = Math.floor(Math.random() * 5);
  renderPreview();
};

document.getElementById("btnStartGame").onclick = () => {
  const mode = document.getElementById("gameMode").value;
  const p1Name = document.getElementById("playerName").value.trim() || "ผู้เล่น 1";
  const p1Style = getSelectedStyle();

  players = [{ name: p1Name, style: p1Style, pos: 1, gems: 0, isBot: false, hopY: 0 }];

  if (mode === "ai") {
    players.push({ name: "บอทโค้ด", style: { hair: 2, hairColor: "#222", outfit: 2, acc: 1 }, pos: 1, gems: 0, isBot: true, hopY: 0 });
  } else {
    const count = +mode;
    for (let i = 2; i <= count; i++) {
      players.push({
        name: `ผู้เล่น ${i}`,
        style: { hair: i % 6, hairColor: BOT_COLORS[i - 2], outfit: i % 5, acc: i % 5 },
        pos: 1,
        gems: 0,
        isBot: false,
        hopY: 0
      });
    }
  }

  turn = 0;
  document.getElementById("setupScreen").classList.remove("active");
  document.getElementById("gameScreen").classList.add("active");
  updateHUD();
  drawBoard();
};

document.getElementById("btnRoll").onclick = playTurn;
document.getElementById("btnRestart").onclick = () => location.reload();

const guideText = "ทอยลูกเต๋าเพื่อเดินบนเกาะ 100 ช่อง • เจอบันได = ขึ้นทางลัด (+1 💎) • เจองู = ตอบคำถาม Debug เพื่อกันตก • เก็บคริสตัลและตอบคำถามวิทยาการคำนวณเพื่อสะสมคะแนน!";
document.getElementById("btnGuide").onclick = () => showInfo("📘 คู่มือการเล่น", guideText);
document.getElementById("btnOpenGuideTop").onclick = () => showInfo("📘 คู่มือการเล่น", guideText);

renderPreview();