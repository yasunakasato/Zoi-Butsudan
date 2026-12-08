// ========================================================
// STATE MACHINE:
// "intro" -> "play" -> "eating" -> "kiss_ready" -> "photo_1" -> "photo_2" -> "last_day_intro" -> "photo_final"
// ========================================================
let appState = "intro";

// Assets
let bgImg;
let eatImg; // image_13.png or image_13.jpg
let imgSitting; // IMG_0526.jpg
let imgPhoto1; // IMG_0527.jpg
let imgPhoto2; // IMG_0528.jpg
let imgFinalPhoto; // IMG_0529.jpg (Zoe's last day)
let meowSound;

// 6 color-matched cat motion frames
const frameFiles = [
  "image_7.png",
  "image_8.png",
  "image_9.png",
  "image_10.png",
  "image_11.png",
  "image_12.png",
];

// Walking cat animation
let frames = [];
let numFrames = frameFiles.length;
let catX = 200;
let catY = 200;
let easing = 0.05;
let currentFrame = 0;
let frameCounter = 0;
let frameDelay = 6;
let isMovingLeft = false;
let currentBgRenderH = 0;

// Eating state sub-machine
let eatSubState = "idle"; // "idle", "walking_to_bowl", "eating", "done"
let bowlX, bowlY;
let bowlRadius = 45;
let eatStartTime = 0;
const EAT_DURATION = 8000; // 8 seconds
let croppedEatImg = null;

function preload() {
  bgImg = loadImage("background.jpeg");
  imgSitting = loadImage("IMG_0526.jpg");
  imgPhoto1 = loadImage("IMG_0527.jpg");
  imgPhoto2 = loadImage("IMG_0528.jpg");
  imgFinalPhoto = loadImage("IMG_0529.jpg");

  // Load all 6 color-matched cat motion frames
  for (let i = 0; i < frameFiles.length; i++) {
    frames[i] = loadImage(frameFiles[i]);
  }

  // Load eating image (checks image_13.png first, then image_13.jpg)
  eatImg = loadImage(
    "image_13.png",
    () => {
      console.log("image_13.png loaded");
      prepareEatImage(false);
    },
    () => {
      eatImg = loadImage(
        "image_13.jpg",
        () => {
          console.log("image_13.jpg loaded");
          prepareEatImage(true);
        },
        () => console.warn("image_13 not found"),
      );
    },
  );

  if (typeof loadSound === "function") {
    meowSound = loadSound("meow.mp3");
  }
}

function prepareEatImage(stripBlack) {
  if (!eatImg || eatImg.width === 0) return;

  let ew = eatImg.width;
  let eh = eatImg.height;
  // Crop the bottom 28% where Zoi is eating
  croppedEatImg = eatImg.get(0, eh * 0.72, ew, eh * 0.28);

  // If it's a .jpg with a black background, make black pixels transparent
  if (stripBlack) {
    croppedEatImg.loadPixels();
    for (let i = 0; i < croppedEatImg.pixels.length; i += 4) {
      let r = croppedEatImg.pixels[i];
      let g = croppedEatImg.pixels[i + 1];
      let b = croppedEatImg.pixels[i + 2];
      if (r < 20 && g < 20 && b < 20) {
        croppedEatImg.pixels[i + 3] = 0;
      }
    }
    croppedEatImg.updatePixels();
  }
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);

  catX = width * 0.22;
  catY = height * 0.68;
  bowlX = width * 0.72;
  bowlY = height * 0.77;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  bowlX = width * 0.72;
  bowlY = height * 0.77;
  if (eatSubState === "idle") {
    catX = width * 0.22;
    catY = height * 0.68;
  }
}

function draw() {
  background(20);

  switch (appState) {
    case "intro":
      drawIntroScreen();
      break;
    case "play":
      drawGameScreen();
      break;
    case "eating":
      drawEatingScene();
      break;
    case "kiss_ready":
      drawKissReadyScene();
      break;
    case "photo_1":
      drawPhotoScene(imgPhoto1);
      break;
    case "photo_2":
      drawPhotoScene(imgPhoto2);
      break;
    case "last_day_intro":
      drawLastDayIntroScene();
      break;
    case "photo_final":
      drawFinalPhotoScene();
      break;
  }
}

