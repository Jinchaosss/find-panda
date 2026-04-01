import {
    _decorator, Component, Node, UITransform, Graphics, Color, Label,
    Vec2, Vec3, view, screen, input, Input, EventTouch
} from 'cc';

const { ccclass, property } = _decorator;

enum CellState { EMPTY = 0, GRASS = 1, PANDA = 2, BAMBOO = 3 }

interface LevelData {
    size: number;
    bamboos: [number, number][];
    solution: [number, number][];
    rowCounts: number[];
    colCounts: number[];
}

// ─── Colors ───────────────────────────────────────────────
const CLR_BG = new Color(245, 245, 220);
const CLR_GRID_BG = new Color(230, 245, 230);
const CLR_CELL_EMPTY = new Color(235, 250, 235);
const CLR_CELL_BAMBOO = new Color(34, 120, 60);
const CLR_CELL_GRASS = new Color(140, 195, 130);
const CLR_CELL_PANDA = new Color(255, 255, 255);
const CLR_GRID_LINE = new Color(180, 210, 180);
const CLR_TEXT = new Color(60, 80, 60);
const CLR_NUM_COMPLETE = new Color(180, 200, 180);
const CLR_HINT_BTN = new Color(100, 180, 100);
const CLR_TITLE = new Color(40, 90, 40);
const CLR_MENU_BTN = new Color(80, 160, 80);
const CLR_LEVEL_BTN = new Color(100, 180, 100);
const CLR_LEVEL_LOCKED = new Color(180, 180, 180);
const CLR_LEVEL_CLEARED = new Color(60, 160, 80);

enum GameScreen { MENU = 0, LEVEL_SELECT = 1, PLAYING = 2, WIN = 3, LOSE = 4 }

// Find UITransform by iterating components (getComponent fails due to cross-bundle class identity)
function findUITransform(node: Node): UITransform | null {
    for (let i = 0; i < node.components.length; i++) {
        if (node.components[i].constructor.name === 'UITransform') {
            return node.components[i] as UITransform;
        }
    }
    return null;
}


// ─── Pre-computed levels (generated & validated by tools/generate-levels.js) ──
function getPrecomputedLevels(): LevelData[] {
    return [
        // Level 1: 5x5, 3 bamboos
        { size: 5, bamboos: [[2,1],[3,4],[0,1]], solution: [[2,2],[4,4],[0,2]], rowCounts: [1,0,1,0,1], colCounts: [0,0,2,0,1] },
        // Level 2: 5x5, 4 bamboos
        { size: 5, bamboos: [[2,1],[4,3],[0,0],[4,0]], solution: [[2,2],[4,4],[1,0],[3,0]], rowCounts: [0,1,1,1,1], colCounts: [2,0,1,0,1] },
        // Level 3: 5x5, 5 bamboos
        { size: 5, bamboos: [[3,3],[4,1],[0,2],[0,1],[1,4]], solution: [[4,3],[4,0],[1,2],[0,0],[0,4]], rowCounts: [2,1,0,0,2], colCounts: [2,0,1,1,1] },
        // Level 4: 6x6, 4 bamboos
        { size: 6, bamboos: [[5,2],[5,0],[2,3],[3,4]], solution: [[4,2],[4,0],[2,2],[4,4]], rowCounts: [0,0,1,0,3,0], colCounts: [1,0,2,0,1,0] },
        // Level 5: 6x6, 5 bamboos
        { size: 6, bamboos: [[3,2],[0,2],[1,3],[4,5],[1,0]], solution: [[4,2],[0,1],[1,4],[4,4],[2,0]], rowCounts: [1,1,1,0,2,0], colCounts: [1,1,1,0,2,0] },
        // Level 6: 6x6, 6 bamboos
        { size: 6, bamboos: [[1,0],[0,3],[4,2],[2,5],[4,4],[4,1]], solution: [[1,1],[0,4],[5,2],[2,4],[4,5],[4,0]], rowCounts: [1,1,1,0,2,1], colCounts: [1,1,1,0,2,1] },
        // Level 7: 7x7, 5 bamboos
        { size: 7, bamboos: [[5,3],[3,5],[0,2],[2,3],[4,2]], solution: [[5,4],[3,6],[0,1],[2,2],[4,1]], rowCounts: [1,0,1,1,1,1,0], colCounts: [0,2,1,0,1,0,1] },
        // Level 8: 7x7, 6 bamboos
        { size: 7, bamboos: [[5,3],[3,5],[1,3],[0,6],[2,1],[6,0]], solution: [[6,3],[3,6],[0,3],[0,5],[3,1],[6,1]], rowCounts: [2,0,0,2,0,0,2], colCounts: [0,2,0,2,0,1,1] },
        // Level 9: 7x7, 7 bamboos
        { size: 7, bamboos: [[4,2],[6,1],[0,3],[2,0],[6,5],[4,6],[5,1]], solution: [[4,3],[6,2],[1,3],[3,0],[6,6],[3,6],[5,0]], rowCounts: [0,1,0,2,1,1,2], colCounts: [2,0,1,2,0,0,2] },
        // Level 10: 8x8, 6 bamboos
        { size: 8, bamboos: [[6,2],[1,1],[6,0],[7,6],[5,5],[1,4]], solution: [[7,2],[2,1],[7,0],[7,7],[5,6],[2,4]], rowCounts: [0,0,2,0,0,1,0,3], colCounts: [1,1,1,0,1,0,1,1] },
        // Level 11: 8x8, 7 bamboos
        { size: 8, bamboos: [[4,4],[5,3],[1,7],[6,5],[6,7],[5,1],[2,1]], solution: [[3,4],[6,3],[0,7],[7,5],[7,7],[5,0],[3,1]], rowCounts: [1,0,0,2,0,1,1,2], colCounts: [1,1,0,1,1,1,0,2] },
        // Level 12: 8x8, 8 bamboos
        { size: 8, bamboos: [[7,4],[0,1],[6,7],[6,4],[4,1],[6,2],[3,5],[6,0]], solution: [[7,3],[0,2],[7,7],[5,4],[3,1],[5,2],[3,6],[7,0]], rowCounts: [1,0,0,2,0,2,0,3], colCounts: [1,1,2,1,1,0,1,1] },
    ];
}

