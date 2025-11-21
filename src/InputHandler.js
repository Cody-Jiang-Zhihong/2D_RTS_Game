export class InputHandler {
    constructor(game) {
        this.game = game;
        this.mouse = { x: 0, y: 0, isDown: false, rightDown: false };
        this.selectionStart = { x: 0, y: 0 };
        this.isSelecting = false;

        this.init();
    }

    init() {
        const canvas = this.game.canvas;

        canvas.addEventListener('contextmenu', e => e.preventDefault());

        canvas.addEventListener('mousedown', (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;

            if (e.button === 0) { // Left click
                if (this.game.placementMode) {
                    this.game.handleClick(this.mouse.x, this.mouse.y);
                } else {
                    this.mouse.isDown = true;
                    this.selectionStart = { x: this.mouse.x, y: this.mouse.y };
                    this.isSelecting = true;
                }
            } else if (e.button === 2) { // Right click
                this.mouse.rightDown = true;
                this.game.handleRightClick(this.mouse.x, this.mouse.y);
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });

        canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) {
                this.mouse.isDown = false;
                if (this.isSelecting) {
                    this.game.handleSelection(this.selectionStart, { x: this.mouse.x, y: this.mouse.y });
                    this.isSelecting = false;
                }
            } else if (e.button === 2) {
                this.mouse.rightDown = false;
            }
        });

        this.keys = {};
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }
}
