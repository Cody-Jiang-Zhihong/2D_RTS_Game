import { Building } from './Building.js';

export class Base extends Building {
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
