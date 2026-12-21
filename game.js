const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");

if (!context) {
  throw new Error("Unable to initialize the game canvas.");
}

const gameState = {
  width: 0,
  height: 0,
  elapsedTime: 0,
  levelTime: 0,
  frameCount: 0,
  running: true,
  level: 1,
  level2Unlocked: false,
  tiltAngle: 0,
  tiltVelocity: 0,
  inputDirection: 0,
  balanceAdjustment: 0,
  nodeReadings: [-1.3, 1.3],
  bobPositions: [0.24, 0.76],
  hasRepositionedBob: false,
  tutorialStep: 0,
  selectedNode: null,
  draggedNode: null,
  dragTargets: [],
  interactionMessage: "",
  interactionFeedback: "info",
  feedbackTimer: 0,
  isBalanced: false,
  isUnbalanced: false,
  loadDirection: 0,
  loadProgress: 0,
  loadGrade: 0,
  loadImbalance: 0,
  tokens: [],
  tokensCollected: 0,
  windTime: 0,
  windActive: false,
  windDirection: 1,
  fogTime: 0,
  fogChallengeActive: false,
  fogChallengeTimer: 0,
  fogNextWaveAt: 7,
  fogChallengeCount: 0,
  fogTargets: [],
  fogRefractionOffsets: [],
  fogOverwhelm: 0,
  timePenalty: 0,
  lastCheckpoint: { progress: 0, x: 0.26, y: 0.84 },
  tippingTime: 0,
  isTippingRisk: false,
  isTipped: false,
  isComplete: false,
  routePosition: null,
  controlButtons: [],
  levelAdvanceTarget: null,
  restartTarget: null,
  activePointerId: null,
  activePointerAction: null
};

const SWITCHBACK_ROUTE = [
  [0.055, 0.91], [0.25, 0.91], [0.34, 0.84], [0.18, 0.84],
  [0.16, 0.77], [0.39, 0.77], [0.49, 0.70], [0.29, 0.70],
  [0.32, 0.64], [0.56, 0.64], [0.64, 0.585], [0.70, 0.585]
];

const LEVEL_TWO_ROUTE = [
  [0.055, 0.91], [0.25, 0.91], [0.34, 0.86], [0.18, 0.86],
  [0.16, 0.79], [0.39, 0.79], [0.43, 0.75], [0.24, 0.75],
  [0.22, 0.68], [0.45, 0.68], [0.50, 0.63], [0.30, 0.63],
  [0.28, 0.56], [0.52, 0.56], [0.59, 0.51], [0.40, 0.51],
  [0.39, 0.44], [0.62, 0.44], [0.69, 0.39]
];

const LEVEL_TWO_LEDGES = [
  [0.18, 0.84, 0.16, true], [0.16, 0.77, 0.23, false],
  [0.29, 0.70, 0.20, true], [0.32, 0.64, 0.24, false],
  [0.22, 0.56, 0.18, false], [0.42, 0.52, 0.16, true]
];

const LEVEL_ONE_LEDGES = [
  [0.18, 0.84, 0.16, true], [0.16, 0.77, 0.23, true],
  [0.29, 0.70, 0.20, true], [0.32, 0.64, 0.24, true]
];

const LEVEL_TWO_CHECKPOINTS = [
  { progress: 0, x: 0.26, y: 0.84 },
  { progress: 0.36, x: 0.39, y: 0.70 },
  { progress: 0.72, x: 0.50, y: 0.52 }
];

const FOG_CHALLENGE_DURATION = 4;
const FOG_FIRST_WAVE_DELAY = 7;
const FOG_WAVE_INTERVAL = 13;
const FOG_OVERWHELM_LIMIT = 3;
const LEVEL_TWO_NODE_SENSITIVITY = 7;
const FOG_TARGET_PATTERNS = [
  [0.32, 0.48, 0.64],
  [0.36, 0.52, 0.68],
  [0.40, 0.56, 0.68]
];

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

function getActiveRoute() {
  return gameState.level === 2 ? LEVEL_TWO_ROUTE : SWITCHBACK_ROUTE;
}

function getActiveLedges() {
  return gameState.level === 2 ? LEVEL_TWO_LEDGES : LEVEL_ONE_LEDGES;
}

function updateLastCheckpoint() {
  for (const checkpoint of LEVEL_TWO_CHECKPOINTS) {
    if (gameState.loadProgress >= checkpoint.progress) {
      gameState.lastCheckpoint = checkpoint;
    }
  }
}

function createLevelTwoTokens() {
  return [
    { id: 1, x: 0.37, y: 0.77, ledgeLeft: 0.16, ledgeRight: 0.39, state: "ledge", fallVelocity: 0, recoveryTime: 0 },
    { id: 2, x: 0.34, y: 0.64, ledgeLeft: 0.32, ledgeRight: 0.56, state: "ledge", fallVelocity: 0, recoveryTime: 0 }
  ];
}

function updateWindTokens(deltaTime) {
  if (gameState.level !== 2 || gameState.isTipped || gameState.isComplete) {
    gameState.windActive = false;
    return;
  }

  gameState.windTime += deltaTime;
  const gustCycle = Math.floor(gameState.windTime / 9);
  const gustPhase = gameState.windTime % 9;
  gameState.windActive = gustPhase >= 4 && gustPhase < 6.5;
  gameState.windDirection = gustCycle % 2 === 0 ? 1 : -1;

  updateLastCheckpoint();

  for (const token of gameState.tokens) {
    if (token.state === "ledge" && gameState.windActive) {
      const gustSpeed = gameState.windDirection > 0 ? 0.06 : 0.09;
      token.x += gameState.windDirection * deltaTime * gustSpeed;
      if (token.x <= token.ledgeLeft || token.x >= token.ledgeRight) {
        token.state = "falling";
        token.fallVelocity = 0;
        token.recoveryTime = 0;
        showInteractionFeedback(`TOKEN ${token.id} BLOWN TO RECOVERY`, "warning");
      }
    } else if (token.state === "falling") {
      token.fallVelocity += deltaTime * 2.2;
      token.y += token.fallVelocity * deltaTime;
      if (token.y >= 0.95) {
        token.y = 0.95;
        token.state = "recovery";
        token.recoveryTime = 0;
        showInteractionFeedback(`TOKEN ${token.id} ON RECOVERY PLATFORM — PRESS E`, "info");
      }
    } else if (token.state === "recovery") {
      token.recoveryTime += deltaTime;
      if (token.recoveryTime >= 18) {
        token.x = gameState.lastCheckpoint.x;
        token.y = gameState.lastCheckpoint.y;
        token.state = "checkpoint";
        token.recoveryTime = 0;
        token.fallVelocity = 0;
        gameState.timePenalty += 5;
        showInteractionFeedback(`TOKEN ${token.id} RECALLED — +5 SEC`, "warning");
      }
    }
  }
}

