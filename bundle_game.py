import os
import re

# Order matters for dependencies
files = [
    'src/entities/Entity.js',
    'src/entities/Unit.js',
    'src/entities/Building.js',
    'src/entities/Base.js',
    'src/entities/Resource.js',
    'src/entities/Soldier.js',
    'src/entities/Enemy.js',
    'src/entities/Barracks.js',
    'src/InputHandler.js',
    'src/Renderer.js',
    'src/Game.js'
]

base_path = r'C:\Users\Jiang\Documents\GitHub\2D_RTS_Game'
output_file = os.path.join(base_path, 'game_bundle.js')

content = []

for rel_path in files:
    file_path = os.path.join(base_path, rel_path)
    with open(file_path, 'r') as f:
        file_content = f.read()
        
        # Remove imports
        file_content = re.sub(r'import .*?;', '', file_content)
        
        # Remove export keyword
        file_content = re.sub(r'export class', 'class', file_content)
        
        content.append(f"// --- {rel_path} ---\n{file_content}\n")

# Add initialization code
content.append("""
// Initialization
window.onload = function() {
    const canvas = document.getElementById('gameCanvas');
    const game = new Game(canvas);
    game.start();
};
""")

with open(output_file, 'w') as f:
    f.write('\n'.join(content))

print(f"Bundled {len(files)} files into {output_file}")