@ccclass('FindPanda')
export class FindPanda extends Component {
    private screen: GameScreen = GameScreen.MENU;
    private currentLevel = 0;
    private lives = 3;
    private grid: CellState[][] = [];
    private levelData: LevelData | null = null;
    private levels: LevelData[] = [];
    private clearedLevels: Set<number> = new Set();

    // Design: portrait 720x1280 (will be set from visible size)
    private W = 720;
    private H = 1280;
    private cellSize = 60;
    private gridOriginX = 0;
    private gridOriginY = 0;

    private gfx: Graphics = null!;
    private labels: Map<string, Label> = new Map();
    private hintCooldown = false;
    private _ut: UITransform = null!;  // cached UITransform reference

    // Drag state
    private isDragging = false;
    private dragStartCell: { row: number, col: number } | null = null;
    private draggedCells: Set<string> = new Set();

    onLoad() {
        const vs = view.getVisibleSize();
        this.W = vs.width;
        this.H = vs.height;

        // Ensure UITransform covers full screen
        let ut = findUITransform(this.node);
        if (!ut) ut = this.node.addComponent(UITransform);
        ut.setContentSize(this.W, this.H);
        this._ut = ut;

        this.gfx = this.node.addComponent(Graphics);
        this.gfx.lineWidth = 2;

        this.levels = getPrecomputedLevels();
        this.showMenu();

        // Touch events with arrow functions for proper this binding
        this.node.on(Node.EventType.TOUCH_START, (event: EventTouch) => this.onTouchStart(event));
        this.node.on(Node.EventType.TOUCH_MOVE, (event: EventTouch) => this.onTouchMove(event));
        this.node.on(Node.EventType.TOUCH_END, (event: EventTouch) => this.onTouchEnd(event));
        this.node.on(Node.EventType.TOUCH_CANCEL, (event: EventTouch) => this.onTouchEnd(event));
    }

    // Coordinate conversion inlined into onTouch to avoid method lookup issues

    // ══════════════════════════════════════════════════════
    // RENDERING HELPERS
    // ══════════════════════════════════════════════════════

    private clearAll() {
        this.gfx.clear();
        for (const [, label] of this.labels) {
            if (label.node && label.node.isValid) label.node.destroy();
        }
        this.labels.clear();
    }

