const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");

if (!context) {
  throw new Error("Unable to initialize the game canvas.");
}

const gameState = {
  width: 0,
  height: 0,
  elapsedTime: 0,
  frameCount: 0,
  running: true
};

let previousFrameTime = 0;

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  gameState.width = bounds.width;
  gameState.height = bounds.height;
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function update(deltaTime) {
  gameState.elapsedTime += deltaTime;
  gameState.frameCount += 1;
}

function drawPolygon(points, fillStyle, strokeStyle, lineWidth = 1) {
  context.beginPath();
  context.moveTo(points[0][0] * gameState.width, points[0][1] * gameState.height);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0] * gameState.width, points[index][1] * gameState.height);
  }
  context.closePath();
  context.fillStyle = fillStyle;
  context.fill();
  if (strokeStyle) {
    context.strokeStyle = strokeStyle;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function drawCloud(x, y, size) {
  context.fillStyle = "rgba(231, 245, 242, 0.72)";
  context.beginPath();
  context.ellipse(x, y, size * 0.72, size * 0.22, 0, 0, Math.PI * 2);
  context.ellipse(x - size * 0.3, y - size * 0.08, size * 0.3, size * 0.22, 0, 0, Math.PI * 2);
  context.ellipse(x + size * 0.08, y - size * 0.19, size * 0.38, size * 0.31, 0, 0, Math.PI * 2);
  context.ellipse(x + size * 0.4, y - size * 0.04, size * 0.27, size * 0.2, 0, 0, Math.PI * 2);
  context.fill();
}

function drawBeaconBeam(x, y, unit) {
  const sweep = Math.sin(gameState.elapsedTime * 0.45) * 0.12;
  const reach = gameState.width * 1.15;
  const spread = 0.09;

  context.save();
  context.translate(x, y);
  context.rotate(Math.PI + sweep);
  const beamGradient = context.createLinearGradient(0, 0, reach, 0);
  beamGradient.addColorStop(0, "rgba(255, 231, 151, 0.3)");
  beamGradient.addColorStop(1, "rgba(255, 231, 151, 0)");
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(reach, -reach * spread);
  context.lineTo(reach, reach * spread);
  context.closePath();
  context.fillStyle = beamGradient;
  context.fill();

  context.strokeStyle = "rgba(255, 241, 194, 0.44)";
  context.lineWidth = Math.max(1, unit * 1.5);
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(reach, 0);
  context.stroke();
  context.restore();
}

function drawLighthouse(unit) {
  const centerX = gameState.width * 0.77;
  const baseY = gameState.height * 0.565;
  const towerWidth = unit * 53;
  const towerHeight = unit * 156;
  const towerTop = baseY - towerHeight;
  const lanternHeight = unit * 37;
  const lanternY = towerTop - lanternHeight;
  const lensPulse = 0.78 + Math.sin(gameState.elapsedTime * 2.2) * 0.12;

  drawPolygon([
    [centerX / gameState.width - 0.047, baseY / gameState.height],
    [(centerX - towerWidth * 0.39) / gameState.width, towerTop / gameState.height],
    [(centerX + towerWidth * 0.39) / gameState.width, towerTop / gameState.height],
    [(centerX / gameState.width) + 0.047, baseY / gameState.height]
  ], "#f2e7cb", "#b9ad91", unit * 2);

  context.fillStyle = "#b44f43";
  for (let band = 0; band < 3; band += 1) {
    const bandY = towerTop + towerHeight * (0.25 + band * 0.25);
    const bandWidth = towerWidth * (0.78 - band * 0.1);
    context.fillRect(centerX - bandWidth / 2, bandY, bandWidth, unit * 10);
  }

  context.fillStyle = "#27515a";
  context.fillRect(centerX - unit * 5, towerTop + towerHeight * 0.43, unit * 10, unit * 20);
  context.fillRect(centerX - unit * 5, towerTop + towerHeight * 0.76, unit * 10, unit * 18);

  context.fillStyle = "#765b42";
  context.fillRect(centerX - towerWidth * 0.73, towerTop - unit * 5, towerWidth * 1.46, unit * 7);
  context.fillStyle = "#f4ead1";
  context.fillRect(centerX - towerWidth * 0.56, towerTop - unit * 10, towerWidth * 1.12, unit * 5);

  context.fillStyle = "#294e57";
  context.fillRect(centerX - towerWidth * 0.62, lanternY, towerWidth * 1.24, lanternHeight);
  context.strokeStyle = "#f6e4b7";
  context.lineWidth = unit * 3;
  context.strokeRect(centerX - towerWidth * 0.62, lanternY, towerWidth * 1.24, lanternHeight);
  context.fillStyle = "#d4e4d7";
  context.fillRect(centerX - towerWidth * 0.49, lanternY + unit * 5, towerWidth * 0.98, lanternHeight - unit * 10);

  context.fillStyle = "rgba(255, 211, 105, 0.2)";
  context.beginPath();
  context.arc(centerX, lanternY + lanternHeight * 0.52, unit * 22, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = `rgba(255, 190, 75, ${lensPulse})`;
  context.beginPath();
  context.ellipse(centerX, lanternY + lanternHeight * 0.52, unit * 9, unit * 13, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#fff2bf";
  context.lineWidth = unit * 2;
  for (let ring = 0; ring < 3; ring += 1) {
    context.beginPath();
    context.ellipse(centerX, lanternY + lanternHeight * 0.52, unit * (5 + ring * 4), unit * 13, 0, 0, Math.PI * 2);
    context.stroke();
  }

  drawPolygon([
    [(centerX - towerWidth * 0.83) / gameState.width, lanternY / gameState.height],
    [centerX / gameState.width, (lanternY - unit * 16) / gameState.height],
    [(centerX + towerWidth * 0.83) / gameState.width, lanternY / gameState.height]
  ], "#9e493e", "#633b36", unit * 2);
  context.fillStyle = "#493e3a";
  context.fillRect(centerX - unit * 3, lanternY - unit * 19, unit * 6, unit * 4);
}

function drawSwitchbackTrail(unit) {
  const route = [
    [0.055, 0.91], [0.25, 0.91], [0.34, 0.84], [0.18, 0.84],
    [0.16, 0.77], [0.39, 0.77], [0.49, 0.70], [0.29, 0.70],
    [0.32, 0.64], [0.56, 0.64], [0.64, 0.585], [0.70, 0.585]
  ];
  context.beginPath();
  context.moveTo(route[0][0] * gameState.width, route[0][1] * gameState.height);
  for (let index = 1; index < route.length; index += 1) {
    context.lineTo(route[index][0] * gameState.width, route[index][1] * gameState.height);
  }
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "#574839";
  context.lineWidth = unit * 23;
  context.stroke();
  context.strokeStyle = "#d4b77d";
  context.lineWidth = unit * 15;
  context.stroke();
  context.strokeStyle = "rgba(255, 239, 193, 0.55)";
  context.lineWidth = unit * 2;
  context.setLineDash([unit * 8, unit * 8]);
  context.stroke();
  context.setLineDash([]);

  const ledges = [
    [0.18, 0.84, 0.16], [0.16, 0.77, 0.23],
    [0.29, 0.70, 0.2], [0.32, 0.64, 0.24]
  ];
  for (const [x, y, length] of ledges) {
    const ledgeX = x * gameState.width;
    const ledgeY = y * gameState.height;
    const ledgeWidth = length * gameState.width;
    context.fillStyle = "#87694b";
    context.fillRect(ledgeX, ledgeY, ledgeWidth, unit * 5);
    context.strokeStyle = "#d9c18f";
    context.lineWidth = unit * 2;
    context.beginPath();
    context.moveTo(ledgeX, ledgeY);
    context.lineTo(ledgeX + ledgeWidth, ledgeY);
    context.stroke();
    for (let post = 0; post <= 3; post += 1) {
      const postX = ledgeX + ledgeWidth * post / 3;
      context.fillStyle = "#bda77d";
      context.fillRect(postX, ledgeY - unit * 12, unit * 2, unit * 12);
    }
    context.strokeStyle = "#d9c18f";
    context.beginPath();
    context.moveTo(ledgeX, ledgeY - unit * 11);
    context.lineTo(ledgeX + ledgeWidth, ledgeY - unit * 11);
    context.stroke();
  }
}

function drawFieldStation(unit) {
  const x = gameState.width * 0.13;
  const baseY = gameState.height * 0.66;
  const width = unit * 72;
  const height = unit * 47;

  context.fillStyle = "#c8b58c";
  context.fillRect(x, baseY - height, width, height);
  drawPolygon([
    [(x - unit * 8) / gameState.width, (baseY - height) / gameState.height],
    [(x + width / 2) / gameState.width, (baseY - height - unit * 20) / gameState.height],
    [(x + width + unit * 8) / gameState.width, (baseY - height) / gameState.height]
  ], "#775747", "#4a4038", unit * 2);

  context.fillStyle = "#345a5d";
  context.fillRect(x + unit * 9, baseY - height + unit * 10, unit * 16, unit * 14);
  context.fillRect(x + unit * 47, baseY - height + unit * 10, unit * 16, unit * 14);
  context.fillStyle = "#59483a";
  context.fillRect(x + unit * 30, baseY - unit * 27, unit * 14, unit * 27);

  const signY = baseY - height - unit * 28;
  context.fillStyle = "#314d4d";
  context.fillRect(x - unit * 7, signY, width + unit * 14, unit * 17);
  context.fillStyle = "#f4e3b7";
  context.font = `700 ${Math.max(8, unit * 9)}px system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("COASTAL FIELD LAB", x + width / 2, signY + unit * 8.5);
}

function drawStudyBoard(unit) {
  const x = gameState.width * 0.48;
  const y = gameState.height * 0.51;
  const boardWidth = unit * 94;
  const boardHeight = unit * 57;

  context.fillStyle = "#67523f";
  context.fillRect(x + unit * 8, y + boardHeight, unit * 5, unit * 33);
  context.fillRect(x + boardWidth - unit * 13, y + boardHeight, unit * 5, unit * 33);
  context.fillStyle = "#273f3f";
  context.fillRect(x, y, boardWidth, boardHeight);
  context.strokeStyle = "#d3bd8b";
  context.lineWidth = unit * 3;
  context.strokeRect(x, y, boardWidth, boardHeight);

  context.strokeStyle = "#f0d98f";
  context.lineWidth = unit * 2;
  context.beginPath();
  context.moveTo(x + unit * 17, y + boardHeight - unit * 15);
  context.lineTo(x + unit * 43, y + unit * 15);
  context.lineTo(x + unit * 74, y + boardHeight - unit * 15);
  context.stroke();
  context.beginPath();
  context.arc(x + unit * 43, y + unit * 27, unit * 17, Math.PI * 1.12, Math.PI * 1.82);
  context.stroke();
  context.fillStyle = "#b9d8c6";
  context.font = `600 ${Math.max(8, unit * 9)}px system-ui, sans-serif`;
  context.textAlign = "right";
  context.textBaseline = "bottom";
  context.fillText("ANGLE / REFRACTION", x + boardWidth - unit * 6, y + boardHeight - unit * 3);
}

function drawTitleCard(unit) {
  const margin = unit * 24;
  context.fillStyle = "rgba(24, 55, 59, 0.82)";
  context.fillRect(margin, margin, unit * 224, unit * 55);
  context.fillStyle = "#efcf83";
  context.fillRect(margin, margin, unit * 4, unit * 55);
  context.textAlign = "left";
  context.textBaseline = "top";
  context.fillStyle = "#e5c785";
  context.font = `700 ${unit * 9}px system-ui, sans-serif`;
  context.fillText("FIELD STUDY 01  /  COASTAL OPTICS", margin + unit * 14, margin + unit * 9);
  context.fillStyle = "#f3eee1";
  context.font = `700 ${unit * 17}px system-ui, sans-serif`;
  context.fillText("THE FRESNEL LIGHTHOUSE", margin + unit * 14, margin + unit * 24);
}

function render() {
  const { width, height } = gameState;
  const unit = Math.min(
    Math.max(width / 1000, Math.min(height / 700, width / 500)),
    height / 560
  );
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#83c7c3");
  sky.addColorStop(0.58, "#f2c99b");
  sky.addColorStop(1, "#e29c78");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const sunX = width * 0.16;
  const sunY = height * 0.27;
  const sunGlow = context.createRadialGradient(sunX, sunY, unit * 5, sunX, sunY, height * 0.18);
  sunGlow.addColorStop(0, "rgba(255, 235, 174, 0.75)");
  sunGlow.addColorStop(1, "rgba(255, 235, 174, 0)");
  context.fillStyle = sunGlow;
  context.fillRect(sunX - height * 0.2, sunY - height * 0.2, height * 0.4, height * 0.4);
  context.fillStyle = "#ffe6ac";
  context.beginPath();
  context.arc(sunX, sunY, height * 0.055, 0, Math.PI * 2);
  context.fill();

  drawCloud(width * 0.37, height * 0.19, height * 0.11);
  drawCloud(width * 0.55, height * 0.31, height * 0.075);
  drawCloud(width * 0.9, height * 0.21, height * 0.1);

  drawPolygon([
    [0, 0.54], [0.11, 0.48], [0.2, 0.53], [0.31, 0.46],
    [0.43, 0.53], [0.57, 0.45], [0.69, 0.51], [0.83, 0.44],
    [1, 0.5], [1, 0.65], [0, 0.65]
  ], "#739895");
  const sea = context.createLinearGradient(0, height * 0.5, 0, height);
  sea.addColorStop(0, "#4e9695");
  sea.addColorStop(1, "#245b67");
  context.fillStyle = sea;
  context.fillRect(0, height * 0.52, width, height * 0.48);
  context.strokeStyle = "rgba(212, 235, 211, 0.33)";
  context.lineWidth = Math.max(1, unit * 1.4);
  for (let row = 0; row < 7; row += 1) {
    const y = height * (0.57 + row * 0.055);
    context.beginPath();
    for (let wave = 0; wave < 11; wave += 1) {
      const x = width * (wave / 10);
      const offset = Math.sin(wave * 2 + row) * unit * 4;
      if (wave === 0) context.moveTo(x, y + offset);
      else context.lineTo(x, y + offset);
    }
    context.stroke();
  }

  drawBeaconBeam(
    width * 0.77,
    height * 0.565 - unit * (156 + 37 * 0.53),
    unit
  );

  drawPolygon([
    [0, 0.68], [0.1, 0.65], [0.19, 0.69], [0.29, 0.63],
    [0.4, 0.67], [0.52, 0.61], [0.61, 0.58], [0.71, 0.55],
    [0.83, 0.52], [0.92, 0.54], [1, 0.51], [1, 1], [0, 1]
  ], "#53685a", "#374f4d", unit * 3);
  drawPolygon([
    [0, 0.79], [0.12, 0.74], [0.2, 0.78], [0.3, 0.71],
    [0.39, 0.77], [0.52, 0.69], [0.62, 0.65], [0.72, 0.61],
    [0.82, 0.6], [0.91, 0.63], [1, 0.57], [1, 1], [0, 1]
  ], "#394d49");

  context.strokeStyle = "rgba(184, 173, 132, 0.26)";
  context.lineWidth = unit * 2;
  for (let rock = 0; rock < 18; rock += 1) {
    const x = width * ((rock * 0.137) % 1);
    const y = height * (0.72 + (rock % 5) * 0.062);
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + unit * (12 + rock % 9), y - unit * (5 + rock % 7));
    context.stroke();
  }

  drawSwitchbackTrail(unit);
  drawFieldStation(unit);
  drawStudyBoard(unit);
  drawLighthouse(unit);
  drawTitleCard(unit);

  context.fillStyle = "rgba(240, 218, 164, 0.9)";
  context.font = `600 ${Math.max(9, unit * 10)}px system-ui, sans-serif`;
  context.textAlign = "right";
  context.textBaseline = "bottom";
  context.fillText("LIGHT  •  ANGLE  •  REFRACTION", width - unit * 24, height - unit * 18);
}

function gameLoop(timestamp) {
  if (!gameState.running) {
    return;
  }

  const deltaTime = previousFrameTime === 0
    ? 0
    : Math.min((timestamp - previousFrameTime) / 1000, 0.1);
  previousFrameTime = timestamp;

  update(deltaTime);
  render();
  window.requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
window.requestAnimationFrame(gameLoop);
