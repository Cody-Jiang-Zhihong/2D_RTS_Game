import { Entity } from './Entity.js';

export class Resource extends Entity {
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
