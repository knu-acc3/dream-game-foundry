// Handcrafted, network-free puzzle rules, shared by the preview and tests.
export const LEVELS = [
	["#######", "#.....#", "#..g..#", "#..b..#", "#..p..#", "#.....#", "#######"],
	["#######", "#.....#", "#.g.g.#", "#.b.b.#", "#..p..#", "#.....#", "#######"],
	[
		"########",
		"#......#",
		"#.g.g..#",
		"#..bb..#",
		"#......#",
		"#..p...#",
		"########",
	],
];
export function puzzleState(rows) {
	const state = {
		width: rows[0].length,
		height: rows.length,
		walls: [],
		goals: [],
		boxes: [],
		player: 0,
		moves: 0,
		pushes: 0,
	};
	rows.forEach((row, y) =>
		[...row].forEach((tile, x) => {
			const cell = y * state.width + x;
			if (tile === "#") state.walls.push(cell);
			if (tile === "g") state.goals.push(cell);
			if (tile === "b") state.boxes.push(cell);
			if (tile === "p") state.player = cell;
		}),
	);
	return state;
}
export function movePuzzle(state, dx, dy) {
	if (Math.abs(dx) + Math.abs(dy) !== 1) return state;
	const x = (state.player % state.width) + dx,
		y = Math.floor(state.player / state.width) + dy;
	if (x < 0 || x >= state.width || y < 0 || y >= state.height) return state;
	const next = y * state.width + x;
	if (state.walls.includes(next)) return state;
	const box = state.boxes.indexOf(next),
		boxes = [...state.boxes];
	if (box >= 0) {
		const bx = x + dx,
			by = y + dy,
			destination = by * state.width + bx;
		if (
			bx < 0 ||
			bx >= state.width ||
			by < 0 ||
			by >= state.height ||
			state.walls.includes(destination) ||
			boxes.includes(destination)
		)
			return state;
		boxes[box] = destination;
	}
	return {
		...state,
		player: next,
		boxes,
		moves: state.moves + 1,
		pushes: state.pushes + (box >= 0 ? 1 : 0),
	};
}
export function puzzleSolved(state) {
	return state.goals.every((cell) => state.boxes.includes(cell));
}

export const PUZZLE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ghost Garden</title><style>
*{box-sizing:border-box}body{margin:0;background:#17223a;color:#f0eafa;font:16px system-ui;text-align:center;padding:18px;min-height:100vh}h1{font-size:24px;margin:0 0 4px;color:#ded0ff}p{font-size:13px;line-height:1.5;margin:8px auto;max-width:380px;color:#b9bfd6}#board{display:grid;grid-auto-rows:1fr;gap:3px;max-width:292px;margin:14px auto;width:min(76vw,292px);aspect-ratio:1}#board div{border-radius:5px;display:grid;place-items:center;font-size:clamp(16px,5vw,26px);background:#263650;position:relative}.wall{background:#0f182b!important;box-shadow:inset 0 2px #354367}.goal{background:#36405f!important}.box{background:#a48bd0!important;color:#1c1730;box-shadow:inset 0 -4px #755eaa}.box.goal{background:#d4ef93!important;color:#273c20}button,select{font:inherit;color:#e7e2f7;background:#293b59;border:1px solid #69708d;border-radius:8px;padding:8px 12px;cursor:pointer;touch-action:manipulation}button:focus-visible,select:focus-visible{outline:3px solid #d4ef93}button:disabled{opacity:.4}#pad{display:flex;gap:7px;justify-content:center;margin:10px}#pad button{min-width:44px}#win{color:#d4ef93;font-weight:700;min-height:22px}#next{background:#d4ef93;color:#17223a}label{font-size:13px}#meta{font-size:13px;color:#d4ef93}@media(max-height:550px){#board{width:190px;margin:8px auto}body{padding:10px}p{margin:5px auto}#pad{margin:5px}h1{font-size:20px}}
</style></head><body><h1>Ghost Garden</h1><p>Guide the little ghost. Push each crystal onto a glowing flower. You can push, but never pull.</p><label>Garden <select id="level"><option value="0">1 · First bloom</option><option value="1">2 · Twin blossoms</option><option value="2">3 · A little detour</option></select></label><div id="board" role="img" aria-label="Puzzle board"></div><div id="meta" aria-live="polite"></div><div id="pad" aria-label="Move the ghost"><button data-d="-1,0" aria-label="Move left">←</button><button data-d="0,-1" aria-label="Move up">↑</button><button data-d="0,1" aria-label="Move down">↓</button><button data-d="1,0" aria-label="Move right">→</button></div><button id="undo">Undo</button> <button id="reset">Restart garden</button> <button id="next" hidden>Next garden</button><div id="win" role="status"></div><p>Arrow keys / WASD · Z to undo · R to restart<br>Handcrafted offline game · No account or credits needed</p><script>
const LEVELS=${JSON.stringify(LEVELS)};
${puzzleState.toString()}
${movePuzzle.toString()}
${puzzleSolved.toString()}
let index=0,state=puzzleState(LEVELS[0]),history=[];
const board=document.getElementById('board'),level=document.getElementById('level');
function draw(){board.style.gridTemplateColumns='repeat('+state.width+',1fr)';board.style.aspectRatio=state.width+'/'+state.height;board.replaceChildren();for(let cell=0;cell<state.width*state.height;cell++){const tile=document.createElement('div');const wall=state.walls.includes(cell),goal=state.goals.includes(cell),box=state.boxes.includes(cell),player=state.player===cell;tile.className=[wall?'wall':'',goal?'goal':'',box?'box':''].join(' ');tile.textContent=player?'♟':box?'◆':goal?'✳':'';board.append(tile)}const won=puzzleSolved(state);board.setAttribute('aria-label','Garden '+(index+1)+', '+state.moves+' moves, '+state.boxes.filter(c=>state.goals.includes(c)).length+' of '+state.goals.length+' flowers filled');document.getElementById('meta').textContent=state.moves+' moves · '+state.pushes+' pushes';document.getElementById('undo').disabled=!history.length;document.getElementById('win').textContent=won?(index===LEVELS.length-1?'Every garden is glowing. Beautifully done!':'The garden is glowing!'):'';document.getElementById('next').hidden=!won||index===LEVELS.length-1;}
function reset(){state=puzzleState(LEVELS[index]);history=[];draw()}
function move(dx,dy){if(puzzleSolved(state))return;const next=movePuzzle(state,dx,dy);if(next!==state){history.push(state);if(history.length>300)history.shift();state=next;draw()}}
function undo(){if(history.length){state=history.pop();draw()}}
level.onchange=()=>{index=Number(level.value);reset()};document.getElementById('reset').onclick=reset;document.getElementById('undo').onclick=undo;document.getElementById('next').onclick=()=>{index=Math.min(index+1,LEVELS.length-1);level.value=String(index);reset()};document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>move(...b.dataset.d.split(',').map(Number)));
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT')return;const keys={ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],a:[-1,0],w:[0,-1],s:[0,1],d:[1,0]};const direction=keys[e.key]||keys[e.key.toLowerCase()];if(direction){e.preventDefault();move(...direction)}if(e.key.toLowerCase()==='z'){e.preventDefault();undo()}if(e.key.toLowerCase()==='r'){e.preventDefault();reset()}});draw();
<\/script></body></html>`;
