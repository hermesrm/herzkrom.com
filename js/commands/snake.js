const snakeCommand = {
  id: "SNAKE",
  help: { section: "system", order: 70 },
  aliases: {
    es: ["snake", "serpiente"],
    en: ["snake"],
  },
  description: {
    es: "Inicia el juego Snake",
    en: "Starts the Snake game",
  },

  execute(context, args) {
    if (args.includes("--help")) {
      return {
        output:
          context.lang === "es"
            ? "Uso: snake [--help]\n\nControles: flechas o WASD, Espacio/P para pausa, Espacio para reiniciar tras perder y Esc/Q/Enter para salir. Las criaturas dan puntos y hacen crecer la serpiente."
            : "Usage: snake [--help]\n\nControls: arrow keys or WASD, Space/P to pause, Space to restart after a loss and Esc/Q/Enter to exit. Creatures grant points and make the snake grow.",
        code: 0,
      };
    }

    if (args.length) {
      return {
        output:
          context.lang === "es"
            ? "snake: demasiados argumentos\nPrueba 'snake --help' para más información."
            : "snake: too many arguments\nTry 'snake --help' for more information.",
        code: 1,
      };
    }

    return "__SNAKE__";
  },
};

export { snakeCommand };
