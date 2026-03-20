// ---------------------------------------------------------
// All possible winning index combinations for a 3x3 board.
// The board will later be flattened into a 1D array so these
// index patterns can be checked more easily.
//
// Visual mapping of flat indexes:
//
// 0 | 1 | 2
// 3 | 4 | 5
// 6 | 7 | 8
// ---------------------------------------------------------
const winPatterns = [
  [0, 1, 2], // top row
  [3, 4, 5], // middle row
  [6, 7, 8], // bottom row
  [0, 3, 6], // left column
  [1, 4, 7], // middle column
  [2, 5, 8], // right column
  [0, 4, 8], // diagonal: top-left to bottom-right
  [2, 4, 6]  // diagonal: top-right to bottom-left
];

// ---------------------------------------------------------
// Global assets and theme variables.
//
// backgroundImage -> full-canvas background image
// fontColor       -> text color used in the UI
// strokeColor     -> line color for the board grid
// xImage          -> image used for X
// oImage          -> image used for O
// winningSound    -> sound played when there is a winner
// tieSound        -> sound played when the game ends in a draw
// ---------------------------------------------------------
let backgroundImage = null;
let fontColor = "#1f1919";
let strokeColor = "#eff1f0";
let xImage = null;
let oImage = null;
let winningSound = null;
let tieSound = null;

// ---------------------------------------------------------
// Confetti particle system.
// This object controls the celebration effect that appears
// after a win.
//
// particles -> stores all active confetti particles
// isActive  -> tells whether confetti should currently run
// duration  -> total run time in milliseconds
// startTime -> remembers when the confetti started
// ---------------------------------------------------------
let confettiSystem = {
  particles: [],
  isActive: false,
  duration: 2500,
  startTime: 0,

  // -------------------------------------------------------
  // Starts the confetti effect.
  // - Marks the system as active
  // - Stores the current time
  // - Clears any old particles
  // -------------------------------------------------------
  start: function () {
    this.isActive = true;
    this.startTime = millis();
    this.particles = [];
  },

  // -------------------------------------------------------
  // Resets the confetti effect completely.
  // - Removes all particles
  // - Marks the system inactive
  // - Clears the stored start time
  // -------------------------------------------------------
  reset: function () {
    this.particles = [];
    this.isActive = false;
    this.startTime = 0;
  },

  // -------------------------------------------------------
  // Updates the confetti system each frame.
  //
  // What happens here:
  // 1. If the system is not active, do nothing.
  // 2. If the system has run longer than its duration,
  //    reset and stop.
  // 3. Create new particles each frame while active.
  // 4. Update all existing particles.
  // 5. Remove dead particles whose life has reached 0.
  // -------------------------------------------------------
  update: function () {
    if (!this.isActive) {
      return;
    }

    // Stop the effect once the allowed duration has passed.
    if (millis() - this.startTime > this.duration) {
      this.reset();
      return;
    }

    // Spawn several new particles each frame so the effect
    // looks dense and festive.
    for (let i = 0; i < 8; i++) {
      this.particles.push(this.createParticle(random(width), 0));
    }

    // Update particles in reverse order.
    // Reverse looping is useful when removing items from
    // an array during iteration.
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let particle = this.particles[i];
      particle.update();

      // Remove a particle once it has faded out.
      if (particle.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  },

  // -------------------------------------------------------
  // Draws all currently active confetti particles.
  // If the system is inactive, nothing is drawn.
  // -------------------------------------------------------
  display: function () {
    if (!this.isActive) {
      return;
    }

    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].display();
    }
  },

  // -------------------------------------------------------
  // Factory function that creates one confetti particle.
  //
  // x, y -> initial position of the particle
  //
  // Each particle has:
  // - position
  // - velocity
  // - size
  // - gravity
  // - rotation data
  // - remaining life
  // - random bright color
  // -------------------------------------------------------
  createParticle: function (x, y) {
    return {
      x: x,
      y: y,
      vx: random(-3, 3),      // horizontal velocity
      vy: random(-8, -2),     // upward burst before falling
      size: random(6, 12),    // random particle size
      gravity: 0.25,          // downward acceleration
      angle: random(TWO_PI),  // random starting rotation
      rotationSpeed: random(-0.1, 0.1), // random spin speed
      life: 255,              // alpha value used for fade out
      particleColor: color(
        random(100, 255),
        random(100, 255),
        random(100, 255)
      ),

      // ---------------------------------------------------
      // Updates a single particle each frame.
      //
      // - gravity affects vertical velocity
      // - position changes using velocity
      // - angle changes using rotation speed
      // - life decreases gradually to fade out
      // ---------------------------------------------------
      update: function () {
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.angle += this.rotationSpeed;
        this.life -= 4;
      },

      // ---------------------------------------------------
      // Draws a single particle.
      //
      // push()/pop() isolate drawing styles and transforms
      // so they do not affect the rest of the sketch.
      // ---------------------------------------------------
      display: function () {
        push();
        translate(this.x, this.y);
        rotate(this.angle);
        rectMode(CENTER);
        noStroke();
        fill(
          red(this.particleColor),
          green(this.particleColor),
          blue(this.particleColor),
          this.life
        );
        rect(0, 0, this.size, this.size * 0.6);
        pop();
      }
    };
  }
};

