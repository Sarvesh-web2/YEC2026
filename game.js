// --- Global Elements ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gameWrapper = document.getElementById('gameWrapper');
const startOverlay = document.getElementById('startOverlay');
const speedDisplay = document.getElementById('speedDisplay');
const progressBar = document.getElementById('progressBar');
const gameContainer = document.getElementById('gameContainer');
const revealSection = document.getElementById('revealSection');
const successSound = document.getElementById('successSound');

// Loading screen elements
const loadingOverlay = document.getElementById('loadingOverlay');
const loadingProgress = document.getElementById('loadingProgress');
const decryptText = document.getElementById('decryptText');

// Scratch & Confetti elements
const scratchCanvas = document.getElementById('scratchCanvas');
const sctx = scratchCanvas.getContext('2d', { willReadFrequently: true });
const confettiCanvas = document.getElementById('confettiCanvas');
const cctx = confettiCanvas.getContext('2d');
const hiddenTicketContent = document.getElementById('hiddenTicketContent');

// --- Game Variables ---
let isAccelerating = false;
let gameActive = true;
let speed = 0;
const maxSpeed = 320; // Increased max speed
let distance = 0;
const maxDistance = 30000; // Doubled distance
let finishLineY = -300;
let laneLinesOffset = 0;
let lastTime = 0;
let speedStreaks = [];

const car = { w: 40, h: 70, x: 0, y: 0, color: '#00ff9d', glow: 'rgba(0,255,157,0.8)' };

// --- Setup Loading Sequence ---
document.addEventListener('DOMContentLoaded', () => {
    const targetText = "YEC SYSTEM INITIALIZING...";
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*()_+";
    let iterations = 0;

    // Simulate loading percentage
    let perc = 0;
    const loadInt = setInterval(() => {
        perc += Math.random() * 5;
        if (perc > 100) perc = 100;
        loadingProgress.style.width = `${perc}%`;

        // Decrypt text effect
        decryptText.innerText = targetText.split("").map((letter, index) => {
            if (index < iterations) return targetText[index];
            return chars[Math.floor(Math.random() * chars.length)];
        }).join("");

        if (iterations >= targetText.length && perc >= 100) {
            clearInterval(loadInt);
            setTimeout(() => {
                loadingOverlay.style.opacity = '0';
                setTimeout(() => loadingOverlay.remove(), 1000);
            }, 500);
        }
        iterations += 1 / 3; // Speed of decipher
    }, 50);
});

// --- Window & Layout Resizing ---
function resizeCanvas() {
    const rect = gameWrapper.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    car.x = canvas.width / 2;
    car.y = canvas.height - car.h - 50;

    if (!lastTime) draw(0);

    // Resize Confetti canvas
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
}

window.addEventListener('resize', resizeCanvas);
setTimeout(resizeCanvas, 100);

// --- Game Events ---
function startAccelerating(e) {
    if (!gameActive) return;
    if (e.type === 'touchstart') e.preventDefault();
    isAccelerating = true;
    startOverlay.style.opacity = '0';

    if (!lastTime) {
        lastTime = performance.now();
        requestAnimationFrame(gameLoop);
    }
}

function stopAccelerating(e) {
    if (!gameActive) return;
    isAccelerating = false;
    startOverlay.style.opacity = '1';
}

gameWrapper.addEventListener('mousedown', startAccelerating);
gameWrapper.addEventListener('mouseup', stopAccelerating);
gameWrapper.addEventListener('mouseleave', stopAccelerating);
gameWrapper.addEventListener('touchstart', startAccelerating, { passive: false });
gameWrapper.addEventListener('touchend', stopAccelerating, { passive: false });

// --- Core Game Loop ---
function gameLoop(timestamp) {
    if (!gameActive) return;
    const dt = timestamp - lastTime;
    lastTime = timestamp;

    update(dt);
    draw(timestamp);

    if (gameActive) {
        requestAnimationFrame(gameLoop);
    }
}

