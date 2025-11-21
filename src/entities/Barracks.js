import { Building } from './Building.js';
import { Soldier } from './Soldier.js';

export class Barracks extends Building {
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