    private makeLabel(name: string, x: number, y: number, text: string, fontSize: number, color: Color, bold = false): Label {
        const n = new Node(name);
        n.parent = this.node;
        n.addComponent(UITransform);
        n.setPosition(x, y, 0);
        const l = n.addComponent(Label);
        l.string = text;
        l.fontSize = fontSize;
        l.color = color;
        l.isBold = bold;
        l.horizontalAlign = Label.HorizontalAlign.CENTER;
        l.verticalAlign = Label.VerticalAlign.CENTER;
        l.overflow = Label.Overflow.NONE;
        this.labels.set(name, l);
        return l;
    }

    private drawRoundRect(x: number, y: number, w: number, h: number, r: number) {
        const g = this.gfx;
        g.moveTo(x + r, y);
        g.lineTo(x + w - r, y);
        g.quadraticCurveTo(x + w, y, x + w, y + r);
        g.lineTo(x + w, y + h - r);
        g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        g.lineTo(x + r, y + h);
        g.quadraticCurveTo(x, y + h, x, y + h - r);
        g.lineTo(x, y + r);
        g.quadraticCurveTo(x, y, x + r, y);
        g.close();
    }


    // ══════════════════════════════════════════════════════
    // MENU SCREEN (Portrait)
    // ══════════════════════════════════════════════════════

    private showMenu() {
        this.screen = GameScreen.MENU;
        this.clearAll();
        const g = this.gfx;
        const W = this.W, H = this.H;

        // Background
        g.fillColor = CLR_BG;
        g.rect(-W / 2, -H / 2, W, H);
        g.fill();

        // Top decorative bar
        g.fillColor = new Color(60, 140, 60);
        g.rect(-W / 2, H / 2 - 60, W, 60);
        g.fill();

        // Title area (upper portion)
        const titleY = H * 0.2;
        this.makeLabel('title', 0, titleY, '找 熊 猫', 44, CLR_TITLE, true);
        this.makeLabel('subtitle', 0, titleY - 50, 'Find the Panda', 22, new Color(100, 140, 100));

        // Panda face (center)
        this.drawPandaFace(g, 0, titleY - 160, 60);

        // Play button (below panda)
        const btnY = titleY - 280;
        const btnW = 240, btnH = 60;
        g.fillColor = CLR_MENU_BTN;
        this.drawRoundRect(-btnW / 2, btnY - btnH / 2, btnW, btnH, 30);
        g.fill();
        this.makeLabel('play-btn', 0, btnY, '开 始 游 戏', 28, new Color(255, 255, 255), true);

        // Instruction
        this.makeLabel('inst', 0, btnY - 80, '在竹子旁边找到熊猫藏身的位置!', 16, new Color(120, 150, 120));
    }

    // ══════════════════════════════════════════════════════
    // LEVEL SELECT (Portrait)
    // ══════════════════════════════════════════════════════

    private showLevelSelect() {
        this.screen = GameScreen.LEVEL_SELECT;
        this.clearAll();
        const g = this.gfx;
        const W = this.W, H = this.H;

        g.fillColor = CLR_BG;
        g.rect(-W / 2, -H / 2, W, H);
        g.fill();

        // Top bar
        const barH = 55;
        g.fillColor = new Color(60, 140, 60);
        g.rect(-W / 2, H / 2 - barH, W, barH);
        g.fill();
        this.makeLabel('ls-title', 0, H / 2 - barH / 2, '选 择 关 卡', 26, new Color(255, 255, 255), true);

        // Back button
        const backW = 70, backH = 36;
        const backX = -W / 2 + 10, backY = H / 2 - barH + (barH - backH) / 2;
        g.fillColor = new Color(80, 130, 80);
        this.drawRoundRect(backX, backY, backW, backH, 8);
        g.fill();
        this.makeLabel('back-btn', backX + backW / 2, backY + backH / 2, '< 返回', 15, new Color(255, 255, 255));

        // Level grid (3 columns for portrait)
        const cols = 3;
        const btnW = Math.min(90, (W - 80) / cols - 15);
        const btnH = 80;
        const gapX = 15;
        const gapY = 15;
        const totalW = cols * btnW + (cols - 1) * gapX;
        const startX = -totalW / 2;
        const startY = H / 2 - barH - 30;

        for (let i = 0; i < this.levels.length; i++) {
            const row = Math.floor(i / cols);
            const col = i % cols;
            const x = startX + col * (btnW + gapX);
            const y = startY - row * (btnH + gapY);

            const isCleared = this.clearedLevels.has(i);
            g.fillColor = isCleared ? CLR_LEVEL_CLEARED : CLR_LEVEL_BTN;
            this.drawRoundRect(x, y - btnH, btnW, btnH, 10);
            g.fill();

            const cx = x + btnW / 2;
            const cy = y - btnH / 2;
            this.makeLabel(`lvl-${i}`, cx, cy + 10, `${i + 1}`, 26, new Color(255, 255, 255), true);
            this.makeLabel(`lvl-i-${i}`, cx, cy - 16, `${this.levels[i].size}x${this.levels[i].size}`, 13, new Color(220, 255, 220));
            if (isCleared) {
                this.makeLabel(`lvl-s-${i}`, cx, cy + 30, '✓', 14, new Color(255, 255, 255));
            }
        }
    }

