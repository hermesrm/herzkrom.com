/* =============================
   matrix.js
   Full-screen Matrix transition effect
   ============================= */

function getMatrixViewportSize(canvas, terminal, devicePixelRatio = 1) {
  const rect = canvas?.getBoundingClientRect?.() || terminal?.getBoundingClientRect?.();
  const cssWidth = Math.max(1, rect?.width || 1);
  const cssHeight = Math.max(1, rect?.height || 1);
  const dpr = Math.min(devicePixelRatio || 1, 2);

  return {
    cssWidth,
    cssHeight,
    pixelWidth: Math.max(1, Math.floor(cssWidth * dpr)),
    pixelHeight: Math.max(1, Math.floor(cssHeight * dpr)),
    dpr,
  };
}

function resizeMatrixDrops(drops, columns, rows, random = Math.random) {
  const resizedDrops = drops.slice(0, columns);

  for (let columnIndex = resizedDrops.length; columnIndex < columns; columnIndex += 1) {
    const activeColumn = random() < 0.82;
    resizedDrops.push({
      columnIndex,
      headRow: activeColumn ? -Math.floor(random() * rows * 1.2) : -rows,
      speed: 0.65 + random() * 0.45,
      trailLength: 7 + Math.floor(random() * 12),
      active: activeColumn,
      swept: false,
      resetDelay: 0,
    });
  }

  return resizedDrops;
}

function getMatrixDropSpeedScale(rows, referenceRows, trailLength) {
  return (rows + trailLength) / (referenceRows + trailLength);
}

function getMatrixTrailCharacters(drop, characters, advance, random = Math.random) {
  if (!drop.characters || drop.characters.length !== drop.trailLength || advance) {
    drop.characters = Array.from(
      { length: drop.trailLength },
      () => characters[Math.floor(random() * characters.length)]
    );
  }

  return drop.characters;
}

