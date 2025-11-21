// --- src/entities/Entity.js ---
class Entity {
    constructor(game, x, y) {
        this.game = game;
        this.x = x;
        this.y = y;
        this.id = Math.random().toString(36).substr(2, 9);
        this.selected = false;
        this.visible = true;
        this.color = '#fff';
        this.radius = 10; // For circular units
        this.width = 32;  // For rectangular buildings
        this.height = 32;
        this.hp = 100;
        this.maxHp = 100;
        this.type = 'entity'; // 'unit', 'building', 'resource'
        this.owner = 'neutral'; // 'player', 'enemy', 'neutral'
        this.visible = true;
    }

    update(deltaTime) {
        // Base update logic
    }

    takeDamage(amount) {
        this.hp -= amount;
        if (this.hp <= 0) {
            this.die();
        }
    }

    die() {
        this.game.removeEntity(this);
    }
}


// --- src/entities/Unit.js ---


class Unit extends Entity {
    constructor(game, x, y) {
        super(game, x, y);
        this.type = 'unit';
        this.radius = 8;
        this.color = '#00aaff';
        this.speed = 100; // pixels per second
        this.target = null;
        this.state = 'idle'; // idle, move, attack, gather, build
        this.carrying = false;
        this.carryingAmount = 0;
        this.targetResource = null;
        this.targetBuilding = null;

        // Combat stats
        this.attackRange = 50;
        this.attackDamage = 10;
        this.attackCooldown = 1.0; // seconds
        this.lastAttackTime = 0;
        this.attackTarget = null;
    }

    update(deltaTime) {
        super.update(deltaTime);

        if (this.state === 'move' && this.target) {
            this.moveTowards(this.target, deltaTime);
        } else if (this.state === 'gather') {
            this.updateGather(deltaTime);
        } else if (this.state === 'build') {
            this.updateBuild(deltaTime);
        } else if (this.state === 'attack') {
            this.updateAttack(deltaTime);
        }
    }

    updateGather(deltaTime) {
        if (this.carrying) {
            // Return to base
            const base = this.findNearestBase();
            if (base) {
                const dist = this.distanceTo(base);
                // Interaction range for base
                const interactionRange = this.radius + base.width / 2 + 10;

                if (dist < interactionRange) {
                    this.game.addResources(this.carryingAmount);
                    this.carrying = false;
                    this.carryingAmount = 0;
                } else {
                    this.moveTowards(base, deltaTime);
                }
            }
        } else {
            // Go to resource
            if (this.targetResource && this.targetResource.amount > 0) {
                const dist = this.distanceTo(this.targetResource);
                // Interaction range should be slightly larger than collision radius sum
                const interactionRange = this.radius + this.targetResource.radius + 10;

                if (dist < interactionRange) {
                    // Harvest
                    this.carrying = true;
                    this.carryingAmount = 5;
                    this.targetResource.harvest(5); // Actually remove from resource
                } else {
                    this.moveTowards(this.targetResource, deltaTime);
                }
            } else {
                this.state = 'idle';
            }
        }
    }

    updateBuild(deltaTime) {
        if (this.targetBuilding) {
            const dist = this.distanceTo(this.targetBuilding);
            if (dist < this.radius + this.targetBuilding.width / 2 + 5) {
                // Construct
                this.targetBuilding.construct(deltaTime * 20);
                if (this.targetBuilding.isConstructed) {
                    this.state = 'idle';
                    this.targetBuilding = null;
                }
            } else {
                this.moveTowards(this.targetBuilding, deltaTime);
            }
        }
    }

    updateAttack(deltaTime) {
        if (this.attackTarget && this.attackTarget.hp > 0) {
            const dist = this.distanceTo(this.attackTarget);
            if (dist <= this.attackRange) {
                // Attack
                if (this.game.lastTime / 1000 - this.lastAttackTime > this.attackCooldown) {
                    this.attackTarget.takeDamage(this.attackDamage);
                    this.lastAttackTime = this.game.lastTime / 1000;
                    // Visual effect could go here
                }
            } else {
                this.moveTowards(this.attackTarget, deltaTime);
            }
        } else {
            this.state = 'idle';
            this.attackTarget = null;
        }
    }

