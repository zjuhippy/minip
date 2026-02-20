// pages/game/game.js
Page({
  data: {
    // 游戏状态: 'setup' - 部署阶段, 'playing' - 游戏进行中, 'ended' - 游戏结束
    gameState: 'setup',
    
    // 10x10网格
    grid: [],
    
    // 玩家的船舰信息
    playerShips: [],
    
    // 敌人的船舰信息（隐藏）
    enemyShips: [],
    
    // 玩家的攻击记录
    playerAttacks: [],
    
    // 敌人的攻击记录
    enemyAttacks: [],
    
    // 当前选中的船只
    selectedShip: null,
    
    // 船只方向: 'horizontal' 水平, 'vertical' 垂直
    shipDirection: 'horizontal',
    
    // 当前回合: 'player' 或 'enemy'
    currentTurn: 'player',
    
    // 游戏消息
    message: '请部署你的舰队',
    
    // 船只配置
    shipTypes: [
      { name: '航母', size: 5, count: 1 },
      { name: '战列舰', size: 4, count: 1 },
      { name: '巡洋舰', size: 3, count: 1 },
      { name: '潜艇', size: 3, count: 1 },
      { name: '驱逐舰', size: 2, count: 1 }
    ],
    
    // 待部署的船只
    shipsToDeploy: [],
    
    // 胜利者
    winner: null
  },

  onLoad: function () {
    this.initGame();
  },

  // 初始化游戏
  initGame: function () {
    // 初始化空网格
    const grid = [];
    for (let i = 0; i < 10; i++) {
      grid[i] = [];
      for (let j = 0; j < 10; j++) {
        grid[i][j] = {
          row: i,
          col: j,
          hasShip: false,
          shipId: null,
          isHit: false,
          isMiss: false,
          enemyHit: false,
          enemyMiss: false
        };
      }
    }

    // 初始化待部署船只
    const shipsToDeploy = [];
    let shipId = 0;
    this.data.shipTypes.forEach(type => {
      for (let i = 0; i < type.count; i++) {
        shipsToDeploy.push({
          id: shipId++,
          name: type.name,
          size: type.size,
          deployed: false,
          coordinates: []
        });
      }
    });

    this.setData({
      grid: grid,
      playerShips: [],
      enemyShips: [],
      playerAttacks: [],
      enemyAttacks: [],
      shipsToDeploy: shipsToDeploy,
      selectedShip: shipsToDeploy[0] || null,
      gameState: 'setup',
      message: '请选择位置部署' + (shipsToDeploy[0]?.name || ''),
      currentTurn: 'player',
      winner: null
    });
  },

  // 选择船只
  selectShip: function (e) {
    const shipId = parseInt(e.currentTarget.dataset.shipId);
    const ship = this.data.shipsToDeploy.find(s => s.id === shipId);
    if (ship && !ship.deployed) {
      this.setData({
        selectedShip: ship,
        message: '请选择位置部署' + ship.name
      });
    }
  },

  // 切换船只方向
  toggleDirection: function () {
    this.setData({
      shipDirection: this.data.shipDirection === 'horizontal' ? 'vertical' : 'horizontal'
    });
  },

  // 获取船只预览坐标
  getShipPreview: function (row, col, size, direction) {
    const coordinates = [];
    for (let i = 0; i < size; i++) {
      const r = direction === 'vertical' ? row + i : row;
      const c = direction === 'horizontal' ? col + i : col;
      if (r >= 10 || c >= 10) {
        return null;
      }
      coordinates.push({ row: r, col: c });
    }
    return coordinates;
  },

  // 检查位置是否可以放置船只
  canPlaceShip: function (coordinates) {
    for (const coord of coordinates) {
      const cell = this.data.grid[coord.row][coord.col];
      if (cell.hasShip) {
        return false;
      }
    }
    return true;
  },

  // 部署船只
  placeShip: function (e) {
    if (this.data.gameState !== 'setup') return;

    const { row, col } = e.currentTarget.dataset;
    const ship = this.data.selectedShip;
    if (!ship || ship.deployed) return;

    const preview = this.getShipPreview(row, col, ship.size, this.data.shipDirection);
    if (!preview) {
      this.setData({ message: '船只超出边界，请重新选择位置' });
      return;
    }

    if (!this.canPlaceShip(preview)) {
      this.setData({ message: '该位置已有船只，请重新选择' });
      return;
    }

    // 放置船只
    const grid = this.data.grid;
    const playerShips = this.data.playerShips;
    const shipsToDeploy = this.data.shipsToDeploy.map(s => {
      if (s.id === ship.id) {
        return { ...s, deployed: true, coordinates: preview };
      }
      return s;
    });

    playerShips.push({
      ...ship,
      deployed: true,
      coordinates: preview,
      hits: 0
    });

    preview.forEach(coord => {
      grid[coord.row][coord.col].hasShip = true;
      grid[coord.row][coord.col].shipId = ship.id;
    });

    // 检查是否所有船只都已部署
    const nextShip = shipsToDeploy.find(s => !s.deployed);
    const gameState = nextShip ? 'setup' : 'playing';

    this.setData({
      grid: grid,
      playerShips: playerShips,
      shipsToDeploy: shipsToDeploy,
      selectedShip: nextShip || null,
      gameState: gameState,
      message: nextShip ? '请选择位置部署' + nextShip.name : '所有舰队部署完成，游戏开始！请攻击敌方'
    });

    // 如果所有船只都部署完成，生成敌方舰队
    if (gameState === 'playing') {
      this.generateEnemyShips();
    }
  },

  // 生成敌方舰队
  generateEnemyShips: function () {
    const enemyShips = [];
    let shipId = 100;
    const usedCells = new Set();

    this.data.shipTypes.forEach(type => {
      for (let i = 0; i < type.count; i++) {
        let placed = false;
        while (!placed) {
          const direction = Math.random() > 0.5 ? 'horizontal' : 'vertical';
          const startRow = Math.floor(Math.random() * 10);
          const startCol = Math.floor(Math.random() * 10);
          
          const coordinates = this.getShipPreview(startRow, startCol, type.size, direction);
          if (!coordinates) continue;

          const canPlace = coordinates.every(coord => {
            const key = `${coord.row},${coord.col}`;
            if (usedCells.has(key)) return false;
            
            // 检查周围是否有其他船只（至少一个格子的间隔）
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = coord.row + dr;
                const nc = coord.col + dc;
                if (nr >= 0 && nr < 10 && nc >= 0 && nc < 10) {
                  const nKey = `${nr},${nc}`;
                  if (usedCells.has(nKey)) return false;
                }
              }
            }
            return true;
          });

          if (canPlace) {
            coordinates.forEach(coord => {
              usedCells.add(`${coord.row},${coord.col}`);
            });
            enemyShips.push({
              id: shipId++,
              name: type.name,
              size: type.size,
              coordinates: coordinates,
              hits: 0
            });
            placed = true;
          }
        }
      }
    });

    this.setData({ enemyShips: enemyShips });
  },

  // 玩家攻击
  playerAttack: function (e) {
    if (this.data.gameState !== 'playing' || this.data.currentTurn !== 'player') return;

    const { row, col } = e.currentTarget.dataset;
    
    // 检查是否已经攻击过该位置
    const existingAttack = this.data.playerAttacks.find(a => a.row === row && a.col === col);
    if (existingAttack) {
      this.setData({ message: '该位置已经攻击过了' });
      return;
    }

    const grid = this.data.grid;
    const playerAttacks = this.data.playerAttacks;
    
    // 检查是否命中敌方船只
    const enemyShip = this.data.enemyShips.find(ship => 
      ship.coordinates.some(coord => coord.row === row && coord.col === col)
    );

    let message = '';
    if (enemyShip) {
      // 命中
      enemyShip.hits++;
      grid[row][col].enemyHit = true;
      message = '命中！' + enemyShip.name;
      
      // 检查是否击沉
      if (enemyShip.hits >= enemyShip.size) {
        message += '已被击沉！';
      }
      
      // 检查是否获胜
      if (this.checkWin('enemy')) {
        this.setData({
          gameState: 'ended',
          winner: 'player',
          message: '恭喜！你击沉了所有敌方船只，获得胜利！'
        });
        return;
      }
    } else {
      // 未命中
      grid[row][col].enemyMiss = true;
      message = '未命中';
    }

    playerAttacks.push({ row, col, hit: !!enemyShip });

    this.setData({
      grid: grid,
      playerAttacks: playerAttacks,
      currentTurn: 'enemy',
      message: message
    });

    // 敌方回合
    setTimeout(() => {
      this.enemyTurn();
    }, 1000);
  },

  // 敌方回合
  enemyTurn: function () {
    if (this.data.gameState !== 'playing') return;

    // 随机选择一个未攻击的位置
    let attackRow, attackCol;
    let attempts = 0;
    do {
      attackRow = Math.floor(Math.random() * 10);
      attackCol = Math.floor(Math.random() * 10);
      attempts++;
    } while (
      attempts < 100 &&
      this.data.enemyAttacks.some(a => a.row === attackRow && a.col === attackCol)
    );

    const grid = this.data.grid;
    const enemyAttacks = this.data.enemyAttacks;
    
    // 检查是否命中玩家船只
    const playerShip = this.data.playerShips.find(ship =>
      ship.coordinates.some(coord => coord.row === attackRow && coord.col === attackCol)
    );

    let message = '';
    if (playerShip) {
      // 命中
      playerShip.hits++;
      grid[attackRow][attackCol].isHit = true;
      message = '敌方命中了你的' + playerShip.name;
      
      // 检查是否击沉
      if (playerShip.hits >= playerShip.size) {
        message += '，已被击沉！';
      }
      
      // 检查是否失败
      if (this.checkWin('player')) {
        this.setData({
          gameState: 'ended',
          winner: 'enemy',
          message: '很遗憾，你的所有船只都被击沉了，游戏结束！'
        });
        return;
      }
    } else {
      // 未命中
      grid[attackRow][attackCol].isMiss = true;
      message = '敌方未命中';
    }

    enemyAttacks.push({ row: attackRow, col: attackCol, hit: !!playerShip });

    this.setData({
      grid: grid,
      enemyAttacks: enemyAttacks,
      currentTurn: 'player',
      message: message + '，轮到你了！'
    });
  },

  // 检查胜利条件
  checkWin: function (side) {
    const ships = side === 'player' ? this.data.enemyShips : this.data.playerShips;
    return ships.every(ship => ship.hits >= ship.size);
  },

  // 重新开始游戏
  restartGame: function () {
    wx.showModal({
      title: '重新开始',
      content: '确定要重新开始游戏吗？',
      success: (res) => {
        if (res.confirm) {
          this.initGame();
        }
      }
    });
  },

  // 返回首页
  backToHome: function () {
    wx.navigateBack();
  }
});
