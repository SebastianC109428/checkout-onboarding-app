import { ApiError, request } from './http';
import { jsonResponse } from '../test/utils';

describe('request', () => {
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('returns the parsed JSON body and sends JSON headers', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));
    await expect(request('http://x', { headers: { 'X-Test': '1' } })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('http://x', {
      headers: { 'Content-Type': 'application/json', 'X-Test': '1' },
    });
  });

  it('throws ApiError with the API message', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { message: 'Insufficient stock' }));
    await expect(request('http://x')).rejects.toEqual(new ApiError(409, 'Insufficient stock'));
  });

  it('joins validation messages', async () => {
    fetchMock.mockResolvedValue(jsonResponse(400, { message: ['a', 'b'] }));
    await expect(request('http://x')).rejects.toMatchObject({ status: 400, message: 'a, b' });
  });

  it('uses a generic message when the body has none', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error('no json')),
    });
    await expect(request('http://x')).rejects.toMatchObject({ status: 500, message: 'Error 500' });
  });

  it('ignores non-string messages', async () => {
    fetchMock.mockResolvedValue(jsonResponse(502, { message: { nested: true } }));
    await expect(request('http://x')).rejects.toMatchObject({ message: 'Error 502' });
  });

  it('throws status 0 when the network fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(request('http://x')).rejects.toMatchObject({ status: 0 });
  });
});