    moveTowards(target, deltaTime) {
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > 5) {
            const moveX = (dx / distance) * this.speed * deltaTime;
            const moveY = (dy / distance) * this.speed * deltaTime;
            this.x += moveX;
            this.y += moveY;
        } else {
            if (this.state === 'move') {
                this.x = target.x;
                this.y = target.y;
                this.state = 'idle';
                this.target = null;
            }
        }
    }

    moveTo(x, y) {
        this.target = { x, y };
        this.state = 'move';
        this.targetResource = null;
        this.targetBuilding = null;
        this.attackTarget = null;
    }

    gather(resource) {
        this.state = 'gather';
        this.targetResource = resource;
        this.carrying = false;
        this.carryingAmount = 0;
        this.targetBuilding = null;
        this.attackTarget = null;
    }

    build(building) {
        this.state = 'build';
        this.targetBuilding = building;
        this.targetResource = null;
        this.attackTarget = null;
    }

    attack(target) {
        this.state = 'attack';
        this.attackTarget = target;
        this.targetResource = null;
        this.targetBuilding = null;
    }

    findNearestBase() {
        let nearest = null;
        let minDist = Infinity;
        this.game.entities.forEach(e => {
            // Check for base or generic building that is a base-like structure (if we had others)
            // For now, just check for 'base' type specifically or buildings owned by player
            if ((e.type === 'base') && e.owner === this.owner) {
                const dist = this.distanceTo(e);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = e;
                }
            }
        });
        return nearest;
    }

    distanceTo(target) {
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
}


// --- src/entities/Building.js ---


class Building extends Entity {
    constructor(game, x, y) {
        super(game, x, y);
        this.type = 'building';
        this.width = 48;
        this.height = 48;
        this.color = '#00ff88';
        this.isConstructed = true;
    }

    update(deltaTime) {
        super.update(deltaTime);
        // Building logic (production, research)
    }

    construct(amount) {
        if (!this.isConstructed) {
            this.hp += amount;
            if (this.hp >= this.maxHp) {
                this.hp = this.maxHp;
                this.isConstructed = true;
                this.color = '#00ff88'; // Completed color
            } else {
                // Construction progress visual (e.g. darker color)
                this.color = '#005522';
            }
        }
    }
}


// --- src/entities/Base.js ---


class Base extends Building {
    constructor(game, x, y) {
        super(game, x, y);
        this.type = 'base';
        this.color = '#00ccff'; // Cyan/Blue for Base
        this.width = 64; // Biggest building
        this.height = 64;
        this.maxHp = 1000;
        this.hp = 1000;
    }
}


// --- src/entities/Resource.js ---


class Resource extends Entity {
    constructor(game, x, y) {
        super(game, x, y);
        this.type = 'resource';
        this.radius = 15;
        this.color = '#00ffff'; // Cyan for minerals
        this.amount = 1500;
    }

    harvest(amount) {
        this.amount -= amount;
        if (this.amount <= 0) {
            this.die();
            return 0; // Or remaining amount
        }
        return amount;
    }
}


// --- src/entities/Soldier.js ---


class Soldier extends Unit {
    constructor(game, x, y) {
        super(game, x, y);
        this.type = 'soldier';
        this.color = '#ff4444'; // Red-ish for soldiers (or maybe blue if player?) Let's stick to player color but distinct.
        // Actually, let's make player soldiers a darker blue or distinct color.
        this.color = '#0044aa';
        this.radius = 9;
        this.speed = 90; // Slower than workers

        // Combat stats
        this.attackRange = 100; // Ranged? Or melee? Let's say short range shooter.
        this.attackDamage = 15;
        this.attackCooldown = 0.8;
        this.maxHp = 150;
        this.hp = 150;
    }

