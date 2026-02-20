// pages/game/game.ts
Page({
  data: {
    board: [] as number[][],
    currentPlayer: 'black' as 'black' | 'white',
    gameStatus: 'playing' as 'playing' | 'black_win' | 'white_win' | 'draw',
    gameStatusText: '',
    scores: {
      black: 0,
      white: 0
    },
    showForbidden: false,
    lastMove: { row: -1, col: -1 },
    moveHistory: [] as { row: number, col: number }[]
  },

  onLoad() {
    this.initGame();
  },

  initGame() {
    const board = Array(15).fill(null).map(() => Array(15).fill(0));
    this.setData({
      board,
      currentPlayer: 'black',
      gameStatus: 'playing',
      gameStatusText: '',
      lastMove: { row: -1, col: -1 },
      moveHistory: []
    });
  },

  onCellClick(e: any) {
    if (this.data.gameStatus !== 'playing') return;

    const { row, col } = e.currentTarget.dataset;
    if (this.data.board[row][col] !== 0) return;

    // 禁手规则检查
    if (this.data.showForbidden && this.data.currentPlayer === 'black') {
      if (this.checkForbiddenMove(row, col)) {
        wx.showToast({
          title: '禁手！此位置不能落子',
          icon: 'none',
          duration: 2000
        });
        return;
      }
    }

    this.placeStone(row, col);
  },

  placeStone(row: number, col: number) {
    const player = this.data.currentPlayer === 'black' ? 1 : 2;
    const board = this.data.board.map(row => [...row]);
    board[row][col] = player;

    const moveHistory = [...this.data.moveHistory, { row, col }];

    this.setData({
      board,
      lastMove: { row, col },
      moveHistory
    });

    // 检查胜利
    if (this.checkWin(row, col, player)) {
      const winner = this.data.currentPlayer === 'black' ? 'black_win' : 'white_win';
      this.setData({
        gameStatus: winner,
        gameStatusText: `${this.data.currentPlayer === 'black' ? '黑方' : '白方'}胜利！`
      });
      
      // 更新分数
      if (this.data.currentPlayer === 'black') {
        this.setData({
          'scores.black': this.data.scores.black + 1
        });
      } else {
        this.setData({
          'scores.white': this.data.scores.white + 1
        });
      }

      wx.showToast({
        title: `${this.data.currentPlayer === 'black' ? '黑方' : '白方'}胜利！`,
        icon: 'success'
      });
      return;
    }

    // 检查平局
    if (this.checkDraw()) {
      this.setData({
        gameStatus: 'draw',
        gameStatusText: '平局！'
      });
      wx.showToast({
        title: '平局！',
        icon: 'none'
      });
      return;
    }

    // 切换玩家
    this.setData({
      currentPlayer: this.data.currentPlayer === 'black' ? 'white' : 'black'
    });
  },

  checkWin(row: number, col: number, player: number): boolean {
    const directions = [
      [0, 1],   // 水平
      [1, 0],   // 垂直
      [1, 1],   // 对角线
      [1, -1]   // 反对角线
    ];

    for (const [dx, dy] of directions) {
      let count = 1;

      // 正方向
      for (let i = 1; i < 5; i++) {
        const newRow = row + dx * i;
        const newCol = col + dy * i;
        if (this.isValidPosition(newRow, newCol) && this.data.board[newRow][newCol] === player) {
          count++;
        } else {
          break;
        }
      }

      // 反方向
      for (let i = 1; i < 5; i++) {
        const newRow = row - dx * i;
        const newCol = col - dy * i;
        if (this.isValidPosition(newRow, newCol) && this.data.board[newRow][newCol] === player) {
          count++;
        } else {
          break;
        }
      }

      if (count >= 5) {
        return true;
      }
    }

    return false;
  },

  checkDraw(): boolean {
    for (let i = 0; i < 15; i++) {
      for (let j = 0; j < 15; j++) {
        if (this.data.board[i][j] === 0) {
          return false;
        }
      }
    }
    return true;
  },

  isValidPosition(row: number, col: number): boolean {
    return row >= 0 && row < 15 && col >= 0 && col < 15;
  },

  // 禁手规则检查
  checkForbiddenMove(row: number, col: number): boolean {
    // 临时放置棋子
    const board = this.data.board.map(row => [...row]);
    board[row][col] = 1;

    // 检查三三禁手
    if (this.checkThreeThree(board, row, col)) {
      return true;
    }

    // 检查四四禁手
    if (this.checkFourFour(board, row, col)) {
      return true;
    }

    // 检查长连禁手
    if (this.checkLongLine(board, row, col)) {
      return true;
    }

    return false;
  },

  // 三三禁手检查
  checkThreeThree(board: number[][], row: number, col: number): boolean {
    const directions = [
      [0, 1],   // 水平
      [1, 0],   // 垂直
      [1, 1],   // 对角线
      [1, -1]   // 反对角线
    ];

    let threeCount = 0;

    for (const [dx, dy] of directions) {
      const result = this.checkLineThree(board, row, col, dx, dy);
      if (result === 3) {
        threeCount++;
      }
    }

    return threeCount >= 2;
  },

  // 检查某条线是否形成活三
  checkLineThree(board: number[][], row: number, col: number, dx: number, dy: number): number {
    let count = 1;
    let openEnds = 0;

    // 正方向
    let blocked1 = false;
    for (let i = 1; i <= 4; i++) {
      const newRow = row + dx * i;
      const newCol = col + dy * i;
      if (!this.isValidPosition(newRow, newCol)) {
        blocked1 = true;
        break;
      }
      if (board[newRow][newCol] === 1) {
        count++;
      } else if (board[newRow][newCol] === 0) {
        openEnds++;
        break;
      } else {
        blocked1 = true;
        break;
      }
    }

    // 反方向
    let blocked2 = false;
    for (let i = 1; i <= 4; i++) {
      const newRow = row - dx * i;
      const newCol = col - dy * i;
      if (!this.isValidPosition(newRow, newCol)) {
        blocked2 = true;
        break;
      }
      if (board[newRow][newCol] === 1) {
        count++;
      } else if (board[newRow][newCol] === 0) {
        openEnds++;
        break;
      } else {
        blocked2 = true;
        break;
      }
    }

    // 活三判断：必须是3个棋子，且两端都没有被封锁
    if (count === 3 && !blocked1 && !blocked2) {
      return 3;
    }

    return 0;
  },

  // 四四禁手检查
  checkFourFour(board: number[][], row: number, col: number): boolean {
    const directions = [
      [0, 1],   // 水平
      [1, 0],   // 垂直
      [1, 1],   // 对角线
      [1, -1]   // 反对角线
    ];

    let fourCount = 0;

    for (const [dx, dy] of directions) {
      if (this.checkLineFour(board, row, col, dx, dy)) {
        fourCount++;
      }
    }

    return fourCount >= 2;
  },

  // 检查某条线是否形成四
  checkLineFour(board: number[][], row: number, col: number, dx: number, dy: number): boolean {
    let count = 1;

    // 正方向
    for (let i = 1; i < 5; i++) {
      const newRow = row + dx * i;
      const newCol = col + dy * i;
      if (this.isValidPosition(newRow, newCol) && board[newRow][newCol] === 1) {
        count++;
      } else {
        break;
      }
    }

    // 反方向
    for (let i = 1; i < 5; i++) {
      const newRow = row - dx * i;
      const newCol = col - dy * i;
      if (this.isValidPosition(newRow, newCol) && board[newRow][newCol] === 1) {
        count++;
      } else {
        break;
      }
    }

    return count === 4;
  },

  // 长连禁手检查
  checkLongLine(board: number[][], row: number, col: number): boolean {
    const directions = [
      [0, 1],   // 水平
      [1, 0],   // 垂直
      [1, 1],   // 对角线
      [1, -1]   // 反对角线
    ];

    for (const [dx, dy] of directions) {
      let count = 1;

      // 正方向
      for (let i = 1; i <= 6; i++) {
        const newRow = row + dx * i;
        const newCol = col + dy * i;
        if (this.isValidPosition(newRow, newCol) && board[newRow][newCol] === 1) {
          count++;
        } else {
          break;
        }
      }

      // 反方向
      for (let i = 1; i <= 6; i++) {
        const newRow = row - dx * i;
        const newCol = col - dy * i;
        if (this.isValidPosition(newRow, newCol) && board[newRow][newCol] === 1) {
          count++;
        } else {
          break;
        }
      }

      if (count > 5) {
        return true;
      }
    }

    return false;
  },

  restartGame() {
    this.initGame();
    wx.showToast({
      title: '游戏已重新开始',
      icon: 'none'
    });
  },

  undoMove() {
    if (this.data.moveHistory.length === 0) {
      wx.showToast({
        title: '无法悔棋',
        icon: 'none'
      });
      return;
    }

    const lastMove = this.data.moveHistory[this.data.moveHistory.length - 1];
    const board = this.data.board.map(row => [...row]);
    board[lastMove.row][lastMove.col] = 0;

    const moveHistory = this.data.moveHistory.slice(0, -1);
    const prevMove = moveHistory.length > 0 ? moveHistory[moveHistory.length - 1] : { row: -1, col: -1 };

    this.setData({
      board,
      moveHistory,
      lastMove: prevMove,
      currentPlayer: this.data.currentPlayer === 'black' ? 'white' : 'black',
      gameStatus: 'playing',
      gameStatusText: ''
    });

    wx.showToast({
      title: '悔棋成功',
      icon: 'none'
    });
  },

  toggleForbidden() {
    this.setData({
      showForbidden: !this.data.showForbidden
    });
    wx.showToast({
      title: `禁手规则已${this.data.showForbidden ? '关闭' : '开启'}`,
      icon: 'none'
    });
  },

  onBoardClick(e: any) {
    // 防止事件冒泡
  }
})
