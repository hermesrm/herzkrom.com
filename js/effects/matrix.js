/* =============================
   matrix.js
   Full-screen Matrix transition effect
   ============================= */

function createMatrixEffect({ terminal, canvas, output, inputLine, onExit }) {
  const MATRIX_CHARACTERS =
    "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾚﾛﾜﾝ0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  let active = false;
  let frame = 0;
  let lastFrame = 0;
  let drops = [];
  let textSnapshot = [];
  let transitionComplete = false;

  function snapshotText() {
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
              });
            }
          }
        }

        textNode = walker.nextNode();
      }
    }
  }

  function rowsForMatrix(height, lineHeight) {
    return Math.ceil(height / lineHeight);
  }

  function resize() {
    if (!active || !canvas || !terminal) return;

    const rect = terminal.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    const context = canvas.getContext("2d");
    if (!context) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);

    const style = getComputedStyle(output || terminal);
    const fontSize = Number.parseFloat(style.fontSize) || 16;
    const cellWidth = fontSize * 0.62;
    const lineHeight = Number.parseFloat(style.lineHeight) || fontSize * 1.45;
    const columns = Math.ceil(rect.width / cellWidth);
    const rows = Math.ceil(rect.height / lineHeight);

    drops = Array.from({ length: columns }, (_, columnIndex) => {
      const activeColumn = Math.random() < 0.82;
      return {
        columnIndex,
        headRow: activeColumn ? -Math.floor(Math.random() * rows * 1.2) : -rows,
        speed: 0.65 + Math.random() * 0.45,
        trailLength: 7 + Math.floor(Math.random() * 12),
        active: activeColumn,
        swept: false,
        resetDelay: 0,
      };
    });
  }

  function draw(timestamp) {
    if (!active || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    if (timestamp - lastFrame < 105) {
      frame = requestAnimationFrame(draw);
      return;
    }
    lastFrame = timestamp;

    const rect = terminal.getBoundingClientRect();
    const style = getComputedStyle(output || terminal);
    const fontSize = Number.parseFloat(style.fontSize) || 16;
    const lineHeight = Number.parseFloat(style.lineHeight) || fontSize * 1.45;
    const cellWidth = fontSize * 0.62;

    context.clearRect(0, 0, rect.width, rect.height);
    context.font = style.font;
    context.textAlign = "center";
    context.textBaseline = "middle";

    for (const drop of drops) {
      const x = (drop.columnIndex + 0.5) * cellWidth;

      if (drop.active) {
        drop.headRow += drop.speed;

        for (let trail = 0; trail < drop.trailLength; trail += 1) {
          const row = Math.floor(drop.headRow - trail);
          const y = (row + 0.5) * lineHeight;
          if (row < -drop.trailLength || y > rect.height + lineHeight) continue;

          const character =
            MATRIX_CHARACTERS[Math.floor(Math.random() * MATRIX_CHARACTERS.length)];
          const intensity = 1 - trail / drop.trailLength;

          context.fillStyle =
            trail === 0
              ? "#effff3"
              : `rgba(${Math.floor((110 + intensity * 145) * 0.18)}, ${110 + Math.floor(intensity * 145)}, ${Math.floor((110 + intensity * 145) * 0.38)}, ${0.25 + intensity * 0.75})`;
          context.fillText(character, x, y);

          if (trail === 0) {
            textSnapshot = textSnapshot.filter((textCharacter) => {
              const column = Math.round(textCharacter.x / cellWidth);
              const textRow = Math.round(textCharacter.y / lineHeight);
              return !(column === drop.columnIndex && textRow === row);
            });
          }
        }

        if (drop.headRow * lineHeight > rect.height + drop.trailLength * lineHeight) {
          drop.swept = true;
          drop.active = false;
          drop.resetDelay = 18 + Math.floor(Math.random() * 35);
        }
      } else {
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

    if (!transitionComplete && textSnapshot.length === 0) {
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

    if (transitionComplete) {
      for (const drop of drops) {
        drop.active = true;
        if (drop.headRow * lineHeight > rect.height + drop.trailLength * lineHeight) {
          drop.headRow = -Math.floor(Math.random() * rowsForMatrix(rect.height, lineHeight));
          drop.speed = 0.7 + Math.random() * 0.35;
          drop.trailLength = 9 + Math.floor(Math.random() * 14);
        }
      }
    }

    frame = requestAnimationFrame(draw);
  }

  function start() {
    if (!terminal || !canvas) return;

    active = true;
    transitionComplete = false;
    lastFrame = 0;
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
    textSnapshot = [];
    transitionComplete = false;

    const context = canvas.getContext("2d");
    context?.clearRect(0, 0, canvas.width, canvas.height);
    onExit?.();
  }

  canvas.addEventListener("click", stop);
  canvas.addEventListener("touchstart", stop, { passive: true });

  window.addEventListener("resize", () => {
    if (active) resize();
  });

  document.addEventListener("keydown", (event) => {
    if (!active) return;
    if (event.key === "Escape" || event.key.toLowerCase() === "q") {
      event.preventDefault();
      stop();
    }
  });

  return {
    start,
    stop,
    isActive: () => active,
  };
}

export { createMatrixEffect };
