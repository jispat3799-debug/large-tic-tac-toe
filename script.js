// Game State
let board = [];
let currentPlayer = 1; // 1 = player, 2 = AI
let gameOver = false;
let playerShape = null; // Custom shape image or null for default
let difficulty = 'medium'; // 'easy' | 'medium' | 'hard'
let keys = 0; // keys used to play Flappy Bird
let isDrawing = false;
let drawingTool = 'pen'; // 'pen' or 'eraser'
let canvas = null;
let ctx = null;

// Flappy Bird state
let flappyCanvas = null;
let flappyCtx = null;
let flappyAnimationId = null;
let flappyRunning = false;
let flappyBirdY = 0;
let flappyBirdVel = 0;
let flappyPipes = [];
let flappyFrame = 0;
let flappyScore = 0;

const FLAPPY_GRAVITY = 0.4;
const FLAPPY_JUMP = -7;
const FLAPPY_PIPE_GAP = 120;
const FLAPPY_PIPE_WIDTH = 50;
const FLAPPY_PIPE_SPEED = 2;

// Board size
const BOARD_SIZE = 6;
const WIN_LENGTH = 6;

// Initialize game
function initGame() {
    // Reset board
    board = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(0));
    currentPlayer = 1;
    gameOver = false;
    playerShape = null;
    difficulty = document.getElementById('difficultySelect').value;
    
    // Show shape drawing modal
    document.getElementById('shapeModal').classList.remove('hidden');
    
    // Initialize canvas
    initCanvas();
    
    // Render empty board
    renderBoard();
    
    // Update status
    updateStatus('Draw your custom shape to begin!');
}

// Initialize canvas for drawing
function initCanvas() {
    canvas = document.getElementById('shapeCanvas');
    
    // Clear any existing event listeners by cloning and replacing (fresh canvas each time)
    const newCanvas = canvas.cloneNode(true);
    canvas.parentNode.replaceChild(newCanvas, canvas);
    canvas = newCanvas;
    
    // Get context from the NEW canvas (the one actually in the DOM)
    ctx = canvas.getContext('2d');
    
    // Set canvas background to white
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Set drawing styles
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Add event listeners
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseleave', stopDrawing);
    
    // Touch events for mobile
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
}

// Drawing functions
function startDrawing(e) {
    e.preventDefault();
    isDrawing = true;
    const point = getPointFromEvent(e);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
}

function draw(e) {
    if (!isDrawing) return;
    e.preventDefault();
    
    const point = getPointFromEvent(e);
    
    if (drawingTool === 'pen') {
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 8;
        ctx.globalCompositeOperation = 'source-over';
    } else if (drawingTool === 'eraser') {
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 20;
        ctx.globalCompositeOperation = 'destination-out';
    }
    
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
}

function stopDrawing() {
    if (isDrawing) {
        isDrawing = false;
        ctx.beginPath();
    }
}

function getPointFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    if (e.touches) {
        return {
            x: (e.touches[0].clientX - rect.left) * scaleX,
            y: (e.touches[0].clientY - rect.top) * scaleY
        };
    }
    
    return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
    };
}

// Touch event handlers
function handleTouchStart(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousedown', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function handleTouchMove(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const mouseEvent = new MouseEvent('mousemove', {
        clientX: touch.clientX,
        clientY: touch.clientY
    });
    canvas.dispatchEvent(mouseEvent);
}

function handleTouchEnd(e) {
    e.preventDefault();
    const mouseEvent = new MouseEvent('mouseup', {});
    canvas.dispatchEvent(mouseEvent);
}

// Tool selection
document.getElementById('penTool').addEventListener('click', () => {
    drawingTool = 'pen';
    document.getElementById('penTool').classList.add('active');
    document.getElementById('eraserTool').classList.remove('active');
});

document.getElementById('eraserTool').addEventListener('click', () => {
    drawingTool = 'eraser';
    document.getElementById('eraserTool').classList.add('active');
    document.getElementById('penTool').classList.remove('active');
});

document.getElementById('clearCanvas').addEventListener('click', () => {
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#2c3e50';
    ctx.globalCompositeOperation = 'source-over';
});

// Save custom shape
document.getElementById('saveShape').addEventListener('click', () => {
    // Check if canvas has any drawing
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hasDrawing = imageData.data.some((channel, index) => {
        return index % 4 !== 3 && channel !== 255; // Check if not all white
    });
    
    if (hasDrawing) {
        // Convert canvas to image
        playerShape = canvas.toDataURL('image/png');
    }
    
    difficulty = document.getElementById('difficultySelect').value;
    document.getElementById('shapeModal').classList.add('hidden');
    updateStatus('Your turn! Click a cell to place your mark.');
});