// ---------------------------------------------------------
// Game board object.
// This object stores all board-related data and behavior.
//
// box         -> 3x3 board data
// boxSize     -> width/height of each board cell
// symbolSize  -> size used to draw X and O images
// winner      -> "X", "O", or null
// isDraw      -> true if the board is full with no winner
// winningLine -> coordinates used to draw a line through
//                the winning combination
// x, y        -> top-left position of the board on canvas
// ---------------------------------------------------------
let gameBoard = {
  box: [],
  boxSize: 0,
  symbolSize: 0,
  winner: null,
  isDraw: false,
  winningLine: null,
  x: 0,
  y: 0,

  // -------------------------------------------------------
  // Checks whether the board currently contains a winning
  // combination.
  //
  // Steps:
  // 1. Flatten the 3x3 board into a 1D array
  // 2. Loop through all winPatterns
  // 3. Compare the three positions in each pattern
  // 4. If all three match and are not empty:
  //    - store the winner
  //    - store line coordinates for visual display
  //    - return the winner symbol
  // 5. If no winner is found:
  //    - clear winner and winningLine
  //    - return null
  // -------------------------------------------------------
  checkWinner: function () {
    let flatBoard = [
      this.box[0][0], this.box[0][1], this.box[0][2],
      this.box[1][0], this.box[1][1], this.box[1][2],
      this.box[2][0], this.box[2][1], this.box[2][2]
    ];

    // Loop through each possible winning pattern.
    for (let i = 0; i < winPatterns.length; i++) {
      let pattern = winPatterns[i];
      let a = pattern[0];
      let b = pattern[1];
      let c = pattern[2];

      let firstValue = flatBoard[a];
      let secondValue = flatBoard[b];
      let thirdValue = flatBoard[c];

      // A win occurs when:
      // - the first value is not empty
      // - all three values match
      if (
        firstValue !== "" &&
        firstValue === secondValue &&
        secondValue === thirdValue
      ) {
        this.winner = firstValue;

        // Convert flat indexes back into row/column values
        // so p5.js can draw a line through the winning cells.
        this.winningLine = {
          startRow: floor(a / 3),
          startCol: a % 3,
          endRow: floor(c / 3),
          endCol: c % 3
        };

        return this.winner;
      }
    }

    // No winner found.
    this.winner = null;
    this.winningLine = null;
    return null;
  },

  // -------------------------------------------------------
  // Checks whether the game is a draw.
  //
  // A draw happens only when:
  // - there is NO winner
  // - every cell is filled
  //
  // Returns:
  // - true  -> draw
  // - false -> not a draw
  // -------------------------------------------------------
  checkdraw: function () {
    // If there is already a winner, it cannot be a draw.
    if (this.winner !== null) {
      this.isDraw = false;
      return false;
    }

    // Search for any empty cell.
    // If one exists, the game is not a draw yet.
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (this.box[row][col] === "") {
          this.isDraw = false;
          return false;
        }
      }
    }

    // If we reach this point, the board is full and there
    // was no winner, so the game is a draw.
    this.isDraw = true;
    return true;
  },

  // -------------------------------------------------------
  // Resets the board back to its starting state.
  //
  // - all cells become empty strings
  // - winner and draw flags are cleared
  // - winning line is removed
  // -------------------------------------------------------
  reset: function () {
    this.box = [
      ["", "", ""],
      ["", "", ""],
      ["", "", ""]
    ];
    this.winner = null;
    this.isDraw = false;
    this.winningLine = null;
  },

  // -------------------------------------------------------
  // Determines whether the given move is valid.
  //
  // A move is valid only if:
  // - row and col are within board boundaries
  // - the selected cell is currently empty
  // -------------------------------------------------------
  isValidMove: function (row, col) {
    if (row < 0 || row > 2 || col < 0 || col > 2) {
      return false;
    }

    if (this.box[row][col] !== "") {
      return false;
    }

    return true;
  },

  // -------------------------------------------------------
  // Draws the board grid, all placed symbols, and the
  // winning line if a winner exists.
  // -------------------------------------------------------
  display: function () {
    stroke(strokeColor);
    strokeWeight(4);

    // Draw the two vertical and two horizontal grid lines.
    for (let i = 1; i < 3; i++) {
      line(
        this.x + i * this.boxSize,
        this.y,
        this.x + i * this.boxSize,
        this.y + this.boxSize * 3
      );

      line(
        this.x,
        this.y + i * this.boxSize,
        this.x + this.boxSize * 3,
        this.y + i * this.boxSize
      );
    }

    // Draw X or O in each occupied cell.
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        let cellX = this.x + col * this.boxSize;
        let cellY = this.y + row * this.boxSize;
        let value = this.box[row][col];

        if (value === "X") {
          this.drawSymbol(xImage, cellX, cellY, "X");
        }

        if (value === "O") {
          this.drawSymbol(oImage, cellX, cellY, "O");
        }
      }
    }

    // If someone has won, draw the line through the
    // winning combination.
    if (this.winningLine !== null) {
      this.drawWinningLine();
    }
  },

  // -------------------------------------------------------
  // Draws either:
  // - an image symbol, if the image exists
  // - a text fallback symbol, if the image failed to load
  //
  // img            -> loaded p5 image for X or O
  // cellX, cellY   -> top-left position of the current cell
  // fallbackSymbol -> plain text symbol ("X" or "O")
  // -------------------------------------------------------
  drawSymbol: function (img, cellX, cellY, fallbackSymbol) {
    // These offsets center the symbol image inside the cell.
    let offsetX = (this.boxSize - this.symbolSize) / 2;
    let offsetY = (this.boxSize - this.symbolSize) / 2;
    let drawX = cellX + offsetX;
    let drawY = cellY + offsetY;

    if (img) {
      image(img, drawX, drawY, this.symbolSize, this.symbolSize);
    } else {
      // Fallback if the image file is unavailable.
      fill(20);
      noStroke();
      textAlign(CENTER, CENTER);
      textSize(this.symbolSize * 0.8);
      text(
        fallbackSymbol,
        cellX + this.boxSize / 2,
        cellY + this.boxSize / 2
      );
    }
  },

  // -------------------------------------------------------
  // Draws a red line through the winning combination.
  //
  // The line begins at the center of the first winning cell
  // and ends at the center of the last winning cell.
  // -------------------------------------------------------
  drawWinningLine: function () {
    let startX =
      this.x + this.winningLine.startCol * this.boxSize + this.boxSize / 2;
    let startY =
      this.y + this.winningLine.startRow * this.boxSize + this.boxSize / 2;
    let endX =
      this.x + this.winningLine.endCol * this.boxSize + this.boxSize / 2;
    let endY =
      this.y + this.winningLine.endRow * this.boxSize + this.boxSize / 2;

    stroke(255, 0, 0);
    strokeWeight(10);
    line(startX, startY, endX, endY);
  }
};