    // ══════════════════════════════════════════════════════
    // GAME SCREEN (Portrait)
    // ══════════════════════════════════════════════════════

    private startLevel(levelIndex: number) {
        this.currentLevel = levelIndex;
        this.levelData = this.levels[levelIndex];
        this.lives = 3;
        this.hintCooldown = false;

        const s = this.levelData.size;
        this.grid = Array.from({ length: s }, () => Array(s).fill(CellState.EMPTY));
        for (const [r, c] of this.levelData.bamboos) {
            this.grid[r][c] = CellState.BAMBOO;
        }

        // Calculate cell size for portrait: grid should fit width with margins
        const availW = this.W - 80; // margins for row numbers
        const availH = this.H - 300; // top bar + hearts + col numbers + hint button
        this.cellSize = Math.min(
            Math.floor(availW / (s + 1)),
            Math.floor(availH / (s + 1))
        );
        this.cellSize = Math.min(this.cellSize, 72);

        const gridW = s * this.cellSize;
        const gridH = s * this.cellSize;
        this.gridOriginX = -gridW / 2;
        // Place grid in upper-center area of portrait screen
        this.gridOriginY = -gridH / 2 + 20;

        this.screen = GameScreen.PLAYING;
        this.render();
    }

    private render() {
        if (!this.levelData) return;
        this.clearAll();
        const g = this.gfx;
        const ld = this.levelData;
        const s = ld.size;
        const cs = this.cellSize;
        const ox = this.gridOriginX;
        const oy = this.gridOriginY;
        const W = this.W, H = this.H;

        // Background
        g.fillColor = CLR_BG;
        g.rect(-W / 2, -H / 2, W, H);
        g.fill();

        // Top bar
        const barH = 50;
        g.fillColor = new Color(60, 140, 60);
        g.rect(-W / 2, H / 2 - barH, W, barH);
        g.fill();
        this.makeLabel('lv-info', 0, H / 2 - barH / 2, `关卡 ${this.currentLevel + 1}`, 22, new Color(255, 255, 255), true);

        // Back
        const backX = -W / 2 + 8, backY = H / 2 - barH + 9;
        g.fillColor = new Color(80, 130, 80);
        this.drawRoundRect(backX, backY, 65, 32, 8);
        g.fill();
        this.makeLabel('g-back', backX + 32, backY + 16, '< 返回', 14, new Color(255, 255, 255));

        // Hearts
        let heartsStr = '';
        for (let i = 0; i < 3; i++) heartsStr += i < this.lives ? '❤️' : '🤍';
        this.makeLabel('hearts', 0, H / 2 - barH - 30, heartsStr, 22, new Color(255, 80, 80));

        // Column numbers (above grid)
        const colNumY = oy + s * cs + cs * 0.4;
        for (let c = 0; c < s; c++) {
            const x = ox + c * cs + cs / 2;
            let cur = 0;
            for (let r = 0; r < s; r++) if (this.grid[r][c] === CellState.PANDA) cur++;
            this.makeLabel(`c${c}`, x, colNumY, `${ld.colCounts[c]}`, 18,
                cur === ld.colCounts[c] ? CLR_NUM_COMPLETE : CLR_TEXT, true);
        }

        // Row numbers (left of grid)
        for (let r = 0; r < s; r++) {
            const x = ox - cs * 0.4;
            const y = oy + (s - 1 - r) * cs + cs / 2;
            let cur = 0;
            for (let c = 0; c < s; c++) if (this.grid[r][c] === CellState.PANDA) cur++;
            this.makeLabel(`r${r}`, x, y, `${ld.rowCounts[r]}`, 18,
                cur === ld.rowCounts[r] ? CLR_NUM_COMPLETE : CLR_TEXT, true);
        }

        // Grid background
        g.fillColor = CLR_GRID_BG;
        this.drawRoundRect(ox - 3, oy - 3, s * cs + 6, s * cs + 6, 8);
        g.fill();

        // Cells
        for (let r = 0; r < s; r++) {
            for (let c = 0; c < s; c++) {
                const x = ox + c * cs;
                const y = oy + (s - 1 - r) * cs;
                const state = this.grid[r][c];
                const pad = 2;

                switch (state) {
                    case CellState.EMPTY: g.fillColor = CLR_CELL_EMPTY; break;
                    case CellState.GRASS: g.fillColor = CLR_CELL_GRASS; break;
                    case CellState.BAMBOO: g.fillColor = CLR_CELL_BAMBOO; break;
                    case CellState.PANDA: g.fillColor = CLR_CELL_PANDA; break;
                }
                this.drawRoundRect(x + pad, y + pad, cs - pad * 2, cs - pad * 2, 6);
                g.fill();

                const cx = x + cs / 2;
                const cy = y + cs / 2;

                if (state === CellState.BAMBOO) this.drawBamboo(g, cx, cy, cs * 0.35);
                else if (state === CellState.PANDA) this.drawPandaFace(g, cx, cy, cs * 0.3);
                else if (state === CellState.GRASS) this.drawGrass(g, cx, cy, cs * 0.22);

                g.strokeColor = CLR_GRID_LINE;
                g.lineWidth = 1;
                g.rect(x + pad, y + pad, cs - pad * 2, cs - pad * 2);
                g.stroke();
            }
        }

        // Hint button (below grid)
        const hbW = 160, hbH = 44;
        const hbX = -hbW / 2, hbY = oy - 60;
        g.fillColor = this.hintCooldown ? CLR_LEVEL_LOCKED : CLR_HINT_BTN;
        this.drawRoundRect(hbX, hbY, hbW, hbH, 22);
        g.fill();
        this.makeLabel('hint', 0, hbY + hbH / 2, '💡 提示', 20, new Color(255, 255, 255), true);
    }