// Skip custom shape
document.getElementById('skipShape').addEventListener('click', () => {
    playerShape = null;
    difficulty = document.getElementById('difficultySelect').value;
    document.getElementById('shapeModal').classList.add('hidden');
    updateStatus('Your turn! Click a cell to place your mark.');
});

// Render board
function renderBoard() {
    const boardElement = document.getElementById('gameBoard');
    boardElement.innerHTML = '';
    
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            const cell = document.createElement('button');
            cell.className = 'cell';
            cell.setAttribute('data-row', row);
            cell.setAttribute('data-col', col);
            cell.setAttribute('aria-label', `Cell ${row + 1}, ${col + 1}`);
            
            const value = board[row][col];
            
            if (value === 1) {
                // Player's mark
                cell.classList.add('occupied', 'player');
                if (playerShape) {
                    const img = document.createElement('img');
                    img.src = playerShape;
                    img.alt = 'Player mark';
                    cell.appendChild(img);
                } else {
                    cell.textContent = 'X';
                }
            } else if (value === 2) {
                // AI's mark
                cell.classList.add('occupied', 'ai');
                cell.textContent = 'O';
            }
            
            if (gameOver) {
                cell.classList.add('game-over');
            }
            
            cell.addEventListener('click', () => handleCellClick(row, col));
            boardElement.appendChild(cell);
        }
    }
}

// Handle cell click
function handleCellClick(row, col) {
    if (gameOver || board[row][col] !== 0 || currentPlayer !== 1) {
        return;
    }
    
    // Place player's mark
    board[row][col] = 1;
    renderBoard();
    
    // Check for win
    const winResult = checkWin();
    if (winResult) {
        endGame('You win! 🎉', winResult);
        return;
    }
    
    // Check for draw
    if (isBoardFull()) {
        endGame("It's a draw! 🤝", null);
        return;
    }
    
    // Switch to AI
    currentPlayer = 2;
    updateStatus('AI is thinking...');
    document.getElementById('aiThinking').classList.remove('hidden');
    
    // AI move with delay for better UX
    setTimeout(() => {
        aiMove();
        document.getElementById('aiThinking').classList.add('hidden');
        
        const winResult = checkWin();
        if (winResult) {
            endGame('AI wins! 😔', winResult);
            return;
        }
        
        if (isBoardFull()) {
            endGame("It's a draw! 🤝", null);
            return;
        }
        
        currentPlayer = 1;
        updateStatus('Your turn!');
    }, 500);
}

// Check for win
function checkWin() {
    // Check rows
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col <= BOARD_SIZE - WIN_LENGTH; col++) {
            const player = board[row][col];
            if (player === 0) continue;
            
            let count = 1;
            for (let i = 1; i < WIN_LENGTH; i++) {
                if (board[row][col + i] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            if (count === WIN_LENGTH) {
                return {
                    type: 'row',
                    row: row,
                    startCol: col,
                    player: player
                };
            }
        }
    }
    
    // Check columns
    for (let col = 0; col < BOARD_SIZE; col++) {
        for (let row = 0; row <= BOARD_SIZE - WIN_LENGTH; row++) {
            const player = board[row][col];
            if (player === 0) continue;
            
            let count = 1;
            for (let i = 1; i < WIN_LENGTH; i++) {
                if (board[row + i][col] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            if (count === WIN_LENGTH) {
                return {
                    type: 'col',
                    col: col,
                    startRow: row,
                    player: player
                };
            }
        }
    }
    
    // Check main diagonal (top-left to bottom-right)
    for (let row = 0; row <= BOARD_SIZE - WIN_LENGTH; row++) {
        for (let col = 0; col <= BOARD_SIZE - WIN_LENGTH; col++) {
            const player = board[row][col];
            if (player === 0) continue;
            
            let count = 1;
            for (let i = 1; i < WIN_LENGTH; i++) {
                if (board[row + i][col + i] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            if (count === WIN_LENGTH) {
                return {
                    type: 'diag-main',
                    startRow: row,
                    startCol: col,
                    player: player
                };
            }
        }
    }
    
    // Check anti-diagonal (top-right to bottom-left)
    for (let row = 0; row <= BOARD_SIZE - WIN_LENGTH; row++) {
        for (let col = WIN_LENGTH - 1; col < BOARD_SIZE; col++) {
            const player = board[row][col];
            if (player === 0) continue;
            
            let count = 1;
            for (let i = 1; i < WIN_LENGTH; i++) {
                if (board[row + i][col - i] === player) {
                    count++;
                } else {
                    break;
                }
            }
            
            if (count === WIN_LENGTH) {
                return {
                    type: 'diag-anti',
                    startRow: row,
                    startCol: col,
                    player: player
                };
            }
        }
    }
    
    return null;
}

// Highlight winning line
function highlightWinningLine(winResult) {
    const cells = document.querySelectorAll('.cell');
    
    cells.forEach(cell => {
        const row = parseInt(cell.getAttribute('data-row'));
        const col = parseInt(cell.getAttribute('data-col'));
        
        let isWinning = false;
        
        if (winResult.type === 'row' && row === winResult.row) {
            if (col >= winResult.startCol && col < winResult.startCol + WIN_LENGTH) {
                isWinning = true;
            }
        } else if (winResult.type === 'col' && col === winResult.col) {
            if (row >= winResult.startRow && row < winResult.startRow + WIN_LENGTH) {
                isWinning = true;
            }
        } else if (winResult.type === 'diag-main') {
            const diff = row - winResult.startRow;
            if (diff === col - winResult.startCol && diff >= 0 && diff < WIN_LENGTH) {
                isWinning = true;
            }
        } else if (winResult.type === 'diag-anti') {
            const diff = row - winResult.startRow;
            if (diff === winResult.startCol - col && diff >= 0 && diff < WIN_LENGTH) {
                isWinning = true;
            }
        }
        
        if (isWinning) {
            cell.classList.add('winning');
        }
    });
}

// Check if board is full
function isBoardFull() {
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (board[row][col] === 0) {
                return false;
            }
        }
    }
    return true;
}

// Get all empty cells
function getEmptyCells() {
    const cells = [];
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (board[row][col] === 0) cells.push([row, col]);
        }
    }
    return cells;
}