    // Soldiers cannot gather
    gather(resource) {
        // Do nothing or move to it?
        this.moveTo(resource.x, resource.y);
    }

    // Soldiers cannot build
    build(building) {
        this.moveTo(building.x, building.y);
    }
}


// --- src/entities/Enemy.js ---


class Enemy extends Soldier {
    constructor(game, x, y) {
        super(game, x, y);
        this.type = 'enemy';
        this.color = '#ff0000'; // Red for enemies
        this.owner = 'enemy';
        this.speed = 80; // Slightly slower

        // AI State
        this.aiState = 'idle'; // idle, chase, attack
        this.detectionRange = 300;
    }

    update(deltaTime) {
        super.update(deltaTime);

        // Simple AI
        if (this.aiState === 'idle') {
            // Look for targets
            const target = this.findTarget();
            if (target) {
                this.attack(target);
                this.aiState = 'chase';
            }
        } else if (this.aiState === 'chase') {
            if (!this.attackTarget || this.attackTarget.hp <= 0) {
                this.aiState = 'idle';
                this.attackTarget = null;
                this.state = 'idle';
            }
        }
    }

    findTarget() {
        let nearest = null;
        let minDist = this.detectionRange;

        this.game.entities.forEach(e => {
            if (e.owner === 'player') {
                const dist = this.distanceTo(e);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = e;
                }
            }
        });
        return nearest;
    }
}


// --- src/entities/Barracks.js ---



class Barracks extends Building {
    constructor(game, x, y) {
        super(game, x, y);
        this.type = 'barracks';
        this.color = '#ff8800'; // Orange for Barracks
        this.width = 48; // Medium building
        this.height = 48;
        this.maxHp = 500;
        this.hp = 500;

        this.productionQueue = [];
        this.productionTimer = 0;
        this.productionTime = 5; // Seconds to train a soldier
    }

    update(deltaTime) {
        super.update(deltaTime);

        if (this.isConstructed && this.productionQueue.length > 0) {
            this.productionTimer += deltaTime;
            if (this.productionTimer >= this.productionTime) {
                this.spawnUnit();
                this.productionTimer = 0;
                this.productionQueue.shift();
            }
        }
    }

    trainSoldier() {
        if (this.game.minerals >= 50) { // Cost 50
            this.game.minerals -= 50;
            this.game.updateResourceUI();
            this.productionQueue.push('soldier');
        }
    }

    spawnUnit() {
        // Spawn near the barracks
        const spawnX = this.x + this.width / 2 + 15;
        const spawnY = this.y + this.height / 2 + 15;

        const soldier = new Soldier(this.game, spawnX, spawnY);
        soldier.owner = this.owner;
        this.game.addEntity(soldier);
    }
}


// --- src/InputHandler.js ---
class InputHandler {
    constructor(game) {
        this.game = game;
        this.mouse = { x: 0, y: 0, isDown: false, rightDown: false };
        this.selectionStart = { x: 0, y: 0 };
        this.isSelecting = false;

        this.init();
    }

    init() {
        const canvas = this.game.canvas;

        canvas.addEventListener('contextmenu', e => e.preventDefault());

        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;

            if (e.button === 0) { // Left click
                if (this.game.placementMode) {
                    this.game.handleClick(this.mouse.x, this.mouse.y);
                } else {
                    this.mouse.isDown = true;
                    this.selectionStart = { x: this.mouse.x, y: this.mouse.y };
                    this.isSelecting = true;
                }
            } else if (e.button === 2) { // Right click
                this.mouse.rightDown = true;
                this.game.handleRightClick(this.mouse.x, this.mouse.y);
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });

        canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) {
                this.mouse.isDown = false;
                if (this.isSelecting) {
                    this.game.handleSelection(this.selectionStart, { x: this.mouse.x, y: this.mouse.y });
                    this.isSelecting = false;
                }
            } else if (e.button === 2) {
                this.mouse.rightDown = false;
            }
        });

        this.keys = {};
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }
}