    // ─── Drawing ──────────────────────────────────────────

    private drawBamboo(g: Graphics, cx: number, cy: number, size: number) {
        const w = size * 0.3, h = size * 1.6;
        g.fillColor = new Color(180, 220, 80);
        this.drawRoundRect(cx - w / 2, cy - h / 2, w, h, 3);
        g.fill();
        g.strokeColor = new Color(140, 180, 60);
        g.lineWidth = 1.5;
        g.moveTo(cx - w / 2, cy - h * 0.15); g.lineTo(cx + w / 2, cy - h * 0.15); g.stroke();
        g.moveTo(cx - w / 2, cy + h * 0.15); g.lineTo(cx + w / 2, cy + h * 0.15); g.stroke();
        g.fillColor = new Color(100, 180, 60);
        g.moveTo(cx + w / 2, cy + h * 0.1);
        g.bezierCurveTo(cx + size * 0.6, cy + h * 0.3, cx + size * 0.7, cy + h * 0.1, cx + w / 2, cy + h * 0.15);
        g.fill();
        g.moveTo(cx - w / 2, cy - h * 0.1);
        g.bezierCurveTo(cx - size * 0.6, cy - h * 0.3, cx - size * 0.7, cy - h * 0.05, cx - w / 2, cy - h * 0.05);
        g.fill();
    }

