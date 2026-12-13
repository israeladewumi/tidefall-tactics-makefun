// sprites.js - hand-drawn-feel canvas characters, no image files.
// Six crew classes with distinct silhouettes (lantern, harpoon, wave staff,
// net, shell shield, gull wings) and six enemy families (crab, eel, heron,
// urchin, octopus, ray), all with faces. Bosses wear crowns and grow in
// phase 2. Crew face right, the Court faces left, so allegiance reads at
// a glance even when the screenshot is shrunk to a thumbnail.

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function eyes(ctx, x, y, gap, angry) {
  circle(ctx, x - gap, y, 2.1, '#fff8ea');
  circle(ctx, x + gap, y, 2.1, '#fff8ea');
  circle(ctx, x - gap, y + 0.4, 1.15, '#241a12');
  circle(ctx, x + gap, y + 0.4, 1.15, '#241a12');
  ctx.strokeStyle = 'rgba(36,26,18,0.85)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (angry) {
    ctx.moveTo(x - gap - 2.6, y - 4.4); ctx.lineTo(x - gap + 2.4, y - 2.6);
    ctx.moveTo(x + gap + 2.6, y - 4.4); ctx.lineTo(x + gap - 2.4, y - 2.6);
  } else {
    ctx.moveTo(x - gap - 2.4, y - 3.8); ctx.lineTo(x - gap + 2.4, y - 3.8);
    ctx.moveTo(x + gap - 2.4, y - 3.8); ctx.lineTo(x + gap + 2.4, y - 3.8);
  }
  ctx.stroke();
}

function mouth(ctx, x, y, smile) {
  ctx.strokeStyle = 'rgba(36,26,18,0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (smile) ctx.arc(x, y, 3.2, 0.25, Math.PI - 0.25);
  else ctx.arc(x, y + 4, 3.2, Math.PI + 0.4, -0.4);
  ctx.stroke();
}

function drawCrewBody(ctx, unit, s, bob) {
  // Cloak body: a tapered trapezoid in class colour with a darker hem.
  ctx.beginPath();
  ctx.moveTo(-11 * s, 16 * s + bob);
  ctx.quadraticCurveTo(-13 * s, -2 * s + bob, -7 * s, -8 * s + bob);
  ctx.lineTo(7 * s, -8 * s + bob);
  ctx.quadraticCurveTo(13 * s, -2 * s + bob, 11 * s, 16 * s + bob);
  ctx.closePath();
  ctx.fillStyle = unit.colour;
  ctx.fill();
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-11 * s, 16 * s + bob);
  ctx.lineTo(11 * s, 16 * s + bob);
  ctx.lineTo(9.5 * s, 11 * s + bob);
  ctx.lineTo(-9.5 * s, 11 * s + bob);
  ctx.closePath();
  ctx.fillStyle = unit.dark;
  ctx.fill();
  // Belt and boots.
  ctx.fillStyle = '#5a3a20';
  ctx.fillRect(-8 * s, 5 * s + bob, 16 * s, 3 * s);
  ellipse(ctx, -6 * s, 17.5 * s + bob, 4.4 * s, 2.2 * s, '#3c2817');
  ellipse(ctx, 6 * s, 17.5 * s + bob, 4.4 * s, 2.2 * s, '#3c2817');
}

function drawCrewHead(ctx, unit, s, bob) {
  circle(ctx, 0, -15 * s + bob, 8.4 * s, unit.skin);
  ctx.strokeStyle = 'rgba(60,35,18,0.55)';
  ctx.lineWidth = 1.4 * s;
  ctx.beginPath();
  ctx.arc(0, -15 * s + bob, 8.4 * s, 0, Math.PI * 2);
  ctx.stroke();
  eyes(ctx, 0, -15.5 * s + bob, 3.4 * s, false);
  mouth(ctx, 0, -10.5 * s + bob, true);
  // Rosy cheeks: character, not clip-art.
  circle(ctx, -5.6 * s, -11.6 * s + bob, 1.9 * s, 'rgba(230,120,90,0.5)');
  circle(ctx, 5.6 * s, -11.6 * s + bob, 1.9 * s, 'rgba(230,120,90,0.5)');
}

