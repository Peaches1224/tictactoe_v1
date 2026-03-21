// Mhy Tic-Tac-Toe game involves two players taking turns by clicking the squares on a 3x3 grid, with Player X using a heart bouquet image and Player O using a daisy image instead of plain letters. The code is organized into objects. An object is a container that groups related information and actions together. `gameBoard` handles drawing the grid and detecting wins or draws by checking all 8 possible winning patterns (rows, columns, and diagonals), `game` (line 344) acts as the referee by tracking whose turn it is and updating the game state, and `confettiSystem` launches a burst of colorful falling squares when someone wins. When a player gets three in a row, a winning sound plays and a red line is drawn through the winning combination; if all squares fill up with no winner, a different tie sound plays instead. Players can reset the board at any time by pressing R, and scores persist across resets so you can keep track of who's winning overall.

// Global Properties from lines 2 - 19, where properties are also called variables and are defined using the word "let"
const winPatterns = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

let backgroundImage = null;
let fontColor = "#1f1919";
let strokeColor = "#eff1f0";
let xImage = null;
let oImage = null;
let winningSound = null;
let tieSound = null;

// Objects are defined within curly braces, {}
// We are defining a object called confettiSystem which uses a curly braces, {}
// Inside the object, {}, we have properties/variable and functions
// To access variables inside of an object, use the "this" keyword which are inside of a function
let confettiSystem = {
  particles: [],
  isActive: false,
  duration: 2500,
  startTime: 0,

  //Confetti starts
  start: function () {
    this.isActive = true;
    this.startTime = millis();
    this.particles = [];
  },
  // This resets the confetti fucntion
  reset: function () {
    this.particles = [];
    this.isActive = false;
    this.startTime = 0;
  },
  // Updates the confetti system in each fram
  update: function () {
    if (!this.isActive) {
      return;
    }

    // Stop the effect once the allowed duration has passed.
    if (millis() - this.startTime > this.duration) {
      this.reset();
      return;
    }

    // Update particles in reverse order.
    // Reverse looping is useful when removing items from
    // an array during iteration.
    for (let i = 0; i < 8; i++) {
      this.particles.push(this.createParticle(random(width), 0));
    }

    // Remove a particle once it has faded out.
    for (let i = this.particles.length - 1; i >= 0; i--) {
      let particle = this.particles[i];
      particle.update();

      if (particle.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  },

  // Draws all currently active confetti particles.
  // If the system is inactive, nothing is drawn.
  display: function () {
    if (!this.isActive) {
      return;
    }

    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].display();
    }
  },

  // x, y -> initial position of the particle
  createParticle: function (x, y) {
    return {
      x: x,
      y: y,
      vx: random(-3, 3), // horizontal velocity
      vy: random(-8, -2), // upward burst before falling
      size: random(6, 12), // random particle size
      gravity: 0.25, // downward acceleration
      angle: random(TWO_PI), // random starting rotation

      rotationSpeed: random(-0.1, 0.1), // random spin speed
      life: 255, // alpha value used for fade out
      particleColor: color(
        random(100, 255),
        random(100, 255),
        random(100, 255),
      ),

      update: function () {
        this.vy += this.gravity;
        this.x += this.vx;
        this.y += this.vy;
        this.angle += this.rotationSpeed;
        this.life -= 4;
      },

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
          this.life,
        );
        rect(0, 0, this.size, this.size * 0.6);
        pop();
      },
    };
  },
};
// Game board object.
// This object stores all board-related data and behavior.
let gameBoard = {
  box: [],
  boxSize: 0,
  symbolSize: 0,
  winner: null,
  isDraw: false,
  winningLine: null,
  x: 0,
  y: 0,

  checkWinner: function () {
    let flatBoard = [
      this.box[0][0],
      this.box[0][1],
      this.box[0][2],
      this.box[1][0],
      this.box[1][1],
      this.box[1][2],
      this.box[2][0],
      this.box[2][1],
      this.box[2][2],
    ];

    // for statement used to determine if we have a winning combination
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
        this.winningLine = {
          startRow: floor(a / 3),
          startCol: a % 3,
          endRow: floor(c / 3),
          endCol: c % 3,
        };
        return this.winner;
      }
    }
    // No winner found
    this.winner = null;
    this.winningLine = null;
    return null;
  },
  // Checks whether the game is a draw.
  // If there is already a winner, it cannot be a draw.
  checkdraw: function () {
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
    // was no winner, so the game is a draw.
    this.isDraw = true;
    return true;
  },
  // Resets the board back to its starting state.
  reset: function () {
    this.box = [
      ["", "", ""],
      ["", "", ""],
      ["", "", ""],
    ];
    this.winner = null;
    this.isDraw = false;
    this.winningLine = null;
  },
  // Determines whether the given move is valid.
  // A move is valid only if:
  // row and col are within board boundaries the selected cell is currently empty
  isValidMove: function (row, col) {
    if (row < 0 || row > 2 || col < 0 || col > 2) {
      return false;
    }

    if (this.box[row][col] !== "") {
      return false;
    }

    return true;
  },

  // Draws the board grid, all placed symbols, and the
  // winning line if a winner exists.
  display: function () {
    stroke(strokeColor);
    strokeWeight(4);

    // Draw the two vertical and two horizontal grid lines.
    for (let i = 1; i < 3; i++) {
      line(
        this.x + i * this.boxSize,
        this.y,
        this.x + i * this.boxSize,
        this.y + this.boxSize * 3,
      );

      line(
        this.x,
        this.y + i * this.boxSize,
        this.x + this.boxSize * 3,
        this.y + i * this.boxSize,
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

  // Draws either:
  // an image symbol, if the image exists
  // a text fallback symbol, if the image failed to load

  drawSymbol: function (img, cellX, cellY, fallbackSymbol) {
    console.log("sym: ", this.symbolSize);
    // These offsets center the symbol image inside the cell.
    let offsetX = (this.boxSize - this.symbolSize) / 2;
    let offsetY = (this.boxSize - this.symbolSize) / 2;
    let drawX = cellX + offsetX;
    let drawY = cellY + offsetY;

    if (img) {
      image(img, drawX, drawY, this.symbolSize, this.symbolSize);
    } else {
      fill(20);
      noStroke();
      textAlign(CENTER, CENTER);
      textSize(this.symbolSize * 0.8);
      text(fallbackSymbol, cellX + this.boxSize / 2, cellY + this.boxSize / 2);
    }
  },

  // Draws a red line through the winning combination.
  // The line begins at the center of the first winning cell
  // and ends at the center of the last winning cell.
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
  },
};

// Player objects.
// Each player has:
// - symbol -> the board value used for moves
// - score  -> running score across rounds
let playerOne = {
  symbol: "X",
  score: 0,
};

let playerTwo = {
  symbol: "O",
  score: 0,
};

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

let game = {
  gameBoard: gameBoard,
  players: [playerOne, playerTwo],
  currentPlayerIndex: 0,
  state: "Playing",
  titleY: 30,
  statusY: 85,
  scoreY: 124,
  instructionY: 190,

  // Handles user clicks on the canvas.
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

  // Switches the current player.
  // 0 becomes 1, and 1 becomes 0.
  switchTurn: function () {
    if (this.currentPlayerIndex === 0) {
      this.currentPlayerIndex = 1;
    } else {
      this.currentPlayerIndex = 0;
    }
  },

  // Updates the overall game state after a move.
  update: function () {
    let winner = this.gameBoard.checkWinner();

    // Play the winning sound if it loaded successfully.
    if (winner !== null) {
      this.state = "Game Over";
      confettiSystem.start();
      winningSound.play();

      // Increase the score for the winning player.
      for (let i = 0; i < this.players.length; i++) {
        if (this.players[i].symbol === winner) {
          this.players[i].score += 1;
        }
      }

      return;
    }

    // Play the draw sound if it loaded successfully.
    if (this.gameBoard.checkdraw()) {
      this.state = "Draw";
      tieSound.play();
    }
  },

  // Draws the user interface text at the top of the canvas.
  displayStatus: function () {
    textFont("Short Stack");

    fill(fontColor);
    noStroke();
    textAlign(CENTER, TOP);

    textSize(50);
    text("Tic-Tac-Toe", width / 2, this.titleY);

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
      this.scoreY,
    );

    // ---------------------------
    // LEGEND (dynamic sizing)
    // Shows what image represents X and what image
    // represents O.
    // ---------------------------
    let legendY = this.scoreY + 45;

    textAlign(LEFT, CENTER);

    let legendTextSize = 18;
    textSize(legendTextSize);

    // Make icon scale with text
    let iconSize = legendTextSize * 1.6;

    let xLegendX = width / 2 - 110;
    let oLegendX = width / 2 + 30;

    // Draw the X legend label.
    text("X =", xLegendX, legendY);

    if (xImage) {
      image(
        xImage,
        xLegendX + 40,
        legendY - iconSize * 0.6, // better vertical alignment
        iconSize,
        iconSize,
      );
    } else {
      text("X", xLegendX + 45, legendY); // Fallback if X image is unavailable.
    }
    // Draw the O legend label.
    text("O =", oLegendX, legendY);

    if (oImage) {
      image(
        oImage,
        oLegendX + 40,
        legendY - iconSize * 0.6,
        iconSize,
        iconSize,
      );
    } else {
      text("O", oLegendX + 45, legendY);
    }

    // ---------------------------
    // INSTRUCTIONS
    // ---------------------------
    textAlign(CENTER, TOP);
    textSize(20);
    text(
      "Click a square to play. Press R to reset the board.",
      width / 2,
      this.instructionY,
    );
  },

  // Resets the game for a new round.
  //
  // - clears the board
  // - sets player turn back to X
  // - returns the state to "Playing"
  // - clears any active confetti
  //
  // Scores are intentionally NOT reset here, so they carry
  // over from round to round.

  reset: function () {
    this.gameBoard.reset();
    this.currentPlayerIndex = 0;
    this.state = "Playing";
    confettiSystem.reset();
  },
};

