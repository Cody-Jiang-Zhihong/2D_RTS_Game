export class Entity {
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