function update(dt) {
    if (isAccelerating) {
        speed += (maxSpeed - speed) * 0.03;
    } else {
        speed *= 0.92;
    }
    if (speed < 0.1) speed = 0;

    speedDisplay.innerText = `${Math.floor(speed)} KM/H`;

    const currentFrameDistance = speed * (dt / 16.6) * 1.5;
    distance += currentFrameDistance;

    const progress = Math.min((distance / maxDistance) * 100, 100);
    progressBar.style.width = `${progress}%`;

    laneLinesOffset += currentFrameDistance;
    if (laneLinesOffset > 100) laneLinesOffset %= 100;

    // Generate speed streaks if fast
    if (speed > maxSpeed * 0.7 && Math.random() > 0.5) {
        speedStreaks.push({
            x: Math.random() < 0.5 ? Math.random() * (canvas.width / 4) : canvas.width - Math.random() * (canvas.width / 4),
            y: -100,
            len: 50 + Math.random() * 150,
            spd: speed * 0.3 + Math.random() * 20
        });
    }

    // Update streaks
    for (let i = speedStreaks.length - 1; i >= 0; i--) {
        speedStreaks[i].y += speedStreaks[i].spd;
        if (speedStreaks[i].y > canvas.height) speedStreaks.splice(i, 1);
    }

    if (distance > maxDistance && finishLineY < canvas.height) {
        finishLineY += currentFrameDistance;
        if (finishLineY > car.y) triggerWinCondition();
    }
}

function drawCar(ctx, timestamp) {
    ctx.save();
    ctx.translate(car.x, car.y);

    // Pixel art scale factor
    const px = 4; // Size of each "pixel"

    // Thrusters (Flickering yellow flames)
    if (speed > 20) {
        const pulse = Math.floor((timestamp * 0.05) % 4); // Discrete steps for 8-bit feel
        const exhaustLen = Math.floor((speed / maxSpeed) * 6) + pulse;

        ctx.fillStyle = '#ffaa00'; // Orange/Yellow flame
        ctx.shadowBlur = speed > 100 ? 15 : 5;
        ctx.shadowColor = '#ff5500';

        // Thruster pixel blocks
        for (let i = 0; i < exhaustLen; i++) {
            // Left flame
            ctx.fillRect(-12, (car.h / 2 - 10) + (i * px), px * 2, px);
            // Right flame
            ctx.fillRect(12 - px * 2, (car.h / 2 - 10) + (i * px), px * 2, px);
        }

        // Inner white-hot flame core
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 0;
        for (let i = 0; i < exhaustLen - 1; i++) {
            ctx.fillRect(-10, (car.h / 2 - 10) + (i * px), px, px);
            ctx.fillRect(10 - px, (car.h / 2 - 10) + (i * px), px, px);
        }
    }

    // Car Shadow/Glow
    ctx.shadowBlur = speed > 100 ? 30 : 15;
    ctx.shadowColor = 'rgba(255, 204, 0, 0.6)'; // Yellow glow

    // 8-bit Pixel Car (Yellow Cyber-Car map)
    const carColor = '#ffd700'; // Bright Yellow
    const darkAccent = '#b8860b'; // Darker Gold
    const glassColor = '#00f0ff'; // Cyan glass
    const shadowClass = '#111'; // Black tires/vents
    const detail = '#fff'; // Highlights

    // A stylized 11x9 matrix
    const pixelMap = [
        [0, 0, 1, 1, 1, 1, 1, 0, 0],
        [0, 1, detail, 1, 1, 1, 2, 1, 0],
        [0, 2, 3, 3, 3, 3, 3, 2, 0],
        [4, 2, 3, 3, 3, 3, 3, 2, 4],
        [4, 1, 1, 1, 1, 1, 1, 1, 4],
        [0, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 1, 2, 2, 2, 2, 2, 1, 0],
        [0, 2, 1, 1, 1, 1, 1, 2, 0],
        [4, 2, detail, 1, 1, 1, 1, 2, 4],
        [4, 2, 1, 1, 1, 1, 1, 2, 4],
        [0, 0, 4, 1, 2, 1, 4, 0, 0]
    ];

    const w = pixelMap[0].length * px;
    const h = pixelMap.length * px;
    ctx.translate(-w / 2, -h / 2); // Center pixel draw

    for (let row = 0; row < pixelMap.length; row++) {
        for (let col = 0; col < pixelMap[row].length; col++) {
            const val = pixelMap[row][col];
            if (val === 1) ctx.fillStyle = carColor;
            else if (val === 2) ctx.fillStyle = darkAccent;
            else if (val === 3) ctx.fillStyle = glassColor;
            else if (val === 4) ctx.fillStyle = shadowClass;
            else if (val === detail) ctx.fillStyle = detail;
            else continue;

            ctx.fillRect(col * px, row * px, px, px);
        }
    }

    ctx.restore();
}

