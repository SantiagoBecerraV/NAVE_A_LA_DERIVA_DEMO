// What each repair does in a room. It starts when the player closes the terminal, to see it and hear it.
// "show" gets a number from 0 to 1, "duration" is in seconds, and "sound" plays at the start.
// "isBlocked" is for the things that wait until the player moves away.
export function createRepairs(effects, play) {
  const repairs = effects.map((effect) => ({ ...effect, progress: 0, isOn: false }));

  return {
    start(index) {
      repairs[index].isOn = true;
    },
    // Returns true if something moved.
    update(seconds, player) {
      let moved = false;
      for (const repair of repairs) {
        if (!repair.isOn || repair.progress === 1) continue;
        const next = Math.min(1, repair.progress + seconds / repair.duration);
        if (repair.isBlocked?.(next, player)) continue;
        if (repair.progress === 0 && repair.sound) play(repair.sound);
        repair.progress = next;
        repair.show(next);
        moved = true;
      }
      return moved;
    },
  };
}