function drawCrewGear(ctx, unit, s, bob, t) {
  ctx.lineCap = 'round';
  if (unit.classId === 'keeper') {
    // Wide hat and the glowing lantern held high.
    ellipse(ctx, 0, -21 * s + bob, 12 * s, 3.4 * s, '#8a4b16');
    ctx.beginPath();
    ctx.arc(0, -21 * s + bob, 7 * s, Math.PI, 0);
    ctx.fillStyle = '#b06a24';
    ctx.fill();
    ctx.strokeStyle = '#5a3a20';
    ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(8 * s, -4 * s + bob);
    ctx.lineTo(17 * s, -13 * s + bob);
    ctx.stroke();
    const glow = 10 * s + Math.sin(t * 3 + unit.id) * 1.6 * s;
    const gradient = ctx.createRadialGradient(19 * s, -8 * s + bob, 1, 19 * s, -8 * s + bob, glow * 1.7);
    gradient.addColorStop(0, 'rgba(255,214,120,0.85)');
    gradient.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(19 * s, -8 * s + bob, glow * 1.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76e';
    ctx.fillRect(15.5 * s, -13 * s + bob, 7 * s, 10 * s);
    ctx.strokeStyle = '#6b4214';
    ctx.lineWidth = 1.6 * s;
    ctx.strokeRect(15.5 * s, -13 * s + bob, 7 * s, 10 * s);
  } else if (unit.classId === 'harpooner') {
    // Hood and a long harpoon over the shoulder.
    ctx.beginPath();
    ctx.arc(0, -16 * s + bob, 10.4 * s, Math.PI * 0.95, Math.PI * 2.05);
    ctx.quadraticCurveTo(9 * s, -6 * s + bob, 6 * s, -7 * s + bob);
    ctx.quadraticCurveTo(0, -11 * s + bob, -6 * s, -7 * s + bob);
    ctx.quadraticCurveTo(-9 * s, -6 * s + bob, -10.4 * s, -16 * s + bob);
    ctx.fillStyle = unit.dark;
    ctx.fill();
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(-14 * s, 12 * s + bob);
    ctx.lineTo(20 * s, -18 * s + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(20 * s, -18 * s + bob);
    ctx.lineTo(15 * s, -17 * s + bob);
    ctx.lineTo(18 * s, -12.5 * s + bob);
    ctx.closePath();
    ctx.fillStyle = '#d9dee2';
    ctx.fill();
    ctx.strokeStyle = '#8d979e';
    ctx.lineWidth = 1.2 * s;
    ctx.stroke();
  } else if (unit.classId === 'tidecaller') {
    // Wave crest hair and a curling staff.
    ctx.beginPath();
    ctx.arc(-4 * s, -21 * s + bob, 5.4 * s, Math.PI, 0);
    ctx.arc(3 * s, -23 * s + bob, 6.4 * s, Math.PI, 0);
    ctx.arc(8 * s, -20 * s + bob, 4.4 * s, Math.PI, 0);
    ctx.fillStyle = '#2c5f8a';
    ctx.fill();
    circle(ctx, 8 * s, -24 * s + bob, 2 * s, '#bfe9f2');
    ctx.strokeStyle = '#4a6b8a';
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(14 * s, 16 * s + bob);
    ctx.quadraticCurveTo(16 * s, -6 * s + bob, 12 * s, -16 * s + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(10 * s, -18 * s + bob, 5 * s, Math.PI * 0.4, Math.PI * 1.9);
    ctx.strokeStyle = '#7fd4e8';
    ctx.lineWidth = 3 * s;
    ctx.stroke();
  } else if (unit.classId === 'netter') {
    // Flat cap and a round net on a hoop.
    ellipse(ctx, 0, -21.5 * s + bob, 9.4 * s, 3 * s, '#43571e');
    ctx.fillRect(-7 * s, -25 * s + bob, 14 * s, 4.4 * s);
    ctx.fillStyle = '#5c7429';
    ctx.beginPath();
    ctx.arc(16 * s, -4 * s + bob, 9.5 * s, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(240,230,200,0.28)';
    ctx.fill();
    ctx.strokeStyle = '#8a6b3a';
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240,230,200,0.75)';
    ctx.lineWidth = 1 * s;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo((16 + i * 3.6) * s, -13 * s + bob);
      ctx.lineTo((16 + i * 3.6) * s, 5 * s + bob);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(7 * s, (-4 + i * 3.6) * s + bob);
      ctx.lineTo(25 * s, (-4 + i * 3.6) * s + bob);
      ctx.stroke();
    }
  } else if (unit.classId === 'shellguard') {
    // Big spiral shell shield covering half the body, shell helm.
    ctx.beginPath();
    ctx.arc(0, -20 * s + bob, 8.6 * s, Math.PI, 0);
    ctx.fillStyle = '#e8c9a0';
    ctx.fill();
    ctx.strokeStyle = '#a87c4f';
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
    ellipse(ctx, 13 * s, 1 * s + bob, 10.5 * s, 14.5 * s, '#e8c9a0');
    ctx.strokeStyle = '#a87c4f';
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath();
    ctx.ellipse(13 * s, 1 * s + bob, 10.5 * s, 14.5 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13 * s, 1 * s + bob, 6.4 * s, 0, Math.PI * 1.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13 * s, 1 * s + bob, 3 * s, 0, Math.PI * 1.7);
    ctx.stroke();
    circle(ctx, 13 * s, 1 * s + bob, 1.8 * s, '#b5542d');
  } else if (unit.classId === 'scout') {
    // Gull wings spread wide, feather cap with a beak brim.
    const flap = Math.sin(t * 4 + unit.id) * 3 * s;
    for (const sideSign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sideSign * 6 * s, -6 * s + bob);
      ctx.quadraticCurveTo(sideSign * 22 * s, (-16 * s + bob - flap), sideSign * 26 * s, (-4 * s + bob - flap));
      ctx.quadraticCurveTo(sideSign * 16 * s, 0 + bob, sideSign * 7 * s, 3 * s + bob);
      ctx.closePath();
      ctx.fillStyle = '#f4efe0';
      ctx.fill();
      ctx.strokeStyle = '#b8ae94';
      ctx.lineWidth = 1.6 * s;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sideSign * 10 * s, -4 * s + bob);
      ctx.quadraticCurveTo(sideSign * 18 * s, (-9 * s + bob - flap), sideSign * 24 * s, (-5 * s + bob - flap));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, -20 * s + bob, 8.2 * s, Math.PI, 0);
    ctx.fillStyle = '#e8e3d5';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6 * s, -20 * s + bob);
    ctx.lineTo(14 * s, -17.5 * s + bob);
    ctx.lineTo(6 * s, -15.5 * s + bob);
    ctx.closePath();
    ctx.fillStyle = '#f2a541';
    ctx.fill();
  }
}

