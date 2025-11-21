import { InputHandler } from './InputHandler.js';
import { Renderer } from './Renderer.js';
import { Unit } from './entities/Unit.js';
import { Building } from './entities/Building.js';
import { Base } from './entities/Base.js';
import { Barracks } from './entities/Barracks.js';
import { Resource } from './entities/Resource.js';
import { Soldier } from './entities/Soldier.js';
import { Enemy } from './entities/Enemy.js';

export class Game {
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