// --------------------------------------------------
// 1. INTRO SCREEN
// --------------------------------------------------
function drawIntroScreen() {
  background(8, 4, 6);

  let cx = width / 2;
  let cy = height * 0.46;
  let ringRadius = min(width, height) * 0.24;

  let isHovered = dist(mouseX, mouseY, cx, cy) < ringRadius * 0.95;
  cursor(isHovered ? HAND : ARROW);

  push();
  noFill();

  // Outer red chromatic aura
  let pulse = sin(frameCount * 0.06) * 8;
  for (let r = 28; r >= 4; r -= 4) {
    stroke(230, 30, 45, map(r, 4, 28, 40, 5));
    strokeWeight(r + pulse * 0.5);
    circle(cx, cy, (ringRadius + pulse) * 2);
  }

  // Core bright ring
  stroke(255, 230, 240, 220);
  strokeWeight(4);
  circle(cx, cy, (ringRadius + pulse) * 2);

  // Scanline interference
  stroke(255, 60, 80, 18);
  strokeWeight(1.2);
  for (let y = cy - ringRadius; y <= cy + ringRadius; y += 4) {
    let dy = abs(y - cy);
    if (dy < ringRadius) {
      let span = sqrt(sq(ringRadius) - sq(dy));
      line(cx - span, y, cx + span, y);
    }
  }

  // Large Glowing Paw Icon
  textAlign(CENTER, CENTER);
  let pawSize = isHovered
    ? ringRadius * 0.95 + sin(frameCount * 0.25) * 6
    : ringRadius * 0.85;
  textSize(pawSize);
  noStroke();

  // Paw shadow / red glow
  fill(255, 40, 60, 140);
  text("🐾", cx + 2, cy + 2);

  // Paw core
  fill(isHovered ? color(255, 240, 245) : color(240, 200, 210));
  text("🐾", cx, cy);

  // Title
  fill(255, 230, 235);
  textSize(min(width * 0.07, 42));
  textFont("serif");
  textStyle(BOLD);
  text("Welcome Home, Zoe", cx, cy + ringRadius + 60);

  // Subtitle / Prompt
  textSize(14);
  textStyle(NORMAL);
  fill(200, 160, 170, isHovered ? 255 : 170);
  text("PRESS TO ENTER", cx, cy + ringRadius + 96);
  pop();
}

// --------------------------------------------------
// 2. PLAY SCREEN
// --------------------------------------------------
function drawGameScreen() {
  renderBgImage(bgImg);

  let prevX = catX;
  catX = lerp(catX, mouseX, easing);
  catY = lerp(catY, mouseY, easing);

  let speed = dist(prevX, 0, catX, 0);

  if (mouseX < catX - 2) {
    isMovingLeft = true;
  } else if (mouseX > catX + 2) {
    isMovingLeft = false;
  }

  if (speed > 0.6) {
    frameCounter++;
    if (frameCounter >= frameDelay) {
      currentFrame = (currentFrame + 1) % numFrames;
      frameCounter = 0;
    }
  } else {
    currentFrame = 0;
  }

  let catTargetHeight = currentBgRenderH * 0.14;
  let currentSprite = frames[currentFrame];

  push();
  translate(catX, catY);
  if (isMovingLeft) {
    scale(-1, 1);
  }
  if (currentSprite && currentSprite.width > 0) {
    let imgH = catTargetHeight;
    let imgW = (currentSprite.width / currentSprite.height) * imgH;
    image(currentSprite, 0, 0, imgW, imgH);
  }
  pop();

  drawMousePrey(mouseX, mouseY, isMovingLeft, catTargetHeight);

  // Button to go to dinner
  let btnX = width / 2;
  let btnY = height * 0.9;
  rectMode(CENTER);

  let isHovered = dist(mouseX, mouseY, btnX, btnY) < 100;
  cursor(isHovered ? HAND : ARROW);

  fill(245, 95, 80);
  stroke(255);
  strokeWeight(2.5);
  rect(btnX, btnY, 210, 46, 23);

  fill(255);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);
  textStyle(BOLD);
  text("Ready for Dinner ➔", btnX, btnY);
}