// --- src/Renderer.js ---
class Renderer {
    constructor(game) {
        this.game = game;
        this.ctx = game.ctx;
        this.camera = { x: 0, y: 0 };
    }

    clear() {
        this.ctx.fillStyle = '#050505';
        this.ctx.fillRect(0, 0, this.game.canvas.width, this.game.canvas.height);
    }

    drawEntity(entity) {
        if (!entity.visible) return;

        this.ctx.save();
        this.ctx.translate(entity.x - this.camera.x, entity.y - this.camera.y);

        // Draw selection circle if selected
        if (entity.selected) {
            this.ctx.beginPath();
            this.ctx.strokeStyle = '#00ff00';
            this.ctx.lineWidth = 1;
            this.ctx.arc(0, 0, entity.radius + 5, 0, Math.PI * 2);
            this.ctx.stroke();
        }

        // Draw entity shape (placeholder for sprite)
        this.ctx.fillStyle = entity.color;
        this.ctx.beginPath();
        if (entity.type === 'building' || entity.type === 'base' || entity.type === 'barracks') {
            this.ctx.fillRect(-entity.width / 2, -entity.height / 2, entity.width, entity.height);
        } else {
            this.ctx.arc(0, 0, entity.radius, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // Draw Health Bar
        const hpPercent = entity.hp / entity.maxHp;
        this.ctx.fillStyle = 'red';
        this.ctx.fillRect(-10, -entity.radius - 10, 20, 4);
        this.ctx.fillStyle = 'green';
        this.ctx.fillRect(-10, -entity.radius - 10, 20 * hpPercent, 4);

        this.ctx.restore();
    }

    drawSelectionBox(start, end) {
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
        this.ctx.fillStyle = 'rgba(0, 255, 0, 0.1)';
        this.ctx.fillRect(start.x, start.y, end.x - start.x, end.y - start.y);
    }

    drawMinimap(entities, mapWidth, mapHeight) {
        const minimapCanvas = document.getElementById('minimap');
        if (!minimapCanvas) return;
        const ctx = minimapCanvas.getContext('2d');

        // Clear minimap
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, minimapCanvas.width, minimapCanvas.height);

        // Scale
        const scaleX = minimapCanvas.width / mapWidth;
        const scaleY = minimapCanvas.height / mapHeight;

        // Draw entities
        entities.forEach(entity => {
            ctx.fillStyle = entity.color;
            const x = entity.x * scaleX;
            const y = entity.y * scaleY;
            const size = Math.max(2, entity.radius ? entity.radius * scaleX : entity.width * scaleX);
            ctx.fillRect(x - size / 2, y - size / 2, size, size);
        });

        // Draw camera view rect
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        const camX = this.camera.x * scaleX;
        const camY = this.camera.y * scaleY;
        const camW = this.game.width * scaleX;
        const camH = this.game.height * scaleY;
        ctx.strokeRect(camX, camY, camW, camH);
    }
}


// --- src/Game.js ---










class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width = window.innerWidth;
        this.height = canvas.height = window.innerHeight;

        this.minerals = 500; // Start with more for testing
        this.supply = 0;
        this.maxSupply = 10;

        this.waveTimer = 0;
        this.waveInterval = 60; // Slower waves (60s)
        this.waveCount = 0;
        this.gameOver = false;

        this.lastTime = 0;
        this.entities = [];
        this.selectedEntities = [];
        this.hasLogged = false;

        // Initialize systems
        this.input = new InputHandler(this);
        this.renderer = new Renderer(this);

        // Resize handler
        window.addEventListener('resize', () => {
            this.width = this.canvas.width = window.innerWidth;
            this.height = this.canvas.height = window.innerHeight;
        });