function drawCrab(ctx, unit, s, bob) {
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 2.4 * s;
  for (const sideSign of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sideSign * 10 * s, (6 + i * 4) * s + bob);
      ctx.quadraticCurveTo(sideSign * 19 * s, (2 + i * 5) * s + bob, sideSign * 21 * s, (12 + i * 3) * s + bob);
      ctx.stroke();
    }
    // Claw: a pincer circle with a notch.
    circle(ctx, sideSign * 17 * s, -6 * s + bob, 7.4 * s, unit.colour);
    ctx.beginPath();
    ctx.moveTo(sideSign * 17 * s, -6 * s + bob);
    ctx.lineTo(sideSign * 25 * s, -11 * s + bob);
    ctx.lineTo(sideSign * 24 * s, -2 * s + bob);
    ctx.closePath();
    ctx.fillStyle = '#3a1c12';
    ctx.fill();
  }
  ellipse(ctx, 0, 2 * s + bob, 15 * s, 11.5 * s, unit.colour);
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.ellipse(0, 2 * s + bob, 15 * s, 11.5 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 2 * s + bob, 9 * s, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  for (const sideSign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sideSign * 4 * s, -8 * s + bob);
    ctx.lineTo(sideSign * 5 * s, -14 * s + bob);
    ctx.stroke();
    circle(ctx, sideSign * 5 * s, -15.5 * s + bob, 3 * s, '#fff8ea');
    circle(ctx, sideSign * 5 * s, -15 * s + bob, 1.5 * s, '#241a12');
  }
  mouth(ctx, 0, 6 * s + bob, false);
}

