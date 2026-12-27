import Phaser from 'phaser';
import { STAGE_HEIGHT, STAGE_WIDTH } from './engine/view/stage-size';

class EmptyRoom extends Phaser.Scene {
  create(): void {
    this.add.rectangle(0, 0, STAGE_WIDTH, STAGE_HEIGHT, 0x14110e).setOrigin(0);
    this.add
      .text(STAGE_WIDTH / 2, STAGE_HEIGHT / 2, 'A Hundred Years of Night', {
        fontFamily: 'Georgia, serif',
        fontSize: '64px',
        color: '#d8cfbf',
      })
      .setOrigin(0.5);
  }
}

new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'app',
  backgroundColor: '#000000',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: STAGE_WIDTH,
    height: STAGE_HEIGHT,
  },
  scene: EmptyRoom,
});
