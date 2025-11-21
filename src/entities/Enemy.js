import { Soldier } from './Soldier.js';

export class Enemy extends Soldier {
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
