export class Renderer {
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