// AI Move - delegates by difficulty
function aiMove() {
    if (difficulty === 'easy') {
        aiMoveEasy();
    } else if (difficulty === 'medium') {
        aiMoveMedium();
    } else {
        aiMoveHard();
    }
}

// Easy: random move
function aiMoveEasy() {
    const empty = getEmptyCells();
    if (empty.length === 0) return;
    const [row, col] = empty[Math.floor(Math.random() * empty.length)];
    board[row][col] = 2;
    renderBoard();
}

// Medium: win/block, then center, corners, random
function aiMoveMedium() {
    const aiWinMove = findWinningMove(2);
    if (aiWinMove) {
        board[aiWinMove.row][aiWinMove.col] = 2;
        renderBoard();
        return;
    }
    const playerWinMove = findWinningMove(1);
    if (playerWinMove) {
        board[playerWinMove.row][playerWinMove.col] = 2;
        renderBoard();
        return;
    }
    const centerCells = [[2, 2], [2, 3], [3, 2], [3, 3]];
    const corners = [[0, 0], [0, 5], [5, 0], [5, 5]];
    for (const [row, col] of centerCells) {
        if (board[row][col] === 0) {
            board[row][col] = 2;
            renderBoard();
            return;
        }
    }
    const shuffledCorners = [...corners].sort(() => Math.random() - 0.5);
    for (const [row, col] of shuffledCorners) {
        if (board[row][col] === 0) {
            board[row][col] = 2;
            renderBoard();
            return;
        }
    }
    const empty = getEmptyCells();
    if (empty.length > 0) {
        const [row, col] = empty[Math.floor(Math.random() * empty.length)];
        board[row][col] = 2;
        renderBoard();
    }
}

// Hard: win/block, then minimax
function aiMoveHard() {
    const aiWinMove = findWinningMove(2);
    if (aiWinMove) {
        board[aiWinMove.row][aiWinMove.col] = 2;
        renderBoard();
        return;
    }
    const playerWinMove = findWinningMove(1);
    if (playerWinMove) {
        board[playerWinMove.row][playerWinMove.col] = 2;
        renderBoard();
        return;
    }
    const best = getBestMove();
    if (best) {
        board[best.row][best.col] = 2;
        renderBoard();
    }
}

// Minimax for Hard difficulty (depth-limited)
const MINIMAX_DEPTH = 4;

function getBestMove() {
    let bestScore = -Infinity;
    let bestMove = null;
    const empty = getEmptyCells();
    for (const [row, col] of empty) {
        board[row][col] = 2;
        let score = minimax(0, false);
        board[row][col] = 0;
        if (score > bestScore) {
            bestScore = score;
            bestMove = { row, col };
        }
    }
    return bestMove;
}

