// Everything the eye sees: the autumn farm, the barn, the kitchen, the turkey
// and the farmer, the obstacles and pickups, the HUD and the screens. All art
// is drawn with canvas paths — no image files, no fonts to load.

import { FIELD, PALETTE, STAGES, TURKEY } from './config.js';
import {
  KIND_FENCE,
  KIND_HAY,
  KIND_KNIFE_FALL,
  KIND_KNIFE_FLY,
  KIND_OVEN,
  KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Deterministic decoration: the same index always lands in the same place. */
function hash(index, salt) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

export function createRenderer(canvas) {
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  const ctx = canvas.getContext('2d');

  function drawSky(stage) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, stage.sky[0]);
    gradient.addColorStop(0.62, stage.sky[1]);
    gradient.addColorStop(0.62, '#3a2a1e');
    gradient.addColorStop(1, '#2a1e16');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1060, 150, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
    ctx.beginPath();
    ctx.arc(1060, 150, 84, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 4; i += 1) {
      const x = ((i * 340 + 120) % 1400) - 60;
      const y = 70 + hash(i, 3) * 90;
      ctx.beginPath();
      ctx.ellipse(x, y, 70, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 40, y + 8, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(distancePx) {
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      const hill = Math.sin((x + distancePx * 0.15) * 0.006) * 36 + Math.sin((x + distancePx * 0.15) * 0.013) * 14;
      ctx.lineTo(x, FIELD.groundY - 90 - hill);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Far tree line.
    ctx.fillStyle = PALETTE.hillNear;
    for (let i = 0; i < 26; i += 1) {
      const spacing = 96;
      const x = ((i * spacing - distancePx * 0.3) % (FIELD.width + spacing) + FIELD.width + spacing) % (FIELD.width + spacing) - spacing / 2;
      const height = 44 + hash(i, 7) * 40;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY - 70 - height);
      ctx.lineTo(x - 22, FIELD.groundY - 70);
      ctx.lineTo(x + 22, FIELD.groundY - 70);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFarmyardBackdrop(distancePx) {
    // A red barn and a windmill drift by in the distance.
    const barnX = ((900 - distancePx * 0.4) % 1900 + 1900) % 1900 - 300;
    ctx.fillStyle = '#8d3b2e';
    ctx.fillRect(barnX, FIELD.groundY - 190, 220, 130);
    ctx.fillStyle = '#5d2720';
    ctx.beginPath();
    ctx.moveTo(barnX - 14, FIELD.groundY - 190);
    ctx.lineTo(barnX + 110, FIELD.groundY - 260);
    ctx.lineTo(barnX + 234, FIELD.groundY - 190);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(barnX + 88, FIELD.groundY - 130, 44, 70);
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(barnX + 88, FIELD.groundY - 130);
    ctx.lineTo(barnX + 132, FIELD.groundY - 60);
    ctx.moveTo(barnX + 132, FIELD.groundY - 130);
    ctx.lineTo(barnX + 88, FIELD.groundY - 60);
    ctx.stroke();
    // Windmill.
    const millX = ((1500 - distancePx * 0.4) % 1900 + 1900) % 1900 - 300;
    ctx.fillStyle = '#6b4a2e';
    ctx.beginPath();
    ctx.moveTo(millX, FIELD.groundY - 60);
    ctx.lineTo(millX + 26, FIELD.groundY - 240);
    ctx.lineTo(millX + 54, FIELD.groundY - 240);
    ctx.lineTo(millX + 80, FIELD.groundY - 60);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 6;
    const blade = distancePx * 0.002;
    for (let i = 0; i < 4; i += 1) {
      const angle = blade + (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(millX + 40, FIELD.groundY - 240);
      ctx.lineTo(millX + 40 + Math.cos(angle) * 62, FIELD.groundY - 240 + Math.sin(angle) * 62);
      ctx.stroke();
    }
  }

  function drawBarnBackdrop() {
    // Inside the barn: wooden planks, hanging lanterns, hay bales.
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    ctx.fillStyle = '#5d4126';
    for (let y = 0; y < FIELD.groundY; y += 64) {
      ctx.fillRect(0, y, FIELD.width, 6);
    }
    ctx.fillStyle = '#3a2817';
    for (let x = 0; x < FIELD.width; x += 180) {
      ctx.fillRect(x, 0, 14, FIELD.groundY);
    }
    for (let i = 0; i < 3; i += 1) {
      const x = 260 + i * 420;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(x, 120, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 209, 102, 0.18)';
      ctx.beginPath();
      ctx.arc(x, 120, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b1d12';
      ctx.fillRect(x - 3, 84, 6, 14);
    }
    ctx.fillStyle = PALETTE.hay;
    for (let i = 0; i < 3; i += 1) {
      const x = 120 + i * 480;
      ctx.beginPath();
      ctx.ellipse(x, FIELD.groundY - 26, 70, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawKitchenBackdrop() {
    // The kitchen: checkered tiles, a window, hanging pots, the big oven.
    ctx.fillStyle = '#7a4a3a';
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    const tile = 72;
    for (let row = 0; row * tile < FIELD.groundY; row += 1) {
      for (let col = 0; col * tile < FIELD.width; col += 1) {
        if ((row + col) % 2 === 0) {
          ctx.fillStyle = 'rgba(255, 240, 214, 0.07)';
          ctx.fillRect(col * tile, row * tile, tile, tile);
        }
      }
    }
    // Window with the woods beyond — the way out.
    ctx.fillStyle = '#2b4a2e';
    ctx.fillRect(120, 90, 220, 180);
    ctx.fillStyle = '#8ec97a';
    ctx.beginPath();
    ctx.arc(200, 210, 46, 0, Math.PI * 2);
    ctx.arc(280, 220, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8dcc0';
    ctx.lineWidth = 10;
    ctx.strokeRect(120, 90, 220, 180);
    ctx.beginPath();
    ctx.moveTo(230, 90);
    ctx.lineTo(230, 270);
    ctx.moveTo(120, 180);
    ctx.lineTo(340, 180);
    ctx.stroke();
    // Hanging pots.
    ctx.strokeStyle = '#2b1d12';
    ctx.lineWidth = 4;
    for (let i = 0; i < 4; i += 1) {
      const x = 560 + i * 150;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 90);
      ctx.stroke();
      ctx.fillStyle = '#3a3f4a';
      ctx.beginPath();
      ctx.arc(x, 122, 34, 0, Math.PI);
      ctx.fill();
      ctx.fillRect(x - 34, 112, 68, 10);
    }
    // The big oven looming at the back.
    ctx.fillStyle = '#2e323d';
    ctx.fillRect(1020, FIELD.groundY - 300, 220, 240);
    ctx.fillStyle = '#e07a2f';
    ctx.fillRect(1040, FIELD.groundY - 180, 180, 110);
    ctx.fillStyle = '#f7b267';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(1090 + i * 40, FIELD.groundY - 125, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(state) {
    const stage = STAGES[state.stageIndex];
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    // Fallen leaves and pebbles scrolling past.
    for (let i = 0; i < 40; i += 1) {
      const spacing = 137;
      const x = ((i * spacing - state.distancePx) % (FIELD.width + spacing) + FIELD.width + spacing) % (FIELD.width + spacing) - spacing / 2;
      const y = FIELD.groundY + 16 + hash(i, 11) * 84;
      ctx.fillStyle = PALETTE.leaf[Math.floor(hash(i, 13) * PALETTE.leaf.length)];
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 3.5, hash(i, 17) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fence posts whipping past in the farmyard.
    if (state.stageIndex === 0) {
      ctx.fillStyle = PALETTE.fence;
      const spacing = 150;
      for (let x = -spacing; x < FIELD.width + spacing; x += spacing) {
        const px = ((x - state.distancePx) % (FIELD.width + spacing) + FIELD.width + spacing) % (FIELD.width + spacing) - spacing / 2;
        ctx.fillRect(px, FIELD.groundY - 58, 10, 58);
        ctx.fillRect(px - 40, FIELD.groundY - 48, 90, 7);
        ctx.fillRect(px - 40, FIELD.groundY - 26, 90, 7);
      }
    }
  }

  function drawTurkey(state, big = false) {
    const turkey = state.turkey;
    const scale = big ? 1.9 : 1;
    const x = big ? FIELD.width / 2 - 60 : TURKEY.x;
    const y = big ? 470 : turkey.y + TURKEY.height;
    const phase = big ? state.time * 6 : turkey.runPhase;
    const airborne = big ? false : !turkey.onGround;
    const ducking = !big && turkey.ducking && turkey.onGround;
    const blink = Math.floor(state.time * 2) % 4 === 0;
    const flashing = !big && turkey.invulnerable > 0 && Math.floor(state.time * 14) % 2 === 0;
    if (flashing) ctx.globalAlpha = 0.35;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    if (ducking) ctx.scale(1.25, 0.62);
    // Tail fan, swaying as it runs.
    const sway = Math.sin(phase * 0.5) * 0.08 + (airborne ? -0.35 : 0);
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42 + sway;
      ctx.fillStyle = PALETTE.tail[i];
      ctx.save();
      ctx.translate(16, -34);
      ctx.rotate(angle + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs: alternating strides on the ground, tucked up in the air.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (airborne) {
      ctx.beginPath();
      ctx.moveTo(26, -8);
      ctx.lineTo(34, 2);
      ctx.moveTo(40, -8);
      ctx.lineTo(46, 2);
      ctx.stroke();
    } else {
      const stride = Math.sin(phase) * 12;
      const stride2 = Math.sin(phase + Math.PI) * 12;
      ctx.beginPath();
      ctx.moveTo(26, -10);
      ctx.lineTo(26 + stride, 0);
      ctx.moveTo(40, -10);
      ctx.lineTo(40 + stride2, 0);
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(34, -30, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.beginPath();
    ctx.ellipse(34, -22, 22, 14, 0, 0, Math.PI);
    ctx.fill();
    // Wing, flapping hard when airborne.
    const flap = airborne ? Math.sin(turkey.flapPhase) * 0.9 - 0.4 : Math.sin(phase) * 0.12;
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.save();
    ctx.translate(30, -32);
    ctx.rotate(flap);
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Neck and head.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(58, -52, 9, 18, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(62, -66, 12, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(72, -68);
    ctx.lineTo(84, -64);
    ctx.lineTo(72, -61);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(70, -56, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye (blinks now and then).
    ctx.fillStyle = PALETTE.eye;
    if (blink) {
      ctx.fillRect(64, -68, 6, 1.5);
    } else {
      ctx.beginPath();
      ctx.arc(66, -68, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Golden shield ring.
    if (!big && turkey.shield > 0) {
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(34, -34, 52 + Math.sin(state.time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFarmer(state) {
    const gap = state.farmerGap;
    const x = TURKEY.x - gap - 30;
    if (x < -170) return;
    const phase = state.time * 11;
    const stride = Math.sin(phase) * 14;
    const stride2 = Math.sin(phase + Math.PI) * 14;
    ctx.save();
    ctx.translate(x, FIELD.groundY);
    // Legs pumping.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + stride, 0);
    ctx.moveTo(8, -52);
    ctx.lineTo(8 + stride2, 0);
    ctx.stroke();
    // Overalls body.
    ctx.fillStyle = PALETTE.farmerOveralls;
    roundRect(ctx, -22, -108, 46, 60, 8);
    ctx.fill();
    // Shirt arms reaching forward.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-14, -96);
    ctx.lineTo(22 + Math.sin(phase) * 6, -78);
    ctx.moveTo(16, -96);
    ctx.lineTo(30 - Math.sin(phase) * 6, -84);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerShirt;
    roundRect(ctx, -24, -112, 50, 26, 8);
    ctx.fill();
    // Head with a furious moustache.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(4, -128, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(-6, -120, 20, 5);
    ctx.fillStyle = PALETTE.eye;
    ctx.beginPath();
    ctx.arc(0, -132, 2.4, 0, Math.PI * 2);
    ctx.arc(11, -132, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // Straw hat.
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(4, -142, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-9, -158, 26, 16);
    ctx.restore();
    // Warning when he is close.
    if (gap < 170) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 30px ' + 'system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', Math.max(30, x + 60), FIELD.groundY - 175 + Math.sin(state.time * 10) * 5);
    }
  }

  function drawObstacle(obstacle, time) {
    const { x, y, width, height } = obstacle;
    if (obstacle.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x, y, 8, height);
      ctx.fillRect(x + width - 8, y, 8, height);
      ctx.fillRect(x - 6, y + 12, width + 12, 9);
      ctx.fillRect(x - 6, y + 36, width + 12, 9);
      ctx.fillStyle = '#a87f52';
      ctx.fillRect(x - 6, y + 12, width + 12, 3);
    } else if (obstacle.kind === KIND_HAY) {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b89a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, width / 2 - 10, height / 2 - 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 14);
      ctx.lineTo(x + width - 12, y + height - 12);
      ctx.moveTo(x + width - 10, y + 14);
      ctx.lineTo(x + 12, y + height - 12);
      ctx.stroke();
    } else if (obstacle.kind === KIND_PUMPKIN) {
      ctx.save();
      ctx.translate(x + width / 2, y + height / 2);
      ctx.rotate(obstacle.spin || 0);
      ctx.fillStyle = PALETTE.pumpkin;
      ctx.beginPath();
      ctx.ellipse(0, 0, width / 2, height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85c10';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(i * 12, 0, 8, height / 2 - 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#5e8c3a';
      ctx.fillRect(x + width / 2 - 4, y - 8, 8, 12);
    } else if (obstacle.kind === KIND_OVEN) {
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, x, y, width, height, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ovenDoor;
      roundRect(ctx, x + 12, y + 34, width - 24, 56, 6);
      ctx.fill();
      ctx.fillStyle = '#e07a2f';
      ctx.beginPath();
      ctx.arc(x + width / 2, y + 62, 14 + Math.sin(time * 7 + x) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7b267';
      ctx.beginPath();
      ctx.arc(x + width / 2, y + 62, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfe3ea';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(x + 26 + i * 22, y + 16, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Danger stripes on the rim.
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(x, y, width, 6);
    } else if (obstacle.kind === KIND_KNIFE_FLY) {
      ctx.save();
      ctx.translate(x + width / 2, y + height / 2);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-34, -7);
      ctx.lineTo(18, -7);
      ctx.lineTo(34, 0);
      ctx.lineTo(18, 7);
      ctx.lineTo(-34, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      roundRect(ctx, -34, -6, 16, 12, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-8, -5, 20, 2);
      ctx.restore();
    } else if (obstacle.kind === KIND_KNIFE_FALL) {
      ctx.save();
      ctx.translate(x + width / 2, y + height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-34, -7);
      ctx.lineTo(18, -7);
      ctx.lineTo(34, 0);
      ctx.lineTo(18, 7);
      ctx.lineTo(-34, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      roundRect(ctx, -34, -6, 16, 12, 4);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPickup(pickup) {
    const bob = Math.sin(pickup.x * 0.02) * 3;
    const y = pickup.y + bob;
    if (pickup.kind === 'corn') {
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(pickup.x, y, 12, 18, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a91e';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(pickup.x + i * 6 - 1, y - 14, 2, 28);
      }
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(pickup.x - 10, y + 8);
      ctx.lineTo(pickup.x - 16, y + 26);
      ctx.lineTo(pickup.x - 2, y + 18);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(pickup.x + 10, y + 8);
      ctx.lineTo(pickup.x + 16, y + 26);
      ctx.lineTo(pickup.x + 2, y + 18);
      ctx.closePath();
      ctx.fill();
    } else if (pickup.kind === 'feather') {
      const glow = 0.6 + Math.sin(pickup.x * 0.05) * 0.3;
      ctx.fillStyle = `rgba(255, 209, 102, ${glow * 0.35})`;
      ctx.beginPath();
      ctx.arc(pickup.x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.featherGold;
      ctx.beginPath();
      ctx.ellipse(pickup.x, y, 8, 20, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pickup.x, y - 18);
      ctx.lineTo(pickup.x + 8, y + 18);
      ctx.stroke();
    } else if (pickup.kind === 'pie') {
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.ellipse(pickup.x, y, 20, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a066';
      ctx.beginPath();
      ctx.ellipse(pickup.x, y - 4, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 247, 232, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pickup.x - 6, y - 12);
      ctx.quadraticCurveTo(pickup.x - 8, y - 22, pickup.x - 4, y - 26);
      ctx.moveTo(pickup.x + 6, y - 12);
      ctx.quadraticCurveTo(pickup.x + 8, y - 22, pickup.x + 4, y - 26);
      ctx.stroke();
    } else if (pickup.kind === 'cranberry') {
      // A lucky cranberry: shiny red, worth a life.
      const glow = 0.6 + Math.sin(pickup.x * 0.05) * 0.3;
      ctx.fillStyle = `rgba(229, 83, 75, ${glow * 0.35})`;
      ctx.beginPath();
      ctx.arc(pickup.x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c22e28';
      ctx.beginPath();
      ctx.arc(pickup.x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8a80';
      ctx.beginPath();
      ctx.arc(pickup.x - 4, y - 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5e8c3a';
      ctx.beginPath();
      ctx.ellipse(pickup.x + 8, y - 12, 7, 3, -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.colour;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHearts(lives) {
    for (let i = 0; i < 3; i += 1) {
      const x = 36 + i * 38;
      const y = 40;
      ctx.fillStyle = i < lives ? PALETTE.heart : 'rgba(255, 247, 232, 0.25)';
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 6);
      ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
  }

  function drawHud(state, screen) {
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    drawHearts(state.lives);
    // Score.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`SCORE ${state.score}`, 30, 84);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 247, 232, 0.85)';
    ctx.fillText(`BEST ${state.best || 0}`, 30, 112);
    // Distance progress: farm to the woods.
    const barX = 420;
    const barWidth = 440;
    const progress = Math.min(1, state.distanceMetres / 2000);
    ctx.fillStyle = 'rgba(43, 29, 18, 0.6)';
    roundRect(ctx, barX, 30, barWidth, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#8ec97a';
    roundRect(ctx, barX, 30, barWidth * progress, 22, 11);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.floor(state.distanceMetres)}m / 2000m`, barX + barWidth / 2, 46);
    ctx.textAlign = 'left';
    // Turkey marker on the bar, and the woods at the end.
    ctx.fillStyle = '#2b4a2e';
    ctx.beginPath();
    ctx.arc(barX + barWidth + 26, 41, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8ec97a';
    ctx.beginPath();
    ctx.arc(barX + barWidth + 26, 36, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33c';
    ctx.beginPath();
    ctx.arc(barX + barWidth * progress, 41, 9, 0, Math.PI * 2);
    ctx.fill();
    // Stage name.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(STAGES[state.stageIndex].name, FIELD.width - 30, 52);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 247, 232, 0.85)';
    ctx.fillText(`STAGE ${state.stageIndex + 1} OF 3`, FIELD.width - 30, 76);
    ctx.textAlign = 'left';
    // Farmer proximity meter.
    const gapRatio = Math.max(0, Math.min(1, state.farmerGap / 560));
    ctx.fillStyle = 'rgba(43, 29, 18, 0.6)';
    roundRect(ctx, 30, FIELD.height - 52, 200, 16, 8);
    ctx.fill();
    ctx.fillStyle = gapRatio < 0.27 ? PALETTE.danger : '#e8a33c';
    roundRect(ctx, 30, FIELD.height - 52, 200 * gapRatio, 16, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('FARMER', 30, FIELD.height - 58);
    if (state.farmerGap < 150 && screen === SCREEN_PLAY) {
      ctx.fillStyle = Math.floor(state.time * 6) % 2 === 0 ? PALETTE.danger : PALETTE.text;
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE FARMER IS CLOSE — RUN!', FIELD.width / 2, 130);
      ctx.textAlign = 'left';
    }
    // Active power-ups.
    let badgeX = FIELD.width - 30;
    ctx.textAlign = 'right';
    if (state.turkey.shield > 0) {
      ctx.fillStyle = PALETTE.featherGold;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(`SHIELD ${Math.ceil(state.turkey.shield)}s`, badgeX, 110);
      badgeX -= 0;
    }
    if (state.turkey.dash > 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText('PIE DASH!', badgeX, state.turkey.shield > 0 ? 136 : 110);
    }
    ctx.textAlign = 'left';
    // Stage banner.
    if (state.banner > 0) {
      ctx.globalAlpha = Math.min(1, state.banner);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(STAGES[state.stageIndex].name, FIELD.width / 2, 260);
      ctx.font = '22px system-ui, sans-serif';
      ctx.fillText(state.stageIndex === 2 ? 'The oven is hot — keep moving!' : 'Keep running!', FIELD.width / 2, 296);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, width, height, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 430, 70, 860, 460);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOBBLE DASH', FIELD.width / 2, 174);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('The Great Turkey Escape', FIELD.width / 2, 222);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 247, 232, 0.9)';
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', FIELD.width / 2, 260);
    ctx.fillText('Outrun him through the farmyard, the barn and the kitchen —', FIELD.width / 2, 288);
    ctx.fillText('and reach the woods 2000m away before dinner is served.', FIELD.width / 2, 316);
    const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO RUN', FIELD.width / 2, 392);
    ctx.globalAlpha = 1;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 247, 232, 0.85)';
    ctx.fillText('SPACE / CLICK — jump (twice for a double jump)    ↓ / S — duck under knives', FIELD.width / 2, 438);
    ctx.fillText('→ / D — sprint    ← / A — slow down    P — pause    M — mute', FIELD.width / 2, 466);
    ctx.fillText('Corn feeds the run · Golden feather shields you · Pie is a dash · Cranberry mends a life', FIELD.width / 2, 494);
    if (best > 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(`BEST ESCAPE: ${best} POINTS`, FIELD.width / 2, 522);
    }
    ctx.textAlign = 'left';
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const escaped = state.reason === 'escaped';
    panel(FIELD.width / 2 - 400, 130, 800, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? '#8ec97a' : PALETTE.danger;
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText(
      escaped
        ? 'You burst into the woods, feathers flying — no turkey dinner tonight!'
        : 'The farmer grabs you by the drumstick… Thanksgiving dinner is served.',
      FIELD.width / 2,
      292,
    );
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`SCORE ${state.score}   ·   DISTANCE ${Math.floor(state.distanceMetres)}m`, FIELD.width / 2, 356);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 247, 232, 0.9)';
    ctx.fillText(
      `Corn eaten: ${state.cornEaten}   ·   Hazards dodged: ${state.dodged}   ·   Best: ${Math.max(best, state.score)}`,
      FIELD.width / 2,
      396,
    );
    const pulse = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', FIELD.width / 2, 478);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 260, 260, 520, 170);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Press P or Space to keep running', FIELD.width / 2, 380);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    const stage = STAGES[state.stageIndex];
    state.best = best;
    if (state.stageIndex === 2) drawKitchenBackdrop();
    else {
      drawSky(stage);
      drawHills(state.distancePx);
      if (state.stageIndex === 0) drawFarmyardBackdrop(state.distancePx);
      else drawBarnBackdrop();
    }
    drawGround(state);
    // Speed lines while dashing.
    if (state.turkey.dash > 0) {
      ctx.strokeStyle = 'rgba(255, 247, 232, 0.35)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i += 1) {
        const y = 120 + hash(i, 23) * 420;
        const x = ((i * 173 - state.time * 2400) % 1400 + 1400) % 1400 - 60;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 90, y);
        ctx.stroke();
      }
    }
    for (const pickup of state.pickups) drawPickup(pickup);
    for (const obstacle of state.obstacles) drawObstacle(obstacle, state.time);
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_OVER) {
      drawOver(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawPaused();
    }
    if (screen !== SCREEN_TITLE) drawHud(state, screen);
    // Mute note.
    ctx.fillStyle = 'rgba(255, 247, 232, 0.6)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('M — sound on/off', FIELD.width - 16, FIELD.height - 14);
    ctx.textAlign = 'left';
  }

  return { draw, drawTitleTurkey: drawTurkey };
}
