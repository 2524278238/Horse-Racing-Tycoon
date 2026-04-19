import Phaser from 'phaser';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
    this.player = null;
    this.cursors = null;
  }

  preload() {}

  create() {
    this.add.rectangle(400, 225, 800, 450, 0xe7d2ab);

    this.player = this.add.rectangle(120, 120, 36, 36, 0xa55b2a);
    this.cursors = this.input.keyboard.createCursorKeys();

    this.add.text(16, 16, '方向键移动方块', {
      fontFamily: 'Trebuchet MS',
      fontSize: '18px',
      color: '#2d2418'
    });
  }

  update() {
    const speed = 3;

    if (this.cursors.left.isDown) {
      this.player.x -= speed;
    }
    if (this.cursors.right.isDown) {
      this.player.x += speed;
    }
    if (this.cursors.up.isDown) {
      this.player.y -= speed;
    }
    if (this.cursors.down.isDown) {
      this.player.y += speed;
    }

    this.player.x = Phaser.Math.Clamp(this.player.x, 18, 782);
    this.player.y = Phaser.Math.Clamp(this.player.y, 18, 432);
  }
}