function updateSeaFog(deltaTime) {
  if (gameState.level !== 2 || gameState.isTipped || gameState.isComplete) {
    gameState.fogChallengeActive = false;
    gameState.fogChallengeTimer = 0;
    gameState.fogRefractionOffsets = [];
    return;
  }

  gameState.fogTime += deltaTime;
  if (!gameState.fogChallengeActive && gameState.fogTime >= gameState.fogNextWaveAt) {
    const patternIndex = gameState.fogChallengeCount % FOG_TARGET_PATTERNS.length;
    gameState.fogTargets = [...FOG_TARGET_PATTERNS[patternIndex]];
    const nodeSensitivity = LEVEL_TWO_NODE_SENSITIVITY;
    gameState.fogRefractionOffsets = gameState.bobPositions.map((position, index) =>
      (position - gameState.fogTargets[index]) * nodeSensitivity
    );
    gameState.fogChallengeActive = true;
    gameState.fogChallengeTimer = FOG_CHALLENGE_DURATION;
    gameState.fogChallengeCount += 1;
    gameState.loadDirection = 0;
    showInteractionFeedback("SEA FOG — ALIGN ALL THREE NODES", "warning");
  }

  if (!gameState.fogChallengeActive) {
    return;
  }

  const targetsMatched = gameState.bobPositions.every((position, index) =>
    Math.abs(position - gameState.fogTargets[index]) <= 0.025
  );
  if (targetsMatched) {
    gameState.fogChallengeActive = false;
    gameState.fogChallengeTimer = 0;
    gameState.fogRefractionOffsets = [];
    gameState.fogOverwhelm = Math.max(0, gameState.fogOverwhelm - 1);
    gameState.fogNextWaveAt = gameState.fogTime + FOG_WAVE_INTERVAL;
    showInteractionFeedback("REFRACTION CLEARED — NODES STABLE", "success");
    return;
  }

  gameState.fogChallengeTimer = Math.max(0, gameState.fogChallengeTimer - deltaTime);
  if (gameState.fogChallengeTimer > 0) {
    return;
  }

  gameState.fogChallengeActive = false;
  gameState.fogRefractionOffsets = [];
  gameState.fogOverwhelm += 1;
  gameState.fogNextWaveAt = gameState.fogTime + FOG_WAVE_INTERVAL;
  if (gameState.fogOverwhelm >= FOG_OVERWHELM_LIMIT) {
    updateLastCheckpoint();
    gameState.loadProgress = gameState.lastCheckpoint.progress;
    gameState.loadDirection = 0;
    gameState.inputDirection = 0;
    gameState.balanceAdjustment = 0;
    gameState.tiltVelocity = 0;
    gameState.tippingTime = 0;
    gameState.timePenalty += 10;
    gameState.fogOverwhelm = 0;
    showInteractionFeedback("FOG OVERWHELM — CHECKPOINT RESET, +10 SEC", "warning");
    return;
  }

  showInteractionFeedback(`FOG PRESSURE ${gameState.fogOverwhelm}/${FOG_OVERWHELM_LIMIT}`, "warning");
}

function collectToken(token) {
  if (!isTokenCollectable(token)) {
    showInteractionFeedback("MOVE THE LOAD CLOSER TO THE TOKEN", "warning");
    return false;
  }

  token.state = "collected";
  gameState.tokensCollected += 1;
  showInteractionFeedback(`TOKEN ${token.id} RECOVERED`, "success");
  return true;
}

function spritesCollide(first, second) {
  const radius = first.radius + second.radius;
  const dx = first.x - second.x;
  const dy = first.y - second.y;
  return dx * dx + dy * dy <= radius * radius;
}

function getGameUnit() {
  return Math.min(
    Math.max(gameState.width / 1000, Math.min(gameState.height / 700, gameState.width / 500)),
    gameState.height / 560
  );
}

function getTokenSprite(token) {
  return {
    x: token.x * gameState.width,
    y: token.y * gameState.height,
    radius: Math.max(6, getGameUnit() * 7)
  };
}

function getTokenInteractionSprite(token) {
  return {
    ...getTokenSprite(token),
    radius: Math.max(14, gameState.width * 0.015)
  };
}

function getCartSprite(position) {
  const tokenRadius = Math.max(6, getGameUnit() * 7);
  const pickupDistance = Math.max(48, gameState.width * 0.045);
  return {
    x: position.x,
    y: position.y,
    radius: Math.max(40, pickupDistance - tokenRadius)
  };
}

function isTokenCollectable(token) {
  if (token.state === "recovery" || token.state === "checkpoint") {
    return true;
  }
  if (token.state !== "ledge") {
    return false;
  }

  const cart = gameState.routePosition || getRoutePosition(gameState.loadProgress);
  return spritesCollide(getCartSprite(cart), getTokenSprite(token));
}

