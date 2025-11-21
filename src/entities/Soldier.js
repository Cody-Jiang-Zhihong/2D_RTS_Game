import { Unit } from './Unit.js';

export class Soldier extends Unit {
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