    private drawPandaFace(g: Graphics, cx: number, cy: number, size: number) {
        g.fillColor = new Color(255, 255, 255);
        g.circle(cx, cy, size); g.fill();
        g.strokeColor = new Color(60, 60, 60); g.lineWidth = 1.5;
        g.circle(cx, cy, size); g.stroke();
        g.fillColor = new Color(40, 40, 40);
        g.circle(cx - size * 0.65, cy + size * 0.6, size * 0.35); g.fill();
        g.circle(cx + size * 0.65, cy + size * 0.6, size * 0.35); g.fill();
        g.ellipse(cx - size * 0.3, cy + size * 0.1, size * 0.25, size * 0.2); g.fill();
        g.ellipse(cx + size * 0.3, cy + size * 0.1, size * 0.25, size * 0.2); g.fill();
        g.fillColor = new Color(255, 255, 255);
        g.circle(cx - size * 0.25, cy + size * 0.15, size * 0.1); g.fill();
        g.circle(cx + size * 0.35, cy + size * 0.15, size * 0.1); g.fill();
        g.fillColor = new Color(40, 40, 40);
        g.ellipse(cx, cy - size * 0.15, size * 0.12, size * 0.08); g.fill();
        g.strokeColor = new Color(40, 40, 40); g.lineWidth = 1;
        g.moveTo(cx, cy - size * 0.22); g.lineTo(cx, cy - size * 0.35); g.stroke();
        g.arc(cx - size * 0.1, cy - size * 0.35, size * 0.1, 0, Math.PI, true); g.stroke();
        g.arc(cx + size * 0.1, cy - size * 0.35, size * 0.1, 0, Math.PI, true); g.stroke();
    }

    private drawGrass(g: Graphics, cx: number, cy: number, size: number) {
        g.strokeColor = new Color(80, 150, 80); g.lineWidth = 2;
        g.moveTo(cx, cy - size * 0.5);
        g.bezierCurveTo(cx, cy, cx + size * 0.1, cy + size * 0.3, cx, cy + size * 0.6); g.stroke();
        g.moveTo(cx - size * 0.3, cy - size * 0.3);
        g.bezierCurveTo(cx - size * 0.3, cy, cx - size * 0.15, cy + size * 0.2, cx - size * 0.25, cy + size * 0.5); g.stroke();
        g.moveTo(cx + size * 0.3, cy - size * 0.3);
        g.bezierCurveTo(cx + size * 0.3, cy, cx + size * 0.15, cy + size * 0.2, cx + size * 0.25, cy + size * 0.5); g.stroke();
    }

    // ══════════════════════════════════════════════════════
    // TOUCH HANDLING
    // ══════════════════════════════════════════════════════

    private touchToLocal(event: EventTouch): { x: number, y: number } | null {
        const touch = event.touch;
        if (!touch || !this._ut) return null;
        const uiLoc = touch.getUILocation();
        const v = new Vec3(); v.x = uiLoc.x; v.y = uiLoc.y; v.z = 0;
        const local = this._ut.convertToNodeSpaceAR(v);
        return { x: local.x, y: local.y };
    }

    private hitToGridCell(x: number, y: number): { row: number, col: number } | null {
        if (!this.levelData) return null;
        const s = this.levelData.size, cs = this.cellSize;
        const gx = x - this.gridOriginX, gy = y - this.gridOriginY;
        if (gx < 0 || gx >= s * cs || gy < 0 || gy >= s * cs) return null;
        const col = Math.floor(gx / cs);
        const row = s - 1 - Math.floor(gy / cs);
        if (row < 0 || row >= s || col < 0 || col >= s) return null;
        return { row, col };
    }

    onTouchStart(event: EventTouch) {
        const pos = this.touchToLocal(event);
        if (!pos) return;

        this.isDragging = false;
        this.dragStartCell = null;
        this.draggedCells.clear();

        if (this.screen === GameScreen.PLAYING) {
            const cell = this.hitToGridCell(pos.x, pos.y);
            if (cell && this.grid[cell.row][cell.col] !== CellState.BAMBOO) {
                this.dragStartCell = cell;
                this.draggedCells.add(`${cell.row},${cell.col}`);
            }
        }
    }

    onTouchMove(event: EventTouch) {
        if (this.screen !== GameScreen.PLAYING || !this.dragStartCell) return;
        const pos = this.touchToLocal(event);
        if (!pos) return;

        const cell = this.hitToGridCell(pos.x, pos.y);
        if (!cell) return;

        const key = `${cell.row},${cell.col}`;
        if (this.draggedCells.has(key)) return; // already processed this cell

        // Moved to a different cell → this is a drag
        this.isDragging = true;
        this.draggedCells.add(key);

        // Drag applies grass to empty cells (quick marking)
        const state = this.grid[cell.row][cell.col];
        if (state === CellState.EMPTY) {
            this.grid[cell.row][cell.col] = CellState.GRASS;
            this.render();
        }
    }