function minimax(depth, isMaximizing) {
    const win = checkWin();
    if (win) {
        return win.player === 2 ? 10 - depth : depth - 10;
    }
    if (isBoardFull() || depth >= MINIMAX_DEPTH) return 0;
    const empty = getEmptyCells();
    if (empty.length === 0) return 0;
    if (isMaximizing) {
        let best = -Infinity;
        for (const [row, col] of empty) {
            board[row][col] = 2;
            best = Math.max(best, minimax(depth + 1, false));
            board[row][col] = 0;
        }
        return best;
    } else {
        let best = Infinity;
        for (const [row, col] of empty) {
            board[row][col] = 1;
            best = Math.min(best, minimax(depth + 1, true));
            board[row][col] = 0;
        }
        return best;
    }
}

// Find winning move for a player
function findWinningMove(player) {
    // Check all possible moves
    for (let row = 0; row < BOARD_SIZE; row++) {
        for (let col = 0; col < BOARD_SIZE; col++) {
            if (board[row][col] === 0) {
                // Try this move
                board[row][col] = player;
                const winResult = checkWin();
                board[row][col] = 0; // Undo move
                
                if (winResult && winResult.player === player) {
                    return { row, col };
                }
            }
        }
    }
    return null;
}

// Keys UI
function updateKeysUI() {
    const keySpan = document.getElementById('keyCount');
    const flappyBtn = document.getElementById('playFlappyBtn');
    if (keySpan) keySpan.textContent = String(keys);
    if (flappyBtn) {
        flappyBtn.disabled = keys <= 0;
    }
}

function maybeAwardKey() {
    let chance = 0;
    if (difficulty === 'easy') {
        chance = 0.10;
    } else if (difficulty === 'medium') {
        chance = 0.25;
    } else if (difficulty === 'hard') {
        chance = 0.5;
    }
    if (Math.random() < chance) {
        keys += 1;
        updateKeysUI();
        updateStatus('You win! You found a key! 🔑');
    }
}

// Flappy Bird helpers
function initFlappy() {
    flappyCanvas = document.getElementById('flappyCanvas');
    if (!flappyCanvas) return;
    flappyCtx = flappyCanvas.getContext('2d');

    flappyCanvas.addEventListener('click', flappyFlap);
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            e.preventDefault();
            if (document.getElementById('flappyModal').classList.contains('hidden')) return;
            flappyFlap();
        }
    });

    const flappyBtn = document.getElementById('playFlappyBtn');
    if (flappyBtn) {
        flappyBtn.addEventListener('click', () => {
            if (keys <= 0) {
                updateStatus('You need a key to play Flappy Bird.');
                return;
            }
            keys -= 1;
            updateKeysUI();
            openFlappyModal();
        });
    }

    document.getElementById('flappyStartBtn').addEventListener('click', startFlappyGame);
    document.getElementById('flappyCloseBtn').addEventListener('click', () => {
        stopFlappyGame();
        closeFlappyModal();
    });

    resetFlappyGame();
    updateKeysUI();
}

function openFlappyModal() {
    document.getElementById('flappyModal').classList.remove('hidden');
}

function closeFlappyModal() {
    document.getElementById('flappyModal').classList.add('hidden');
}

function resetFlappyGame() {
    if (!flappyCanvas) return;
    flappyBirdY = flappyCanvas.height / 2;
    flappyBirdVel = 0;
    flappyPipes = [];
    flappyFrame = 0;
    flappyScore = 0;
    flappyRunning = false;
    drawFlappyFrame();
    const status = document.getElementById('flappyStatus');
    if (status) status.textContent = 'Press Start, then press space or click to flap.';
}

function startFlappyGame() {
    if (!flappyCanvas) return;
    resetFlappyGame();
    flappyRunning = true;
    const status = document.getElementById('flappyStatus');
    if (status) status.textContent = 'Fly between the pipes!';
    flappyLoop();
}

function stopFlappyGame() {
    flappyRunning = false;
    if (flappyAnimationId !== null) {
        cancelAnimationFrame(flappyAnimationId);
        flappyAnimationId = null;
    }
}

function flappyFlap() {
    if (!flappyRunning) return;
    flappyBirdVel = FLAPPY_JUMP;
}

function flappyLoop() {
    if (!flappyRunning) return;
    flappyAnimationId = requestAnimationFrame(flappyLoop);
    updateFlappyPhysics();
    drawFlappyFrame();
}

