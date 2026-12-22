(() => {
  const LK = window.LK = window.LK || {};
  const definitions = {
    boost: { name: "CHILI BOOST!", icon: "🌶", color: "#ff623e" },
    shield: { name: "PAPER UMBRELLA", icon: "☂", color: "#59dded" },
    ink: { name: "INK SPLASH!", icon: "✹", color: "#b083ff" }
  };
  function useItem(player, racers) {
    if (!player.item) return null;
    const kind = player.item;
    player.item = null;
    if (kind === "boost") player.boost = 2.7;
    if (kind === "shield") player.shield = 6.5;
    if (kind === "ink") {
      const rivals = racers.filter(r => r !== player).sort((a, b) => Math.abs(a.distance - player.distance) - Math.abs(b.distance - player.distance));
      const target = rivals[0];
      if (target) { target.ink = 3.2; target.wobble = 2.8; target.speed = Math.max(72, target.speed - 64); }
      for (const rival of rivals.slice(1, 4)) { rival.ink = Math.max(rival.ink, 1.6); rival.wobble = Math.max(rival.wobble, 1.2); }
    }
    return definitions[kind];
  }
  function hitWithInk(player) {
    if (player.shield > 0) { player.shield = 0; return false; }
    player.ink = 2.1; player.wobble = 1.7; player.speed = Math.max(64, player.speed - 70);
    return true;
  }
  LK.Items = { definitions, useItem, hitWithInk };
})();