function setup() {
  createCanvas(1000, 700);

  loadImage(
    "images/photos-4.jpg",
    function (img) {
      backgroundImage = img;
    },
    function () {
      backgroundImage = null;
    },
  );

  loadImage(
    "images/heart_bouque.png",
    function (img) {
      xImage = img;
    },
    function () {
      xImage = null;
    },
  );

  loadImage(
    "images/Purple_daisy.png",
    function (img) {
      oImage = img;
    },
    function () {
      oImage = null;
    },
  );

  loadSound(
    "media/sound-3.mp3",
    function (sound) {
      winningSound = sound;

      // Set volume (0.0 → 1.0)
      winningSound.setVolume(0.5);
    },
    function () {
      console.log("Failed to load sound");
    },
  );

  loadSound(
    "media/sound-6.mp3",
    function (sound) {
      tieSound = sound;

      // Set volume (0.0 → 1.0)
      tieSound.setVolume(0.5);
    },
    function () {
      console.log("Failed to load sound");
    },
  );

  gameBoard.boxSize = 150;
  gameBoard.symbolSize = 90;
  gameBoard.x = (width - gameBoard.boxSize * 3) / 2;
  gameBoard.y = 230;

  // Initialize game state.
  game.reset();
}

function draw() {
  drawCanvasBackground();
  game.displayStatus();
  gameBoard.display();
  confettiSystem.update();
  confettiSystem.display();
}

function drawCanvasBackground() {
  if (backgroundImage) {
    image(backgroundImage, 0, 0, width, height);
  } else {
    background(220);
  }
}

// Called automatically whenever the mouse is clicked.
// Delegates click handling to the game object.

function mousePressed() {
  game.handleClick();
}

// Called automatically whenever a key is pressed.
// Pressing R or r resets the board for a new round.
function keyPressed() {
  if (key === "r" || key === "R") {
    game.reset();
  }
}