// --------------------------------------------------
// 3. EATING SCENE
// --------------------------------------------------
function drawEatingScene() {
  renderBgImage(bgImg);

  let isHoveringBowl = dist(mouseX, mouseY, bowlX, bowlY) < bowlRadius + 20;
  cursor(isHoveringBowl && eatSubState === "idle" ? HAND : ARROW);

  let catTargetHeight = currentBgRenderH * 0.16;
  let targetWalkX = bowlX - 140;
  let targetWalkY = bowlY - 164;

  let prevX = catX;

  if (eatSubState === "walking_to_bowl") {
    catX = lerp(catX, targetWalkX, 0.04);
    catY = lerp(catY, targetWalkY, 0.04);
    isMovingLeft = false;

    if (dist(catX, catY, targetWalkX, targetWalkY) < 16) {
      catX = targetWalkX;
      catY = targetWalkY;
      currentFrame = 0;
      eatSubState = "eating";
      eatStartTime = millis();
    }
  } else if (eatSubState === "eating") {
    catX = targetWalkX;
    catY = targetWalkY;

    if (millis() - eatStartTime >= EAT_DURATION) {
      eatSubState = "done";
    }
  }

  let speed = dist(prevX, 0, catX, 0);

  if (eatSubState === "walking_to_bowl" && speed > 0.4) {
    frameCounter++;
    if (frameCounter >= frameDelay) {
      currentFrame = (currentFrame + 1) % numFrames;
      frameCounter = 0;
    }
  } else {
    currentFrame = 0;
  }

  // STEP A: Render Zoi
  push();
  if (eatSubState === "eating") {
    let munchY = sin(frameCount * 0.35) * 2.5;

    if (croppedEatImg && croppedEatImg.width > 0) {
      let imgH = catTargetHeight * 1.05;
      let imgW = (croppedEatImg.width / croppedEatImg.height) * imgH;
      translate(catX, catY + munchY);
      image(croppedEatImg, 0, 0, imgW, imgH);
    } else {
      let fallbackSprite = frames[2] || frames[0];
      if (fallbackSprite && fallbackSprite.width > 0) {
        let imgH = catTargetHeight * 0.95;
        let imgW = (fallbackSprite.width / fallbackSprite.height) * imgH;
        translate(catX, catY + munchY);
        image(fallbackSprite, 0, 0, imgW, imgH);
      }
    }
  } else {
    translate(catX, catY);
    if (isMovingLeft) {
      scale(-1, 1);
    }

    let currentSprite = frames[currentFrame];
    if (currentSprite && currentSprite.width > 0) {
      let imgH = catTargetHeight * 0.85;
      let imgW = (currentSprite.width / currentSprite.height) * imgH;
      image(currentSprite, 0, 0, imgW, imgH);
    }
  }
  pop();

  // STEP B: Render Bowl
  draw3DBowl(bowlX, bowlY);

  // STEP C: UI overlays
  if (eatSubState === "eating") {
    drawEatingEffects(bowlX, bowlY);
  } else if (eatSubState === "idle") {
    drawBowlArrowUI(bowlX, bowlY);
  } else if (eatSubState === "done") {
    drawProceedToKissUI();
  }
}

// --------------------------------------------------
// 4. SITTING PHOTO (IMG_0526.jpg)
// --------------------------------------------------
function drawKissReadyScene() {
  background(20);

  let box = fitImageToScreen(imgSitting, 0.88);
  image(imgSitting, width / 2, height / 2, box.w, box.h);

  let btnX = width / 2;
  let btnY = height / 2 + box.h * 0.36;
  let pulse = sin(frameCount * 0.08) * 4;
  let btnSize = 62 + pulse;

  let isHovered = dist(mouseX, mouseY, btnX, btnY) < 38;
  cursor(isHovered ? HAND : ARROW);

  noStroke();
  fill(255, 60, 110, 130);
  ellipse(btnX, btnY, btnSize + 14, btnSize + 14);

  fill(255, 80, 120);
  ellipse(btnX, btnY, btnSize, btnSize);

  drawLips(btnX, btnY, 28);
}

// --------------------------------------------------
// 5. MEMORY PHOTOS (IMG_0527.jpg & IMG_0528.jpg - Kissing Scene)
// --------------------------------------------------
function drawPhotoScene(img) {
  background(20);

  let box = fitImageToScreen(img, 0.88);
  image(img, width / 2, height / 2, box.w, box.h);

  // Clickable Paw Logo Button to go next
  let btnX = width / 2;
  let btnY = height / 2 + box.h * 0.38;
  let isHovered = dist(mouseX, mouseY, btnX, btnY) < 40;
  cursor(isHovered ? HAND : ARROW);

  drawPawButton(btnX, btnY, 64, isHovered);
}