function drawEel(ctx, unit, s, bob, t) {
  const wiggle = Math.sin(t * 3 + unit.id * 2) * 2.4 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = unit.colour;
  ctx.lineWidth = 9 * s;
  ctx.beginPath();
  ctx.moveTo(-18 * s, 12 * s + bob);
  ctx.quadraticCurveTo(-8 * s, -2 * s + bob + wiggle, 0, 8 * s + bob);
  ctx.quadraticCurveTo(8 * s, 16 * s + bob, 10 * s, 0 + bob - wiggle);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath();
  ctx.moveTo(-16 * s, 9 * s + bob);
  ctx.quadraticCurveTo(-7 * s, -4 * s + bob + wiggle, 1 * s, 5 * s + bob);
  ctx.stroke();
  ellipse(ctx, 12 * s, -6 * s + bob - wiggle, 8.4 * s, 6.4 * s, unit.colour);
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.ellipse(12 * s, -6 * s + bob - wiggle, 8.4 * s, 6.4 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  eyes(ctx, 13 * s, -8 * s + bob - wiggle, 3 * s, true);
  // Teeth grin.
  ctx.fillStyle = '#fff8ea';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo((7 + i * 3.4) * s, -2.5 * s + bob - wiggle);
    ctx.lineTo((8.7 + i * 3.4) * s, 1 * s + bob - wiggle);
    ctx.lineTo((10.4 + i * 3.4) * s, -2.5 * s + bob - wiggle);
    ctx.closePath();
    ctx.fill();
  }
  // Electric arcs.
  ctx.strokeStyle = '#ffe66e';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-2 * s, -8 * s + bob);
  ctx.lineTo(1 * s, -13 * s + bob);
  ctx.lineTo(-1 * s, -13 * s + bob);
  ctx.lineTo(3 * s, -19 * s + bob);
  ctx.stroke();
}

function drawHeron(ctx, unit, s, bob) {
  ctx.strokeStyle = '#8d8264';
  ctx.lineWidth = 2.2 * s;
  for (const sideSign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sideSign * 4 * s, 6 * s + bob);
    ctx.lineTo(sideSign * 5 * s, 18 * s + bob);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sideSign * 5 * s, 18 * s + bob);
    ctx.lineTo(sideSign * 9 * s, 19.5 * s + bob);
    ctx.moveTo(sideSign * 5 * s, 18 * s + bob);
    ctx.lineTo(sideSign * 1 * s, 19.5 * s + bob);
    ctx.stroke();
  }
  ellipse(ctx, -2 * s, 0 + bob, 13 * s, 8.4 * s, unit.colour);
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.ellipse(-2 * s, 0 + bob, 13 * s, 8.4 * s, -0.25, 0, Math.PI * 2);
  ctx.stroke();
  // Wing feathers.
  ctx.beginPath();
  ctx.moveTo(-12 * s, -3 * s + bob);
  ctx.quadraticCurveTo(-2 * s, 3 * s + bob, 6 * s, -2 * s + bob);
  ctx.stroke();
  // S-neck and dagger beak.
  ctx.strokeStyle = unit.colour;
  ctx.lineWidth = 6.4 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8 * s, -4 * s + bob);
  ctx.quadraticCurveTo(15 * s, -12 * s + bob, 11 * s, -19 * s + bob);
  ctx.stroke();
  circle(ctx, 12 * s, -20 * s + bob, 5.4 * s, unit.colour);
  ctx.beginPath();
  ctx.moveTo(16 * s, -21 * s + bob);
  ctx.lineTo(28 * s, -17.5 * s + bob);
  ctx.lineTo(16 * s, -16 * s + bob);
  ctx.closePath();
  ctx.fillStyle = '#e8a13a';
  ctx.fill();
  circle(ctx, 13 * s, -21 * s + bob, 2 * s, '#fff8ea');
  circle(ctx, 13.4 * s, -20.6 * s + bob, 1.1 * s, '#241a12');
  // Crest plume.
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(9 * s, -24 * s + bob);
  ctx.quadraticCurveTo(2 * s, -28 * s + bob, -3 * s, -25 * s + bob);
  ctx.stroke();
}

function drawUrchin(ctx, unit, s, bob) {
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 2.6 * s;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * Math.PI * 2;
    const inner = 10 * s;
    const outer = (17 + (i % 2) * 4) * s;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * inner, 2 * s + bob + Math.sin(angle) * inner * 0.9);
    ctx.lineTo(Math.cos(angle) * outer, 2 * s + bob + Math.sin(angle) * outer * 0.9);
    ctx.stroke();
  }
  circle(ctx, 0, 2 * s + bob, 12.5 * s, unit.colour);
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.arc(0, 2 * s + bob, 12.5 * s, 0, Math.PI * 2);
  ctx.stroke();
  circle(ctx, -4 * s, -3 * s + bob, 2 * s, 'rgba(255,255,255,0.35)');
  circle(ctx, 5 * s, 6 * s + bob, 1.6 * s, 'rgba(255,255,255,0.3)');
  eyes(ctx, 0, 0 + bob, 3.6 * s, true);
  mouth(ctx, 0, 5.5 * s + bob, false);
}