    onTouchEnd(event: EventTouch) {
        const pos = this.touchToLocal(event);
        if (!pos) return;
        const x = pos.x, y = pos.y;
        const W = this.W, H = this.H;

        if (this.isDragging) {
            // Drag ended — also apply grass to start cell if it was empty
            if (this.dragStartCell) {
                const { row, col } = this.dragStartCell;
                if (this.grid[row][col] === CellState.EMPTY) {
                    this.grid[row][col] = CellState.GRASS;
                    this.render();
                }
            }
            this.isDragging = false;
            this.dragStartCell = null;
            this.draggedCells.clear();
            return;
        }

        // ─── Tap (no drag) ───────────────────────────────
        this.dragStartCell = null;
        this.draggedCells.clear();

        if (this.screen === GameScreen.MENU) {
            const titleY = H * 0.2;
            const btnY = titleY - 280;
            if (x >= -120 && x <= 120 && y >= btnY - 30 && y <= btnY + 30) {
                this.showLevelSelect();
            }
        } else if (this.screen === GameScreen.LEVEL_SELECT) {
            const barH = 55;
            if (x >= -W/2 + 10 && x <= -W/2 + 80 && y >= H/2 - barH && y <= H/2) {
                this.showMenu();
                return;
            }
            const cols = 3;
            const btnW = Math.min(90, (W - 80) / cols - 15);
            const btnH = 80;
            const gapX = 15, gapY = 15;
            const totalW = cols * btnW + (cols - 1) * gapX;
            const startX = -totalW / 2;
            const startY = H / 2 - barH - 30;
            for (let i = 0; i < this.levels.length; i++) {
                const row = Math.floor(i / cols);
                const col = i % cols;
                const bx = startX + col * (btnW + gapX);
                const by = startY - row * (btnH + gapY);
                if (x >= bx && x <= bx + btnW && y >= by - btnH && y <= by) {
                    this.startLevel(i);
                    return;
                }
            }
        } else if (this.screen === GameScreen.PLAYING) {
            if (!this.levelData) return;
            // Back button
            if (x >= -W/2 + 8 && x <= -W/2 + 73 && y >= H/2 - 50 && y <= H/2) {
                this.showLevelSelect();
                return;
            }
            // Hint button
            const hbW = 160, hbH = 44;
            const hbX = -hbW / 2, hbY = this.gridOriginY - 60;
            if (x >= hbX && x <= hbX + hbW && y >= hbY && y <= hbY + hbH && !this.hintCooldown) {
                this.giveHint();
                return;
            }
            // Grid cell tap (cycle state)
            const cell = this.hitToGridCell(x, y);
            if (!cell) return;
            const { row: gridRow, col: gridCol } = cell;
            const state = this.grid[gridRow][gridCol];
            if (state === CellState.BAMBOO) return;
            if (state === CellState.EMPTY) {
                this.grid[gridRow][gridCol] = CellState.GRASS;
            } else if (state === CellState.GRASS) {
                this.grid[gridRow][gridCol] = CellState.PANDA;
                const isSolution = this.levelData.solution.some(([r, c]) => r === gridRow && c === gridCol);
                if (!isSolution) {
                    this.lives--;
                    this.scheduleOnce(() => {
                        this.grid[gridRow][gridCol] = CellState.EMPTY;
                        this.render();
                        if (this.lives <= 0) this.showLoseScreen();
                    }, 0.5);
                } else {
                    const allPlaced = this.levelData.solution.every(([r, c]) => this.grid[r][c] === CellState.PANDA);
                    if (allPlaced) this.scheduleOnce(() => this.showWinScreen(), 0.3);
                }
            } else if (state === CellState.PANDA) {
                this.grid[gridRow][gridCol] = CellState.EMPTY;
            }
            this.render();
        } else {
            // WIN or LOSE
            const btnW = 220, btnH = 55;
            if (x >= -btnW/2 && x <= btnW/2 && y >= -50 - btnH/2 && y <= -50 + btnH/2) {
                if (this.screen === GameScreen.WIN) {
                    if (this.currentLevel + 1 < this.levels.length) this.startLevel(this.currentLevel + 1);
                    else this.showLevelSelect();
                } else {
                    this.startLevel(this.currentLevel);
                }
                return;
            }
            if (x >= -btnW/2 && x <= btnW/2 && y >= -130 - btnH/2 && y <= -130 + btnH/2) {
                this.showLevelSelect();
            }
        }
    }

    // ══════════════════════════════════════════════════════
    // HINT
    // ══════════════════════════════════════════════════════