// --------------------------------------------------
// 6. ZOE'S LAST DAY INTRO PAGE
// --------------------------------------------------
function drawLastDayIntroScene() {
  background(12, 10, 12);

  let cx = width / 2;
  let textY = height * 0.44;
  let btnY = height * 0.62;

  let isHovered = dist(mouseX, mouseY, cx, btnY) < 42;
  cursor(isHovered ? HAND : ARROW);

  // Main tribute text
  push();
  textAlign(CENTER, CENTER);
  textFont("serif");
  textStyle(ITALIC);
  let fontSize = constrain(width * 0.055, 26, 52);
  textSize(fontSize);

  fill(255, 245, 245);
  noStroke();
  text("Zoe's last day of her life", cx, textY);
  pop();

  // Clickable Paw Logo Button to go to the last page
  drawPawButton(cx, btnY, 70, isHovered);
}

// --------------------------------------------------
// 7. FINAL PHOTO SCENE (IMG_0529.jpg - Zoe's Last Day)
// --------------------------------------------------
function drawFinalPhotoScene() {
  background(20);
  cursor(HAND);

  let box = fitImageToScreen(imgFinalPhoto, 0.88);
  image(imgFinalPhoto, width / 2, height / 2, box.w, box.h);

  // Tribute text overlay
  push();
  let textY = height / 2 + box.h * 0.38;
  let fontSize = constrain(box.w * 0.055, 22, 46);

  textAlign(CENTER, CENTER);
  textFont("serif");
  textStyle(ITALIC);
  textSize(fontSize);

  // Soft dark backdrop bar for readability
  noStroke();
  fill(0, 0, 0, 110);
  rectMode(CENTER);
  rect(width / 2, textY, box.w, fontSize * 1.9);

  // Subtle drop shadow
  fill(0, 0, 0, 180);
  text("We'll miss you forever", width / 2 + 2, textY + 2);

  // Main text
  fill(255, 250, 245);
  text("We'll miss you forever", width / 2, textY);
  pop();
}

// ========================================================
// HELPERS & PROCEDURAL DRAWINGS
// ========================================================
function drawPawButton(x, y, baseSize, isHovered) {
  push();
  translate(x, y);

  let pulse = sin(frameCount * 0.08) * 3.5;
  let size = baseSize + pulse + (isHovered ? 5 : 0);

  // Outer soft glow
  noStroke();
  fill(255, 190, 200, isHovered ? 130 : 75);
  ellipse(0, 0, size + 16, size + 16);

  // Button circle background
  fill(isHovered ? color(255, 110, 140) : color(235, 85, 115));
  stroke(255, 240, 245, 220);
  strokeWeight(2);
  ellipse(0, 0, size, size);

  // Vector Paw Logo inside the button
  noStroke();
  fill(255, 250, 252);
  let s = size * 0.012; // Scale factor for paw shapes

  // Main bottom pad
  ellipse(0, 8 * s, 22 * s, 17 * s);

  // 4 Toe beans
  push();
  translate(-13 * s, -4 * s);
  rotate(-0.35);
  ellipse(0, 0, 8 * s, 11 * s);
  pop();

  push();
  translate(-5 * s, -12 * s);
  rotate(-0.12);
  ellipse(0, 0, 8.5 * s, 12 * s);
  pop();

  push();
  translate(5 * s, -12 * s);
  rotate(0.12);
  ellipse(0, 0, 8.5 * s, 12 * s);
  pop();

  push();
  translate(13 * s, -4 * s);
  rotate(0.35);
  ellipse(0, 0, 8 * s, 11 * s);
  pop();

  pop();
}

function fitImageToScreen(img, scaleFactor = 0.88) {
  if (!img || img.width === 0) {
    return { w: width * scaleFactor, h: height * scaleFactor };
  }

  let maxW = width * scaleFactor;
  let maxH = height * scaleFactor;
  let scale = min(maxW / img.width, maxH / img.height);

  return {
    w: img.width * scale,
    h: img.height * scale,
  };
}

