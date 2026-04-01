#!/usr/bin/env node
/**
 * Level generator for "Find Panda" puzzle game.
 * Generates levels with guaranteed unique solutions following all rules:
 * 1. Each bamboo pairs with exactly one adjacent panda (orthogonal)
 * 2. Each panda pairs with exactly one bamboo
 * 3. Pandas can't touch each other (including diagonals)
 * 4. Row/column counts match
 */

function getOrthogonal(r, c, size) {
    const adj = [];
    if (r > 0) adj.push([r - 1, c]);
    if (r < size - 1) adj.push([r + 1, c]);
    if (c > 0) adj.push([r, c - 1]);
    if (c < size - 1) adj.push([r, c + 1]);
    return adj;
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// Check if a panda can be placed at (r,c) without touching existing pandas
function canPlacePanda(r, c, pandas, size) {
    for (const [pr, pc] of pandas) {
        if (Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1) return false;
    }
    return true;
}

// Step 1: Place N pandas with no adjacency (including diagonals)
function placePandas(size, count) {
    const positions = [];
    for (let r = 0; r < size; r++)
        for (let c = 0; c < size; c++)
            positions.push([r, c]);

    const pandas = [];

    function backtrack(startIdx) {
        if (pandas.length === count) return true;

        // Shuffle remaining positions for randomness
        const remaining = positions.slice(startIdx);
        shuffle(remaining);

        for (const [r, c] of remaining) {
            if (canPlacePanda(r, c, pandas, size)) {
                pandas.push([r, c]);
                if (backtrack(0)) return true; // restart search from 0 for randomness
                pandas.pop();
            }
        }
        return false;
    }

    // Simpler random approach: try placing one by one
    for (let attempt = 0; attempt < 200; attempt++) {
        pandas.length = 0;
        const shuffled = shuffle([...positions]);

        for (const [r, c] of shuffled) {
            if (pandas.length >= count) break;
            if (canPlacePanda(r, c, pandas, size)) {
                pandas.push([r, c]);
            }
        }

        if (pandas.length === count) return pandas;
    }

    return null;
}

// Step 2: Assign a bamboo to each panda
// Extra constraint: a bamboo cell must not be orthogonally adjacent to any OTHER panda
// (it's fine being adjacent to its own paired panda — that's required)
function assignBamboos(pandas, size) {
    const pandaSet = new Set(pandas.map(([r, c]) => `${r},${c}`));
    const bambooSet = new Set();
    const bamboos = [];

    for (let pi = 0; pi < pandas.length; pi++) {
        const [pr, pc] = pandas[pi];
        const adj = shuffle(getOrthogonal(pr, pc, size));
        let placed = false;
        for (const [ar, ac] of adj) {
            const key = `${ar},${ac}`;
            if (pandaSet.has(key) || bambooSet.has(key)) continue;

            // Check this bamboo position is not adjacent to any OTHER panda
            const otherAdj = getOrthogonal(ar, ac, size);
            const adjPandaCount = otherAdj.filter(([r, c]) => pandaSet.has(`${r},${c}`)).length;
            // It should only be adjacent to exactly 1 panda (its own)
            if (adjPandaCount !== 1) continue;

            bamboos.push([ar, ac]);
            bambooSet.add(key);
            placed = true;
            break;
        }
        if (!placed) return null;
    }

    return bamboos;
}

// Step 3: Compute row/col counts
function computeCounts(pandas, size) {
    const rowCounts = Array(size).fill(0);
    const colCounts = Array(size).fill(0);
    for (const [r, c] of pandas) {
        rowCounts[r]++;
        colCounts[c]++;
    }
    return { rowCounts, colCounts };
}

// Step 4: Verify unique solution via backtracking
function verifyUniqueSolution(bamboos, rowCounts, colCounts, size) {
    const bambooSet = new Set(bamboos.map(([r, c]) => `${r},${c}`));

    // For each bamboo, find all candidate panda positions (orthogonal, not a bamboo)
    const candidates = bamboos.map(([br, bc]) => {
        return getOrthogonal(br, bc, size).filter(([r, c]) => !bambooSet.has(`${r},${c}`));
    });

    let solutionCount = 0;
    const placed = [];          // [r, c] of placed pandas
    const usedCells = new Set();

    function canPlace(r, c) {
        // Check 8-directional non-adjacency with all placed pandas
        for (const [pr, pc] of placed) {
            if (Math.abs(pr - r) <= 1 && Math.abs(pc - c) <= 1) return false;
        }
        return true;
    }

    function backtrack(idx) {
        if (solutionCount > 1) return; // early exit
        if (idx === bamboos.length) {
            // Verify row/col counts
            const rc = Array(size).fill(0);
            const cc = Array(size).fill(0);
            for (const [r, c] of placed) { rc[r]++; cc[c]++; }
            for (let i = 0; i < size; i++) {
                if (rc[i] !== rowCounts[i] || cc[i] !== colCounts[i]) return;
            }
            solutionCount++;
            return;
        }

        for (const [r, c] of candidates[idx]) {
            const key = `${r},${c}`;
            if (usedCells.has(key)) continue;
            if (!canPlace(r, c)) continue;

            placed.push([r, c]);
            usedCells.add(key);
            backtrack(idx + 1);
            placed.pop();
            usedCells.delete(key);
        }
    }

    backtrack(0);
    return solutionCount === 1;
}

// Full level generation
function generateLevel(size, pandaCount) {
    for (let attempt = 0; attempt < 500; attempt++) {
        // Step 1: Place pandas
        const pandas = placePandas(size, pandaCount);
        if (!pandas) continue;

        // Step 2: Assign bamboos
        const bamboos = assignBamboos(pandas, size);
        if (!bamboos) continue;

        // Step 3: Compute counts
        const { rowCounts, colCounts } = computeCounts(pandas, size);

        // Step 4: Verify uniqueness
        if (verifyUniqueSolution(bamboos, rowCounts, colCounts, size)) {
            return { size, bamboos, solution: pandas, rowCounts, colCounts };
        }
    }
    return null;
}

// Validate a level follows all rules
function validateLevel(level) {
    const { size, bamboos, solution, rowCounts, colCounts } = level;
    const errors = [];

    // Rule 3: No pandas adjacent (including diagonal)
    for (let i = 0; i < solution.length; i++) {
        for (let j = i + 1; j < solution.length; j++) {
            const [r1, c1] = solution[i];
            const [r2, c2] = solution[j];
            if (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1) {
                errors.push(`Pandas at (${r1},${c1}) and (${r2},${c2}) are adjacent!`);
            }
        }
    }

    // Rule 1 & 2: Each bamboo has exactly one adjacent panda
    const pandaSet = new Set(solution.map(([r, c]) => `${r},${c}`));
    for (const [br, bc] of bamboos) {
        const adj = getOrthogonal(br, bc, size);
        const adjPandas = adj.filter(([r, c]) => pandaSet.has(`${r},${c}`));
        if (adjPandas.length !== 1) {
            errors.push(`Bamboo at (${br},${bc}) has ${adjPandas.length} adjacent pandas (expected 1)`);
        }
    }

    // Rule 4: Row/col counts match
    const rc = Array(size).fill(0);
    const cc = Array(size).fill(0);
    for (const [r, c] of solution) { rc[r]++; cc[c]++; }
    for (let i = 0; i < size; i++) {
        if (rc[i] !== rowCounts[i]) errors.push(`Row ${i}: expected ${rowCounts[i]} pandas, got ${rc[i]}`);
        if (cc[i] !== colCounts[i]) errors.push(`Col ${i}: expected ${colCounts[i]} pandas, got ${cc[i]}`);
    }

    // Bamboo count == panda count
    if (bamboos.length !== solution.length) {
        errors.push(`Bamboo count (${bamboos.length}) != panda count (${solution.length})`);
    }

    return errors;
}

// ─── Main ─────────────────────────────────────────────────
const configs = [
    { size: 5, pandas: 3 },   // Level 1
    { size: 5, pandas: 4 },   // Level 2
    { size: 5, pandas: 5 },   // Level 3
    { size: 6, pandas: 4 },   // Level 4
    { size: 6, pandas: 5 },   // Level 5
    { size: 6, pandas: 6 },   // Level 6
    { size: 7, pandas: 5 },   // Level 7
    { size: 7, pandas: 6 },   // Level 8
    { size: 7, pandas: 7 },   // Level 9
    { size: 8, pandas: 6 },   // Level 10
    { size: 8, pandas: 7 },   // Level 11
    { size: 8, pandas: 8 },   // Level 12
];

console.log('Generating levels...\n');

const levels = [];
for (let i = 0; i < configs.length; i++) {
    const cfg = configs[i];
    process.stdout.write(`Level ${i + 1} (${cfg.size}x${cfg.size}, ${cfg.pandas} pandas)... `);

    const level = generateLevel(cfg.size, cfg.pandas);
    if (!level) {
        console.log('FAILED!');
        process.exit(1);
    }

    // Validate
    const errors = validateLevel(level);
    if (errors.length > 0) {
        console.log('VALIDATION FAILED:');
        errors.forEach(e => console.log('  - ' + e));
        process.exit(1);
    }

    console.log('OK ✓');
    levels.push(level);
}

// Output TypeScript code
console.log('\n// ─── Generated Level Data (paste into FindPanda.ts) ───\n');
console.log('function getPrecomputedLevels(): LevelData[] {');
console.log('    return [');
for (let i = 0; i < levels.length; i++) {
    const l = levels[i];
    const bambooStr = l.bamboos.map(([r, c]) => `[${r},${c}]`).join(',');
    const solStr = l.solution.map(([r, c]) => `[${r},${c}]`).join(',');
    const rcStr = l.rowCounts.join(',');
    const ccStr = l.colCounts.join(',');
    console.log(`        // Level ${i + 1}: ${l.size}x${l.size}, ${l.bamboos.length} bamboos`);
    console.log(`        { size: ${l.size}, bamboos: [${bambooStr}], solution: [${solStr}], rowCounts: [${rcStr}], colCounts: [${ccStr}] },`);
}
console.log('    ];');
console.log('}');
