// Golden Acre Farm — keyboard and mouse input.
// The game polls this module once a frame: held movement keys, one-shot key
// presses, and a queue of mouse clicks in canvas coordinates.

import { VIEW_W, VIEW_H } from "./config.js";

export function createInput(canvas) {
  const input = {
    move: { left: false, right: false, up: false, down: false },
    mouse: { x: VIEW_W / 2, y: VIEW_H / 2, inside: false },
    clicks: [], // {x, y} in canvas pixels, consumed by the game loop
    pressed: new Set(), // keys pressed since the last frame was consumed
    held: new Set(),
  };

  const KEYMAP = {
    ArrowLeft: "left", KeyA: "left",
    ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up",
    ArrowDown: "down", KeyS: "down",
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  window.addEventListener("keydown", (event) => {
    const move = KEYMAP[event.code];
    if (move) {
      input.move[move] = true;
      event.preventDefault();
    }
    if (!event.repeat) {
      input.pressed.add(event.code);
      input.held.add(event.code);
    }
    if (event.code === "Space") event.preventDefault();
  });
  window.addEventListener("keyup", (event) => {
    const move = KEYMAP[event.code];
    if (move) input.move[move] = false;
    input.held.delete(event.code);
  });
  window.addEventListener("blur", () => {
    input.move.left = input.move.right = input.move.up = input.move.down = false;
    input.held.clear();
  });

  canvas.addEventListener("mousemove", (event) => {
    const p = canvasPos(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.inside = true;
  });
  canvas.addEventListener("mouseleave", () => { input.mouse.inside = false; });
  canvas.addEventListener("mousedown", (event) => {
    if (event.button !== 0) return;
    const p = canvasPos(event);
    input.clicks.push(p);
  });
  // Touch: tap counts as a click, drag moves the farmer toward the finger.
  canvas.addEventListener("touchstart", (event) => {
    event.preventDefault();
    const t = event.touches[0];
    const p = canvasPos(t);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.clicks.push(p);
  }, { passive: false });

  // One-shot keys: true once per physical press, then cleared by endFrame().
  input.wasPressed = (code) => input.pressed.has(code);
  input.endFrame = () => { input.pressed.clear(); };
  return input;
}