    private giveHint() {
        if (!this.levelData || this.hintCooldown) return;
        for (const [r, c] of this.levelData.solution) {
            if (this.grid[r][c] !== CellState.PANDA) {
                const adj = this.getAdj(r, c, this.levelData.size);
                for (const [ar, ac] of adj) {
                    if (this.grid[ar][ac] === CellState.EMPTY &&
                        !this.levelData.solution.some(([sr, sc]) => sr === ar && sc === ac) &&
                        !this.levelData.bamboos.some(([br, bc]) => br === ar && bc === ac)) {
                        this.grid[ar][ac] = CellState.GRASS;
                        this.hintCooldown = true;
                        this.scheduleOnce(() => { this.hintCooldown = false; this.render(); }, 3);
                        this.render();
                        return;
                    }
                }
                this.grid[r][c] = CellState.PANDA;
                this.hintCooldown = true;
                this.scheduleOnce(() => {
                    this.hintCooldown = false; this.render();
                    const allPlaced = this.levelData!.solution.every(([sr, sc]) => this.grid[sr][sc] === CellState.PANDA);
                    if (allPlaced) this.showWinScreen();
                }, 3);
                this.render();
                return;
            }
        }
    }

    private getAdj(r: number, c: number, size: number): [number, number][] {
        const a: [number, number][] = [];
        if (r > 0) a.push([r - 1, c]);
        if (r < size - 1) a.push([r + 1, c]);
        if (c > 0) a.push([r, c - 1]);
        if (c < size - 1) a.push([r, c + 1]);
        return a;
    }

    // ══════════════════════════════════════════════════════
    // WIN / LOSE (Portrait)
    // ══════════════════════════════════════════════════════

    private showWinScreen() {
        this.screen = GameScreen.WIN;
        this.clearedLevels.add(this.currentLevel);
        this.clearAll();
        const g = this.gfx;
        const W = this.W, H = this.H;

        g.fillColor = CLR_BG;
        g.rect(-W / 2, -H / 2, W, H);
        g.fill();

        this.makeLabel('w-t', 0, 200, '恭喜过关!', 40, CLR_TITLE, true);
        this.drawPandaFace(g, 0, 80, 55);
        this.makeLabel('w-l', 0, 0, `关卡 ${this.currentLevel + 1} 完成`, 24, new Color(100, 160, 100));

        const stars = this.lives === 3 ? '⭐⭐⭐' : this.lives === 2 ? '⭐⭐' : '⭐';
        this.makeLabel('w-s', 0, -30, stars, 30, new Color(255, 215, 0));

        const btnW = 220, btnH = 55;
        if (this.currentLevel + 1 < this.levels.length) {
            g.fillColor = CLR_MENU_BTN;
            this.drawRoundRect(-btnW / 2, -50 - btnH / 2, btnW, btnH, 28);
            g.fill();
            this.makeLabel('next', 0, -50, '下一关 →', 24, new Color(255, 255, 255), true);
        }

        g.fillColor = new Color(150, 150, 150);
        this.drawRoundRect(-btnW / 2, -130 - btnH / 2, btnW, btnH, 28);
        g.fill();
        this.makeLabel('back-r', 0, -130, '返回关卡', 22, new Color(255, 255, 255));
    }

    private showLoseScreen() {
        this.screen = GameScreen.LOSE;
        this.clearAll();
        const g = this.gfx;
        const W = this.W, H = this.H;

        g.fillColor = CLR_BG;
        g.rect(-W / 2, -H / 2, W, H);
        g.fill();

        this.makeLabel('l-t', 0, 200, '游戏结束', 40, new Color(200, 80, 80), true);
        this.makeLabel('l-m', 0, 140, '生命用完了...', 22, new Color(150, 100, 100));
        this.drawPandaFace(g, 0, 40, 50);

        const btnW = 220, btnH = 55;
        g.fillColor = CLR_MENU_BTN;
        this.drawRoundRect(-btnW / 2, -50 - btnH / 2, btnW, btnH, 28);
        g.fill();
        this.makeLabel('retry', 0, -50, '重新挑战', 24, new Color(255, 255, 255), true);

        g.fillColor = new Color(150, 150, 150);
        this.drawRoundRect(-btnW / 2, -130 - btnH / 2, btnW, btnH, 28);
        g.fill();
        this.makeLabel('back-l', 0, -130, '返回关卡', 22, new Color(255, 255, 255));
    }
}