function updateFlappyPhysics() {
    flappyFrame++;

    // Add new pipes periodically
    if (flappyFrame % 90 === 0) {
        const gapY = 80 + Math.random() * (flappyCanvas.height - 160);
        flappyPipes.push({ x: flappyCanvas.width, gapY });
    }

    // Move bird
    flappyBirdVel += FLAPPY_GRAVITY;
    flappyBirdY += flappyBirdVel;

    // Move pipes
    flappyPipes.forEach(pipe => {
        pipe.x -= FLAPPY_PIPE_SPEED;
    });

    // Remove off-screen pipes and count score
    flappyPipes = flappyPipes.filter(pipe => {
        if (pipe.x + FLAPPY_PIPE_WIDTH < 0) {
            flappyScore += 1;
            return false;
        }
        return true;
    });

    // Collision detection
    if (checkFlappyCollision()) {
        flappyGameOver();
    }
}

function checkFlappyCollision() {
    if (!flappyCanvas) return false;
    if (flappyBirdY < 0 || flappyBirdY > flappyCanvas.height) return true;

    const birdX = flappyCanvas.width / 4;
    const birdRadius = 10;

    for (const pipe of flappyPipes) {
        const inX =
            birdX + birdRadius > pipe.x &&
            birdX - birdRadius < pipe.x + FLAPPY_PIPE_WIDTH;
        if (!inX) continue;
        const gapTop = pipe.gapY - FLAPPY_PIPE_GAP / 2;
        const gapBottom = pipe.gapY + FLAPPY_PIPE_GAP / 2;
        if (flappyBirdY - birdRadius < gapTop || flappyBirdY + birdRadius > gapBottom) {
            return true;
        }
    }
    return false;
}

function flappyGameOver() {
    stopFlappyGame();
    const status = document.getElementById('flappyStatus');
    if (status) status.textContent = `Game over! Score: ${flappyScore}`;
}

function drawFlappyFrame() {
    if (!flappyCtx || !flappyCanvas) return;
    const w = flappyCanvas.width;
    const h = flappyCanvas.height;
    flappyCtx.clearRect(0, 0, w, h);

    // Background
    flappyCtx.fillStyle = '#ecf0f1';
    flappyCtx.fillRect(0, 0, w, h);

    // Pipes
    flappyCtx.fillStyle = '#27ae60';
    for (const pipe of flappyPipes) {
        const gapTop = pipe.gapY - FLAPPY_PIPE_GAP / 2;
        const gapBottom = pipe.gapY + FLAPPY_PIPE_GAP / 2;
        flappyCtx.fillRect(pipe.x, 0, FLAPPY_PIPE_WIDTH, gapTop);
        flappyCtx.fillRect(pipe.x, gapBottom, FLAPPY_PIPE_WIDTH, h - gapBottom);
    }

    // Bird
    const birdX = w / 4;
    const birdRadius = 10;
    flappyCtx.fillStyle = '#e67e22';
    flappyCtx.beginPath();
    flappyCtx.arc(birdX, flappyBirdY, birdRadius, 0, Math.PI * 2);
    flappyCtx.fill();

    // Score
    flappyCtx.fillStyle = '#2c3e50';
    flappyCtx.font = '16px -apple-system, BlinkMacSystemFont, system-ui, sans-serif';
    flappyCtx.fillText(`Score: ${flappyScore}`, 10, 20);
}

// End game
function endGame(message, winResult) {
    gameOver = true;
    updateStatus(message);
    
    if (winResult) {
        highlightWinningLine(winResult);
    }
    
    // Show game over modal after a short delay
    setTimeout(() => {
        document.getElementById('gameOverTitle').textContent = 
            message.includes('win') ? 'Game Over!' : 'Draw!';
        document.getElementById('gameOverMessage').textContent = message;

        // Only allow Play Again when you didn't lose
        const playAgainBtn = document.getElementById('playAgainBtn');
        if (playAgainBtn) {
            if (message.includes('AI wins')) {
                playAgainBtn.style.display = 'none';
            } else {
                playAgainBtn.style.display = '';
            }
        }

        if (message.includes('You win')) {
            maybeAwardKey();
        }

        document.getElementById('gameOverModal').classList.remove('hidden');
    }, 1000);
}

// Update status message
function updateStatus(message) {
    document.getElementById('statusMessage').textContent = message;
}

// Reset game
function resetGame() {
    document.getElementById('gameOverModal').classList.add('hidden');
    initGame();
}

// Event listeners
document.getElementById('resetBtn').addEventListener('click', resetGame);
document.getElementById('playAgainBtn').addEventListener('click', resetGame);

// Initialize on load
initFlappy();
initGame();
