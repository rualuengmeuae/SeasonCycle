// season_logic.js (V4 - The "Masterpiece" Edition)

document.addEventListener('DOMContentLoaded', () => {
    // --- Canvas & Context Setup ---
    const canvas = document.getElementById('background-canvas');
    if (!canvas) {
        console.error('Canvas element not found!');
        return;
    }
    const ctx = canvas.getContext('2d');

    // --- State Management ---
    let particles = [], birds = [], clouds = [], stars = [];
    let shootingStar = null;
    let accumulatedSnow = []; // For snow accumulation effect
    let seasonIndex = 0;
    let previousSeasonIndex = 3;
    let transitionStartTime = 0;
    let animationFrameId;
    let treeGrowth = 0; // Grows from 0 to 1 over the full year cycle

    // --- Configuration (The Artist's Palette) ---
    const SEASON_DURATION = 20000;
    const TRANSITION_DURATION = 5000;
    const PARTICLE_COUNT = 70;
    const CLOUD_COUNT = 5;
    const STAR_COUNT = 150;
    const MAX_ACCUMULATED_SNOW = 400;


    const seasons = [
        { name: 'spring', gradient: ['#a1c4fd', '#c2e9fb'], scenery: { sun: '#ffd700', ground: '#78c2ad', mountain1: '#a2b9d1', mountain2: '#839bb2', mountain3: '#c1d3e6', tree: '#6b4f35', foliage: '#ffc0cb' }, particleType: 'petal' },
        { name: 'summer', gradient: ['#76b2fe', '#89f7fe'], scenery: { sun: '#ffec8b', ground: '#56ab2f', mountain1: '#8fb996', mountain2: '#6a994e', mountain3: '#b3d6b8', tree: '#6b4f35', foliage: '#388e3c' }, particleType: 'firefly' },
        { name: 'autumn', gradient: ['#ffc3a0', '#ffafbd'], scenery: { sun: '#ffb347', ground: '#d2a679', mountain1: '#c8a2c8', mountain2: '#a283a2', mountain3: '#e6d1e6', tree: '#6b4f35', foliage: '#e67e22' }, particleType: 'leaf' },
        { name: 'winter', gradient: ['#485461', '#28313b'], scenery: { sun: '#f5f5f5', ground: '#e0e0e0', mountain1: '#b0c4de', mountain2: '#778899', mountain3: '#cad8e9', tree: '#6b4f35', foliage: '#ffffff' }, particleType: 'snow' }
    ];

    // --- Utility Functions (The Magic Behind the Curtain) ---
    const hexToRgb = (hex) => { let r=0,g=0,b=0; if(hex.length===4){r="0x"+hex[1]+hex[1];g="0x"+hex[2]+hex[2];b="0x"+hex[3]+hex[3];}else if(hex.length===7){r="0x"+hex[1]+hex[2];g="0x"+hex[3]+hex[4];b="0x"+hex[5]+hex[6];} return [+r,+g,+b]; };
    const lerpColor = (startHex, endHex, amount) => { const s=hexToRgb(startHex), e=hexToRgb(endHex); const r=Math.round(s[0]+(e[0]-s[0])*amount), g=Math.round(s[1]+(e[1]-s[1])*amount), b=Math.round(s[2]+(e[2]-s[2])*amount); return `rgb(${r},${g},${b})`; };
    const lerp = (start, end, amount) => start + (end - start) * amount;
    const easeInOutQuad = t => t < .5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

    // --- Classes (The Actors on Stage) ---
     class Particle {
        constructor() { this.reset(); this.vy = Math.random() * 1.5 + 1; }
        reset() { this.x = Math.random() * canvas.width; this.y = Math.random() * -canvas.height; this.vx = Math.random() * 2 - 1; this.size = Math.random() * 4 + 2; this.angle = Math.random() * Math.PI * 2; this.spin = (Math.random() - 0.5) * 0.02; this.opacity = Math.random() * 0.5 + 0.3; }
        update() { this.x += this.vx; this.y += this.vy; this.angle += this.spin; if (this.y > canvas.height + this.size) this.reset(); }
        draw(particleType, color) {
            ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.angle); ctx.beginPath(); ctx.fillStyle = color; ctx.strokeStyle = color;
            switch (particleType) {
                case 'petal': ctx.moveTo(0, 0); ctx.bezierCurveTo(this.size, this.size, this.size * 2, -this.size, 0, 0); ctx.fill(); break;
                // Enhanced firefly with blinking
                case 'firefly': ctx.shadowBlur = 10; ctx.shadowColor = 'yellow'; ctx.globalAlpha *= Math.sin(Date.now() * 0.01 + this.x) * 0.5 + 0.5; ctx.arc(0, 0, this.size * 0.5, 0, Math.PI * 2); ctx.fill(); break;
                case 'leaf': ctx.moveTo(0, 0); ctx.bezierCurveTo(this.size/2,-this.size,this.size*2,0,0,this.size); ctx.bezierCurveTo(-this.size*2,0,-this.size/2,-this.size,0,0); ctx.fill(); break;
                case 'snow': ctx.lineWidth = 1.5; for(let i=0;i<6;i++){const a=(i/6)*Math.PI*2;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*this.size,Math.sin(a)*this.size);} ctx.stroke(); break;
            }
            ctx.restore();
        }
    }
    class Bird {
        constructor() { this.reset(); }
        reset() { this.x = -20; this.y = Math.random() * canvas.height * 0.4 + canvas.height * 0.1; this.speed = Math.random() * 2 + 1; this.wingPhase = Math.random() * Math.PI * 2; }
        update() { this.x += this.speed; this.wingPhase += 0.3; if (this.x > canvas.width + 20) this.reset(); }
        draw(color) { ctx.save(); ctx.translate(this.x, this.y); ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath(); const wingY = Math.sin(this.wingPhase) * 5; ctx.moveTo(-10, wingY); ctx.quadraticCurveTo(0, 0, 10, wingY); ctx.stroke(); ctx.restore(); }
    }
    class Cloud {
        constructor() { this.reset(); }
        reset() { this.x = Math.random() * canvas.width; this.y = Math.random() * canvas.height * 0.2; this.size = Math.random() * 50 + 40; this.speed = Math.random() * 0.2 + 0.1; this.opacity = Math.random() * 0.3 + 0.4; }
        update() { this.x += this.speed; if (this.x > canvas.width + this.size) this.x = -this.size; }
        draw() { ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`; ctx.beginPath(); ctx.arc(this.x, this.y, this.size * 0.6, 0, Math.PI * 2); ctx.arc(this.x + this.size * 0.4, this.y - this.size * 0.2, this.size * 0.7, 0, Math.PI * 2); ctx.arc(this.x + this.size * 0.8, this.y, this.size * 0.5, 0, Math.PI * 2); ctx.closePath(); ctx.fill(); }
    }
    class Star {
        constructor() { this.reset(); }
        reset() { this.x = Math.random() * canvas.width; this.y = Math.random() * canvas.height * 0.6; this.size = Math.random() * 1.5 + 0.5; this.opacity = Math.random() * 0.5 + 0.5; this.twinkleSpeed = Math.random() * 0.01 + 0.005; }
        draw() { const opacity = this.opacity * (Math.sin(Date.now() * this.twinkleSpeed + this.x) * 0.4 + 0.6); ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`; ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill(); }
    }
    class SemicolonShootingStar {
        constructor() { this.reset(); }
        reset() { this.active = false; setTimeout(() => { this.active = true; this.x = canvas.width + 100; this.y = Math.random() * canvas.height * 0.2 + 50; this.progress = 0; }, Math.random() * 10000 + 5000); }
        update() { if (!this.active) return; this.progress += 0.01; this.x -= 10; if (this.x < -100) { this.active = false; this.reset(); } }
        draw() {
            if (!this.active) return;
            ctx.save(); ctx.fillStyle = 'rgba(255, 255, 255, 0.9)'; ctx.shadowBlur = 15; ctx.shadowColor = 'white';
            ctx.beginPath(); ctx.arc(this.x, this.y, 3, 0, Math.PI * 2); ctx.fill(); // The dot
            ctx.beginPath(); ctx.moveTo(this.x - 2, this.y + 8); ctx.quadraticCurveTo(this.x, this.y + 18, this.x + 5, this.y + 15); ctx.quadraticCurveTo(this.x, this.y + 12, this.x - 2, this.y + 8); ctx.fill(); // The comma
            ctx.restore();
        }
    }

    // --- Core Drawing & Animation Logic ---
    function init() {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());
        birds = Array.from({ length: 3 }, () => new Bird());
        clouds = Array.from({ length: CLOUD_COUNT }, () => new Cloud());
        stars = Array.from({ length: STAR_COUNT }, () => new Star());
        shootingStar = new SemicolonShootingStar();
        transitionStartTime = Date.now();
        setInterval(changeSeason, SEASON_DURATION);
        animate();
    }

    function changeSeason() {
        previousSeasonIndex = seasonIndex;
        seasonIndex = (seasonIndex + 1) % seasons.length;
        transitionStartTime = Date.now();
        if (seasons[previousSeasonIndex].name === 'winter') {
            accumulatedSnow = []; // Melt the snow
        }
    }
    
    // --- Scenery Drawing Functions ---
    function drawAccumulatedSnow() {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        accumulatedSnow.forEach(snow => {
            ctx.beginPath();
            ctx.arc(snow.x, snow.y, snow.size, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function animate() {
        const now = Date.now();
        const p = Math.min(1, (now - transitionStartTime) / TRANSITION_DURATION);
        const easedProgress = easeInOutQuad(p);
        const totalCycleTime = SEASON_DURATION * 4;
        const timeInCycle = (now % totalCycleTime);
        treeGrowth = timeInCycle / totalCycleTime;

        // 1. Sky Gradient
        const fromGrad = seasons[previousSeasonIndex].gradient;
        const toGrad = seasons[seasonIndex].gradient;
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, lerpColor(fromGrad[0], toGrad[0], easedProgress));
        grad.addColorStop(1, lerpColor(fromGrad[1], toGrad[1], easedProgress));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. Sky elements (Stars/Clouds)
        const currentSeasonName = seasons[seasonIndex].name;
        if (currentSeasonName === 'winter' || (seasons[previousSeasonIndex].name === 'winter' && p < 1)) {
            let winteriness = currentSeasonName === 'winter' ? easedProgress : 1 - easedProgress;
            ctx.globalAlpha = winteriness;
            stars.forEach(s => s.draw());
            shootingStar.update(); shootingStar.draw();
            ctx.globalAlpha = 1;
        }
        if (currentSeasonName !== 'winter' || (seasons[previousSeasonIndex].name !== 'winter' && p < 1)) {
            let nonWinteriness = currentSeasonName !== 'winter' ? easedProgress : 1 - easedProgress;
            ctx.globalAlpha = nonWinteriness;
            clouds.forEach(c => { c.update(); c.draw(); });
            ctx.globalAlpha = 1;
        }

        // 3. Scenery & Tree
        drawScenery(p);
        drawTree(p);
        if(currentSeasonName === 'winter' || seasons[previousSeasonIndex].name === 'winter') {
            drawAccumulatedSnow();
        }

        // 4. Birds (Spring/Summer)
        if (currentSeasonName === 'summer' || currentSeasonName === 'spring') {
            birds.forEach(bird => { bird.update(); bird.draw('black'); });
        }
        
        // 5. Particles & Snow Accumulation
        const fromSeason = seasons[previousSeasonIndex];
        const toSeason = seasons[seasonIndex];
        const h = canvas.height, w = canvas.width;
        const treeX = w * 0.75;
        const currentHeight = lerp(50, 200, easeInOutQuad(treeGrowth));
        const foliageRadius = lerp(20, 80, easeInOutQuad(treeGrowth));
        const foliageY = h * 0.85 - currentHeight;

        particles.forEach(particle => {
            particle.update();

            // Snow Accumulation Logic
            const isWinterTransition = toSeason.name === 'winter' && fromSeason.name !== 'winter';
            const isDuringWinter = toSeason.name === 'winter' && p === 1;
            if ((isWinterTransition || isDuringWinter) && accumulatedSnow.length < MAX_ACCUMULATED_SNOW) {
                const groundY = h * 0.85;
                const onGround = particle.y > groundY - 2;

                const dx = particle.x - treeX;
                const dy = particle.y - (foliageY + 20); // a bit lower than foliage center
                const distance = Math.sqrt(dx*dx + dy*dy);
                const onTree = distance < foliageRadius * 1.1 && particle.y > foliageY;

                if(onGround || onTree) {
                    accumulatedSnow.push({x: particle.x, y: particle.y, size: particle.size});
                    particle.reset();
                }
            }

            // Particle Drawing
            if (p < 1) {
                ctx.globalAlpha = particle.opacity * (1 - easedProgress);
                particle.draw(fromSeason.particleType, fromSeason.scenery.foliage);
                ctx.globalAlpha = particle.opacity * easedProgress;
                particle.draw(toSeason.particleType, toSeason.scenery.foliage);
            } else {
                ctx.globalAlpha = particle.opacity;
                particle.draw(toSeason.particleType, toSeason.scenery.foliage);
            }
            ctx.globalAlpha = 1;
        });
        
        animationFrameId = requestAnimationFrame(animate);
    }

    // --- Full function definitions needed for re-running ---
    function drawScenery(progress) {
        const from = seasons[previousSeasonIndex].scenery;
        const to = seasons[seasonIndex].scenery;
        const w = canvas.width, h = canvas.height;
        const p = easeInOutQuad(progress);

        const sunY = lerp(h * 0.2, h * 0.5, (Date.now() % SEASON_DURATION) / SEASON_DURATION);
        ctx.fillStyle = lerpColor(from.sun, to.sun, p);
        ctx.beginPath(); ctx.arc(w * 0.2, sunY, 30, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = lerpColor(from.mountain3, to.mountain3, p);
        ctx.beginPath(); let po3 = (Date.now() * 0.002) % w;
        ctx.moveTo(-po3, h*0.65); ctx.quadraticCurveTo(w*0.25-po3, h*0.55, w*0.5-po3, h*0.65); ctx.quadraticCurveTo(w*0.75-po3, h*0.75, w-po3, h*0.65); ctx.lineTo(w-po3, h); ctx.lineTo(-po3, h); ctx.closePath(); ctx.fill();
        ctx.moveTo(w-po3, h*0.65); ctx.quadraticCurveTo(w*1.25-po3, h*0.55, w*1.5-po3, h*0.65); ctx.lineTo(w*1.5-po3,h); ctx.lineTo(w-po3,h); ctx.closePath(); ctx.fill();

        ctx.fillStyle = lerpColor(from.mountain2, to.mountain2, p);
        ctx.beginPath(); let po2 = (Date.now() * 0.008) % w;
        ctx.moveTo(-po2, h*0.7); ctx.quadraticCurveTo(w*0.25-po2, h*0.6, w*0.5-po2, h*0.7); ctx.quadraticCurveTo(w*0.75-po2, h*0.8, w-po2, h*0.7); ctx.lineTo(w-po2, h); ctx.lineTo(-po2, h); ctx.closePath(); ctx.fill();
        ctx.moveTo(w-po2, h*0.7); ctx.quadraticCurveTo(w*1.25-po2, h*0.6, w*1.5-po2, h*0.7); ctx.lineTo(w*1.5-po2,h); ctx.lineTo(w-po2,h); ctx.closePath(); ctx.fill();

        ctx.fillStyle = lerpColor(from.mountain1, to.mountain1, p);
        ctx.beginPath(); ctx.moveTo(0, h*0.8); ctx.quadraticCurveTo(w*0.35, h*0.7, w*0.6, h*0.8); ctx.quadraticCurveTo(w*0.85, h*0.9, w, h*0.8); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

        ctx.fillStyle = lerpColor(from.ground, to.ground, p);
        ctx.fillRect(0, h * 0.85, w, h * 0.15);
    }
    function drawTree(progress) {
        const from = seasons[previousSeasonIndex].scenery;
        const to = seasons[seasonIndex].scenery;
        const p = easeInOutQuad(progress);
        const w = canvas.width, h = canvas.height;
        const treeX = w * 0.75, treeBaseY = h * 0.85;
        const currentHeight = lerp(50, 200, easeInOutQuad(treeGrowth));
        const trunkWidth = lerp(4, 15, easeInOutQuad(treeGrowth));
        const foliageRadius = lerp(20, 80, easeInOutQuad(treeGrowth));

        ctx.fillStyle = lerpColor(from.tree, to.tree, p);
        ctx.beginPath(); ctx.moveTo(treeX - trunkWidth/2, treeBaseY); ctx.quadraticCurveTo(treeX, treeBaseY - currentHeight*0.5, treeX+trunkWidth/2, treeBaseY); ctx.lineTo(treeX+trunkWidth, treeBaseY); ctx.lineTo(treeX-trunkWidth, treeBaseY); ctx.fill();
        ctx.beginPath(); ctx.moveTo(treeX-trunkWidth/2, treeBaseY); ctx.lineTo(treeX+trunkWidth/2, treeBaseY); ctx.lineTo(treeX, treeBaseY-currentHeight); ctx.closePath(); ctx.fill();

        if (treeGrowth > 0.2) {
            ctx.strokeStyle = lerpColor(from.tree, to.tree, p); ctx.lineWidth = Math.max(1, trunkWidth*0.3);
            ctx.beginPath(); ctx.moveTo(treeX, treeBaseY - currentHeight*0.6); ctx.quadraticCurveTo(treeX+foliageRadius*0.5, treeBaseY - currentHeight*0.7, treeX+foliageRadius*0.8, treeBaseY - currentHeight*0.5); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(treeX, treeBaseY - currentHeight*0.4); ctx.quadraticCurveTo(treeX-foliageRadius*0.5, treeBaseY - currentHeight*0.5, treeX-foliageRadius*0.7, treeBaseY - currentHeight*0.3); ctx.stroke();
        }

        const foliageY = treeBaseY - currentHeight;
        if (treeGrowth > 0.05) {
            ctx.fillStyle = lerpColor(from.foliage, to.foliage, p);
            ctx.beginPath(); ctx.arc(treeX, foliageY, foliageRadius, 0, Math.PI * 2); ctx.arc(treeX-foliageRadius*0.5, foliageY+10, foliageRadius*0.8, 0, Math.PI*2); ctx.arc(treeX+foliageRadius*0.5, foliageY+10, foliageRadius*0.7, 0, Math.PI*2); ctx.fill();
        }
    }

    // --- Event Listeners & Initialization ---
    window.addEventListener('resize', init, { passive: true });
    init();
});