function drawOctopus(ctx, unit, s, bob, t) {
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const baseX = (-12 + i * 6) * s;
    const sway = Math.sin(t * 2.6 + i * 1.3 + unit.id) * 2.6 * s;
    ctx.strokeStyle = unit.colour;
    ctx.lineWidth = 5.4 * s;
    ctx.beginPath();
    ctx.moveTo(baseX, 8 * s + bob);
    ctx.quadraticCurveTo(baseX + sway, 15 * s + bob, baseX + sway * 1.6, 18 * s + bob);
    ctx.stroke();
    circle(ctx, baseX + sway, 13 * s + bob, 1.3 * s, 'rgba(255,255,255,0.55)');
  }
  ctx.beginPath();
  ctx.arc(0, 2 * s + bob, 14 * s, Math.PI, 0);
  ctx.quadraticCurveTo(14 * s, 10 * s + bob, 8 * s, 10 * s + bob);
  ctx.lineTo(-8 * s, 10 * s + bob);
  ctx.quadraticCurveTo(-14 * s, 10 * s + bob, -14 * s, 2 * s + bob);
  ctx.fillStyle = unit.colour;
  ctx.fill();
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  circle(ctx, -6 * s, -7 * s + bob, 2.6 * s, 'rgba(255,255,255,0.4)');
  circle(ctx, 4 * s, -10 * s + bob, 1.8 * s, 'rgba(255,255,255,0.35)');
  eyes(ctx, 0, -1 * s + bob, 4.4 * s, true);
  mouth(ctx, 0, 4.5 * s + bob, false);
  // Ink drops.
  circle(ctx, 17 * s, 8 * s + bob, 2.4 * s, 'rgba(40,20,50,0.75)');
  circle(ctx, 20 * s, 13 * s + bob, 1.7 * s, 'rgba(40,20,50,0.6)');
}

function drawRay(ctx, unit, s, bob, t) {
  const flap = Math.sin(t * 3.4 + unit.id) * 4 * s;
  for (const sideSign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -4 * s + bob);
    ctx.quadraticCurveTo(sideSign * 20 * s, (-13 * s + bob - flap), sideSign * 27 * s, (2 * s + bob - flap));
    ctx.quadraticCurveTo(sideSign * 14 * s, 8 * s + bob, 0, 9 * s + bob);
    ctx.closePath();
    ctx.fillStyle = unit.colour;
    ctx.fill();
    ctx.strokeStyle = unit.dark;
    ctx.lineWidth = 1.8 * s;
    ctx.stroke();
    circle(ctx, sideSign * 15 * s, -2 * s + bob - flap * 0.6, 1.8 * s, 'rgba(255,255,255,0.45)');
  }
  ellipse(ctx, 0, 1 * s + bob, 8 * s, 10 * s, unit.colour);
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 1.8 * s;
  ctx.beginPath();
  ctx.ellipse(0, 1 * s + bob, 8 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Whip tail.
  ctx.strokeStyle = unit.dark;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(0, 10 * s + bob);
  ctx.quadraticCurveTo(6 * s, 17 * s + bob, 13 * s, 19 * s + bob);
  ctx.stroke();
  eyes(ctx, 0, -4 * s + bob, 3.2 * s, true);
  mouth(ctx, 0, 1.5 * s + bob, false);
}

function drawCrown(ctx, s, bob, phase) {
  ctx.beginPath();
  const y = -27 * s + bob;
  ctx.moveTo(-8 * s, y + 6 * s);
  ctx.lineTo(-8 * s, y);
  ctx.lineTo(-4 * s, y + 3.4 * s);
  ctx.lineTo(0, y - 2.4 * s);
  ctx.lineTo(4 * s, y + 3.4 * s);
  ctx.lineTo(8 * s, y);
  ctx.lineTo(8 * s, y + 6 * s);
  ctx.closePath();
  ctx.fillStyle = phase === 2 ? '#ffb03a' : '#e8c95a';
  ctx.fill();
  ctx.strokeStyle = '#8a6414';
  ctx.lineWidth = 1.4 * s;
  ctx.stroke();
  circle(ctx, 0, y + 3.4 * s, 1.9 * s, '#c93a4a');
}

