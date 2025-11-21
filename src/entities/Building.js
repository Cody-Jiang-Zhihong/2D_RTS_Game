import { Entity } from './Entity.js';

export class Building extends Entity {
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
