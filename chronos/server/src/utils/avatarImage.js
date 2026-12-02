// Accept only bounded JPEG images, including a valid frame and end marker.
export function isValidAvatarJpeg(data) {
  if (!Buffer.isBuffer(data) || data.length < 20 || data.length > 512 * 1024 || data[0] !== 0xff || data[1] !== 0xd8 || data[data.length - 2] !== 0xff || data[data.length - 1] !== 0xd9) return false;
  let position = 2;
  let hasFrame = false;
  while (position < data.length - 2) {
    if (data[position++] !== 0xff) return false;
    while (data[position] === 0xff) position++;
    const marker = data[position++];
    if (marker === 0xda) {
      if (position + 2 > data.length) return false;
      const scanLength = data.readUInt16BE(position);
      return hasFrame && scanLength >= 6 && position + scanLength < data.length - 2;
    }
    if (marker === 0xd9 || marker === 0xd8 || marker === 0x00 || position + 2 > data.length) return false;
    const length = data.readUInt16BE(position);
    if (length < 2 || position + length > data.length) return false;
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      if (length < 8) return false;
      const height = data.readUInt16BE(position + 3);
      const width = data.readUInt16BE(position + 5);
      if (!width || !height || width > 512 || height > 512) return false;
      hasFrame = true;
    }
    position += length;
  }
  return false;
}
