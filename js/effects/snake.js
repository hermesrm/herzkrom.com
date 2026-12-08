function createSnakeEffect({ terminal, canvas, controls = null, lang = () => "es", onExit }) {
  let active = false;
  let frame = 0;
  let lastMove = 0;
  let paused = false;
  let gameOver = false;
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let snake = [];
  let food = null;
  let score = 0;
  let best = 0;
  let columns = 20;
  let rows = 20;
  let touchStart = null;

  function getText(key) {
    const es = lang() === "es";
    const texts = {
      score: es ? "Puntos" : "Score",
      best: es ? "Récord" : "Best",
      paused: es ? "PAUSA · Espacio/P para continuar · Esc para salir" : "PAUSED · Space/P to continue · Esc to exit",
      over: es ? "FIN · Espacio para reiniciar · Esc para salir" : "GAME OVER · Space to restart · Esc to exit",
    };
    return texts[key];
  }

  function loadBest() {
    try {
      best = Number.parseInt(localStorage.getItem("herzkrom_snake_best") || "0", 10) || 0;
    } catch {
      best = 0;
    }
  }

  function saveBest() {
    try {
      localStorage.setItem("herzkrom_snake_best", String(best));
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }

  function placeFood() {
    const open = [];
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < columns; x += 1) {
        if (!snake.some((part) => part.x === x && part.y === y)) open.push({ x, y });
      }
    }
    food = open[Math.floor(Math.random() * open.length)] || null;
    if (food) {
      food.variant = Math.floor(Math.random() * 6);
      food.phase = Math.floor(Math.random() * 4);
      food.palette = [
        ["#ff2638", "#ff7180"],
        ["#ff8a00", "#ffd166"],
        ["#ff4fd8", "#ffb7ec"],
        ["#39e6ff", "#a5f3fc"],
        ["#f5ff3b", "#ffffff"],
        ["#b26cff", "#e2b8ff"],
      ][food.variant];
    }
  }

  function reset() {
    const centerX = Math.floor(columns / 2);
    const centerY = Math.floor(rows / 2);
    snake = [
      { x: centerX, y: centerY },
      { x: centerX - 1, y: centerY },
      { x: centerX - 2, y: centerY },
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    paused = false;
    gameOver = false;
    placeFood();
  }

  function resize() {
    if (!active || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const previousColumns = columns;
    const previousRows = rows;

    columns = Math.max(12, Math.floor(rect.width / 28));
    rows = Math.max(8, Math.floor((rect.height - 48) / 28));

    if (snake.length > 0 && (previousColumns !== columns || previousRows !== rows)) {
      snake = snake.map((part) => ({
        x: Math.min(columns - 1, Math.floor(part.x * columns / previousColumns)),
        y: Math.min(rows - 1, Math.floor(part.y * rows / previousRows)),
      }));
      if (food) {
        food = {
          x: Math.min(columns - 1, Math.floor(food.x * columns / previousColumns)),
          y: Math.min(rows - 1, Math.floor(food.y * rows / previousRows)),
          variant: food.variant,
          phase: food.phase,
          palette: food.palette,
        };
      }
    }

    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const context = canvas.getContext("2d");
    context?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function setDirection(x, y) {
    if (paused || gameOver) return;
    if (direction.x + x === 0 && direction.y + y === 0) return;
    nextDirection = { x, y };
  }

  function step() {
    direction = nextDirection;
    const head = snake[0];
    const next = {
      x: (head.x + direction.x + columns) % columns,
      y: (head.y + direction.y + rows) % rows,
    };

    const hitBody = snake.some((part) => part.x === next.x && part.y === next.y);

    if (hitBody) {
      gameOver = true;
      if (score > best) {
        best = score;
        saveBest();
      }
      return;
    }

    snake.unshift(next);
    if (food && next.x === food.x && next.y === food.y) {
      score += 10;
      if (score > best) best = score;
      placeFood();
    } else {
      snake.pop();
    }
  }

  function draw(timestamp) {
    if (!active || !canvas) return;

    if (!paused && !gameOver && timestamp - lastMove >= Math.max(70, 145 - score * 1.2)) {
      step();
      lastMove = timestamp;
    }

    const context = canvas.getContext("2d");
    if (!context) return;

    const rect = canvas.getBoundingClientRect();
    const playTop = 48;
    const mobileControlsVisible = Boolean(controls && window.matchMedia("(pointer: coarse)").matches);
    const controlsHeight = mobileControlsVisible ? 148 : 0;
    const playHeight = Math.max(1, rect.height - playTop - controlsHeight);
    const cellWidth = rect.width / columns;
    const cellHeight = playHeight / rows;

    context.clearRect(0, 0, rect.width, rect.height);
    context.fillStyle = "#000000";
    context.fillRect(0, 0, rect.width, rect.height);

    context.fillStyle = "rgba(0, 255, 65, 0.10)";
    context.font = "10px monospace";
    context.textAlign = "left";
    context.textBaseline = "top";
    for (let rainIndex = 0; rainIndex < 16; rainIndex += 1) {
      const rainX = (rainIndex * 97 + 23) % Math.max(rect.width, 1);
      const rainY = (timestamp * 0.055 + rainIndex * 67) % rect.height;
      context.fillText(rainIndex % 2 ? "0" : "1", rainX, rainY);
    }

    context.fillStyle = "#00ff41";
    context.font = "700 14px monospace";
    context.textAlign = "left";
    context.fillText(`${getText("score")}: ${String(score).padStart(4, "0")}`, 16, 16);
    context.textAlign = "right";
    context.fillText(`${getText("best")}: ${String(best).padStart(4, "0")}`, rect.width - 16, 16);

    if (food) {
      const centerX = (food.x + 0.5) * cellWidth;
      const centerY = playTop + (food.y + 0.5) * cellHeight;
      const size = Math.max(10, Math.min(cellWidth, cellHeight) * 0.72);
      const pulse = food.phase % 2 === 0 ? 1 : 0.86;

      context.save();
      context.translate(centerX, centerY);
      context.fillStyle = food.palette?.[0] || "#ff2638";
      context.strokeStyle = food.palette?.[1] || "#ff7180";
      context.lineWidth = Math.max(1, size * 0.07);

      if (food.variant === 0) {
        context.fillRect(-size * 0.30 * pulse, -size * 0.30, size * 0.60 * pulse, size * 0.60);
        context.fillRect(-size * 0.50, -size * 0.12, size * 0.20, size * 0.24);
        context.fillRect(size * 0.30, -size * 0.12, size * 0.20, size * 0.24);
        context.fillRect(-size * 0.36, size * 0.30, size * 0.14, size * 0.24);
        context.fillRect(size * 0.22, size * 0.30, size * 0.14, size * 0.24);
      } else if (food.variant === 1) {
        context.fillRect(-size * 0.38, -size * 0.38, size * 0.76, size * 0.76);
        context.clearRect(-size * 0.18, -size * 0.18, size * 0.36, size * 0.36);
        context.fillRect(-size * 0.50, -size * 0.50, size * 0.12, size * 0.16);
        context.fillRect(size * 0.38, -size * 0.50, size * 0.12, size * 0.16);
        context.fillRect(-size * 0.50, size * 0.34, size * 0.12, size * 0.16);
        context.fillRect(size * 0.38, size * 0.34, size * 0.12, size * 0.16);
      } else if (food.variant === 2) {
        context.fillRect(-size * 0.42, -size * 0.18, size * 0.84, size * 0.36);
        context.fillRect(-size * 0.18, -size * 0.42, size * 0.36, size * 0.84);
        context.fillRect(-size * 0.50, -size * 0.50, size * 0.16, size * 0.16);
        context.fillRect(size * 0.34, -size * 0.50, size * 0.16, size * 0.16);
        context.fillRect(-size * 0.50, size * 0.34, size * 0.16, size * 0.16);
        context.fillRect(size * 0.34, size * 0.34, size * 0.16, size * 0.16);
      } else {
        context.fillRect(-size * 0.20, -size * 0.48, size * 0.40, size * 0.96);
        context.fillRect(-size * 0.48, -size * 0.20, size * 0.96, size * 0.40);
        context.fillRect(-size * 0.34, -size * 0.34, size * 0.68, size * 0.68);
        context.strokeRect(-size * 0.34, -size * 0.34, size * 0.68, size * 0.68);
      }
      context.restore();
    }

    context.strokeStyle = "#00ff41";
    context.fillStyle = "#00ff41";
    context.lineWidth = Math.max(12, Math.min(cellWidth, cellHeight) * 0.78);
    context.lineCap = "square";
    context.lineJoin = "miter";
    context.imageSmoothingEnabled = false;

    for (let index = 0; index < snake.length - 1; index += 1) {
      const current = snake[index];
      const next = snake[index + 1];
      if (Math.abs(current.x - next.x) > 1 || Math.abs(current.y - next.y) > 1) continue;

      context.beginPath();
      context.moveTo((current.x + 0.5) * cellWidth, playTop + (current.y + 0.5) * cellHeight);
      context.lineTo((next.x + 0.5) * cellWidth, playTop + (next.y + 0.5) * cellHeight);
      context.stroke();
    }

    if (snake.length > 0) {
      const head = snake[0];
      const headSize = Math.max(12, Math.min(cellWidth, cellHeight) * 0.82);
      const headX = (head.x + 0.5) * cellWidth;
      const headY = playTop + (head.y + 0.5) * cellHeight;

      context.fillStyle = "#8cff98";
      context.fillRect(headX - headSize / 2, headY - headSize / 2, headSize, headSize);

      context.fillStyle = "#001a08";
      if (direction.x !== 0) {
        const eyeX = direction.x > 0 ? headX + headSize * 0.18 : headX - headSize * 0.18;
        context.fillRect(eyeX - 2, headY - headSize * 0.23, 4, 4);
        context.fillRect(eyeX - 2, headY + headSize * 0.23 - 4, 4, 4);
      } else {
        const eyeY = direction.y > 0 ? headY + headSize * 0.18 : headY - headSize * 0.18;
        context.fillRect(headX - headSize * 0.23, eyeY - 2, 4, 4);
        context.fillRect(headX + headSize * 0.23 - 4, eyeY - 2, 4, 4);
      }
    }

    if (paused || gameOver) {
      context.fillStyle = "rgba(0, 0, 0, 0.86)";
      context.fillRect(0, rect.height / 2 - 34, rect.width, 68);
      context.fillStyle = "#00ff41";
      context.font = "700 13px monospace";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(gameOver ? getText("over") : getText("paused"), rect.width / 2, rect.height / 2);
    }

    frame = requestAnimationFrame(draw);
  }

  function handleKey(event) {
    if (!active) return;

    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", "p", " ", "escape", "q", "enter"].includes(key)) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (key === "escape" || key === "q" || key === "enter") {
      stop();
    } else if (key === " ") {
      if (gameOver) reset();
      else paused = !paused;
    } else if (key === "p") {
      if (!gameOver) paused = !paused;
    } else if (key === "arrowup" || key === "w") {
      setDirection(0, -1);
    } else if (key === "arrowdown" || key === "s") {
      setDirection(0, 1);
    } else if (key === "arrowleft" || key === "a") {
      setDirection(-1, 0);
    } else if (key === "arrowright" || key === "d") {
      setDirection(1, 0);
    }
  }

  function handleTouchStart(event) {
    const touch = event.changedTouches?.[0];
    if (touch) touchStart = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(event) {
    const touch = event.changedTouches?.[0];
    if (!touch || !touchStart) return;
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
      if (gameOver) reset();
      else paused = !paused;
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
    else setDirection(0, dy > 0 ? 1 : -1);
  }

  function start() {
    if (!terminal || !canvas) return;
    active = true;
    loadBest();
    terminal.classList.add("snake-active");
    if (controls) controls.hidden = false;
    resize();
    reset();
    lastMove = performance.now();
    frame = requestAnimationFrame(draw);
  }

  function stop() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frame);
    terminal.classList.remove("snake-active");
    if (controls) controls.hidden = true;
    const context = canvas.getContext("2d");
    context?.clearRect(0, 0, canvas.width, canvas.height);
    onExit?.();
  }

  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  if (controls) {
    controls.querySelectorAll("[data-snake-direction]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        const directionName = button.dataset.snakeDirection;
        const directions = {
          up: [0, -1],
          down: [0, 1],
          left: [-1, 0],
          right: [1, 0],
        };
        setDirection(...directions[directionName]);
      });
    });

    controls.querySelectorAll("[data-snake-action]").forEach((button) => {
      button.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        const action = button.dataset.snakeAction;
        if (action === "exit") stop();
        else if (action === "pause") {
          if (!gameOver) paused = !paused;
        } else if (action === "restart") {
          reset();
        }
      });
    });
  }

  window.addEventListener("keydown", handleKey, true);
  canvas.addEventListener("touchstart", handleTouchStart, { passive: true });
  canvas.addEventListener("touchend", handleTouchEnd, { passive: true });

  return { start, stop, isActive: () => active };
}

export { createSnakeEffect };