// Main entry: draw one unit centred at (cx, cy) with tile size for scale.
export function drawUnitSprite(ctx, unit, cx, cy, tileSize, t, opts) {
  const options = opts || {};
  const bossScale = unit.isBoss ? (unit.phase === 2 ? 1.34 : 1.22) : 1;
  const s = (tileSize / 62) * bossScale * (options.scale || 1);
  const bob = Math.sin(t * 2.2 + unit.id * 1.7) * 1.6 * s - (unit.flying ? 5 * s : 0);
  ctx.save();
  ctx.translate(cx, cy);
  // Soft contact shadow, smaller for fliers.
  ellipse(ctx, 0, 20 * s, (unit.flying ? 13 : 17) * s, 4.6 * s, 'rgba(20,16,24,0.32)');
  if (unit.side === 'court') ctx.scale(-1, 1);
  if (unit.side === 'crew') {
    if (unit.classId === 'scout') drawCrewGear(ctx, unit, s, bob, t);
    drawCrewBody(ctx, unit, s, bob);
    drawCrewHead(ctx, unit, s, bob);
    if (unit.classId !== 'scout') drawCrewGear(ctx, unit, s, bob, t);
  } else {
    switch (unit.family) {
      case 'crab': drawCrab(ctx, unit, s, bob); break;
      case 'eel': drawEel(ctx, unit, s, bob, t); break;
      case 'heron': drawHeron(ctx, unit, s, bob); break;
      case 'urchin': drawUrchin(ctx, unit, s, bob); break;
      case 'octopus': drawOctopus(ctx, unit, s, bob, t); break;
      case 'ray': drawRay(ctx, unit, s, bob, t); break;
      default: drawCrab(ctx, unit, s, bob);
    }
    if (unit.isBoss) drawCrown(ctx, s, bob, unit.phase);
  }
  ctx.restore();
  if (unit.phase === 2 && unit.isBoss) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,90,80,' + (0.55 + Math.sin(t * 4) * 0.25) + ')';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 20 * s, 24 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// HP bar with shield segment and status pips, drawn under the sprite.
export function drawUnitVitals(ctx, unit, cx, cy, tileSize) {
  const width = tileSize * 0.78;
  const x = cx - width / 2;
  const y = cy + tileSize * 0.36;
  ctx.fillStyle = 'rgba(24,16,20,0.78)';
  ctx.fillRect(x - 1, y - 1, width + 2, 8);
  const hpFrac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'crew' ? '#7ed957' : '#ff6b5e';
  if (hpFrac <= 0.3) ctx.fillStyle = '#ffb03a';
  ctx.fillRect(x, y, width * hpFrac, 6);
  if (unit.status.shield > 0) {
    ctx.fillStyle = '#9fd8e8';
    ctx.fillRect(x + width * hpFrac, y, Math.min(width * (unit.status.shield / unit.maxHp), width * (1 - hpFrac)), 6);
  }
  ctx.fillStyle = '#fff8ea';
  ctx.font = 'bold 8.5px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '/' + unit.maxHp, cx, y + 6.4);
  // Status letters: M marked, R rooted, S slowed, B blinded, G glow.
  const pips = [];
  if (unit.status.marked > 0) pips.push(['M', '#ffd76e']);
  if (unit.status.rooted > 0) pips.push(['R', '#b8e986']);
  if (unit.status.slowed > 0) pips.push(['S', '#9fd8e8']);
  if (unit.status.blinded > 0) pips.push(['B', '#c9a8e8']);
  if (unit.status.glow > 0) pips.push(['G', '#ffe9a8']);
  pips.forEach(([letter, colour], i) => {
    const px = cx + width / 2 - 6 - i * 13;
    circle(ctx, px, cy - tileSize * 0.42, 6, 'rgba(24,16,20,0.85)');
    ctx.fillStyle = colour;
    ctx.font = 'bold 8px Georgia, serif';
    ctx.fillText(letter, px, cy - tileSize * 0.42 + 2.8);
  });
}
