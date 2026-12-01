import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidAvatarJpeg } from '../src/utils/avatarImage.js';

function jpegWithSize(width, height) {
  const image = Buffer.from('ffd8ffc0000b080000000001011100ffda0008010100003f0001ffd9', 'hex');
  image.writeUInt16BE(height, 7);
  image.writeUInt16BE(width, 9);
  return image;
}

test('avatar upload accepts bounded JPEG frames and rejects malformed or oversized inputs', () => {
  assert.equal(isValidAvatarJpeg(jpegWithSize(512, 512)), true);
  assert.equal(isValidAvatarJpeg(jpegWithSize(513, 512)), false);
  assert.equal(isValidAvatarJpeg(jpegWithSize(0, 512)), false);
  assert.equal(isValidAvatarJpeg(Buffer.from('<svg/>')), false);
  assert.equal(isValidAvatarJpeg(jpegWithSize(512, 512).subarray(0, 20)), false);
  assert.equal(isValidAvatarJpeg(Buffer.alloc(512 * 1024 + 1)), false);
});