function update(deltaTime) {
  gameState.elapsedTime += deltaTime;
  if (!gameState.isComplete && !gameState.isTipped) {
    gameState.levelTime += deltaTime;
  }
  gameState.frameCount += 1;

  if (!gameState.isTipped && !gameState.isComplete && !gameState.fogChallengeActive && gameState.loadDirection !== 0) {
    const gradeAhead = Math.abs(getRoutePosition(gameState.loadProgress).gradeDegrees);
    const baseSpeed = gradeAhead >= 45 ? 0.035 : gradeAhead >= 18 ? 0.065 : 0.1;
    const speed = baseSpeed * (gameState.level === 2 ? 0.78 : 1);
    gameState.loadProgress = Math.max(0, Math.min(1, gameState.loadProgress + gameState.loadDirection * deltaTime * speed));
  }

  updateWindTokens(deltaTime);
  updateSeaFog(deltaTime);
  const routePosition = getRoutePosition(gameState.loadProgress);
  gameState.routePosition = routePosition;
  gameState.loadGrade = routePosition.gradeDegrees;
  const averageBobPosition = gameState.bobPositions.reduce((sum, position) => sum + position, 0) / gameState.bobPositions.length;
  const bobImbalance = (averageBobPosition - 0.5) * 8;
  gameState.loadImbalance = gameState.level === 2
    ? gameState.loadProgress * 2.7 - gameState.loadGrade * 0.25 + bobImbalance * 1.4
    : gameState.loadProgress * 2 - gameState.loadGrade * 0.2 + bobImbalance;

  const targetVelocity = gameState.isTipped || gameState.isComplete
    ? 0
    : gameState.inputDirection * 18;
  gameState.tiltVelocity += (targetVelocity - gameState.tiltVelocity) * Math.min(1, deltaTime * 8);
  gameState.balanceAdjustment = Math.max(-25, Math.min(25, gameState.balanceAdjustment + gameState.tiltVelocity * deltaTime));
  gameState.tiltAngle = gameState.balanceAdjustment + gameState.loadImbalance;
  const nodeSensitivity = gameState.level === 2 ? LEVEL_TWO_NODE_SENSITIVITY : 5;
  gameState.nodeReadings = gameState.bobPositions.map((position, index) =>
    gameState.tiltAngle +
    (position - 0.5) * nodeSensitivity +
    (gameState.fogChallengeActive ? gameState.fogRefractionOffsets[index] || 0 : 0)
  );
  const balanceTolerance = gameState.level === 2 ? 1 : 1.15;
  const wasBalanced = gameState.isBalanced;
  gameState.isBalanced = gameState.nodeReadings.every(reading => Math.abs(reading) <= balanceTolerance);
  gameState.isUnbalanced = Math.abs(gameState.tiltAngle) > 3.5;
  gameState.feedbackTimer = Math.max(0, gameState.feedbackTimer - deltaTime);
  if (gameState.isBalanced !== wasBalanced) {
    showInteractionFeedback(
      gameState.isBalanced ? "INCLINOMETER BALANCED" : "INSTRUMENT OUT OF BALANCE",
      gameState.isBalanced ? "success" : "warning"
    );
  }
  const nodesNearZero = gameState.nodeReadings.every(reading => Math.abs(reading) <= 0.85);
  if (gameState.tutorialStep === 0 && gameState.hasRepositionedBob && nodesNearZero) {
    gameState.tutorialStep = 1;
    showInteractionFeedback(
      gameState.level === 2 ? "THREE NODES BALANCED — COLLECT TOKENS" : "NODES BALANCED — MOVE THE LOAD",
      "success"
    );
  }

  const gradeMagnitude = Math.abs(gameState.loadGrade);
  const baseTipLimit = gradeMagnitude >= 45 ? 8.5 : gradeMagnitude >= 25 ? 11 : 16;
  const tipLimit = baseTipLimit * (gameState.level === 2 ? 0.78 : 1);
  gameState.isTippingRisk = Math.abs(gameState.tiltAngle) > tipLimit * 0.72;
  if (!gameState.isTipped && gameState.loadDirection !== 0 && Math.abs(gameState.tiltAngle) > tipLimit) {
    gameState.tippingTime += deltaTime;
  } else {
    gameState.tippingTime = 0;
  }

  if (gameState.tippingTime >= (gameState.level === 2 ? 0.5 : 0.65)) {
    gameState.isTipped = true;
    gameState.inputDirection = 0;
    gameState.loadDirection = 0;
    gameState.tiltVelocity = 0;
  }

  const allTokensCollected = gameState.level !== 2 || gameState.tokensCollected === gameState.tokens.length;
  if (gameState.loadProgress === 1 && gameState.isBalanced && !gameState.isTipped && allTokensCollected) {
    gameState.isComplete = true;
    if (gameState.level === 1) {
      gameState.level2Unlocked = true;
      gameState.tutorialStep = 2;
    }
    gameState.inputDirection = 0;
    gameState.loadDirection = 0;
    gameState.tiltVelocity = 0;
  }

  if (Math.abs(gameState.balanceAdjustment) === 25) {
    gameState.tiltVelocity = 0;
  }
}

function showInteractionFeedback(message, type = "info") {
  gameState.interactionMessage = message;
  gameState.interactionFeedback = type;
  gameState.feedbackTimer = 3;
}

function moveNode(index, requestedPosition) {
  const minPosition = 0.14;
  const maxPosition = 0.86;
  const minGap = gameState.level === 2 ? 0.1 : 0.14;
  const position = Math.max(minPosition, Math.min(maxPosition, requestedPosition));

  const overlapsNode = gameState.bobPositions.some((otherPosition, otherIndex) =>
    otherIndex !== index && Math.abs(position - otherPosition) < minGap
  );
  if (overlapsNode) {
    showInteractionFeedback("NODES MUST STAY APART", "error");
    return false;
  }

  gameState.bobPositions[index] = position;
  gameState.hasRepositionedBob = true;
  gameState.selectedNode = index;
  if (position !== requestedPosition) {
    showInteractionFeedback(`NODE ${index + 1} AT RAIL STOP`, "warning");
  } else {
    showInteractionFeedback(`NODE ${index + 1}  ${Math.round(position * 100)}%`, "success");
  }
  return true;
}

function getRoutePosition(progress) {
  const route = getActiveRoute();
  const routeLengths = [];
  let totalLength = 0;

  for (let index = 0; index < route.length - 1; index += 1) {
    const start = route[index];
    const end = route[index + 1];
    const dx = (end[0] - start[0]) * gameState.width;
    const dy = (end[1] - start[1]) * gameState.height;
    const length = Math.hypot(dx, dy);
    routeLengths.push(length);
    totalLength += length;
  }

  let remaining = Math.max(0, Math.min(1, progress)) * totalLength;
  for (let index = 0; index < routeLengths.length; index += 1) {
    const start = route[index];
    const end = route[index + 1];
    const length = routeLengths[index];
    if (remaining <= length || index === routeLengths.length - 1) {
      const ratio = length === 0 ? 0 : Math.min(1, remaining / length);
      const dx = (end[0] - start[0]) * gameState.width;
      const dy = (end[1] - start[1]) * gameState.height;
      return {
        x: (start[0] + (end[0] - start[0]) * ratio) * gameState.width,
        y: (start[1] + (end[1] - start[1]) * ratio) * gameState.height,
        angle: Math.atan2(dy, dx),
        gradeDegrees: Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI,
        segmentIndex: index
      };
    }
    remaining -= length;
  }

  return { x: 0, y: 0, angle: 0, gradeDegrees: 0, segmentIndex: 0 };
}

