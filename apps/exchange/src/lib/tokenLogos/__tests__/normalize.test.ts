import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeLogo } from '../normalize';

const close = vi.fn();
const drawImage = vi.fn();

const stubCanvas = (context: unknown, blob: Blob | null) => {
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ close, height: 50, width: 100 }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => cb(blob));
};
const file = new File(['x'], 'logo.png');

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('normalizeLogo', () => {
  it('draws the centre square and returns the PNG blob', async () => {
    const blob = new Blob(['png']);
    stubCanvas({ drawImage }, blob);
    await expect(normalizeLogo(file)).resolves.toBe(blob);
    expect(drawImage.mock.calls[0]?.slice(1, 5)).toEqual([25, 0, 50, 50]);
    expect(close).toHaveBeenCalled();
  });

  it('fails when there is no canvas context or no blob', async () => {
    stubCanvas(null, new Blob());
    await expect(normalizeLogo(file)).rejects.toThrow('Could not prepare');
    stubCanvas({ drawImage }, null);
    await expect(normalizeLogo(file)).rejects.toThrow('Could not prepare');
  });

  it('rejects an image over 100 KB', async () => {
    stubCanvas({ drawImage }, new Blob([new Uint8Array(100 * 1024 + 1)]));
    await expect(normalizeLogo(file)).rejects.toThrow('under 100 KB');
  });
});