function createMatrixEffect({ terminal, canvas, output, inputLine, onExit }) {
  const MATRIX_CHARACTERS =
    "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾚﾛﾜﾝ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  let active = false;
  let frame = 0;
  let lastFrame = 0;
  let drops = [];
  let textSnapshot = [];
  let transitionComplete = false;
  let resizeFrame = 0;
  let originalTerminalFontSize = "";
  let hasDrawnFrame = false;
  let referenceRows = 0;
  let previousRows = 0;

  function snapshotText(preserveProgress = false) {
    const remainingCharacters = preserveProgress ? new Map() : null;
    if (remainingCharacters) {
      for (const { node, index } of textSnapshot) {
        const indexes = remainingCharacters.get(node) || new Set();
        indexes.add(index);
        remainingCharacters.set(node, indexes);
      }
    }
    textSnapshot = [];
    if (!terminal) return;

    const terminalRect = terminal.getBoundingClientRect();
    const targets = [output, inputLine].filter(Boolean);

    for (const target of targets) {
      const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
      let textNode = walker.nextNode();

      while (textNode) {
        const parent = textNode.parentElement;
        if (parent && textNode.textContent) {
          const style = getComputedStyle(parent);

          for (let index = 0; index < textNode.length; index += 1) {
            const character = textNode.textContent[index];
            if (!character || character === "\n") continue;

            const range = document.createRange();
            range.setStart(textNode, index);
            range.setEnd(textNode, index + 1);
            const rect = range.getBoundingClientRect();

            if (rect.width > 0 && rect.height > 0) {
              textSnapshot.push({
                character,
                x: rect.left - terminalRect.left,
                y: rect.top - terminalRect.top,
                width: rect.width,
                height: rect.height,
                color: style.color,
                font: style.font,
                node: textNode,
                index,
              });
            }
          }
        }

        textNode = walker.nextNode();
      }
    }

    if (remainingCharacters) {
      textSnapshot = textSnapshot.filter(({ node, index }) =>
        remainingCharacters.get(node)?.has(index)
      );
    }
  }

  function rowsForMatrix(height, lineHeight) {
    return Math.ceil(height / lineHeight);
  }

  function resize() {
    if (!active || !canvas || !terminal) return;

    const size = getMatrixViewportSize(
      canvas,
      terminal,
      window.devicePixelRatio || 1
    );
    const viewportWidth = size.cssWidth;
    const viewportHeight = size.cssHeight;
    if (hasDrawnFrame) cancelAnimationFrame(frame);
    canvas.width = size.pixelWidth;
    canvas.height = size.pixelHeight;

    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);

    if (!transitionComplete) snapshotText(true);

    const style = getComputedStyle(output || terminal);
    const fontSize = Number.parseFloat(style.fontSize) || 16;
    const cellWidth = fontSize * 0.62;
    const lineHeight = Number.parseFloat(style.lineHeight) || fontSize * 1.45;
    const columns = Math.ceil(viewportWidth / cellWidth);
    const rows = Math.ceil(viewportHeight / lineHeight);

    if (previousRows > 0 && rows !== previousRows) {
      for (const drop of drops) {
        drop.headRow *=
          (rows + drop.trailLength) / (previousRows + drop.trailLength);
      }
    }
    if (referenceRows === 0) referenceRows = rows;
    previousRows = rows;
    drops = resizeMatrixDrops(drops, columns, rows);
    if (hasDrawnFrame) {
      frame = 0;
      draw(performance.now(), true, false);
    }
  }

  function scheduleResize() {
    if (!active) return;
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      resize();
    });
  }

  function draw(timestamp, force = false, advance = true) {
    if (!active || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    if (!force && timestamp - lastFrame < 105) {
      frame = requestAnimationFrame(draw);
      return;
    }
    if (advance) lastFrame = timestamp;

    const rect = canvas.getBoundingClientRect?.() || terminal.getBoundingClientRect();
    const style = getComputedStyle(output || terminal);
    const fontSize = Number.parseFloat(style.fontSize) || 16;
    const lineHeight = Number.parseFloat(style.lineHeight) || fontSize * 1.45;
    const cellWidth = fontSize * 0.62;
    const rows = rowsForMatrix(rect.height, lineHeight);

    context.clearRect(0, 0, rect.width, rect.height);
    context.font = style.font;
    context.textAlign = "center";
    context.textBaseline = "middle";

    for (const drop of drops) {
      const x = (drop.columnIndex + 0.5) * cellWidth;

      if (drop.active) {
        if (advance) {
          drop.headRow +=
            drop.speed * getMatrixDropSpeedScale(rows, referenceRows, drop.trailLength);
        }
        const trailCharacters = getMatrixTrailCharacters(
          drop,
          MATRIX_CHARACTERS,
          advance
        );

        for (let trail = 0; trail < drop.trailLength; trail += 1) {
          const row = Math.floor(drop.headRow - trail);
          const y = (row + 0.5) * lineHeight;
          if (row < -drop.trailLength || y > rect.height + lineHeight) continue;

          const character = trailCharacters[trail];
          const intensity = 1 - trail / drop.trailLength;

          context.fillStyle =
            trail === 0
              ? "#effff3"
              : `rgba(${Math.floor((110 + intensity * 145) * 0.18)}, ${110 + Math.floor(intensity * 145)}, ${Math.floor((110 + intensity * 145) * 0.38)}, ${0.25 + intensity * 0.75})`;
          context.fillText(character, x, y);

          if (advance && trail === 0) {
            textSnapshot = textSnapshot.filter((textCharacter) => {
              const column = Math.round(textCharacter.x / cellWidth);
              const textRow = Math.round(textCharacter.y / lineHeight);
              return !(column === drop.columnIndex && textRow === row);
            });
          }
        }

        if (
          advance &&
          drop.headRow * lineHeight > rect.height + drop.trailLength * lineHeight
        ) {
          drop.swept = true;
          drop.active = false;
          drop.resetDelay = 18 + Math.floor(Math.random() * 35);
        }
      } else if (advance) {
        drop.resetDelay -= 1;
        if (drop.resetDelay <= 0) {
          drop.active = true;
          drop.headRow = -Math.floor(drop.trailLength * (0.5 + Math.random()));
          drop.speed = 0.65 + Math.random() * 0.45;
        }
      }
    }

    context.textAlign = "left";
    context.textBaseline = "alphabetic";

    if (advance && !transitionComplete && textSnapshot.length === 0) {
      transitionComplete = true;
      textSnapshot = [];
    }

    if (!transitionComplete) {
      for (const textCharacter of textSnapshot) {
        context.font = textCharacter.font;
        context.fillStyle = textCharacter.color;
        context.fillText(
          textCharacter.character,
          textCharacter.x,
          textCharacter.y + textCharacter.height * 0.82
        );
      }
    }

    if (advance && transitionComplete) {
      for (const drop of drops) {
        drop.active = true;
        if (drop.headRow * lineHeight > rect.height + drop.trailLength * lineHeight) {
          drop.headRow = -Math.floor(Math.random() * rowsForMatrix(rect.height, lineHeight));
          drop.speed = 0.7 + Math.random() * 0.35;
          drop.trailLength = 9 + Math.floor(Math.random() * 14);
        }
      }
    }

    hasDrawnFrame = true;
    frame = requestAnimationFrame(draw);
  }

  function start() {
    if (!terminal || !canvas) return;

    active = true;
    transitionComplete = false;
    lastFrame = 0;
    hasDrawnFrame = false;
    referenceRows = 0;
    previousRows = 0;
    originalTerminalFontSize = terminal.style.fontSize;
    terminal.style.fontSize = getComputedStyle(terminal).fontSize;
    terminal.classList.add("matrix-active");
    snapshotText();
    resize();
    frame = requestAnimationFrame(draw);
  }

  function stop() {
    if (!active) return;

    active = false;
    cancelAnimationFrame(frame);
    terminal.classList.remove("matrix-active");
    terminal.style.fontSize = originalTerminalFontSize;
    originalTerminalFontSize = "";
    hasDrawnFrame = false;
    textSnapshot = [];
    transitionComplete = false;

    const context = canvas.getContext("2d");
    context?.clearRect(0, 0, canvas.width, canvas.height);
    onExit?.();
  }

  canvas.addEventListener("click", stop);
  canvas.addEventListener("touchstart", stop, { passive: true });

  window.addEventListener("resize", scheduleResize);
  window.visualViewport?.addEventListener("resize", scheduleResize);

  const handleExitKey = (event) => {
    if (!active) return;

    const isEnterKey =
      event.key === "Enter" ||
      event.key === "NumpadEnter" ||
      event.keyCode === 13;
    const isExitKey =
      event.key === "Escape" ||
      isEnterKey ||
      event.key.toLowerCase() === "q";

    if (isExitKey) {
      event.preventDefault();
      event.stopPropagation();
      stop();
    }
  };

  window.addEventListener("keydown", handleExitKey, true);

  return {
    start,
    stop,
    isActive: () => active,
  };
}

export {
  createMatrixEffect,
  getMatrixDropSpeedScale,
  getMatrixTrailCharacters,
  getMatrixViewportSize,
  resizeMatrixDrops,
};