function draw(timestamp) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = 'rgba(15, 23, 32, 0.8)'; // Semi transparent surface darker
    ctx.fillRect(canvas.width / 4, 0, canvas.width / 2, canvas.height);

    ctx.strokeStyle = 'rgba(0, 255, 157, 0.4)';
    ctx.lineWidth = 4;
    ctx.setLineDash([40, 60]);
    ctx.lineDashOffset = -laneLinesOffset;

    const centerLineX = canvas.width / 2;
    ctx.beginPath();
    ctx.moveTo(centerLineX - canvas.width / 8, 0);
    ctx.lineTo(centerLineX - canvas.width / 8, canvas.height);
    ctx.moveTo(centerLineX + canvas.width / 8, 0);
    ctx.lineTo(centerLineX + canvas.width / 8, canvas.height);
    ctx.stroke();

    // Draw streaks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'white';
    speedStreaks.forEach(s => {
        ctx.fillRect(s.x, s.y, 2, s.len);
    });
    ctx.shadowBlur = 0;

    // Draw finish line
    if (finishLineY > 0) {
        const finishLineThickness = 30;
        const totalRects = 16;
        const rectW = (canvas.width / 2) / totalRects;

        for (let i = 0; i < totalRects; i++) {
            ctx.fillStyle = (i % 2 === 0) ? '#fff' : '#000';
            ctx.fillRect(canvas.width / 4 + (i * rectW), finishLineY, rectW, finishLineThickness);
        }
    }

    drawCar(ctx, timestamp);
}

// --- WIN PHASE: Scratch Card & Reveal ---
function triggerWinCondition() {
    gameActive = false;
    if (successSound) {
        successSound.volume = 0.6;
        successSound.play().catch(e => console.log(e));
    }

    startOverlay.style.opacity = '0';
    gameContainer.style.opacity = '0';

    setTimeout(() => {
        gameContainer.classList.add('hidden');
        revealSection.classList.remove('hidden');
        void revealSection.offsetWidth;
        revealSection.style.opacity = '1';

        setupScratchCard();
    }, 1000);
}

// Scratch Setup
let isScratching = false;
let scratchedPixels = 0;
let totalPixels = 0;
let scratchEnabled = true;

function setupScratchCard() {
    // Fill the canvas with a cyber-like texture or solid mask
    const rect = scratchCanvas.parentElement.getBoundingClientRect();
    scratchCanvas.width = rect.width;
    scratchCanvas.height = rect.height;

    // Custom abstract gradient overlay for scratch card
    const grad = sctx.createLinearGradient(0, 0, scratchCanvas.width, scratchCanvas.height);
    grad.addColorStop(0, '#0f1720');
    grad.addColorStop(0.5, '#4b1d52');
    grad.addColorStop(1, '#050a0f');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, scratchCanvas.width, scratchCanvas.height);

    // Add text "SCRATCH TO DECRYPT" on top
    sctx.fillStyle = '#00ff9d';
    sctx.font = 'bold 24px monospace';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('SCRATCH TO DECRYPT', scratchCanvas.width / 2, scratchCanvas.height / 2);

    totalPixels = scratchCanvas.width * scratchCanvas.height;

    scratchCanvas.addEventListener('pointerdown', startScratch);
    scratchCanvas.addEventListener('pointermove', doScratch);
    window.addEventListener('pointerup', stopScratch);
}

