import { Entity } from './Entity.js';

export class Unit extends Entity {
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