function renderBgImage(img) {
  if (img && img.width > 0) {
    let imgAspect = img.width / img.height;
    let screenAspect = width / height;
    let renderW, renderH;

    if (screenAspect > imgAspect) {
      renderW = width;
      renderH = width / imgAspect;
    } else {
      renderH = height;
      renderW = height * imgAspect;
    }
    currentBgRenderH = renderH;
    image(img, width / 2, height / 2, renderW, renderH);
  } else {
    background(240, 235, 225);
    currentBgRenderH = height;
  }
}

function drawMousePrey(x, y, facingLeft, catHeight = 60) {
  push();
  translate(x, y);

  let mouseScale = (catHeight / 55) * 1.0;
  scale(mouseScale);
  if (facingLeft) scale(-1, 1);

  let jitterY = sin(frameCount * 0.4) * 2;
  translate(0, jitterY);

  noFill();
  stroke(240, 160, 170);
  strokeWeight(2.5);
  let tailWag = sin(frameCount * 0.5) * 6;
  bezier(18, 2, 26, -4, 30, 8 + tailWag, 40, 2 + tailWag);

  noStroke();
  fill(130, 120, 115);
  ellipse(0, 0, 36, 20);
  ellipse(-12, 1, 20, 15);

  fill(240, 160, 170);
  circle(-21, 1, 4.5);

  fill(20);
  circle(-13, -2, 3);

  fill(240, 160, 170);
  stroke(110, 100, 95);
  strokeWeight(1);
  ellipse(-6, -7, 9, 11);

  stroke(255);
  strokeWeight(1.1);
  line(-10, 1, -2, 1);
  line(-10, 3, -3, 6);
  pop();
}

function draw3DBowl(x, y) {
  push();
  translate(x, y);

  // Floor Shadows
  noStroke();
  fill(25, 15, 10, 40);
  ellipse(4, 24, 120, 38);
  fill(15, 10, 5, 70);
  ellipse(0, 16, 92, 26);

  // Outer Ceramic Wall
  for (let i = 18; i >= 0; i--) {
    let p = i / 18;
    fill(lerp(140, 225, 1 - p), lerp(40, 75, 1 - p), lerp(35, 65, 1 - p));
    ellipse(0, i, 94 - p * 14, 40 - p * 8);
  }

  // Rim
  stroke(160, 45, 35);
  strokeWeight(2.5);
  fill(240, 95, 80);
  ellipse(0, 0, 94, 42);

  // Cavity
  noStroke();
  fill(85, 20, 15);
  ellipse(0, -5, 88, 38);
  fill(75, 42, 20);
  ellipse(0, -8, 82, 32);

  // Kibble pieces
  let kibbles = [
    { x: -24, y: -4, r: 8.5 },
    { x: -15, y: 2, r: 9.5 },
    { x: -9, y: -6, r: 10.0 },
    { x: 3, y: 1, r: 9.0 },
    { x: 14, y: -5, r: 9.5 },
    { x: 22, y: 0, r: 8.5 },
    { x: -2, y: -8, r: 10.0 },
    { x: -20, y: -8, r: 8.0 },
    { x: 18, y: -8, r: 8.5 },
    { x: 0, y: -2, r: 10.5 },
  ];

  for (let k of kibbles) {
    fill(35, 18, 8, 180);
    ellipse(k.x + 1, k.y + 2, k.r * 1.4, k.r * 0.9);
    fill(135, 75, 35);
    ellipse(k.x, k.y, k.r * 1.3, k.r * 0.9);
    fill(185, 120, 65);
    ellipse(k.x - 1, k.y - 1, k.r * 0.7, k.r * 0.5);
  }

  pop();
}

function drawBowlArrowUI(x, y) {
  push();
  translate(x, y);

  let bounce = sin(frameCount * 0.12) * 6;
  let arrowY = -55 + bounce;

  fill(0, 0, 0, 70);
  noStroke();
  ellipse(2, arrowY + 22, 18, 6);

  fill(255, 215, 0);
  stroke(50, 40, 10);
  strokeWeight(2);
  beginShape();
  vertex(0, arrowY + 16);
  vertex(-11, arrowY + 2);
  vertex(-5, arrowY + 2);
  vertex(-5, arrowY - 14);
  vertex(5, arrowY - 14);
  vertex(5, arrowY + 2);
  vertex(11, arrowY + 2);
  endShape(CLOSE);

  fill(255);
  stroke(25, 20, 15);
  strokeWeight(3.5);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(13);
  text("CLICK TO FEED", 0, arrowY - 26);
  pop();
}

