// Global Properties from lines 2 - 19, where properties are also called variables and are defined using the word "let"
const winPatterns = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

let backgroundImage = null;
let fontColor = "#1f1919";
let strokeColor = "#eff1f0"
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

  start: function () {
    this.isActive = true;
    this.startTime = millis();
    this.particles = [];
  },

  reset: function () {
    this.particles = [];
    this.isActive = false;
    this.startTime = 0;
  },

  update: function () {
    if (!this.isActive) {
      return;
    }

    if (millis() - this.startTime > this.duration) {
      this.reset();
      return;
    }

    for (let i = 0; i < 8; i++) {
      this.particles.push(this.createParticle(random(width), 0));
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      let particle = this.particles[i];
      particle.update();

      if (particle.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  },

  display: function () {
    if (!this.isActive) {
      return;
    }

    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].display();
    }
  },

  createParticle: function (x, y) {
    return {
      x: x,
      y: y,
      vx: random(-3, 3),
      vy: random(-8, -2),
      size: random(6, 12),
      gravity: 0.25,
      angle: random(TWO_PI),
      rotationSpeed: random(-0.1, 0.1),
      life: 255,
      particleColor: color(
        random(100, 255),
        random(100, 255),
        random(100, 255)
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
          this.life
        );
        rect(0, 0, this.size, this.size * 0.6);
        pop();
      }
    };
  }
};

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
      this.box[0][0], this.box[0][1], this.box[0][2],
      this.box[1][0], this.box[1][1], this.box[1][2],
      this.box[2][0], this.box[2][1], this.box[2][2]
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

      if (
        firstValue !== "" &&
        firstValue === secondValue &&
        secondValue === thirdValue
      ) {
        this.winner = firstValue;
        this.winningLine = {
          startRow: floor(a / 3),
          startCol: a % 3,
          endRow: floor(c / 3),
          endCol: c % 3
        };
        return this.winner;
      }
    }

    this.winner = null;
    this.winningLine = null;
    return null;
  },

  checkdraw: function () {
    if (this.winner !== null) {
      this.isDraw = false;
      return false;
    }

    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (this.box[row][col] === "") {
          this.isDraw = false;
          return false;
        }
      }
    }

    this.isDraw = true;
    return true;
  },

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

  isValidMove: function (row, col) {
    if (row < 0 || row > 2 || col < 0 || col > 2) {
      return false;
    }

    if (this.box[row][col] !== "") {
      return false;
    }

    return true;
  },

  display: function () {
    // stroke(0);
    stroke(strokeColor)
    strokeWeight(4);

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

    if (this.winningLine !== null) {
      this.drawWinningLine();
    }
  },

  drawSymbol: function (img, cellX, cellY, fallbackSymbol) {
    console.log("sym: ", this.symbolSize)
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
      text(
        fallbackSymbol,
        cellX + this.boxSize / 2,
        cellY + this.boxSize / 2
      );
    }
  },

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

let playerOne = {
  symbol: "X",
  score: 0
};

let playerTwo = {
  symbol: "O",
  score: 0
};

let game = {
  gameBoard: gameBoard,
  players: [playerOne, playerTwo],
  currentPlayerIndex: 0,
  state: "Playing",
  titleY: 30,
  statusY: 85,
  scoreY: 124,
  instructionY: 190,

  handleClick: function () {
    if (this.state !== "Playing") {
      return;
    }

    let boardLeft = this.gameBoard.x;
    let boardTop = this.gameBoard.y;
    let boardRight = boardLeft + this.gameBoard.boxSize * 3;
    let boardBottom = boardTop + this.gameBoard.boxSize * 3;

    if (
      mouseX < boardLeft ||
      mouseX > boardRight ||
      mouseY < boardTop ||
      mouseY > boardBottom
    ) {
      return;
    }

    let col = floor((mouseX - boardLeft) / this.gameBoard.boxSize);
    let row = floor((mouseY - boardTop) / this.gameBoard.boxSize);

    if (!this.gameBoard.isValidMove(row, col)) {
      return;
    }

    let currentPlayer = this.players[this.currentPlayerIndex];
    this.gameBoard.box[row][col] = currentPlayer.symbol;

    this.update();

    if (this.state === "Playing") {
      this.switchTurn();
    }
  },

  switchTurn: function () {
    if (this.currentPlayerIndex === 0) {
      this.currentPlayerIndex = 1;
    } else {
      this.currentPlayerIndex = 0;
    }
  },

  update: function () {
    let winner = this.gameBoard.checkWinner();

    if (winner !== null) {
      this.state = "Game Over";
      confettiSystem.start();
      winningSound.play();

      for (let i = 0; i < this.players.length; i++) {
        if (this.players[i].symbol === winner) {
          this.players[i].score += 1;
        }
      }

      return;
    }

    if (this.gameBoard.checkdraw()) {
      this.state = "Draw";
      tieSound.play();
    }
  },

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

    textSize(20);
    text(
      "Player X Score: " +
      this.players[0].score +
      "     Player O Score: " +
      this.players[1].score,
      width / 2,
      this.scoreY
    );

    // ---------------------------
    // LEGEND (dynamic sizing)
    // ---------------------------
    let legendY = this.scoreY + 45;

    textAlign(LEFT, CENTER);

    let legendTextSize = 18;
    textSize(legendTextSize);

    // Make icon scale with text
    let iconSize = legendTextSize * 1.6;

    let xLegendX = width / 2 - 110;
    let oLegendX = width / 2 + 30;

    text("X =", xLegendX, legendY);

    if (xImage) {
      image(
        xImage,
        xLegendX + 40,
        legendY - iconSize * 0.6, // better vertical alignment
        iconSize,
        iconSize
      );
    } else {
      text("X", xLegendX + 45, legendY);
    }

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
      this.instructionY
    );
  },

  reset: function () {
    this.gameBoard.reset();
    this.currentPlayerIndex = 0;
    this.state = "Playing";
    confettiSystem.reset();
  }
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
    }
  );

  loadImage(
    "images/heart_bouque.png",
    function (img) {
      xImage = img;
    },
    function () {
      xImage = null;
    }
  );

  loadImage(
    "images/Purple_daisy.png",
    function (img) {
      oImage = img;
    },
    function () {
      oImage = null;
    }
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
    }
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
    }
  );

  gameBoard.boxSize = 150;
  gameBoard.symbolSize = 90;
  gameBoard.x = (width - gameBoard.boxSize * 3) / 2;
  gameBoard.y = 230;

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

function mousePressed() {
  game.handleClick();
}

function keyPressed() {
  if (key === "r" || key === "R") {
    game.reset();
  }
}