// ---------------------------------------------------------
// Player objects.
// Each player has:
// - symbol -> the board value used for moves
// - score  -> running score across rounds
// ---------------------------------------------------------
let playerOne = {
  symbol: "X",
  score: 0
};

let playerTwo = {
  symbol: "O",
  score: 0
};

// ---------------------------------------------------------
// Main game controller object.
// This object coordinates the game flow.
//
// gameBoard           -> reference to the board object
// players             -> array containing both players
// currentPlayerIndex  -> whose turn it is (0 or 1)
// state               -> current game state
//
// titleY/statusY/etc. -> vertical positions used to place
//                        interface text on the canvas
// ---------------------------------------------------------
let game = {
  gameBoard: gameBoard,
  players: [playerOne, playerTwo],
  currentPlayerIndex: 0,
  state: "Playing",
  titleY: 30,
  statusY: 85,
  scoreY: 124,
  instructionY: 190,

  // -------------------------------------------------------
  // Handles user clicks on the canvas.
  //
  // Steps:
  // 1. Ignore clicks if the game is not currently active
  // 2. Determine the board boundaries
  // 3. Ignore clicks outside the board
  // 4. Convert mouse position into row/col values
  // 5. Ignore invalid moves
  // 6. Place the current player's symbol
  // 7. Update the game state
  // 8. Switch turns only if the game is still being played
  // -------------------------------------------------------
  handleClick: function () {
    if (this.state !== "Playing") {
      return;
    }

    let boardLeft = this.gameBoard.x;
    let boardTop = this.gameBoard.y;
    let boardRight = boardLeft + this.gameBoard.boxSize * 3;
    let boardBottom = boardTop + this.gameBoard.boxSize * 3;

    // Ignore clicks that fall outside the board area.
    if (
      mouseX < boardLeft ||
      mouseX > boardRight ||
      mouseY < boardTop ||
      mouseY > boardBottom
    ) {
      return;
    }

    // Convert canvas coordinates into board coordinates.
    let col = floor((mouseX - boardLeft) / this.gameBoard.boxSize);
    let row = floor((mouseY - boardTop) / this.gameBoard.boxSize);

    // Ignore invalid or already-occupied moves.
    if (!this.gameBoard.isValidMove(row, col)) {
      return;
    }

    // Place the symbol for the current player.
    let currentPlayer = this.players[this.currentPlayerIndex];
    this.gameBoard.box[row][col] = currentPlayer.symbol;

    // Check whether that move ended the game.
    this.update();

    // Only switch turns if the game did not end.
    if (this.state === "Playing") {
      this.switchTurn();
    }
  },

  // -------------------------------------------------------
  // Switches the current player.
  // 0 becomes 1, and 1 becomes 0.
  // -------------------------------------------------------
  switchTurn: function () {
    if (this.currentPlayerIndex === 0) {
      this.currentPlayerIndex = 1;
    } else {
      this.currentPlayerIndex = 0;
    }
  },

  // -------------------------------------------------------
  // Updates the overall game state after a move.
  //
  // 1. Check for a winner
  //    - if found:
  //      * set state to "Game Over"
  //      * start confetti
  //      * play winning sound
  //      * increase winning player's score
  //      * stop further processing
  //
  // 2. If no winner, check for a draw
  //    - if draw:
  //      * set state to "Draw"
  //      * play tie sound
  // -------------------------------------------------------
  update: function () {
    let winner = this.gameBoard.checkWinner();

    if (winner !== null) {
      this.state = "Game Over";
      confettiSystem.start();

      // Play the winning sound if it loaded successfully.
      if (winningSound) {
        winningSound.play();
      }

      // Increase the score for the winning player.
      for (let i = 0; i < this.players.length; i++) {
        if (this.players[i].symbol === winner) {
          this.players[i].score += 1;
        }
      }

      return;
    }

    if (this.gameBoard.checkdraw()) {
      this.state = "Draw";

      // Play the draw sound if it loaded successfully.
      if (tieSound) {
        tieSound.play();
      }
    }
  },

  // -------------------------------------------------------
  // Draws the user interface text at the top of the canvas.
  //
  // This includes:
  // - title
  // - current game state
  // - scores
  // - legend showing which image maps to X and O
  // - instructions
  // -------------------------------------------------------
  displayStatus: function () {
    textFont("Short Stack");

    fill(fontColor);
    noStroke();
    textAlign(CENTER, TOP);

    // Main title
    textSize(50);
    text("Tic-Tac-Toe", width / 2, this.titleY);

    // Current status line
    textSize(30);

    if (this.state === "Playing") {
      let currentPlayer = this.players[this.currentPlayerIndex];
      text("Current Turn: " + currentPlayer.symbol, width / 2, this.statusY);
    }

    if (this.state === "Game Over") {
      text("Winner: " + this.gameBoard.winner, width / 2, this.statusY);
    }

    if (this.state === "Draw") {
      text("Result: Draw", width / 2, this.statusY);
    }

    // Score display
    textSize(20);
    text(
      "Player X Score: " +
      this.players[0].score +
      "     Player O Score: " +
      this.players[1].score,
      width / 2,
      this.scoreY
    );

    // -----------------------------------------------------
    // LEGEND
    // Shows what image represents X and what image
    // represents O.
    // -----------------------------------------------------
    let legendY = this.scoreY + 45;

    textAlign(LEFT, CENTER);

    let legendTextSize = 18;
    textSize(legendTextSize);

    // Scale the legend icon size relative to the text size.
    let iconSize = legendTextSize * 1.6;

    // Starting x positions for the two legend groups.
    let xLegendX = width / 2 - 110;
    let oLegendX = width / 2 + 30;

    // Draw the X legend label.
    text("X =", xLegendX, legendY);

    if (xImage) {
      image(
        xImage,
        xLegendX + 40,
        legendY - iconSize * 0.6,
        iconSize,
        iconSize
      );
    } else {
      // Fallback if X image is unavailable.
      text("X", xLegendX + 45, legendY);
    }

    // Draw the O legend label.
    text("O =", oLegendX, legendY);

    if (oImage) {
      image(
        oImage,
        oLegendX + 40,
        legendY - iconSize * 0.6,
        iconSize,
        iconSize
      );
    } else {
      // Fallback if O image is unavailable.
      text("O", oLegendX + 45, legendY);
    }

    // -----------------------------------------------------
    // INSTRUCTIONS
    // -----------------------------------------------------
    textAlign(CENTER, TOP);
    textSize(20);
    text(
      "Click a square to play. Press R to reset the board.",
      width / 2,
      this.instructionY
    );
  },

  // -------------------------------------------------------
  // Resets the game for a new round.
  //
  // - clears the board
  // - sets player turn back to X
  // - returns the state to "Playing"
  // - clears any active confetti
  //
  // Scores are intentionally NOT reset here, so they carry
  // over from round to round.
  // -------------------------------------------------------
  reset: function () {
    this.gameBoard.reset();
    this.currentPlayerIndex = 0;
    this.state = "Playing";
    confettiSystem.reset();

    // Stop any sound currently playing so reset feels clean.
    if (winningSound && winningSound.isPlaying()) {
      winningSound.stop();
    }

    if (tieSound && tieSound.isPlaying()) {
      tieSound.stop();
    }
  }
};

