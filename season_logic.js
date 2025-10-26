// season_logic.js (V3 - The Scenic Scroll Edition)

document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('background-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let particles = [];
    let birds = [];
    let isCycleActive = true;
    let seasonIndex = 0;
    let previousSeasonIndex = 3;
    let animationFrameId;
    
    // --- 配置区 (艺术调色盘) ---
    const SEASON_DURATION = 20000;
    const TRANSITION_DURATION = 5000;
    const PARTICLE_COUNT = 50;

    const seasons = [
        { name: 'spring', gradient: ['#a1c4fd', '#c2e9fb'], scenery: { sun: '#ffd700', ground: '#78c2ad', mountain1: '#a2b9d1', mountain2: '#839bb2', tree: '#6b4f35', foliage: '#ffc0cb' }, particleType: 'petal' },
        { name: 'summer', gradient: ['#76b2fe', '#89f7fe'], scenery: { sun: '#ffec8b', ground: '#56ab2f', mountain1: '#8fb996', mountain2: '#6a994e', tree: '#6b4f35', foliage: '#388e3c' }, particleType: 'firefly' },
        { name: 'autumn', gradient: ['#ffc3a0', '#ffafbd'], scenery: { sun: '#ffb347', ground: '#d2a679', mountain1: '#c8a2c8', mountain2: '#a283a2', tree: '#6b4f35', foliage: '#e67e22' }, particleType: 'leaf' },
        { name: 'winter', gradient: ['#485461', '#28313b'], scenery: { sun: '#f5f5f5', ground: '#e0e0e0', mountain1: '#b0c4de', mountain2: '#778899', tree: '#6b4f35', foliage: '#ffffff' }, particleType: 'snow' }
    ];

    let transitionStartTime = Date.now() - SEASON_DURATION + TRANSITION_DURATION;

    // --- 粒子类 (更自然的运动) ---
    class Particle {
        constructor() { this.reset(); this.vy = Math.random() * 1.5 + 1; }
        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * -canvas.height;
            this.vx = Math.random() * 2 - 1;
            this.size = Math.random() * 4 + 2;
            this.angle = Math.random() * Math.PI * 2;
            this.spin = (Math.random() - 0.5) * 0.02;
            this.opacity = Math.random() * 0.5 + 0.3;
        }
        update() {
            this.x += this.vx; this.y += this.vy; this.angle += this.spin;
            if (this.y > canvas.height + this.size) this.reset();
        }
        draw(particleType, color) {
            ctx.save();
            ctx.translate(this.x, this.y); ctx.rotate(this.angle);
            ctx.beginPath();
            ctx.fillStyle = color; ctx.strokeStyle = color;
            switch (particleType) {
                case 'petal': ctx.moveTo(0, 0); ctx.bezierCurveTo(this.size, this.size, this.size * 2, -this.size, 0, 0); ctx.fill(); break;
                case 'firefly': ctx.shadowBlur = 10; ctx.shadowColor = 'yellow'; ctx.globalAlpha *= Math.random() > 0.9 ? 1 : 0.5; ctx.arc(0, 0, this.size * 0.5, 0, Math.PI * 2); ctx.fill(); break;
                case 'leaf': ctx.moveTo(0, 0); ctx.bezierCurveTo(this.size/2,-this.size,this.size*2,0,0,this.size); ctx.bezierCurveTo(-this.size*2,0,-this.size/2,-this.size,0,0); ctx.fill(); break;
                case 'snow': ctx.lineWidth = 1.5; for(let i=0;i<6;i++){const a=(i/6)*Math.PI*2;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*this.size,Math.sin(a)*this.size);} ctx.stroke(); break;
            }
            ctx.restore();
        }
    }

    // --- 飞鸟类 (增加生命力) ---
    class Bird {
        constructor() { this.reset(); }
        reset() {
            this.x = -20;
            this.y = Math.random() * canvas.height * 0.4 + canvas.height * 0.1;
            this.speed = Math.random() * 2 + 1;
            this.wingPhase = Math.random() * Math.PI * 2;
        }
        update() {
            this.x += this.speed;
            this.wingPhase += 0.3;
            if (this.x > canvas.width + 20) this.reset();
        }
        draw(color) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.strokeStyle = color; ctx.lineWidth = 2;
            ctx.beginPath();
            const wingY = Math.sin(this.wingPhase) * 5;
            ctx.moveTo(-10, wingY); ctx.quadraticCurveTo(0, 0, 10, wingY);
            ctx.stroke();
            ctx.restore();
        }
    }

    // --- 颜色插值 ---
    const hexToRgb = (hex) => {
        let r=0,g=0,b=0; if(hex.length===4){r="0x"+hex[1]+hex[1];g="0x"+hex[2]+hex[2];b="0x"+hex[3]+hex[3];}else if(hex.length===7){r="0x"+hex[1]+hex[2];g="0x"+hex[3]+hex[4];b="0x"+hex[5]+hex[6];} return [+r,+g,+b];
    };
    const lerpColor = (startHex, endHex, amount) => {
        const s=hexToRgb(startHex), e=hexToRgb(endHex);
        const r=Math.round(s[0]+(e[0]-s[0])*amount), g=Math.round(s[1]+(e[1]-s[1])*amount), b=Math.round(s[2]+(e[2]-s[2])*amount);
        return `rgb(${r},${g},${b})`;
    };
    const lerp = (start, end, amount) => start + (end - start) * amount;

    // --- 核心绘制逻辑 ---
    function init() {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        particles = Array.from({ length: PARTICLE_COUNT }, () => new Particle());
        birds = Array.from({ length: 3 }, () => new Bird());
        if (isCycleActive) setInterval(changeSeason, SEASON_DURATION);
        animate();
    }

    function changeSeason() {
        if (!isCycleActive) return;
        previousSeasonIndex = seasonIndex;
        seasonIndex = (seasonIndex + 1) % seasons.length;
        transitionStartTime = Date.now();
    }
    
    // 绘制函数 - 更复杂的场景
    function drawScenery(progress) {
        const from = seasons[previousSeasonIndex].scenery;
        const to = seasons[seasonIndex].scenery;
        const w = canvas.width, h = canvas.height;

        // 1. 绘制太阳/月亮
        const sunY_start = h * 0.2, sunY_end = h * 0.5;
        const sunY = lerp(sunY_start, sunY_end, (Date.now() % SEASON_DURATION) / SEASON_DURATION);
        const sunX = w * 0.2;
        ctx.fillStyle = lerpColor(from.sun, to.sun, progress);
        ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();

        // 2. 绘制远山
        ctx.fillStyle = lerpColor(from.mountain2, to.mountain2, progress);
        ctx.beginPath();
        ctx.moveTo(0, h * 0.7);
        ctx.quadraticCurveTo(w * 0.25, h * 0.6, w * 0.5, h * 0.7);
        ctx.quadraticCurveTo(w * 0.75, h * 0.8, w, h * 0.7);
        ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

        // 3. 绘制近山
        ctx.fillStyle = lerpColor(from.mountain1, to.mountain1, progress);
        ctx.beginPath();
        ctx.moveTo(0, h * 0.8);
        ctx.quadraticCurveTo(w * 0.35, h * 0.7, w * 0.6, h * 0.8);
        ctx.quadraticCurveTo(w * 0.85, h * 0.9, w, h * 0.8);
        ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

        // 4. 绘制地面
        ctx.fillStyle = lerpColor(from.ground, to.ground, progress);
        ctx.fillRect(0, h * 0.85, w, h * 0.15);

        // 5. 绘制树 (更精致)
        const treeX = w * 0.75, treeBaseY = h * 0.85;
        ctx.fillStyle = lerpColor(from.tree, to.tree, progress);
        // 主干
        ctx.beginPath(); ctx.moveTo(treeX, treeBaseY); ctx.quadraticCurveTo(treeX + 10, treeBaseY - 100, treeX, treeBaseY - 200); ctx.quadraticCurveTo(treeX - 10, treeBaseY - 100, treeX, treeBaseY); ctx.fill();
        // 分支
        ctx.beginPath(); ctx.moveTo(treeX, treeBaseY-150); ctx.quadraticCurveTo(treeX+30, treeBaseY-180, treeX+50, treeBaseY-220); ctx.lineWidth=5; ctx.strokeStyle = lerpColor(from.tree, to.tree, progress); ctx.stroke();
        
        // 树冠
        ctx.fillStyle = lerpColor(from.foliage, to.foliage, progress);
        const foliageX = treeX, foliageY = treeBaseY - 220;
        ctx.beginPath();
        ctx.moveTo(foliageX, foliageY);
        ctx.bezierCurveTo(foliageX - 60, foliageY - 40, foliageX - 50, foliageY + 30, foliageX + 10, foliageY + 30);
        ctx.bezierCurveTo(foliageX + 60, foliageY + 40, foliageX + 80, foliageY - 20, foliageX, foliageY);
        ctx.fill();
    }

    function animate() {
        const now = Date.now();
        let progress = Math.min(1, (now - transitionStartTime) / TRANSITION_DURATION);

        // 1. 绘制天空
        const fromGrad = seasons[previousSeasonIndex].gradient;
        const toGrad = seasons[seasonIndex].gradient;
        const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
        grad.addColorStop(0, lerpColor(fromGrad[0], toGrad[0], progress));
        grad.addColorStop(1, lerpColor(fromGrad[1], toGrad[1], progress));
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 2. 绘制场景
        drawScenery(progress);

        // 3. 绘制飞鸟 (仅限春夏)
        if (seasons[seasonIndex].name === 'summer' || (seasons[seasonIndex].name === 'spring' && progress > 0.5)) {
            birds.forEach(bird => {
                bird.update();
                bird.draw('black');
            });
        }
        
        // 4. 绘制粒子
        const fromSeason = seasons[previousSeasonIndex];
        const toSeason = seasons[seasonIndex];
        particles.forEach(p => {
            p.update();
            if (progress < 1) { // 过渡期
                ctx.globalAlpha = p.opacity * (1 - progress);
                p.draw(fromSeason.particleType, fromSeason.scenery.foliage);
                ctx.globalAlpha = p.opacity * progress;
                p.draw(toSeason.particleType, toSeason.scenery.foliage);
            } else { // 稳定期
                ctx.globalAlpha = p.opacity;
                p.draw(toSeason.particleType, toSeason.scenery.foliage);
            }
            ctx.globalAlpha = 1;
        });
        
        animationFrameId = requestAnimationFrame(animate);
    }

    window.addEventListener('resize', init, { passive: true });
    
    window.stopSeasonCycleAndSet = (effect) => {
        isCycleActive = false;
        let targetName;
        switch (effect) {
            case 'petal': targetName = 'spring'; break;
            case 'snow': targetName = 'winter'; break;
            default: targetName = 'spring'; break;
        }
        const target = seasons.find(s => s.name === targetName);
        if (target) {
            previousSeasonIndex = seasonIndex;
            seasonIndex = seasons.indexOf(target);
            transitionStartTime = Date.now();
        }
    };

    init();
});
