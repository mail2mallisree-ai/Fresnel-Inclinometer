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

function render() {
  context.clearRect(0, 0, gameState.width, gameState.height);
  context.fillStyle = "#101820";
  context.fillRect(0, 0, gameState.width, gameState.height);

  context.fillStyle = "#f2f5f7";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "600 28px system-ui, sans-serif";
  context.fillText("Fresnel Inclinometer", gameState.width / 2, gameState.height / 2);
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