// ---------------------------------------------------------
// p5.js setup()
// Runs once when the sketch starts.
//
// Responsibilities:
// - create the canvas
// - load images and sounds asynchronously
// - configure board size and position
// - reset the game to its starting state
// ---------------------------------------------------------
function setup() {
  createCanvas(1000, 700);

  // Load background image.
  loadImage(
    "images/photos-4.jpg",
    function (img) {
      backgroundImage = img;
    },
    function () {
      backgroundImage = null;
    }
  );

  // Load image for X.
  loadImage(
    "images/heart_bouque.png",
    function (img) {
      xImage = img;
    },
    function () {
      xImage = null;
    }
  );

  // Load image for O.
  loadImage(
    "images/Purple_daisy.png",
    function (img) {
      oImage = img;
    },
    function () {
      oImage = null;
    }
  );

  // Load winning sound.
  loadSound(
    "media/sound-3.mp3",
    function (sound) {
      winningSound = sound;

      // Volume range is from 0.0 to 1.0.
      winningSound.setVolume(0.5);
    },
    function () {
      console.log("Failed to load winning sound");
    }
  );

  // Load tie sound.
  loadSound(
    "media/sound-6.mp3",
    function (sound) {
      tieSound = sound;

      // Volume range is from 0.0 to 1.0.
      tieSound.setVolume(0.5);
    },
    function () {
      console.log("Failed to load tie sound");
    }
  );

  // Configure board layout and symbol size.
  gameBoard.boxSize = 150;
  gameBoard.symbolSize = 90;
  gameBoard.x = (width - gameBoard.boxSize * 3) / 2;
  gameBoard.y = 230;

  // Initialize game state.
  game.reset();
}

// ---------------------------------------------------------
// p5.js draw()
// Runs every frame.
//
// Responsibilities:
// - draw background
// - draw top UI
// - draw board
// - update and draw confetti
// ---------------------------------------------------------
function draw() {
  drawCanvasBackground();
  game.displayStatus();
  gameBoard.display();
  confettiSystem.update();
  confettiSystem.display();
}

// ---------------------------------------------------------
// Draws either:
// - the loaded background image stretched to fill canvas
// - or a gray fallback background if image is unavailable
// ---------------------------------------------------------
function drawCanvasBackground() {
  if (backgroundImage) {
    image(backgroundImage, 0, 0, width, height);
  } else {
    background(220);
  }
}

// ---------------------------------------------------------
// p5.js mousePressed()
// Called automatically whenever the mouse is clicked.
// Delegates click handling to the game object.
// ---------------------------------------------------------
function mousePressed() {
  game.handleClick();
}

// ---------------------------------------------------------
// p5.js keyPressed()
// Called automatically whenever a key is pressed.
// Pressing R or r resets the board for a new round.
// ---------------------------------------------------------
function keyPressed() {
  if (key === "r" || key === "R") {
    game.reset();
  }
}