        // Add some test entities
        // Add some test entities
        const u1 = new Unit(this, 100, 100); u1.owner = 'player'; this.addEntity(u1);
        const u2 = new Unit(this, 150, 120); u2.owner = 'player'; this.addEntity(u2);
        const b1 = new Base(this, 300, 200); b1.owner = 'player'; this.addEntity(b1);
        const r1 = new Resource(this, 500, 300); r1.owner = 'neutral'; this.addEntity(r1);
    }

    start() {
        this.lastTime = performance.now();
        requestAnimationFrame(this.loop.bind(this));
    }

    loop(timestamp) {
        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        if (!this.gameOver) {
            this.update(deltaTime);
            this.checkGameStatus(deltaTime);
        }
        this.draw();

        if (!this.hasLogged) {
            console.log('Entities:', this.entities.length);
            if (this.entities.length > 0) {
                console.log('First Entity:', this.entities[0]);
            }
            this.hasLogged = true;
        }

        requestAnimationFrame(this.loop.bind(this));
    }

    update(deltaTime) {
        this.updateCamera(deltaTime);
        this.entities.forEach(entity => entity.update(deltaTime));
        this.resolveCollisions();
        this.constrainToMap();
    }

    constrainToMap() {
        this.entities.forEach(entity => {
            if (entity.type === 'unit' || entity.type === 'soldier' || entity.type === 'enemy') {
                // Keep within map bounds (0, 0) to (width, height)
                // Allow a small buffer for radius
                const r = entity.radius || 10;
                entity.x = Math.max(r, Math.min(this.width - r, entity.x));
                entity.y = Math.max(r, Math.min(this.height - r, entity.y));
            }
        });
    }

    resolveCollisions() {
        for (let i = 0; i < this.entities.length; i++) {
            for (let j = i + 1; j < this.entities.length; j++) {
                const e1 = this.entities[i];
                const e2 = this.entities[j];

                // Skip if one is a resource (they can be walked over? maybe not)
                // Let's say resources are solid.

                // Calculate distance
                const dx = e2.x - e1.x;
                const dy = e2.y - e1.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                // Determine radii
                const r1 = e1.radius || Math.max(e1.width, e1.height) / 2;
                const r2 = e2.radius || Math.max(e2.width, e2.height) / 2;
                const minDist = r1 + r2;

                if (dist < minDist && dist > 0) {
                    // Overlap
                    const overlap = minDist - dist;
                    const pushX = (dx / dist) * overlap * 0.5;
                    const pushY = (dy / dist) * overlap * 0.5;

                    // Push apart if movable (units)
                    // Buildings are static (mass infinite)
                    const e1Movable = e1.type === 'unit' || e1.type === 'soldier' || e1.type === 'enemy';
                    const e2Movable = e2.type === 'unit' || e2.type === 'soldier' || e2.type === 'enemy';

                    if (e1Movable && e2Movable) {
                        e1.x -= pushX;
                        e1.y -= pushY;
                        e2.x += pushX;
                        e2.y += pushY;
                    } else if (e1Movable && !e2Movable) {
                        e1.x -= pushX * 2;
                        e1.y -= pushY * 2;
                    } else if (!e1Movable && e2Movable) {
                        e2.x += pushX * 2;
                        e2.y += pushY * 2;
                    }
                }
            }
        }
    }

    updateCamera(deltaTime) {
        // Camera locked to screen
        this.camera = this.renderer.camera; // Ensure we reference the renderer's camera
        this.camera.x = 0;
        this.camera.y = 0;
    }

    draw() {
        this.renderer.clear();

        this.entities.forEach(entity => this.renderer.drawEntity(entity));

        if (this.input.isSelecting) {
            this.renderer.drawSelectionBox(this.input.selectionStart, this.input.mouse);
        }

        // Draw placement preview
        if (this.placementMode) {
            const mx = this.input.mouse.x;
            const my = this.input.mouse.y;
            this.ctx.save();
            this.ctx.globalAlpha = 0.5;
            this.ctx.fillStyle = '#00ff00';
            let w = 48, h = 48;
            if (this.placementMode === 'base') { w = 64; h = 64; }
            this.ctx.fillRect(mx - this.renderer.camera.x - w / 2, my - this.renderer.camera.y - h / 2, w, h);
            this.ctx.restore();
        }

        this.renderer.drawMinimap(this.entities, this.width, this.height);
    }

    addEntity(entity) {
        this.entities.push(entity);
    }

    removeEntity(entity) {
        this.entities = this.entities.filter(e => e !== entity);
        this.selectedEntities = this.selectedEntities.filter(e => e !== entity);
    }

    handleSelection(start, end) {
        // Normalize coordinates
        const x = Math.min(start.x, end.x);
        const y = Math.min(start.y, end.y);
        const w = Math.abs(end.x - start.x);
        const h = Math.abs(end.y - start.y);

        this.selectedEntities = [];
        this.entities.forEach(entity => {
            if (entity.owner === 'player') {
                // Simple box collision for selection
                // For units (circles), check center point or bounding box
                // Using center point for simplicity
                // Box collision for selection
                // Check intersection of selection box and entity bounding box
                const eLeft = entity.x - (entity.width ? entity.width / 2 : entity.radius);
                const eRight = entity.x + (entity.width ? entity.width / 2 : entity.radius);
                const eTop = entity.y - (entity.height ? entity.height / 2 : entity.radius);
                const eBottom = entity.y + (entity.height ? entity.height / 2 : entity.radius);

                if (eLeft < x + w && eRight > x && eTop < y + h && eBottom > y) {
                    entity.selected = true;
                    this.selectedEntities.push(entity);
                } else {
                    if (!this.input.mouse.shiftKey) { // If shift not held, deselect
                        entity.selected = false;
                    }
                }
            }
        });

        // Update UI
        this.updateSelectionUI();
    }

    handleRightClick(x, y) {
        // Check if clicked on a resource or enemy
        let clickedEntity = null;
        this.entities.forEach(entity => {
            if (entity !== this.selectedEntities[0]) {
                const dx = entity.x - x;
                const dy = entity.y - y;
                // Use a slightly larger radius for easier clicking
                let radius = (entity.radius || Math.max(entity.width, entity.height) / 2) + 5;
                if (dx * dx + dy * dy < radius * radius) {
                    // Prioritize resources and enemies over friendly units if overlapping
                    if (!clickedEntity || entity.type === 'resource' || entity.owner === 'enemy') {
                        clickedEntity = entity;
                    }
                }
            }
        });

        this.selectedEntities.forEach(entity => {
            if (entity instanceof Unit) {
                if (clickedEntity) {
                    if (clickedEntity.type === 'resource') {
                        entity.gather(clickedEntity);
                    } else if (clickedEntity.owner !== entity.owner) {
                        entity.attack(clickedEntity);
                    } else {
                        entity.moveTo(x, y); // Follow friendly? For now just move
                    }
                } else {
                    entity.moveTo(x, y);
                }
            }
        });
    }

    addResources(amount) {
        this.minerals += amount;
        this.updateResourceUI();
    }

    updateResourceUI() {
        document.getElementById('minerals-count').textContent = this.minerals;
    }

    checkGameStatus(deltaTime) {
        // Spawn Enemies
        this.waveTimer += deltaTime;
        if (this.waveTimer >= this.waveInterval) {
            this.spawnEnemyWave();
            this.waveTimer = 0;
        }

        // Win/Loss
        const playerUnits = this.entities.filter(e => e.owner === 'player');
        const enemyUnits = this.entities.filter(e => e.owner === 'enemy');

        if (playerUnits.length === 0 && this.entities.length > 0) { // Ensure game started
            // Lose
            this.endGame(false);
        }
    }

    spawnEnemyWave() {
        this.waveCount++;
        console.log(`Wave ${this.waveCount} incoming!`);

        for (let i = 0; i < 2 + this.waveCount; i++) {
            // Spawn at random edge of the screen
            let x, y;
            const edge = Math.floor(Math.random() * 4); // 0: top, 1: right, 2: bottom, 3: left

            switch (edge) {
                case 0: // Top
                    x = Math.random() * this.width;
                    y = 0; // Spawn exactly on edge, not way out
                    break;
                case 1: // Right
                    x = this.width;
                    y = Math.random() * this.height;
                    break;
                case 2: // Bottom
                    x = Math.random() * this.width;
                    y = this.height;
                    break;
                case 3: // Left
                    x = 0;
                    y = Math.random() * this.height;
                    break;
            }

            const enemy = new Enemy(this, x, y);
            enemy.owner = 'enemy';
            this.addEntity(enemy);
        }

        // Notify user (simple alert or text)
        const status = document.getElementById('game-status');
        if (status) {
            status.textContent = `Wave ${this.waveCount} Incoming!`;
            setTimeout(() => status.textContent = '', 3000);
        }
    }

    endGame(win) {
        this.gameOver = true;
        const status = document.getElementById('game-status');
        if (status) {
            status.textContent = win ? "VICTORY!" : "DEFEAT!";
            status.style.color = win ? "green" : "red";
            status.style.fontSize = "48px";
        }
    }


    updateSelectionUI() {
        const nameEl = document.getElementById('selection-name');
        const commandCard = document.getElementById('command-card');
        commandCard.innerHTML = ''; // Clear previous buttons

        if (this.selectedEntities.length === 0) {
            nameEl.textContent = 'No Selection';
        } else {
            const entity = this.selectedEntities[0];
            nameEl.textContent = entity.type.toUpperCase();

            if (entity instanceof Unit && entity.owner === 'player' && !(entity instanceof Soldier)) {
                // Add Build Button for Workers
                const btn = document.createElement('div');
                btn.className = 'command-btn';
                btn.textContent = 'Build Base (100)';
                btn.onclick = () => {
                    if (this.minerals >= 100) {
                        this.placementMode = 'base';
                    }
                };
                commandCard.appendChild(btn);

                const btn2 = document.createElement('div');
                btn2.className = 'command-btn';
                btn2.textContent = 'Build Barracks (150)';
                btn2.onclick = () => {
                    if (this.minerals >= 150) {
                        this.placementMode = 'barracks';
                    }
                };
                commandCard.appendChild(btn2);
            } else if (entity instanceof Barracks && entity.owner === 'player' && entity.isConstructed) {
                // Train Soldier
                const btn = document.createElement('div');
                btn.className = 'command-btn';
                btn.textContent = 'Train Soldier (50)';
                btn.onclick = () => entity.trainSoldier();
                commandCard.appendChild(btn);
            }
        }
    }

    handleInput(type, e) {
        // Centralized input handling called from InputHandler if needed
        // For now, InputHandler calls specific methods
    }

    handleClick(x, y) {
        if (this.placementMode) {
            this.placeBuilding(x, y, this.placementMode);
            this.placementMode = null;
        } else {
            // Handle selection (already done in InputHandler via handleSelection)
            // But InputHandler calls handleSelection on mouseup
        }
    }

    placeBuilding(x, y, type) {
        if (this.minerals >= 100) {
            this.minerals -= 100;
            document.getElementById('minerals-count').textContent = this.minerals;

            // Find a worker to build it
            const worker = this.selectedEntities.find(e => e instanceof Unit && !(e instanceof Soldier));
            if (worker) {
                let building;
                if (type === 'base') {
                    building = new Base(this, x, y);
                    building.owner = 'player';
                } else if (type === 'barracks') {
                    building = new Barracks(this, x, y);
                    building.owner = 'player';
                }

                if (building) {
                    building.isConstructed = false;
                    building.hp = 1;
                    this.addEntity(building);
                    worker.build(building);
                }
            }
        }
    }

}



// Initialization
window.onload = function() {
    const canvas = document.getElementById('gameCanvas');
    const game = new Game(canvas);
    game.start();
};