function startScratch(e) {
    if (!scratchEnabled) return;
    isScratching = true;
    doScratch(e);
}

function stopScratch() {
    isScratching = false;
}

function doScratch(e) {
    if (!isScratching || !scratchEnabled) return;
    const rect = scratchCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    sctx.globalCompositeOperation = 'destination-out';
    sctx.beginPath();
    sctx.arc(x, y, 35, 0, Math.PI * 2);
    sctx.fill();

    checkScratchProgress();
}

// Calculate scratched percentage roughly
function checkScratchProgress() {
    // A quick lightweight approximation: check randomly sampled pixels or bounding box instead of 
    // full getImageData every frame to prevent lag. Let's sample 100 random spots.
    let transparentCount = 0;
    const imageData = sctx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height).data;

    // Evaluate alpha channel at reduced scale
    for (let i = 3; i < imageData.length; i += 40) { // Check every 10th pixel roughly
        if (imageData[i] === 0) transparentCount++;
    }

    const percent = transparentCount / (imageData.length / 40);

    if (percent > 0.8 && scratchEnabled) {
        scratchEnabled = false;
        // Fade out scratch canvas
        scratchCanvas.style.transition = 'opacity 1s';
        scratchCanvas.style.opacity = '0';

        // Reveal text & trigger confetti
        hiddenTicketContent.style.opacity = '1';

        // UNLOCK SCROLLING
        const mainWrapper = document.querySelector('.relative.flex.min-h-screen');
        if (mainWrapper) mainWrapper.classList.remove('overflow-hidden');

        // REVEAL HUGE TEXT & FOOTER FOR SCROLLING
        const hugeTextBox = document.getElementById('hugeTextBox');
        const groupChatFooter = document.getElementById('groupChatFooter');
        if (hugeTextBox) hugeTextBox.classList.remove('hidden');
        if (groupChatFooter) groupChatFooter.classList.remove('hidden');

        setTimeout(() => {
            triggerConfetti();
            setupScrollObserver(hugeTextBox, groupChatFooter);
        }, 300);
    }
}

// --- Scroll Reveal Logic ---
function setupScrollObserver(textBox, footer) {
    if (!textBox || !footer) return;

    // Set a very loose threshold so it triggers easily while scrolling down
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.remove('opacity-0', 'translate-y-24', 'translate-y-12');
                entry.target.classList.add('opacity-100', 'translate-y-0');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    observer.observe(textBox);
    observer.observe(footer);
}

// --- Confetti Particle System ---
const particles = [];
let confettiActive = false;

function triggerConfetti() {
    confettiCanvas.style.opacity = '1';
    confettiActive = true;

    for (let i = 0; i < 150; i++) {
        particles.push({
            x: Math.random() * confettiCanvas.width,
            y: Math.random() * confettiCanvas.height - confettiCanvas.height,
            w: 8 + Math.random() * 8,
            h: 8 + Math.random() * 12,
            color: Math.random() > 0.5 ? '#00ff9d' : (Math.random() > 0.5 ? '#00f0ff' : '#ff00ba'),
            vx: (Math.random() - 0.5) * 5,
            vy: 2 + Math.random() * 5,
            rot: Math.random() * Math.PI,
            rotSpeed: (Math.random() - 0.5) * 0.2
        });
    }
    requestAnimationFrame(confettiLoop);
}

function confettiLoop() {
    if (!confettiActive) return;
    cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.rotSpeed;

        cctx.save();
        cctx.translate(p.x, p.y);
        cctx.rotate(p.rot);
        cctx.fillStyle = p.color;
        cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cctx.restore();

        // reuse particles once they hit bottom
        if (p.y > confettiCanvas.height + 20) {
            p.y = -20;
            p.x = Math.random() * confettiCanvas.width;
        }
    });

    requestAnimationFrame(confettiLoop);
}