function getUpcomingGrade(segmentIndex) {
  const route = getActiveRoute();
  for (let index = segmentIndex + 1; index < route.length - 1; index += 1) {
    const start = route[index];
    const end = route[index + 1];
    const dx = (end[0] - start[0]) * gameState.width;
    const dy = (end[1] - start[1]) * gameState.height;
    const grade = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI;
    if (Math.abs(grade) >= 18) {
      return grade;
    }
  }
  return 0;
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
  const route = getActiveRoute();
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

  for (const [x, y, length, guarded] of getActiveLedges()) {
    const ledgeX = x * gameState.width;
    const ledgeY = y * gameState.height;
    const ledgeWidth = length * gameState.width;
    context.fillStyle = "#87694b";
    if (!guarded) {
      context.fillStyle = "#a45f3d";
    }
    context.fillRect(ledgeX, ledgeY, ledgeWidth, unit * 5);
    context.strokeStyle = "#d9c18f";
    context.lineWidth = unit * 2;
    context.beginPath();
    context.moveTo(ledgeX, ledgeY);
    context.lineTo(ledgeX + ledgeWidth, ledgeY);
    context.stroke();
    if (!guarded) {
      continue;
    }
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

  if (gameState.level === 2) {
    const recoveryX = gameState.width * 0.12;
    const recoveryY = gameState.height * 0.96;
    const recoveryWidth = gameState.width * 0.56;
    context.fillStyle = "#87694b";
    context.fillRect(recoveryX, recoveryY, recoveryWidth, unit * 6);
    context.strokeStyle = "#d9c18f";
    context.lineWidth = unit * 2;
    context.beginPath();
    context.moveTo(recoveryX, recoveryY);
    context.lineTo(recoveryX + recoveryWidth, recoveryY);
    context.stroke();
    context.fillStyle = "#f3d58c";
    context.font = `700 ${Math.max(7, unit * 7)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "bottom";
    context.fillText("TOKEN RECOVERY PLATFORM", recoveryX + recoveryWidth / 2, recoveryY - unit * 2);

    for (const [index, checkpoint] of LEVEL_TWO_CHECKPOINTS.entries()) {
      const checkpointX = checkpoint.x * gameState.width;
      const checkpointY = checkpoint.y * gameState.height;
      const isCurrentCheckpoint = checkpoint.progress === gameState.lastCheckpoint.progress;
      context.strokeStyle = isCurrentCheckpoint ? "#f3d58c" : "#b9d8c6";
      context.lineWidth = Math.max(1, unit);
      context.beginPath();
      context.moveTo(checkpointX, checkpointY - unit * 2);
      context.lineTo(checkpointX, checkpointY - unit * 16);
      context.stroke();
      context.fillStyle = isCurrentCheckpoint ? "#f3d58c" : "#b9d8c6";
      context.beginPath();
      context.moveTo(checkpointX, checkpointY - unit * 16);
      context.lineTo(checkpointX + unit * 10, checkpointY - unit * 12);
      context.lineTo(checkpointX, checkpointY - unit * 8);
      context.closePath();
      context.fill();
      context.fillStyle = "#f3d58c";
      context.font = `700 ${Math.max(6, unit * 6)}px system-ui, sans-serif`;
      context.textAlign = "left";
      context.textBaseline = "bottom";
      context.fillText(`CP${index + 1}`, checkpointX + unit * 3, checkpointY - unit * 17);
    }
  }
}

function drawCargoLoad(unit) {
  const position = gameState.routePosition || getRoutePosition(gameState.loadProgress);
  let cartAngle = position.angle;
  if (cartAngle > Math.PI / 2) {
    cartAngle -= Math.PI;
  } else if (cartAngle < -Math.PI / 2) {
    cartAngle += Math.PI;
  }
  const cargoTilt = gameState.isTipped
    ? Math.sign(gameState.tiltAngle || -1) * 0.75
    : gameState.tiltAngle * Math.PI / 180 * 0.45;

  context.save();
  context.translate(position.x, position.y);
  context.rotate(cartAngle);
  context.strokeStyle = "#342f2b";
  context.lineWidth = unit * 2;
  for (const wheelX of [-unit * 15, unit * 15]) {
    context.fillStyle = "#302e2a";
    context.beginPath();
    context.arc(wheelX, 0, unit * 4, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  }

  context.fillStyle = "#d1b27b";
  context.fillRect(-unit * 23, -unit * 7, unit * 46, unit * 4);
  context.strokeStyle = "#f0d8a1";
  context.lineWidth = unit;
  context.beginPath();
  context.moveTo(-unit * 23, -unit * 7);
  context.lineTo(unit * 23, -unit * 7);
  context.stroke();

  context.translate(0, -unit * 8);
  context.rotate(cargoTilt);
  for (const crateX of [-unit * 14, unit * 1]) {
    context.fillStyle = crateX < 0 ? "#b9774e" : "#c99a5e";
    context.fillRect(crateX, -unit * 15, unit * 13, unit * 14);
    context.strokeStyle = "#f0d6a5";
    context.lineWidth = unit;
    context.strokeRect(crateX, -unit * 15, unit * 13, unit * 14);
    context.beginPath();
    context.moveTo(crateX + unit * 2, -unit * 13);
    context.lineTo(crateX + unit * 11, -unit * 4);
    context.moveTo(crateX + unit * 11, -unit * 13);
    context.lineTo(crateX + unit * 2, -unit * 4);
    context.stroke();
  }
  context.restore();
}

function drawLevelTwoTokens(unit) {
  if (gameState.level !== 2) {
    return;
  }

  context.save();
  for (const token of gameState.tokens) {
    if (token.state === "collected") {
      continue;
    }

    const x = token.x * gameState.width;
    const y = token.y * gameState.height;
    if (gameState.windActive && token.state === "ledge") {
      context.strokeStyle = "rgba(227, 242, 232, 0.75)";
      context.lineWidth = Math.max(1, unit);
      for (let gustLine = 0; gustLine < 3; gustLine += 1) {
        const gustX = x - gameState.windDirection * unit * (16 + gustLine * 8);
        const gustY = y - unit * (5 + gustLine * 4);
        context.beginPath();
        context.moveTo(gustX, gustY);
        context.lineTo(gustX + gameState.windDirection * unit * 10, gustY);
        context.stroke();
      }
    }

    context.fillStyle = token.state === "recovery" || token.state === "checkpoint" ? "#8be0d0" : "#f4cf67";
    context.strokeStyle = "#fff2bd";
    context.lineWidth = unit * 1.5;
    context.beginPath();
    context.moveTo(x, y - unit * 7);
    context.lineTo(x + unit * 6, y);
    context.lineTo(x, y + unit * 7);
    context.lineTo(x - unit * 6, y);
    context.closePath();
    context.fill();
    context.stroke();
    context.fillStyle = "#fff8d8";
    context.font = `800 ${Math.max(7, unit * 7)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(token.state === "recovery" || token.state === "checkpoint" ? "E" : `${token.id}`, x, y);
  }
  context.restore();
}

function drawSeaFogBands() {
  if (!gameState.fogChallengeActive) {
    return;
  }

  const progress = 1 - gameState.fogChallengeTimer / FOG_CHALLENGE_DURATION;
  const bandWidth = gameState.width * 0.1;
  const leadingX = progress * (gameState.width + bandWidth) + bandWidth * 0.5;
  context.save();

  for (let band = 0; band < 3; band += 1) {
    const centerX = leadingX - band * gameState.width * 0.34;
    const gradient = context.createLinearGradient(centerX - bandWidth / 2, 0, centerX + bandWidth / 2, 0);
    gradient.addColorStop(0, "rgba(176, 218, 222, 0)");
    gradient.addColorStop(0.5, "rgba(176, 218, 222, 0.34)");
    gradient.addColorStop(1, "rgba(176, 218, 222, 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(centerX - bandWidth / 2, 0);
    context.lineTo(centerX + bandWidth / 2, 0);
    context.lineTo(centerX + bandWidth / 2 - gameState.width * 0.08, gameState.height);
    context.lineTo(centerX - bandWidth / 2 - gameState.width * 0.08, gameState.height);
    context.closePath();
    context.fill();
  }

  context.restore();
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
  context.fillText(
    gameState.level === 2 ? "LEVEL 2  /  ADVANCED OPTICS" : "LEVEL 1  /  COASTAL OPTICS",
    margin + unit * 14,
    margin + unit * 9
  );
  context.fillStyle = "#f3eee1";
  context.font = `700 ${unit * 17}px system-ui, sans-serif`;
  context.fillText("THE FRESNEL LIGHTHOUSE", margin + unit * 14, margin + unit * 24);
}

function drawLevelCard(unit) {
  const margin = unit * 24;
  const cardScale = Math.max(unit, 0.7);
  const cardX = margin;
  const cardY = margin + unit * 55;
  const cardWidth = Math.min(gameState.width * 0.68, cardScale * 360);
  const showAdvanceButton = gameState.level === 1 && gameState.isComplete && gameState.level2Unlocked;
  const showRestartButton = gameState.isTipped || (gameState.isComplete && gameState.level === 2);
  const cardHeight = cardScale * (showAdvanceButton || showRestartButton ? 110 : 86);
  gameState.levelAdvanceTarget = null;
  gameState.restartTarget = null;
  const tutorialLines = gameState.isTipped
    ? ["LOAD TIPPED — GRADE FAILED.", "TAP RESTART OR PRESS R."]
    : gameState.level === 2
      ? gameState.isComplete
        ? ["LEVEL 2 CLEAR — ALL TOKENS SECURED.", `TIME ${Math.ceil(gameState.levelTime + gameState.timePenalty)}s  ·  PENALTY +${gameState.timePenalty}s`]
        : gameState.fogChallengeActive
          ? ["FOG WAVE — MATCH ALL THREE MARKS.", `ALIGN IN ${Math.ceil(gameState.fogChallengeTimer)}s · METER ${gameState.fogOverwhelm}/3`]
          : ["Balance all 3 nodes (select with 1–3).", "Move near a token; click it or press E."]
      : gameState.isComplete
        ? ["LEVEL 1 CLEAR — GRADE COMPLETE.", "Tap the button or press 2 to continue."]
        : gameState.tutorialStep === 0
          ? ["Drag both bobs inward until near zero.", "Keys: select 1/2, nudge with ,/."]
          : gameState.tutorialStep === 1
            ? ["Hold W/↑ to move cargo up the grade.", "Use A/D or ←/→ to keep readings green."]
            : ["Cargo delivered safely — level clear.", "No fog or wind hazards in this level."];

  context.save();
  context.fillStyle = "rgba(24, 55, 59, 0.9)";
  context.fillRect(cardX, cardY, cardWidth, cardHeight);
  context.strokeStyle = gameState.isTipped
    ? "rgba(255, 125, 108, 0.9)"
    : gameState.isComplete
      ? "rgba(125, 213, 155, 0.9)"
      : "rgba(239, 207, 131, 0.8)";
  context.lineWidth = Math.max(1, unit);
  context.strokeRect(cardX, cardY, cardWidth, cardHeight);

  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = gameState.isTipped
    ? "#ff9d87"
    : gameState.isComplete
      ? "#9bd5a9"
      : "#efcf83";
  context.font = `800 ${Math.max(8, cardScale * 9)}px system-ui, sans-serif`;
  context.fillText(
    gameState.isTipped
      ? `LEVEL ${gameState.level}  ·  GRADE FAILED`
      : gameState.isComplete
        ? `LEVEL ${gameState.level}  ·  COMPLETE`
        : gameState.level === 2
          ? "LEVEL 2  ·  REFRACTION CHALLENGE"
          : "LEVEL 1  ·  FIRST LIGHT",
    cardX + cardScale * 10,
    cardY + cardScale * 12
  );

  context.fillStyle = "#f3eee1";
  context.font = `600 ${Math.max(8, cardScale * 8)}px system-ui, sans-serif`;
  context.fillText(tutorialLines[0], cardX + cardScale * 10, cardY + cardScale * 30);
  context.fillText(tutorialLines[1], cardX + cardScale * 10, cardY + cardScale * 44);

  context.fillStyle = "#b8d5ca";
  context.font = `600 ${Math.max(7, cardScale * 7)}px system-ui, sans-serif`;
  const hazardText = gameState.level === 2
    ? gameState.fogChallengeActive
      ? `FOG REFRACTION  ·  ${gameState.fogOverwhelm}/${FOG_OVERWHELM_LIMIT} OVERWHELM`
      : `${gameState.windActive ? "WIND GUST" : "WIND WATCH"}  ·  FOG ${gameState.fogOverwhelm}/${FOG_OVERWHELM_LIMIT}`
    : "HAZARDS  SEA FOG / REFRACTION OFF  ·  WIND OFF";
  context.fillText(hazardText, cardX + cardScale * 10, cardY + cardScale * 70);
  if (showAdvanceButton || showRestartButton) {
    const buttonWidth = Math.min(cardScale * 132, cardWidth - cardScale * 20);
    const buttonHeight = cardScale * 17;
    const buttonX = cardX + cardWidth - buttonWidth - cardScale * 10;
    const buttonY = cardY + cardScale * 87;
    context.fillStyle = showRestartButton ? "#d98570" : "#efcf83";
    context.fillRect(buttonX, buttonY, buttonWidth, buttonHeight);
    context.fillStyle = "#18373b";
    context.font = `800 ${Math.max(7, cardScale * 7)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.fillText(
      showRestartButton ? "RESTART LEVEL" : "ENTER LEVEL 2",
      buttonX + buttonWidth / 2,
      buttonY + buttonHeight / 2
    );
    const target = { x: buttonX, y: buttonY, width: buttonWidth, height: buttonHeight };
    if (showRestartButton) {
      gameState.restartTarget = target;
    } else {
      gameState.levelAdvanceTarget = target;
    }
  }
  context.restore();
}

function drawInclinometer(unit) {
  const panelWidth = Math.min(
    gameState.width * 0.94,
    Math.max(gameState.width * 0.38, unit * 360)
  );
  const panelHeight = unit * 230;
  const panelX = gameState.width - panelWidth - unit * 18;
  const panelY = gameState.height - panelHeight - unit * 18;
  const angle = gameState.tiltAngle * Math.PI / 180;
  const centerX = panelX + panelWidth / 2;
  const centerY = panelY + unit * 108;
  const halfLength = panelWidth * 0.2;
  const bobLength = unit * 13;
  const routePosition = gameState.routePosition || getRoutePosition(gameState.loadProgress);
  const upcomingGrade = getUpcomingGrade(routePosition.segmentIndex);
  const beamStart = {
    x: centerX - halfLength * Math.cos(angle),
    y: centerY - halfLength * Math.sin(angle)
  };
  const beamEnd = {
    x: centerX + halfLength * Math.cos(angle),
    y: centerY + halfLength * Math.sin(angle)
  };
  const nodes = gameState.bobPositions.map(position => ({
    x: beamStart.x + (beamEnd.x - beamStart.x) * position,
    y: beamStart.y + (beamEnd.y - beamStart.y) * position
  }));
  gameState.beamStart = beamStart;
  gameState.beamEnd = beamEnd;
  const buttonHeight = Math.max(unit * 24, 22);
  const buttonGap = unit * 5;
  const buttonWidth = (panelWidth - unit * 28 - buttonGap) / 2;
  const firstButtonY = panelY + panelHeight - buttonHeight * 2 - buttonGap - unit * 9;
  const secondButtonY = firstButtonY + buttonHeight + buttonGap;

  context.fillStyle = "rgba(25, 47, 45, 0.94)";
  context.fillRect(panelX, panelY, panelWidth, panelHeight);
  context.strokeStyle = "rgba(242, 211, 151, 0.8)";
  context.lineWidth = Math.max(1, unit * 1.5);
  context.strokeRect(panelX, panelY, panelWidth, panelHeight);

  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillStyle = "#f3e5c4";
  context.font = `700 ${Math.max(9, unit * 10)}px system-ui, sans-serif`;
  context.fillText(
    gameState.level === 2 ? "THREE-NODE INCLINOMETER" : "TWO-NODE INCLINOMETER",
    panelX + unit * 11,
    panelY + unit * 13
  );

  const statusText = gameState.isTipped
    ? "LOAD TIPPED"
    : gameState.isComplete
      ? gameState.level === 2 ? "STAGE CLEAR" : "GRADE CLEAR"
      : gameState.isTippingRisk
        ? "TIP RISK"
        : gameState.level === 2 && gameState.fogChallengeActive
          ? "FOG ALIGN"
          : gameState.level === 2 && gameState.windActive
            ? "WIND GUST"
            : gameState.isUnbalanced
              ? "LOAD SHIFT"
              : "LOAD SAFE";
  const statusWidth = unit * 90;
  const statusX = panelX + panelWidth - statusWidth - unit * 9;
  context.fillStyle = gameState.isTipped
    ? "#d45d4d"
    : gameState.isTippingRisk
      ? "#d78d4d"
      : gameState.level === 2 && (gameState.windActive || gameState.fogChallengeActive)
        ? "#528d89"
        : gameState.isComplete || !gameState.isUnbalanced
          ? "#6fb789"
          : "#c99b54";
  context.fillRect(statusX, panelY + unit * 5, statusWidth, unit * 16);
  context.fillStyle = "#122b2d";
  context.textAlign = "center";
  context.font = `800 ${Math.max(8, unit * 8)}px system-ui, sans-serif`;
  context.fillText(statusText, statusX + statusWidth / 2, panelY + unit * 13);

  const direction = gameState.tiltAngle > 0.1
    ? "RIGHT LOW"
    : gameState.tiltAngle < -0.1
      ? "LEFT LOW"
      : "LEVEL";
  context.textAlign = "left";
  context.fillStyle = "#f3d58c";
  context.font = `700 ${Math.max(11, unit * 13)}px system-ui, sans-serif`;
  context.fillText(`${gameState.tiltAngle > 0 ? "+" : ""}${gameState.tiltAngle.toFixed(1)}°  ${direction}`, panelX + unit * 11, panelY + unit * 30);
  context.textAlign = "right";
  context.fillStyle = gameState.isBalanced ? "#9bd5a9" : "#f1aa7d";
  context.font = `700 ${Math.max(8, unit * 8)}px system-ui, sans-serif`;
  context.fillText(gameState.isBalanced ? "GAUGE BALANCED" : "GAUGE OFF LEVEL", panelX + panelWidth - unit * 10, panelY + unit * 30);

  context.textAlign = "left";
  context.fillStyle = "#e7d7ad";
  context.font = `600 ${Math.max(8, unit * 8)}px system-ui, sans-serif`;
  context.fillStyle = gameState.feedbackTimer > 0
    ? gameState.interactionFeedback === "error"
      ? "#ff9d87"
      : gameState.interactionFeedback === "success"
        ? "#9bd5a9"
        : "#f3d58c"
    : "#e7d7ad";
  const panelMessage = gameState.feedbackTimer > 0
    ? gameState.interactionMessage
    : gameState.level === 2 && gameState.fogChallengeActive
      ? `FOG ALIGN ${Math.ceil(gameState.fogChallengeTimer)}s  ·  METER ${gameState.fogOverwhelm}/${FOG_OVERWHELM_LIMIT}`
      : gameState.level === 2
        ? `${gameState.windActive ? `GUST ${gameState.windDirection > 0 ? "→" : "←"}` : "WIND WATCH"}  ·  TOKENS ${gameState.tokensCollected}/${gameState.tokens.length}`
        : `LOAD  ${Math.round(gameState.loadProgress * 100)}%  •  DRAG BOBS`;
  context.fillText(panelMessage, panelX + unit * 11, panelY + unit * 48);
  context.textAlign = "right";
  const gradeLabel = gameState.isTipped
    ? "PRESS R TO RETRY"
    : gameState.isComplete
      ? "LOAD SECURED"
      : `GRADE  ${Math.abs(gameState.loadGrade).toFixed(0)}°  NEXT ${Math.abs(upcomingGrade).toFixed(0)}°`;
  context.fillText(gradeLabel, panelX + panelWidth - unit * 11, panelY + unit * 48);

  const progressX = panelX + unit * 11;
  const progressY = panelY + unit * 55;
  const progressWidth = panelWidth - unit * 22;
  const progressHeight = unit * 5;
  context.fillStyle = "rgba(227, 233, 209, 0.2)";
  context.fillRect(progressX, progressY, progressWidth, progressHeight);
  context.fillStyle = gameState.isTipped ? "#d45d4d" : gameState.isComplete ? "#6fb789" : "#e4c47d";
  context.fillRect(progressX, progressY, progressWidth * gameState.loadProgress, progressHeight);

  context.textAlign = "center";
  context.fillStyle = "#b8d5ca";
  context.font = `600 ${Math.max(8, unit * 8)}px system-ui, sans-serif`;
  gameState.nodeReadings.forEach((reading, index) => {
    const nodePosition = gameState.bobPositions[index];
    const labelX = gameState.level === 1
      ? panelX + panelWidth * (index * 0.5 + 0.25)
      : beamStart.x + (beamEnd.x - beamStart.x) * nodePosition;
    context.fillText(`NODE ${index + 1}  ${reading.toFixed(1)}°`, labelX, panelY + unit * 72);
  });

  context.save();
  context.setLineDash([unit * 4, unit * 4]);
  context.strokeStyle = "rgba(222, 235, 206, 0.45)";
  context.lineWidth = unit;
  context.beginPath();
  context.moveTo(centerX - halfLength - unit * 8, centerY);
  context.lineTo(centerX + halfLength + unit * 8, centerY);
  context.stroke();
  context.restore();

  context.strokeStyle = "#c9ab72";
  context.lineWidth = unit * 8;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(nodes[0].x, nodes[0].y);
  context.lineTo(nodes[nodes.length - 1].x, nodes[nodes.length - 1].y);
  context.stroke();
  context.strokeStyle = "#f1d89e";
  context.lineWidth = unit * 3;
  context.beginPath();
  context.moveTo(nodes[0].x, nodes[0].y);
  context.lineTo(nodes[nodes.length - 1].x, nodes[nodes.length - 1].y);
  context.stroke();

  context.strokeStyle = "#f3d58c";
  context.lineWidth = unit * 2;
  gameState.dragTargets = [];
  for (const [index, node] of nodes.entries()) {
    context.beginPath();
    context.moveTo(node.x, node.y);
    context.lineTo(node.x, node.y + bobLength);
    context.stroke();
    const isSelected = gameState.selectedNode === index || gameState.draggedNode === index;
    context.fillStyle = isSelected ? "#ffe49a" : "#d5b36c";
    context.beginPath();
    context.arc(node.x, node.y, unit * (isSelected ? 6 : 5), 0, Math.PI * 2);
    context.fill();
    context.fillStyle = isSelected ? "#ffe49a" : "#f3d58c";
    context.beginPath();
    context.moveTo(node.x, node.y + bobLength);
    context.lineTo(node.x - unit * 5, node.y + bobLength - unit * 8);
    context.lineTo(node.x + unit * 5, node.y + bobLength - unit * 8);
    context.closePath();
    context.fill();
    context.fillStyle = "#fff0bd";
    context.beginPath();
    context.arc(node.x - unit, node.y + bobLength - unit * 5, unit * 1.5, 0, Math.PI * 2);
    context.fill();
    gameState.dragTargets.push({
      index,
      x: node.x,
      y: node.y + bobLength,
      radius: Math.max(14, gameState.width * 0.015)
    });
  }

  if (gameState.level === 2 && gameState.fogChallengeActive) {
    context.save();
    context.strokeStyle = "#71f0e2";
    context.fillStyle = "rgba(113, 240, 226, 0.18)";
    context.lineWidth = Math.max(1, unit * 1.5);
    for (const target of gameState.fogTargets) {
      const targetX = beamStart.x + (beamEnd.x - beamStart.x) * target;
      const targetY = beamStart.y + (beamEnd.y - beamStart.y) * target;
      context.beginPath();
      context.arc(targetX, targetY, unit * 10, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    }
    context.restore();
  }

  context.save();
  context.translate(centerX, centerY);
  context.rotate(angle);
  context.fillStyle = "rgba(100, 210, 206, 0.75)";
  context.strokeStyle = "#d3f0d7";
  context.lineWidth = unit * 1.5;
  context.beginPath();
  context.moveTo(0, -unit * 12);
  context.lineTo(-unit * 9, unit * 5);
  context.lineTo(unit * 9, unit * 5);
  context.closePath();
  context.fill();
  context.stroke();
  context.restore();

  gameState.controlButtons = [
    { action: "balance", direction: -1, label: "A / ←  BALANCE", x: panelX + unit * 9, y: firstButtonY },
    { action: "balance", direction: 1, label: "BALANCE  → / D", x: panelX + panelWidth - unit * 9 - buttonWidth, y: firstButtonY },
    { action: "load", direction: -1, label: "S / ↓  LOAD BACK", x: panelX + unit * 9, y: secondButtonY },
    { action: "load", direction: 1, label: "MOVE LOAD  ↑ / W", x: panelX + panelWidth - unit * 9 - buttonWidth, y: secondButtonY }
  ];

  for (const button of gameState.controlButtons) {
    button.width = buttonWidth;
    button.height = buttonHeight;
    const activeDirection = button.action === "balance"
      ? gameState.inputDirection
      : gameState.loadDirection;
    const disabled = gameState.isTipped || gameState.isComplete;
    context.fillStyle = disabled
      ? "rgba(221, 204, 165, 0.08)"
      : activeDirection === button.direction
        ? "#efcf83"
        : "rgba(221, 204, 165, 0.18)";
    context.fillRect(button.x, button.y, button.width, button.height);
    context.strokeStyle = "#d6c393";
    context.lineWidth = Math.max(1, unit);
    context.strokeRect(button.x, button.y, button.width, button.height);
    context.fillStyle = disabled ? "#8f9788" : activeDirection === button.direction ? "#263d3b" : "#f2e8cf";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `700 ${Math.max(8, unit * 8)}px system-ui, sans-serif`;
    context.fillText(button.label, button.x + button.width / 2, button.y + button.height / 2);
  }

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
  drawCargoLoad(unit);
  drawLevelTwoTokens(unit);
  drawSeaFogBands();
  drawTitleCard(unit);
  drawLevelCard(unit);
  drawInclinometer(unit);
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
function resetGame() {
  const activePointerId = gameState.activePointerId;
  const isLevelTwo = gameState.level === 2;
  gameState.tiltAngle = 0;
  gameState.tiltVelocity = 0;
  gameState.balanceAdjustment = 0;
  gameState.inputDirection = 0;
  gameState.loadDirection = 0;
  gameState.loadProgress = 0;
  gameState.levelTime = 0;
  gameState.loadGrade = 0;
  gameState.loadImbalance = 0;
  gameState.tokens = isLevelTwo ? createLevelTwoTokens() : [];
  gameState.tokensCollected = 0;
  gameState.windTime = 0;
  gameState.windActive = false;
  gameState.windDirection = 1;
  gameState.fogTime = 0;
  gameState.fogChallengeActive = false;
  gameState.fogChallengeTimer = 0;
  gameState.fogNextWaveAt = FOG_FIRST_WAVE_DELAY;
  gameState.fogChallengeCount = 0;
  gameState.fogTargets = [];
  gameState.fogRefractionOffsets = [];
  gameState.fogOverwhelm = 0;
  gameState.timePenalty = 0;
  gameState.lastCheckpoint = LEVEL_TWO_CHECKPOINTS[0];
  gameState.tippingTime = 0;
  gameState.isTippingRisk = false;
  gameState.isTipped = false;
  gameState.isComplete = false;
  gameState.isBalanced = false;
  gameState.isUnbalanced = false;
  gameState.bobPositions = isLevelTwo ? [0.2, 0.5, 0.8] : [0.24, 0.76];
  gameState.nodeReadings = isLevelTwo ? [-2.1, 0, 2.1] : [-1.3, 1.3];
  gameState.routePosition = null;
  gameState.dragTargets = [];
  gameState.controlButtons = [];
  gameState.levelAdvanceTarget = null;
  gameState.restartTarget = null;
  gameState.hasRepositionedBob = false;
  gameState.tutorialStep = 0;
  gameState.selectedNode = null;
  gameState.draggedNode = null;
  gameState.activePointerId = null;
  gameState.activePointerAction = null;
  gameState.interactionMessage = "";
  gameState.feedbackTimer = 0;
  canvas.style.cursor = "default";
  if (activePointerId !== null && canvas.hasPointerCapture(activePointerId)) {
    canvas.releasePointerCapture(activePointerId);
  }
}

function startLevelTwo() {
  if (!gameState.level2Unlocked) {
    return;
  }

  gameState.level = 2;
  resetGame();
  showInteractionFeedback("LEVEL 2 — THREE-NODE CHALLENGE", "info");
}

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  if (key === "r") {
    resetGame();
    render();
    return;
  }
  if (key === "2" && gameState.isComplete && gameState.level === 1 && gameState.level2Unlocked) {
    startLevelTwo();
    return;
  }
  if (gameState.isTipped || gameState.isComplete) {
    return;
  }

  if (/^[1-3]$/.test(key) && Number(key) <= gameState.bobPositions.length) {
    gameState.selectedNode = Number(key) - 1;
    showInteractionFeedback(`NODE ${key} SELECTED`, "info");
  } else if (key === "e" && gameState.level === 2) {
    const token = gameState.tokens.find(item => isTokenCollectable(item));
    if (token) {
      collectToken(token);
    } else if (gameState.tokens.some(item => item.state === "ledge")) {
      showInteractionFeedback("MOVE THE LOAD CLOSER TO A TOKEN", "warning");
    } else {
      showInteractionFeedback("NO TOKEN READY TO RECOVER", "info");
    }
  } else if (key === "," || key === ".") {
    event.preventDefault();
    if (gameState.selectedNode === null) {
      showInteractionFeedback(`SELECT NODE 1–${gameState.bobPositions.length} FIRST`, "warning");
    } else {
      const step = key === "," ? -0.04 : 0.04;
      moveNode(gameState.selectedNode, gameState.bobPositions[gameState.selectedNode] + step);
    }
  } else if (key === "arrowleft" || key === "a") {
    event.preventDefault();
    gameState.inputDirection = -1;
  } else if (key === "arrowright" || key === "d") {
    event.preventDefault();
    gameState.inputDirection = 1;
  } else if (key === "arrowup" || key === "w") {
    event.preventDefault();
    gameState.loadDirection = 1;
  } else if (key === "arrowdown" || key === "s") {
    event.preventDefault();
    gameState.loadDirection = -1;
  }
});
window.addEventListener("keyup", event => {
  const key = event.key.toLowerCase();
  if ((key === "arrowleft" || key === "a") && gameState.inputDirection === -1) {
    gameState.inputDirection = 0;
  } else if ((key === "arrowright" || key === "d") && gameState.inputDirection === 1) {
    gameState.inputDirection = 0;
  }
  if ((key === "arrowup" || key === "w") && gameState.loadDirection === 1) {
    gameState.loadDirection = 0;
  } else if ((key === "arrowdown" || key === "s") && gameState.loadDirection === -1) {
    gameState.loadDirection = 0;
  }
});
window.addEventListener("blur", () => {
  gameState.inputDirection = 0;
  gameState.loadDirection = 0;
  gameState.draggedNode = null;
  gameState.activePointerId = null;
  gameState.activePointerAction = null;
  canvas.style.cursor = "default";
});
canvas.addEventListener("pointerdown", event => {
  const bounds = canvas.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  const pointer = { x, y, radius: 0 };
  const button = gameState.controlButtons.find(control =>
    x >= control.x && x <= control.x + control.width &&
    y >= control.y && y <= control.y + control.height
  );
  const advanceButton = gameState.levelAdvanceTarget;
  const restartButton = gameState.restartTarget;
  if (
    gameState.level === 1 &&
    gameState.isComplete &&
    advanceButton &&
    x >= advanceButton.x && x <= advanceButton.x + advanceButton.width &&
    y >= advanceButton.y && y <= advanceButton.y + advanceButton.height
  ) {
    event.preventDefault();
    startLevelTwo();
    return;
  }

  if (
    restartButton &&
    x >= restartButton.x && x <= restartButton.x + restartButton.width &&
    y >= restartButton.y && y <= restartButton.y + restartButton.height
  ) {
    event.preventDefault();
    resetGame();
    render();
    return;
  }

  if (gameState.isTipped || gameState.isComplete) {
    if (!button) {
      showInteractionFeedback("PRESS R TO RESTART", "warning");
    }
    return;
  }

  if (button) {
    event.preventDefault();
    if (button.action === "balance") {
      gameState.inputDirection = button.direction;
    } else {
      gameState.loadDirection = button.direction;
    }
    gameState.activePointerId = event.pointerId;
    gameState.activePointerAction = button.action;
    canvas.setPointerCapture(event.pointerId);
    return;
  }

  const token = gameState.tokens.find(item =>
    (item.state === "ledge" || item.state === "recovery" || item.state === "checkpoint") &&
    spritesCollide(pointer, getTokenInteractionSprite(item))
  );
  if (token) {
    event.preventDefault();
    collectToken(token);
    return;
  }

  const target = gameState.dragTargets.find(node =>
    spritesCollide(pointer, node)
  );
  if (!target) {
    return;
  }

  event.preventDefault();
  gameState.draggedNode = target.index;
  gameState.selectedNode = target.index;
  gameState.activePointerId = event.pointerId;
  gameState.activePointerAction = "drag-node";
  canvas.style.cursor = "grabbing";
  showInteractionFeedback(`DRAGGING NODE ${target.index + 1}`, "info");
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  const bounds = canvas.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;

  if (gameState.activePointerId === event.pointerId && gameState.activePointerAction === "drag-node" && gameState.draggedNode !== null) {
    const start = gameState.beamStart;
    const end = gameState.beamEnd;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSquared = dx * dx + dy * dy;
    const requestedPosition = ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared;
    moveNode(gameState.draggedNode, requestedPosition);
    return;
  }

  const pointer = { x, y, radius: 0 };
  const hoveringNode = gameState.dragTargets.some(node =>
    spritesCollide(pointer, node)
  );
  const hoveringToken = gameState.tokens.some(token =>
    (token.state === "ledge" || token.state === "recovery" || token.state === "checkpoint") &&
    spritesCollide(pointer, getTokenInteractionSprite(token))
  );
  canvas.style.cursor = hoveringToken ? "pointer" : hoveringNode ? "grab" : "default";
});
function endPointerControl(event) {
  if (gameState.activePointerId === event.pointerId) {
    if (gameState.activePointerAction === "drag-node") {
      const node = gameState.draggedNode;
      gameState.draggedNode = null;
      if (!["error", "warning"].includes(gameState.interactionFeedback) || gameState.feedbackTimer <= 0) {
        showInteractionFeedback(`NODE ${node + 1} SET  ${Math.round(gameState.bobPositions[node] * 100)}%`, "success");
      }
      canvas.style.cursor = "grab";
    } else if (gameState.activePointerAction === "balance") {
      gameState.inputDirection = 0;
    } else {
      gameState.loadDirection = 0;
    }
    gameState.activePointerId = null;
    gameState.activePointerAction = null;
  }
}
canvas.addEventListener("pointerup", endPointerControl);
canvas.addEventListener("pointercancel", endPointerControl);
resizeCanvas();
window.requestAnimationFrame(gameLoop);
