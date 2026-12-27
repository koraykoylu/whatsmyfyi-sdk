import { afterEach, describe, expect, it, vi } from 'vitest';
import { WhatsMyFyi, WhatsMyFyiError } from '../src/index';

function mockFetchOnce(status: number, body: unknown) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('without an API key', () => {
  it.each(['lookup', 'address', 'location', 'org'] as const)(
    '%s() throws missing_api_key and sends no request',
    async (method) => {
      const spy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected request'));
      const client = new WhatsMyFyi();
      await expect(client.ip[method]()).rejects.toMatchObject({
        name: 'WhatsMyFyiError',
        code: 'missing_api_key',
        status: 401,
      });
      expect(spy).not.toHaveBeenCalled();
    }
  );
});

describe('authenticated mode', () => {
  it('lookup() sends Bearer auth and returns the response', async () => {
    const spy = mockFetchOnce(200, { status: 'success', ip: '203.0.113.42', ipv6: null, city: 'Amsterdam' });
    const client = new WhatsMyFyi({ apiKey: 'wmf_test' });
    const data = await client.ip.lookup();
    expect(data.city).toBe('Amsterdam');
    expect(spy).toHaveBeenCalledWith(
      'https://whatsmy.fyi/api/v1/ip',
      expect.objectContaining({ headers: { Authorization: 'Bearer wmf_test' } })
    );
  });

  it('address() returns the IP from the authenticated endpoint', async () => {
    const spy = mockFetchOnce(200, { status: 'success', ip: '203.0.113.42', ipv6: null });
    const client = new WhatsMyFyi({ apiKey: 'wmf_test' });
    expect(await client.ip.address()).toBe('203.0.113.42');
    expect(spy).toHaveBeenCalledWith(
      'https://whatsmy.fyi/api/v1/ip',
      expect.objectContaining({ headers: { Authorization: 'Bearer wmf_test' } })
    );
  });

  it('address() falls back to IPv6 when there is no IPv4', async () => {
    mockFetchOnce(200, { status: 'success', ip: null, ipv6: '2001:db8::1' });
    const client = new WhatsMyFyi({ apiKey: 'wmf_test' });
    expect(await client.ip.address()).toBe('2001:db8::1');
  });

  it('location() maps fields', async () => {
    mockFetchOnce(200, {
      status: 'success', ip: '1.2.3.4', ipv6: null,
      city: 'Istanbul', country: 'TR', country_name: 'Türkiye',
      latitude: 41.0, longitude: 28.9,
    });
    const client = new WhatsMyFyi({ apiKey: 'wmf_test' });
    expect(await client.ip.location()).toEqual({
      city: 'Istanbul', country: 'Türkiye', countryCode: 'TR', lat: 41.0, lng: 28.9,
    });
  });

  it('API errors surface as WhatsMyFyiError with code and status', async () => {
    mockFetchOnce(429, { error: 'rate_limit_exceeded', message: 'Slow down.' });
    const client = new WhatsMyFyi({ apiKey: 'wmf_test' });
    try {
      await client.ip.lookup();
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(WhatsMyFyiError);
      expect((err as WhatsMyFyiError).code).toBe('rate_limit_exceeded');
      expect((err as WhatsMyFyiError).status).toBe(429);
    }
  });

  it('retries on 5xx and succeeds', async () => {
    const spy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('oops', { status: 502 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ status: 'success', ip: '1.2.3.4', ipv6: null }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      }));
    const client = new WhatsMyFyi({ apiKey: 'wmf_test' });
    const data = await client.ip.lookup();
    expect(data.ip).toBe('1.2.3.4');
    expect(spy).toHaveBeenCalledTimes(2);
  });
});

describe('options', () => {
  it('custom baseUrl is respected and trailing slash stripped', async () => {
    const spy = mockFetchOnce(200, { status: 'success', ip: '5.6.7.8', ipv6: null });
    const client = new WhatsMyFyi({ apiKey: 'wmf_test', baseUrl: 'https://example.test/' });
    await client.ip.address();
    expect(spy).toHaveBeenCalledWith('https://example.test/api/v1/ip', expect.anything());
  });
});