function drawEatingEffects(x, y) {
  push();
  textAlign(CENTER, CENTER);

  let heartOffset = (frameCount * 2.2) % 65;
  let heartAlpha = map(heartOffset, 0, 65, 255, 0);
  textSize(24);
  noStroke();
  fill(255, 75, 115, heartAlpha);
  text("❤️", x - 25, y - 45 - heartOffset);
  pop();
}

function drawProceedToKissUI() {
  let cx = width / 2;
  let cy = height * 0.88;
  rectMode(CENTER);

  fill(255, 60, 110);
  stroke(255);
  strokeWeight(2.5);
  rect(cx, cy, 220, 48, 24);

  fill(255);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(16);
  textStyle(BOLD);
  text("Zoe's Kiss ➔", cx, cy);
}

function drawLips(x, y, s) {
  push();
  translate(x, y);
  fill(255);
  noStroke();

  beginShape();
  vertex(-s * 0.5, 0);
  bezierVertex(-s * 0.25, -s * 0.35, -s * 0.05, -s * 0.3, 0, -s * 0.1);
  bezierVertex(s * 0.05, -s * 0.3, s * 0.25, -s * 0.35, s * 0.5, 0);
  bezierVertex(s * 0.2, 0, -s * 0.2, 0, -s * 0.5, 0);
  endShape(CLOSE);

  beginShape();
  vertex(-s * 0.5, 0);
  bezierVertex(-s * 0.25, s * 0.38, s * 0.25, s * 0.38, s * 0.5, 0);
  bezierVertex(s * 0.2, s * 0.08, -s * 0.2, s * 0.08, -s * 0.5, 0);
  endShape(CLOSE);
  pop();
}

// --------------------------------------------------
// INPUT & SOUND TRIGGER
// --------------------------------------------------
function playMeow() {
  if (
    meowSound &&
    typeof meowSound.isLoaded === "function" &&
    meowSound.isLoaded()
  ) {
    try {
      meowSound.play();
    } catch (e) {
      console.log(e);
    }
  }
}

function mousePressed() {
  if (typeof userStartAudio === "function") {
    userStartAudio();
  }

  if (appState === "intro") {
    let cx = width / 2;
    let cy = height * 0.46;
    let ringRadius = min(width, height) * 0.24;

    if (dist(mouseX, mouseY, cx, cy) < ringRadius * 0.95) {
      appState = "play";
      playMeow();
    }
  } else if (appState === "play") {
    if (dist(mouseX, mouseY, width / 2, height * 0.9) < 100) {
      catX = width * 0.22;
      catY = height * 0.68;
      eatSubState = "idle";
      appState = "eating";
    } else {
      playMeow();
    }
  } else if (appState === "eating") {
    if (eatSubState === "idle") {
      let d = dist(mouseX, mouseY, bowlX, bowlY);
      if (d < bowlRadius + 25) {
        eatSubState = "walking_to_bowl";
      }
    } else if (eatSubState === "done") {
      if (dist(mouseX, mouseY, width / 2, height * 0.88) < 110) {
        appState = "kiss_ready";
      }
    }
  } else if (appState === "kiss_ready") {
    let box = fitImageToScreen(imgSitting, 0.88);
    let btnX = width / 2;
    let btnY = height / 2 + box.h * 0.36;
    if (dist(mouseX, mouseY, btnX, btnY) < 38) {
      appState = "photo_1";
    }
  } else if (appState === "photo_1") {
    let box = fitImageToScreen(imgPhoto1, 0.88);
    let btnX = width / 2;
    let btnY = height / 2 + box.h * 0.38;
    if (dist(mouseX, mouseY, btnX, btnY) < 40) {
      appState = "last_day_intro";
    }
  } else if (appState === "last_day_intro") {
    let cx = width / 2;
    let btnY = height * 0.62;
    if (dist(mouseX, mouseY, cx, btnY) < 42) {
      appState = "photo_2";
    }
  } else if (appState === "photo_2") {
    let box = fitImageToScreen(imgPhoto2, 0.88);
    let btnX = width / 2;
    let btnY = height / 2 + box.h * 0.38;
    if (dist(mouseX, mouseY, btnX, btnY) < 40) {
      appState = "photo_final";
    }
  } else if (appState === "photo_final") {
    // Clicking the final photo loops back to the intro
    appState = "intro";
    eatSubState = "idle";
  }
}
